import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import {
  createChipPurchase,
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

const CHIP_BRAND_BY_ORGANIZATION_SLUG: Record<
  string,
  ChipBrandKey
> = {
  "baba-d-sdn-bhd": "babad",
  "al-bayan-global-sdn-bhd": "abg",
};

function resolveChipBrandKey(
  organizationSlug: string,
): ChipBrandKey {
  const brandKey =
    CHIP_BRAND_BY_ORGANIZATION_SLUG[organizationSlug];

  if (!brandKey) {
    throw new Error(
      `Tiada CHIP Brand ID ditetapkan untuk organisasi "${organizationSlug}".`,
    );
  }

  return brandKey;
}

export async function POST(request: Request) {
  let orderId: string | null = null;

  try {
    const { viewer } = await getApiViewer();

    if (!viewer) {
      return jsonError("Log masuk diperlukan.", 401);
    }

    if (!viewer.email) {
      return jsonError(
        "Akaun anda tidak mempunyai alamat email.",
        422,
      );
    }

    const input = checkoutSchema.parse(
      await request.json(),
    );

    const admin = createAdminSupabase();

    const idempotencyKey =
      `chip:${viewer.id}:${randomUUID()}`;

    /*
     * Create the order and reserve product stock.
     */
    const {
      data: orderData,
      error: orderError,
    } = await admin.rpc("create_chip_checkout_order", {
      p_buyer_id: viewer.id,

      p_shipping_address: {
        recipient_name: input.recipient_name,
        phone: input.phone,
        line_1: input.line_1,
        line_2: input.line_2 || null,
        city: input.city,
        state: input.state,
        postcode: input.postcode,
        country_code: "MY",
      },

      p_idempotency_key: idempotencyKey,
    });

    if (orderError) {
      return jsonError(orderError.message, 400);
    }

    const order = Array.isArray(orderData)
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
     * Return an existing active payment URL instead of
     * creating another CHIP purchase.
     */
    if (
      order.payment_checkout_url &&
      order.payment_reference
    ) {
      return NextResponse.json({
        checkout_url: order.payment_checkout_url,
        order_id: order.id,
      });
    }

    /*
     * Retrieve the order items and their organization IDs.
     */
    const {
      data: itemsData,
      error: itemsError,
    } = await admin
      .from("order_items")
      .select(`
        product_name,
        unit_price_cents,
        quantity,
        organization_id,
        product:products(
          category:categories(name)
        )
      `)
      .eq("order_id", order.id)
      .order("created_at", {
        ascending: true,
      });

    if (itemsError) {
      throw new Error(itemsError.message);
    }

    if (!itemsData?.length) {
      throw new Error(
        "Item pesanan tidak ditemui.",
      );
    }

    const items = itemsData as OrderItemRow[];

    if (
      items.some((item) => !item.organization_id)
    ) {
      throw new Error(
        "Terdapat item yang tidak mempunyai organisasi.",
      );
    }

    const organizationIds = Array.from(
      new Set(
        items
          .map((item) => item.organization_id)
          .filter(
            (id): id is string =>
              typeof id === "string" &&
              id.length > 0,
          ),
      ),
    );

    /*
     * The current database stores one CHIP purchase on one
     * main order. Therefore, one checkout can only use one
     * CHIP Brand ID.
     *
     * Reject mixed-company orders rather than sending all
     * payments to the wrong legal company.
     */
    if (organizationIds.length !== 1) {
      const {
        error: cancellationError,
      } = await admin.rpc("cancel_chip_order", {
        p_order_id: order.id,
        p_reason:
          "mixed_organization_checkout_not_supported",
        p_payment_payload: {
          organization_ids: organizationIds,
        },
      });

      if (cancellationError) {
        throw new Error(
          cancellationError.message,
        );
      }

      orderId = null;

      return jsonError(
        "Produk Baba D dan Al Bayan Global tidak boleh dibayar dalam satu transaksi. Sila checkout produk setiap syarikat secara berasingan.",
        409,
      );
    }

    const organizationId = organizationIds[0];

    /*
     * Retrieve the organization slug so the correct CHIP
     * brand can be selected.
     */
    const {
      data: organization,
      error: organizationError,
    } = await admin
      .from("organizations")
      .select("id, slug, legal_name")
      .eq("id", organizationId)
      .single();

    if (organizationError) {
      throw new Error(
        organizationError.message,
      );
    }

    if (!organization?.slug) {
      throw new Error(
        "Maklumat organisasi tidak ditemui.",
      );
    }

    const brandKey = resolveChipBrandKey(
      organization.slug,
    );

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      new URL(request.url).origin
    ).replace(/\/$/, "");

    /*
     * Create the CHIP purchase using the Brand ID belonging
     * to the organization that owns the products.
     */
    const purchase = await createChipPurchase({
      brandKey,

      orderId: order.id,
      email: viewer.email,
      fullName: input.recipient_name,
      phone: input.phone,

      address: {
        line1: input.line_1,
        line2: input.line_2,
        city: input.city,
        state: input.state,
        postcode: input.postcode,
        countryCode: "MY",
      },

      products: items.map((item) => {
        const product = Array.isArray(
          item.product,
        )
          ? item.product[0]
          : item.product;

        const category = product?.category;

        const categoryValue = Array.isArray(
          category,
        )
          ? category[0]
          : category;

        return {
          name: item.product_name,
          price: Number(
            item.unit_price_cents,
          ),
          quantity: Number(item.quantity),
          category:
            categoryValue?.name || undefined,
        };
      }),

      successUrl:
        `${siteUrl}/payment/success` +
        `?order_id=${encodeURIComponent(order.id)}`,

      failureUrl:
        `${siteUrl}/payment/failed` +
        `?order_id=${encodeURIComponent(order.id)}`,

      callbackUrl:
        `${siteUrl}/api/payments/chip/callback`,
    });

    if (!purchase.checkout_url) {
      throw new Error(
        "CHIP tidak memulangkan checkout_url.",
      );
    }

    /*
     * Save the CHIP Purchase ID and checkout URL to the
     * database.
     */
    const {
      data: attachedData,
      error: attachedError,
    } = await admin.rpc(
      "attach_chip_purchase",
      {
        p_order_id: order.id,
        p_buyer_id: viewer.id,
        p_purchase_id: purchase.id,
        p_checkout_url:
          purchase.checkout_url,
        p_is_test: purchase.is_test,

        p_payment_payload: {
          ...sanitizeChipPurchase(
            purchase,
          ),
          chip_brand_key: brandKey,
          organization_id:
            organization.id,
          organization_slug:
            organization.slug,
          organization_name:
            organization.legal_name,
        },
      },
    );

    if (attachedError) {
      throw new Error(
        attachedError.message,
      );
    }

    const attached = Array.isArray(
      attachedData,
    )
      ? attachedData[0]
      : attachedData;

    return NextResponse.json({
      checkout_url: purchase.checkout_url,
      order_id:
        attached?.id || order.id,
      chip_brand: brandKey,
      organization: {
        id: organization.id,
        slug: organization.slug,
        name: organization.legal_name,
      },
    });
  } catch (error) {
    /*
     * Release reserved stock if CHIP purchase creation or
     * database attachment fails.
     */
    if (orderId) {
      try {
        const admin =
          createAdminSupabase();

        await admin.rpc(
          "cancel_chip_order",
          {
            p_order_id: orderId,
            p_reason:
              "chip_purchase_creation_failed",
            p_payment_payload: {},
          },
        );
      } catch (cleanupError) {
        console.error(
          "Failed to release checkout reservation",
          cleanupError,
        );
      }
    }

    return handleRouteError(error);
  }
}