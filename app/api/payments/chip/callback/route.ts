import { NextResponse } from "next/server";
import { syncChipOrder } from "@/lib/payments/finalize-chip-order";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: unknown; order_id?: unknown };
    if (typeof body.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id)) {
      return NextResponse.json({ error: "Purchase id tidak sah." }, { status: 400 });
    }

    const expectedOrderId = typeof body.order_id === "string" ? body.order_id : undefined;
    const result = await syncChipOrder(body.id, expectedOrderId);

    return NextResponse.json({ received: true, status: result.purchase.status });
  } catch (error) {
    console.error("CHIP callback failed", error);
    return NextResponse.json({ error: "Callback gagal diproses." }, { status: 500 });
  }
}
