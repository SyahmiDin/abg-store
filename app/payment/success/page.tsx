import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { syncChipOrder } from "@/lib/payments/finalize-chip-order";
import type { SellerOrder } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ order_id?: string }> };

export default async function PaymentSuccessPage({ searchParams }: PageProps) {
  const viewer = await requireViewer("/payment/success");
  const { order_id: orderId } = await searchParams;
  const admin = createAdminSupabase();

  if (!orderId) return <PaymentState title="Pesanan tidak ditemui" message="Pautan pembayaran tidak mempunyai nombor pesanan." />;

  let { data: order } = await admin.from("orders").select("*").eq("id", orderId).eq("buyer_id", viewer.id).maybeSingle();
  if (!order) return <PaymentState title="Pesanan tidak ditemui" message="Pesanan ini tidak wujud atau bukan milik akaun anda." />;

  if (order.status === "pending" && order.payment_reference) {
    try {
      await syncChipOrder(order.payment_reference, order.id);
      const refreshed = await admin.from("orders").select("*").eq("id", order.id).eq("buyer_id", viewer.id).single();
      order = refreshed.data || order;
    } catch (error) {
      console.error("Unable to verify CHIP payment on success page", error);
    }
  }

  const { data: sellerOrderData } = await admin
    .from("seller_orders")
    .select("*, organization:organizations(id,legal_name,slug)")
    .eq("order_id", order.id)
    .order("created_at");
  const sellerOrders = (sellerOrderData ?? []) as unknown as SellerOrder[];

  const paid = order.status === "paid" || order.status === "processing" || order.status === "shipped" || order.status === "completed";

  return (
    <div className="payment-result-page">
      <section className="payment-result-card">
        <div className={`payment-result-icon ${paid ? "success" : "pending"}`}>
          {paid ? <CheckCircle2 size={44} /> : <Clock3 size={44} />}
        </div>
        <p className="payment-kicker">Pesanan {order.id.slice(0, 8).toUpperCase()}</p>
        <h1>{paid ? "Pembayaran berjaya" : "Pembayaran sedang disahkan"}</h1>
        <p>
          {paid
            ? "Bayaran telah diterima, stok produk telah dikemas kini dan pesanan telah dipecahkan mengikut syarikat penjual."
            : "Kami belum menerima pengesahan akhir daripada CHIP. Muat semula halaman ini sebentar lagi."}
        </p>

        <div className="payment-total"><span>Jumlah bayaran</span><strong>{formatCurrency(Number(order.total_cents))}</strong></div>

        {sellerOrders.length > 0 && (
          <div className="seller-order-list">
            <h2>Pecahan pesanan</h2>
            {sellerOrders.map((sellerOrder) => (
              <div className="seller-order-row" key={sellerOrder.id}>
                <div>
                  <strong>{sellerOrder.organization?.legal_name}</strong>
                  <span>Status: {sellerOrder.status}</span>
                </div>
                <strong>{formatCurrency(Number(sellerOrder.total_cents))}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="payment-actions">
          <Link className="button button-primary" href="/">Terus membeli-belah</Link>
          <Link className="button" href="/profile">Buka profil</Link>
        </div>
      </section>
    </div>
  );
}

function PaymentState({ title, message }: { title: string; message: string }) {
  return (
    <div className="payment-result-page">
      <section className="payment-result-card">
        <h1>{title}</h1><p>{message}</p><Link className="button button-primary" href="/cart">Kembali ke troli</Link>
      </section>
    </div>
  );
}
