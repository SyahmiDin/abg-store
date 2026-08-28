import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { handleRouteError, jsonError } from "@/lib/api";
import { getApiViewer } from "@/lib/auth";

import {
  createChipPurchase,
  getMixedCheckoutBrand,
  sanitizeChipPurchase,
  type ChipBrandKey,
} from "@/lib/payments/chip";

import { createAdminSupabase } from "@/lib/supabase/admin";
import { checkoutSchema } from "@/lib/validation/checkout";

type OrderItemRow = {
  product_name: string;
  unit_price_cents: number | string;
  quantity: number | string;
  organization_id: string | null;

  organization:
    | {
        id: string;
        slug: string;
        legal_name: string;
      }
    | {
        id: string;
        slug: string;
        legal_name: string;
      }[]
    | null;

  product:
    | {
        category:
          | { name: string }
          | { name: string }[]
          | null;
      }
    | {
        category:
          | { name: string }
          | { name: string }[]
          | null;
      }[]
    | null;
};

type SellerOrderPaymentRow = {
  id: string;
  status: string;
  payment_reference: string | null;
  payment_is_test: boolean | null;
};

/**
 * Convert organization slug in our database
 * to the correct CHIP account.
 */
function resolveOrganizationChipBrand(
  organizationSlug: string,
): ChipBrandKey {
  switch (organizationSlug) {
    case "baba-d-sdn-bhd":
      return "babad";

    case "al-bayan-global-sdn-bhd":
      return "abg";

    default:
      throw new Error(
        `Tiada akaun CHIP dikonfigurasi untuk organisasi "${organizationSlug}".`,
      );
  }
}

