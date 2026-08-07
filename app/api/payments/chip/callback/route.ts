import { NextResponse } from "next/server";

import { syncChipOrder } from "@/lib/payments/finalize-chip-order";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const purchaseId = typeof body.id === "string" ? body.id : null;

    if (!purchaseId) {
      return NextResponse.json(
        { error: "Purchase ID CHIP tidak ditemui." },
        { status: 400 },
      );
    }

    // Do not trust the callback body as the source of truth. This function
    // retrieves the Purchase again from CHIP before changing stock or orders.
    await syncChipOrder(purchaseId);

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Unable to process CHIP callback", error);

    return NextResponse.json(
      { error: "Callback CHIP gagal diproses." },
      { status: 500 },
    );
  }
}
