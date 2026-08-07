import Link from "next/link";
import { CircleX, RefreshCcw } from "lucide-react";

import { requireViewer } from "@/lib/auth";
import { syncChipOrder } from "@/lib/payments/finalize-chip-order";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ order_id?: string }>;
};

export default async function PaymentFailedPage({
  searchParams,
}: PageProps) {
  const viewer = await requireViewer("/payment/failed");
  const { order_id: orderId } = await searchParams;
  const admin = createAdminSupabase();

  const { data: order } = orderId
    ? await admin
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .eq("buyer_id", viewer.id)
        .maybeSingle()
    : { data: null };

  let checkoutUrl: string | null = order?.payment_checkout_url || null;
  let status = order?.payment_status || "unknown";

  if (order?.payment_reference) {
    try {
      const synced = await syncChipOrder(
        order.payment_reference,
        order.id,
      );

      status = synced.purchase.status;
      checkoutUrl = synced.purchase.checkout_url || checkoutUrl;

      if (["paid", "cleared", "settled"].includes(status)) {
        return (
          <div className="payment-result-page">
            <section className="payment-result-card">
              <h1>Bayaran telah berjaya</h1>
              <p>
                CHIP mengesahkan bahawa keseluruhan pesanan ini sudah
                dibayar.
              </p>
              <Link
                className="button button-primary"
                href={`/payment/success?order_id=${encodeURIComponent(order.id)}`}
              >
                Lihat pengesahan
              </Link>
            </section>
          </div>
        );
      }
    } catch (error) {
      console.error("Unable to verify CHIP payment", error);
    }
  }

  const retryUrl =
    checkoutUrl &&
    !["cancelled", "expired", "blocked", "overdue", "error"].includes(
      status,
    )
      ? checkoutUrl
      : null;

  return (
    <div className="payment-result-page">
      <section className="payment-result-card">
        <div className="payment-result-icon failed">
          <CircleX size={44} />
        </div>
        <p className="payment-kicker">Status CHIP: {status}</p>
        <h1>Pembayaran belum berjaya</h1>
        <p>
          Tiada bayaran berjaya direkodkan untuk pesanan ini. Anda boleh
          mencuba semula selagi pautan pembayaran masih aktif.
        </p>
        <div className="payment-actions">
          {retryUrl ? (
            <a className="button button-primary" href={retryUrl}>
              <RefreshCcw size={17} /> Cuba semula
            </a>
          ) : (
            <Link className="button button-primary" href="/cart">
              Kembali ke troli
            </Link>
          )}
          <Link className="button" href="/">
            Halaman utama
          </Link>
        </div>
      </section>
    </div>
  );
}
