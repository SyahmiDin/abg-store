import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { handleRouteError, jsonError } from "@/lib/api";
import { getApiViewer } from "@/lib/auth";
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
  product:
    | { category: { name: string } | { name: string }[] | null }
    | { category: { name: string } | { name: string }[] | null }[]
    | null;
};

type SellerOrderPaymentRow = {
  id: string;
  status: string;
  payment_reference: string | null;
  payment_is_test: boolean | null;
};

function getCheckoutChipBrand(): ChipBrandKey {
  const value = (process.env.CHIP_CHECKOUT_BRAND || "abg")
    .trim()
    .toLowerCase();

  if (value !== "abg" && value !== "babad") {
    throw new Error(
      'CHIP_CHECKOUT_BRAND mesti ditetapkan kepada "abg" atau "babad".',
    );
  }

  return value;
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

    const input = checkoutSchema.parse(await request.json());
    const admin = createAdminSupabase();
    const idempotencyKey = `chip:${viewer.id}:${randomUUID()}`;

    const { data: orderData, error: orderError } = await admin.rpc(
      "create_chip_checkout_order",
      {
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
      },
    );

    if (orderError) {
      return jsonError(orderError.message, 400);
    }

    const order = Array.isArray(orderData) ? orderData[0] : orderData;

    if (!order?.id) {
      return jsonError("Pesanan gagal diwujudkan.", 500);
    }

    orderId = order.id;

    if (order.payment_checkout_url && order.payment_reference) {
      return NextResponse.json({
        checkout_url: order.payment_checkout_url,
        order_id: order.id,
      });
    }

    // Refuse to silently reuse an order created by the old split-payment flow.
    // This prevents charging the buyer twice if an earlier seller-level CHIP
    // Purchase exists but was never synchronized into the database.
    const { data: sellerPaymentRows, error: sellerPaymentError } = await admin
      .from("seller_orders")
      .select("id, status, payment_reference, payment_is_test")
      .eq("order_id", order.id);

    if (sellerPaymentError) {
      throw new Error(sellerPaymentError.message);
    }

    const legacyPayments = (sellerPaymentRows as SellerOrderPaymentRow[] | null)
      ?.filter((row) => Boolean(row.payment_reference));

    if (legacyPayments?.length) {
      return jsonError(
        "Pesanan ini masih menggunakan aliran pembayaran lama. Batalkan pesanan ujian tersebut dahulu, kemudian cuba checkout semula.",
        409,
        {
          code: "LEGACY_SPLIT_PAYMENT_ORDER",
          order_id: order.id,
        },
      );
    }

    const { data: items, error: itemsError } = await admin
      .from("order_items")
      .select(
        "product_name, unit_price_cents, quantity, product:products(category:categories(name))",
      )
      .eq("order_id", order.id)
      .order("created_at", { ascending: true });

    if (itemsError || !items?.length) {
      throw new Error(
        itemsError?.message || "Item pesanan tidak ditemui.",
      );
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    ).replace(/\/$/, "");

    const checkoutBrand = getCheckoutChipBrand();

    // One CHIP Purchase contains every item in the parent order. seller_orders
    // remain internal fulfillment/accounting records only.
    const purchase = await createChipPurchase({
      brandKey: checkoutBrand,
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
      products: (items as OrderItemRow[]).map((item) => {
        const product = Array.isArray(item.product)
          ? item.product[0]
          : item.product;
        const category = product?.category;
        const categoryValue = Array.isArray(category)
          ? category[0]
          : category;

        return {
          name: item.product_name,
          price: Number(item.unit_price_cents),
          quantity: Number(item.quantity),
          category: categoryValue?.name || undefined,
        };
      }),
      successUrl: `${siteUrl}/payment/success?order_id=${encodeURIComponent(order.id)}`,
      failureUrl: `${siteUrl}/payment/failed?order_id=${encodeURIComponent(order.id)}`,
      callbackUrl: `${siteUrl}/api/payments/chip/callback`,
    });

    if (!purchase.checkout_url) {
      throw new Error("CHIP tidak memulangkan checkout_url.");
    }

    const { data: attachedData, error: attachedError } = await admin.rpc(
      "attach_chip_purchase",
      {
        p_order_id: order.id,
        p_buyer_id: viewer.id,
        p_purchase_id: purchase.id,
        p_checkout_url: purchase.checkout_url,
        p_is_test: purchase.is_test,
        p_payment_payload: {
          ...sanitizeChipPurchase(purchase),
          settlement_mode: "single_parent_purchase",
          checkout_brand: checkoutBrand,
        },
      },
    );

    if (attachedError) {
      throw new Error(attachedError.message);
    }

    const attached = Array.isArray(attachedData)
      ? attachedData[0]
      : attachedData;

    return NextResponse.json({
      checkout_url: purchase.checkout_url,
      order_id: attached?.id || order.id,
    });
  } catch (error) {
    if (orderId) {
      try {
        const admin = createAdminSupabase();

        await admin.rpc("cancel_chip_order", {
          p_order_id: orderId,
          p_reason: "chip_purchase_creation_failed",
          p_payment_payload: {},
        });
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
