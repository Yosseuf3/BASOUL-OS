// Business dates in BASOUL OS are Saudi dates. Deriving "today" from UTC
// (toISOString) mislabels the first three hours of the Saudi day as
// yesterday, so every calendar-day decision and display goes through
// Asia/Riyadh explicitly. Instants (created_at, resolved_at, exports)
// stay ISO/UTC; only calendar interpretation is localized here.

export const SAUDI_TIME_ZONE = "Asia/Riyadh";

const dateKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: SAUDI_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day (YYYY-MM-DD) of an instant in Saudi Arabia. */
export function riyadhDateKey(value: Date | string | number = new Date()): string {
  const date = value instanceof Date ? value : new Date(value);
  const parts = Object.fromEntries(
    dateKeyFormat.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Today's calendar day in Saudi Arabia (YYYY-MM-DD). */
export function riyadhToday(now: Date = new Date()): string {
  return riyadhDateKey(now);
}

export function formatRiyadhDate(
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
  locale: "ar" | "en" = "ar",
): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-SA", { ...options, timeZone: SAUDI_TIME_ZONE }).format(date);
}

export function formatRiyadhTime(value: Date | string | number, locale: "ar" | "en" = "ar"): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: SAUDI_TIME_ZONE,
  }).format(date);
}
