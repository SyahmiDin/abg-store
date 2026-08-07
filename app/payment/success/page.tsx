import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";

import { requireViewer } from "@/lib/auth";
import { syncChipOrder } from "@/lib/payments/finalize-chip-order";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    order_id?: string;
  }>;
};

type PurchasedItemRow = {
  id: string;
  product_name: string;
  unit_price_cents: number | string;
  quantity: number | string;
};

export default async function PaymentSuccessPage({
  searchParams,
}: PageProps) {
  const viewer = await requireViewer(
    "/payment/success",
  );

  const { order_id: orderId } =
    await searchParams;

  const admin = createAdminSupabase();

  if (!orderId) {
    return (
      <PaymentState
        title="Pesanan tidak ditemui"
        message="Pautan pembayaran tidak mempunyai nombor pesanan."
      />
    );
  }

  let { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("buyer_id", viewer.id)
    .maybeSingle();

  if (!order) {
    return (
      <PaymentState
        title="Pesanan tidak ditemui"
        message="Pesanan ini tidak wujud atau bukan milik akaun anda."
      />
    );
  }

  /*
   * Ketika localhost, CHIP tidak dapat menghantar callback.
   * Oleh itu, halaman ini mendapatkan status semasa terus
   * daripada CHIP dan menyelesaikan pesanan jika bayaran
   * telah berjaya.
   */
  if (
    ["pending", "created", "viewed"].includes(
      order.status,
    ) &&
    order.payment_reference
  ) {
    try {
      await syncChipOrder(
        order.payment_reference,
        order.id,
      );

      const refreshed = await admin
        .from("orders")
        .select("*")
        .eq("id", order.id)
        .eq("buyer_id", viewer.id)
        .single();

      order = refreshed.data || order;
    } catch (error) {
      console.error(
        "Unable to verify CHIP payment on success page",
        error,
      );
    }
  }

  /*
   * Ambil produk sebenar yang dibeli daripada order_items.
   */
  const {
    data: purchasedItemData,
    error: purchasedItemError,
  } = await admin
    .from("order_items")
    .select(`
      id,
      product_name,
      unit_price_cents,
      quantity
    `)
    .eq("order_id", order.id)
    .order("created_at", {
      ascending: true,
    });

  if (purchasedItemError) {
    console.error(
      "Unable to retrieve purchased items",
      purchasedItemError,
    );
  }

  const purchasedItems = (
    purchasedItemData || []
  ) as PurchasedItemRow[];

  const paid = [
    "paid",
    "processing",
    "shipped",
    "completed",
  ].includes(order.status);

  return (
    <div className="payment-result-page">
      <section className="payment-result-card">
        <div
          className={`payment-result-icon ${
            paid ? "success" : "pending"
          }`}
        >
          {paid ? (
            <CheckCircle2 size={44} />
          ) : (
            <Clock3 size={44} />
          )}
        </div>

        <p className="payment-kicker">
          Pesanan{" "}
          {order.id
            .slice(0, 8)
            .toUpperCase()}
        </p>

        <h1>
          {paid
            ? "Pembayaran berjaya"
            : "Pembayaran sedang disahkan"}
        </h1>

        <p>
          {paid
            ? "Satu bayaran telah diterima untuk keseluruhan pesanan. Stok semua produk telah dikemas kini."
            : "Kami sedang mendapatkan status terkini terus daripada CHIP. Muat semula halaman ini sebentar lagi."}
        </p>

        <div className="payment-total">
          <span>Jumlah bayaran</span>

          <strong>
            {formatCurrency(
              Number(order.total_cents),
            )}
          </strong>
        </div>

        {purchasedItems.length > 0 ? (
          <div className="payment-breakdown">
            <strong>Produk dibeli</strong>

            {purchasedItems.map((item) => {
              const quantity = Number(
                item.quantity,
              );

              const unitPriceCents = Number(
                item.unit_price_cents,
              );

              const itemTotalCents =
                unitPriceCents * quantity;

              return (
                <div
                  className="payment-breakdown-row"
                  key={item.id}
                >
                  <div>
                    <strong>
                      {item.product_name}
                    </strong>

                    <small>
                      {quantity} ×{" "}
                      {formatCurrency(
                        unitPriceCents,
                      )}
                    </small>
                  </div>

                  <strong>
                    {formatCurrency(
                      itemTotalCents,
                    )}
                  </strong>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="payment-breakdown">
            <strong>Produk dibeli</strong>

            <p>
              Maklumat produk tidak ditemui.
            </p>
          </div>
        )}

        <div className="payment-actions">
          {!paid ? (
            <Link
              className="button button-primary"
              href={
                `/payment/success?order_id=` +
                encodeURIComponent(order.id)
              }
            >
              Semak semula
            </Link>
          ) : (
            <Link
              className="button button-primary"
              href="/"
            >
              Terus membeli-belah
            </Link>
          )}

          <Link
            className="button"
            href="/profile"
          >
            Buka profil
          </Link>
        </div>
      </section>
    </div>
  );
}

function PaymentState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="payment-result-page">
      <section className="payment-result-card">
        <h1>{title}</h1>

        <p>{message}</p>

        <Link
          className="button button-primary"
          href="/cart"
        >
          Kembali ke troli
        </Link>
      </section>
    </div>
  );
}