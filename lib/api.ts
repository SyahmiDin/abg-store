import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonError("Data tidak sah.", 422, error.flatten());
  }

  console.error(error);
  return jsonError("Ralat pelayan berlaku.", 500);
}
