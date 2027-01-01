// Boot must never hang silently on a spinner: every startup await is
// bounded, and a genuinely expired session is told apart from a transient
// network failure so the user sees the right message.

export const BOOT_TIMEOUT_MS = 15_000;

export class BootTimeoutError extends Error {
  constructor() {
    super("boot-timeout");
    this.name = "BootTimeoutError";
  }
}

export async function withBootTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number = BOOT_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new BootTimeoutError()), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function isSessionExpiredError(cause: unknown): boolean {
  const raw =
    typeof cause === "string"
      ? cause
      : cause && typeof cause === "object" && "message" in cause
        ? String((cause as { message: unknown }).message)
        : "";
  const message = raw.toLowerCase();
  return (
    message.includes("refresh_token") ||
    message.includes("refresh token") ||
    message.includes("invalid jwt") ||
    message.includes("session expired") ||
    message.includes("session_not_found") ||
    message.includes("user_not_found")
  );
}

export const SESSION_EXPIRED_MESSAGE =
  "انتهت جلستك. سجّل الدخول من جديد للمتابعة، وبياناتك كما هي.";
export const BOOT_FAILED_MESSAGE =
  "تعذر بدء التطبيق. تحقق من الاتصال ثم أعد المحاولة.";
export const AUTH_LINK_FAILED_MESSAGE =
  "رابط تسجيل الدخول غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا أو سجّل الدخول بكلمة المرور.";
