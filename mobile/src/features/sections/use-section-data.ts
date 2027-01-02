import { useCallback, useEffect, useRef, useState } from "react";
import type { OrganizationContext } from "../../organizations/context";

// Loads one section for the selected organization and reloads whenever
// the organization (or account) changes, so a tenant switch never shows
// the previous tenant's rows. Stale responses are dropped.
export function useSectionData<T>(
  context: OrganizationContext,
  load: (context: OrganizationContext) => Promise<T>,
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const refresh = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loadRef.current(context);
      if (generation.current !== current) return;
      setData(result);
    } catch (cause) {
      if (generation.current !== current) return;
      setError(cause instanceof Error ? cause.message : "تعذر تحميل البيانات.");
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }, [context]);

  useEffect(() => {
    setData(null);
    void refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

export const errorMessage = (cause: unknown, fallback: string) =>
  cause instanceof Error && cause.message ? cause.message : fallback;
