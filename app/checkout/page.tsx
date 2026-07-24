import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export default async function CheckoutPage() {
  const viewer = await requireViewer("/checkout");

  return (
    <div className="page checkout-page">
      <div className="page-heading">
        <div><h1>Checkout</h1><p>Lengkapkan maklumat penghantaran sebelum dibawa ke halaman pembayaran CHIP.</p></div>
        <Link className="button" href="/cart">Kembali ke troli</Link>
      </div>
      <CheckoutForm initialName={viewer.profile?.full_name || ""} initialPhone={viewer.profile?.phone || ""} />
    </div>
  );
}
