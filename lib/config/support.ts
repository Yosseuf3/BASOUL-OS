// Single source for the public support channel.
//
// SUPPORT_EMAIL is the mailbox already published on the landing, the
// closed-test join flow and legal.basoul.net/account-deletion. A mailbox on
// the basoul.net domain (for example support@basoul.net) is NOT assumed to
// exist: switching to one is an owner decision, after which only this
// constant changes.
export const SUPPORT_EMAIL = "yosseuf.radwan@gmail.com";

export const PRIVACY_URL = "https://legal.basoul.net/privacy/";
export const ACCOUNT_DELETION_URL = "https://legal.basoul.net/account-deletion/";

export function supportMailto(subject: string): string {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
