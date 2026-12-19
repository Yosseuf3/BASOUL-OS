import * as Sentry from "@sentry/nextjs";
import { scrubSentryEvent } from "./lib/sentry-scrub";

// Dormant unless a DSN is configured (server-only SENTRY_DSN wins, otherwise
// the public DSN is reused so a single variable can activate both sides).
const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    // @sentry/nextjs v11 removed sendDefaultPii; dataCollection is its
    // replacement. Everything optional is off: no user info, cookies,
    // headers, bodies, query params, or stack-frame variables.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
    // Error monitoring only; performance tracing stays off until deliberately enabled.
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
  });
}
