import { createProviderRuntime } from "@/packages/providers";
import { API_VERSION, FROZEN_SUBSYSTEMS, PRODUCTION_RELEASE } from "@/packages/production";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const providerRuntime = createProviderRuntime(process.env);
  const selection = providerRuntime.router.current();
  const health = await Promise.all(providerRuntime.registry.list().map(({ id }) => providerRuntime.registry.get(id).health()));
  const selected = new Set([selection.primary, ...selection.fallbacks]);
  const operational = health.some((provider) => selected.has(provider.provider) && provider.healthy);
  const durableMemory = Boolean((process.env.R1_SUPABASE_URL ?? process.env.SUPABASE_URL) && (process.env.R1_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY));

  return Response.json({
    status: operational ? "ok" : "unhealthy",
    version: PRODUCTION_RELEASE,
    apiVersion: API_VERSION,
    featureFreeze: true,
    subsystems: FROZEN_SUBSYSTEMS,
    runtime: "nodejs",
    provider: selection,
    health,
    environment: {
      openai: Boolean(process.env.OPENAI_API_KEY),
      durableMemory,
    },
    components: {
      application: "healthy",
      provider: operational ? "healthy" : "unhealthy",
      memory: durableMemory ? "healthy" : "degraded",
      knowledge: "healthy",
      agency: "healthy",
      vision: "healthy",
      dashboard: "healthy",
      operations: "healthy",
      companion: "healthy",
    },
    timestamp: new Date().toISOString(),
  }, {
    status: operational ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
