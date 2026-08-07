import {
  isChipPaid,
  isChipTerminalFailure,
  retrieveChipPurchase,
  sanitizeChipPurchase,
} from "@/lib/payments/chip";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function syncChipOrder(
  purchaseId: string,
  expectedOrderId?: string,
) {
  const purchase = await retrieveChipPurchase(purchaseId);
  const metadataOrderId = purchase.purchase.metadata?.order_id;
  const orderId =
    purchase.order_id ||
    (typeof metadataOrderId === "string" ? metadataOrderId : null);

  if (!orderId) {
    throw new Error("Purchase CHIP tidak mempunyai order_id.");
  }

  if (expectedOrderId && orderId !== expectedOrderId) {
    throw new Error("Order CHIP tidak sepadan.");
  }

  const admin = createAdminSupabase();
  const amount = purchase.payment?.amount ?? purchase.purchase.total;
  const currency = purchase.payment?.currency ?? purchase.purchase.currency;
  const payload = sanitizeChipPurchase(purchase);

  if (isChipPaid(purchase.status)) {
    const { data, error } = await admin.rpc("complete_chip_order", {
      p_order_id: orderId,
      p_purchase_id: purchase.id,
      p_amount_cents: amount,
      p_currency: currency,
      p_payment_method: purchase.transaction_data?.payment_method ?? null,
      p_is_test: purchase.is_test,
      p_payment_payload: {
        ...payload,
        settlement_mode: "single_parent_purchase",
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      purchase,
      order: Array.isArray(data) ? data[0] : data,
    };
  }

  if (isChipTerminalFailure(purchase.status)) {
    const { data, error } = await admin.rpc("cancel_chip_order", {
      p_order_id: orderId,
      p_reason: purchase.status,
      p_payment_payload: payload,
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      purchase,
      order: Array.isArray(data) ? data[0] : data,
    };
  }

  const { data, error } = await admin
    .from("orders")
    .update({
      payment_status: purchase.status,
      payment_payload: payload,
    })
    .eq("id", orderId)
    .eq("payment_reference", purchase.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return { purchase, order: data };
}