export async function POST(
  request: Request,
) {
  let orderId: string | null = null;

  try {
    /*
     * 1. Authenticate buyer
     */
    const { viewer } =
      await getApiViewer();

    if (!viewer) {
      return jsonError(
        "Log masuk diperlukan.",
        401,
      );
    }

    if (!viewer.email) {
      return jsonError(
        "Akaun anda tidak mempunyai alamat email.",
        422,
      );
    }

    /*
     * 2. Validate checkout input
     */
    const input =
      checkoutSchema.parse(
        await request.json(),
      );

    const admin =
      createAdminSupabase();

    const idempotencyKey =
      `chip:${viewer.id}:${randomUUID()}`;

    /*
     * 3. Create parent order and reserve stock.
     *
     * This RPC also creates seller_orders for the
     * different companies represented in the cart.
     */
    const {
      data: orderData,
      error: orderError,
    } = await admin.rpc(
      "create_chip_checkout_order",
      {
        p_buyer_id: viewer.id,

        p_shipping_address: {
          recipient_name:
            input.recipient_name,

          phone:
            input.phone,

          line_1:
            input.line_1,

          line_2:
            input.line_2 || null,

          city:
            input.city,

          state:
            input.state,

          postcode:
            input.postcode,

          country_code:
            "MY",
        },

        p_idempotency_key:
          idempotencyKey,
      },
    );

    if (orderError) {
      return jsonError(
        orderError.message,
        400,
      );
    }

    const order =
      Array.isArray(orderData)
        ? orderData[0]
        : orderData;

    if (!order?.id) {
      return jsonError(
        "Pesanan gagal diwujudkan.",
        500,
      );
    }

    orderId = order.id;

    /*
     * 4. If this parent order already has a CHIP
     * purchase attached, reuse that checkout URL.
     */
    if (
      order.payment_checkout_url &&
      order.payment_reference
    ) {
      return NextResponse.json({
        checkout_url:
          order.payment_checkout_url,

        order_id:
          order.id,
      });
    }

    /*
     * 5. Protect against old seller-level split
     * payment orders created before the new
     * single-payment architecture.
     */
    const {
      data: sellerPaymentRows,
      error: sellerPaymentError,
    } = await admin
      .from("seller_orders")
      .select(
        `
          id,
          status,
          payment_reference,
          payment_is_test
        `,
      )
      .eq(
        "order_id",
        order.id,
      );

    if (sellerPaymentError) {
      throw new Error(
        sellerPaymentError.message,
      );
    }

    const legacyPayments =
      (
        sellerPaymentRows as
          | SellerOrderPaymentRow[]
          | null
      )?.filter(
        (row) =>
          Boolean(
            row.payment_reference,
          ),
      );

    if (
      legacyPayments &&
      legacyPayments.length > 0
    ) {
      return jsonError(
        "Pesanan ini masih menggunakan aliran pembayaran lama. Batalkan pesanan ujian tersebut dahulu, kemudian cuba checkout semula.",
        409,
        {
          code:
            "LEGACY_SPLIT_PAYMENT_ORDER",

          order_id:
            order.id,
        },
      );
    }

    /*
     * 6. Retrieve every order item together with
     * its organization and product category.
     */
    const {
      data: itemsData,
      error: itemsError,
    } = await admin
      .from("order_items")
      .select(
        `
          product_name,
          unit_price_cents,
          quantity,
          organization_id,

          organization:organizations(
            id,
            slug,
            legal_name
          ),

          product:products(
            category:categories(
              name
            )
          )
        `,
      )
      .eq(
        "order_id",
        order.id,
      )
      .order(
        "created_at",
        {
          ascending: true,
        },
      );

    if (itemsError) {
      throw new Error(
        itemsError.message,
      );
    }

    if (
      !itemsData ||
      itemsData.length === 0
    ) {
      throw new Error(
        "Item pesanan tidak ditemui.",
      );
    }

    const items =
      itemsData as OrderItemRow[];

    /*
     * 7. Determine which organizations are
     * represented in this cart.
     */
    const organizations =
      new Map<
        string,
        {
          id: string;
          slug: string;
          legal_name: string;
        }
      >();

    for (
      const item of items
    ) {
      const organization =
        Array.isArray(
          item.organization,
        )
          ? item.organization[0]
          : item.organization;

      if (!organization) {
        throw new Error(
          `Organisasi tidak ditemui untuk produk "${item.product_name}".`,
        );
      }

      organizations.set(
        organization.id,
        organization,
      );
    }

    const organizationList =
      Array.from(
        organizations.values(),
      );

    if (
      organizationList.length === 0
    ) {
      throw new Error(
        "Organisasi untuk pesanan tidak ditemui.",
      );
    }

    /*
     * 8. Choose the CHIP account.
     *
     * One organization:
     *   Baba D → Baba D CHIP account
     *   ABG    → ABG CHIP account
     *
     * Multiple organizations:
     *   Use CHIP_MIXED_CHECKOUT_ACCOUNT
     *   while keeping one customer payment.
     */
    let checkoutBrand:
      ChipBrandKey;

    const isMixedBrandOrder =
      organizationList.length > 1;

    if (
      isMixedBrandOrder
    ) {
      checkoutBrand =
        getMixedCheckoutBrand();
    } else {
      checkoutBrand =
        resolveOrganizationChipBrand(
          organizationList[0].slug,
        );
    }

    /*
     * 9. Generate URLs.
     */
    const siteUrl = (
      process.env
        .NEXT_PUBLIC_SITE_URL ||
      new URL(
        request.url,
      ).origin
    ).replace(/\/$/, "");

    /*
     * 10. Convert DB order items to CHIP products.
     *
     * All products are included in ONE CHIP
     * Purchase even when the cart has two brands.
     */
    const chipProducts =
      items.map(
        (item) => {
          const product =
            Array.isArray(
              item.product,
            )
              ? item.product[0]
              : item.product;

          const category =
            product?.category;

          const categoryValue =
            Array.isArray(
              category,
            )
              ? category[0]
              : category;

          return {
            name:
              item.product_name,

            price:
              Number(
                item.unit_price_cents,
              ),

            quantity:
              Number(
                item.quantity,
              ),

            category:
              categoryValue?.name ||
              undefined,
          };
        },
      );

    /*
     * 11. Create ONE CHIP Purchase.
     *
     * createChipPurchase() automatically uses:
     *
     * babad:
     * CHIP_BABAD_TEST_API_KEY
     * CHIP_BABAD_BRAND_ID
     *
     * abg:
     * CHIP_ABG_TEST_API_KEY
     * CHIP_ABG_BRAND_ID
     */
    const purchase =
      await createChipPurchase({
        brandKey:
          checkoutBrand,

        orderId:
          order.id,

        email:
          viewer.email,

        fullName:
          input.recipient_name,

        phone:
          input.phone,

        address: {
          line1:
            input.line_1,

          line2:
            input.line_2,

          city:
            input.city,

          state:
            input.state,

          postcode:
            input.postcode,

          countryCode:
            "MY",
        },

        products:
          chipProducts,

        successUrl:
          `${siteUrl}/payment/success?order_id=${encodeURIComponent(
            order.id,
          )}`,

        failureUrl:
          `${siteUrl}/payment/failed?order_id=${encodeURIComponent(
            order.id,
          )}`,

        callbackUrl:
          `${siteUrl}/api/payments/chip/callback`,
      });

    if (
      !purchase.checkout_url
    ) {
      throw new Error(
        "CHIP tidak memulangkan checkout_url.",
      );
    }

    /*
     * 12. Attach the single CHIP Purchase to the
     * parent order.
     */
    const {
      data: attachedData,
      error: attachedError,
    } = await admin.rpc(
      "attach_chip_purchase",
      {
        p_order_id:
          order.id,

        p_buyer_id:
          viewer.id,

        p_purchase_id:
          purchase.id,

        p_checkout_url:
          purchase.checkout_url,

        p_is_test:
          purchase.is_test,

        p_payment_payload: {
          ...sanitizeChipPurchase(
            purchase,
          ),

          settlement_mode:
            "single_parent_purchase",

          chip_account:
            checkoutBrand,

          mixed_brand:
            isMixedBrandOrder,

          organization_count:
            organizationList.length,

          organizations:
            organizationList.map(
              (organization) => ({
                id:
                  organization.id,

                slug:
                  organization.slug,

                legal_name:
                  organization.legal_name,
              }),
            ),
        },
      },
    );

    if (attachedError) {
      throw new Error(
        attachedError.message,
      );
    }

    const attached =
      Array.isArray(
        attachedData,
      )
        ? attachedData[0]
        : attachedData;

    /*
     * 13. Return checkout URL to browser.
     */
    return NextResponse.json({
      checkout_url:
        purchase.checkout_url,

      order_id:
        attached?.id ||
        order.id,

      payment: {
        provider:
          "chip",

        chip_account:
          checkoutBrand,

        is_test:
          purchase.is_test,

        mixed_brand:
          isMixedBrandOrder,
      },
    });
  } catch (error) {
    /*
     * If checkout failed before payment could be
     * completed, cancel the checkout order and
     * release reserved stock.
     */
    if (orderId) {
      try {
        const admin =
          createAdminSupabase();

        await admin.rpc(
          "cancel_chip_order",
          {
            p_order_id:
              orderId,

            p_reason:
              "chip_purchase_creation_failed",

            p_payment_payload:
              {},
          },
        );
      } catch (
        cleanupError
      ) {
        console.error(
          "Failed to release checkout reservation",
          cleanupError,
        );
      }
    }

    return handleRouteError(
      error,
    );
  }
}