import * as Sentry from "@sentry/nextjs";
import { scrubSentryEvent } from "./lib/sentry-scrub";

// Dormant unless a DSN is configured: without NEXT_PUBLIC_SENTRY_DSN the SDK
// is never initialised and nothing is sent anywhere.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
