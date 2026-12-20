import { timingSafeEqual } from "node:crypto";
import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Temporary diagnostic endpoint (2026-12-20): sends exactly one controlled
// Sentry event to prove the basoul-os project receives production events.
// Protected by a server-only token; removed immediately after verification.
export async function POST(request: Request) {
  const expected = process.env.SENTRY_DIAGNOSTIC_TOKEN;
  const provided = request.headers.get("x-sentry-diagnostic-token") ?? "";
  if (!expected) return NextResponse.json({ ok: false }, { status: 404 });
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const eventId = Sentry.captureException(
    new Error("BASOUL OS Sentry diagnostic test"),
    { tags: { diagnostic: "sentry-test-2026-12-20" } },
  );
  const flushed = await Sentry.flush(5000);
  return NextResponse.json({ ok: Boolean(eventId) && flushed, sent: Boolean(eventId), flushed });
}
