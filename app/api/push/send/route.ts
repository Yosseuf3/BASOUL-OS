import { NextRequest, NextResponse } from "next/server";
import { authenticatedDatabase } from "@/lib/auth/authorized-workspace";
import { requestedOrganization } from "@/lib/organizations/context";
import { sendExpoPush } from "@/lib/push/expo-push-sender";

function bearer(request: NextRequest) {
  const value = request.headers.get("authorization") ?? "";
  return value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}

/**
 * Send a push to the CALLER's own registered devices only.
 *
 * Scope is deliberate: tokens are read with the caller's JWT under RLS
 * (own rows only), so this route needs no service-role secret and can
 * never address another user or organization. It proves the server leg
 * end-to-end (auth -> own tokens -> Expo Push API) and is the hook
 * authenticated in-app actions use. A scheduled sweep across all users
 * (server-initiated deadline pushes while the app is closed for weeks)
 * would need a cron + service-role gate from the owner; on-device local
 * reminders already cover deadlines without it. Remote delivery itself
 * additionally needs the owner's FCM/APNs credentials in EAS — Expo
 * ticket errors are returned verbatim, never hidden.
 */
export async function POST(request: NextRequest) {
  const auth = await authenticatedDatabase(bearer(request), requestedOrganization(request.headers));
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    title?: unknown; body?: unknown; screen?: unknown;
  } | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!title || !text) {
    return NextResponse.json({ error: "push.title_body_required" }, { status: 400 });
  }
  const { data, error } = await auth.database
    .from("push_tokens")
    .select("token")
    .eq("user_id", auth.user.id);
  if (error) {
    // Most likely: push_tokens migration not applied yet (owner gate).
    return NextResponse.json(
      { error: "push.tokens_unavailable", detail: error.message },
      { status: 503 },
    );
  }
  const tokens = (data ?? []).map((row: { token: string }) => row.token);
  if (!tokens.length) {
    return NextResponse.json({ data: { attempted: 0, accepted: 0, errors: ["push.no_registered_devices"] } });
  }
  const result = await sendExpoPush(tokens, {
    title,
    body: text,
    data: { screen: body?.screen === "governmentTransactions" ? "governmentTransactions" : "notifications" },
  });
  return NextResponse.json({ data: result });
}
