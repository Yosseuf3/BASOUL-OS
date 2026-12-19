import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Privacy scrubbing applied to every Sentry event before it leaves the app.
 * Removes user identity, cookies, credential-bearing headers, request bodies
 * and query strings (which may carry tokens) from events and breadcrumbs.
 */
const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "apikey",
  "x-supabase-auth",
  "proxy-authorization",
]);

const SENSITIVE_KEY_PATTERN = /(token|password|passwd|secret|authorization|cookie|api[-_]?key|session)/i;

function stripQueryString(url: string): string {
  const queryIndex = url.indexOf("?");
  const hashIndex = url.indexOf("#");
  const cutIndex = [queryIndex, hashIndex].filter((index) => index >= 0).sort((a, b) => a - b)[0];
  return cutIndex === undefined ? url : url.slice(0, cutIndex);
}

function scrubRecord(record: Record<string, unknown> | undefined): void {
  if (!record) return;
  for (const key of Object.keys(record)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      delete record[key];
    } else if (typeof record[key] === "string" && /^https?:\/\//.test(record[key] as string)) {
      record[key] = stripQueryString(record[key] as string);
    }
  }
}

export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;

  if (event.request) {
    delete event.request.cookies;
    delete event.request.query_string;
    delete event.request.data;
    if (event.request.url) {
      event.request.url = stripQueryString(event.request.url);
    }
    if (event.request.headers) {
      for (const header of Object.keys(event.request.headers)) {
        if (SENSITIVE_HEADERS.has(header.toLowerCase())) {
          delete event.request.headers[header];
        }
      }
    }
  }

  for (const breadcrumb of event.breadcrumbs ?? []) {
    scrubRecord(breadcrumb.data as Record<string, unknown> | undefined);
  }

  scrubRecord(event.extra as Record<string, unknown> | undefined);

  return event;
}
