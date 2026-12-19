import * as Sentry from "@sentry/react-native";
import type { ErrorEvent } from "@sentry/react-native";
import type { ComponentType } from "react";

/**
 * Crash/error monitoring, dormant unless EXPO_PUBLIC_SENTRY_DSN is set at
 * build time. Without a DSN the SDK is never initialised, the root component
 * is returned unwrapped, and nothing is sent anywhere.
 */
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const sentryEnabled = Boolean(dsn);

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

/**
 * Privacy scrubbing applied to every event before it leaves the device:
 * user identity, cookies, credential-bearing headers, request bodies and
 * query strings (which may carry tokens) are removed.
 */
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

if (dsn) {
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    sendDefaultPii: false,
    // Error monitoring only; performance tracing stays off until deliberately enabled.
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
  });
}

export function wrapWithSentry<P extends Record<string, unknown>>(
  rootComponent: ComponentType<P>,
): ComponentType<P> {
  return sentryEnabled ? Sentry.wrap(rootComponent) : rootComponent;
}
