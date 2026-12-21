"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/language-provider";
import {
  buildAccountExport,
  DELETION_GRACE_DAYS,
  evaluateDeletionEligibility,
  EXPORT_TABLES,
  exportToCsv,
  isDeletionConfirmationValid,
  type MembershipSummary,
} from "@/lib/account/trust";
import { ACCOUNT_DELETION_URL, PRIVACY_URL, SUPPORT_EMAIL, supportMailto } from "@/lib/config/support";
import { resolveUserIdentity } from "@/lib/auth/user-identity";
import { supabase } from "@/lib/supabase";
import "../../login/login.css";

type DeletionRequest = { requested_at: string; execute_after: string; status: string };

const sectionStyle = {
  marginTop: 28,
  paddingTop: 22,
  borderTop: "1px solid rgba(56,178,246,.14)",
  display: "grid",
  gap: 12,
  textAlign: "start" as const,
};
const bodyStyle = { margin: 0, color: "#94A3B8", lineHeight: 1.8, fontSize: 14 };
const dangerButtonStyle = {
  minHeight: 52,
  borderRadius: 12,
  border: "1px solid rgba(255,93,115,.45)",
  background: "rgba(255,93,115,.12)",
  color: "#FF8FA3",
  fontWeight: 800,
  fontSize: 15,
  cursor: "pointer",
};

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function ProfileSettingsPage() {
  const router = useRouter();
  const { locale, text } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [memberships, setMemberships] = useState<MembershipSummary[]>([]);
  const [deletionRequest, setDeletionRequest] = useState<DeletionRequest | null>(null);
  const [deletionBackendReady, setDeletionBackendReady] = useState(true);
  const [confirmation, setConfirmation] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);

  const loadTrustState = useCallback(async (currentUserId: string) => {
    const own = await supabase
      .from("organization_memberships")
      .select("organization_id,role,status")
      .eq("user_id", currentUserId);
    const ownRows = own.data ?? [];
    const organizationIds = ownRows.map((row) => row.organization_id as string);
    if (organizationIds.length) {
      const [organizations, peers] = await Promise.all([
        supabase.from("organizations").select("id,name").in("id", organizationIds),
        supabase
          .from("organization_memberships")
          .select("organization_id,role,status")
          .in("organization_id", organizationIds),
      ]);
      const names = new Map((organizations.data ?? []).map((org) => [org.id as string, org.name as string]));
      const peerRows = peers.data ?? [];
      setMemberships(
        ownRows.map((row) => {
          const organizationId = row.organization_id as string;
          const activePeers = peerRows.filter(
            (peer) => peer.organization_id === organizationId && peer.status === "active",
          );
          return {
            organizationId,
            organizationName: names.get(organizationId) ?? organizationId,
            role: row.role as string,
            status: row.status as string,
            activeMemberCount: activePeers.length,
            activeOwnerCount: activePeers.filter((peer) => peer.role === "owner").length,
          };
        }),
      );
    }
    // The deletion-request table arrives with a separately approved
    // migration. Until it exists, stay honest: no in-app request is claimed
    // and the manual legal-page path is offered instead.
    const request = await supabase
      .from("account_deletion_requests")
      .select("requested_at,execute_after,status")
      .eq("user_id", currentUserId)
      .eq("status", "pending")
      .maybeSingle();
    if (request.error) {
      setDeletionBackendReady(false);
    } else {
      setDeletionRequest((request.data as DeletionRequest | null) ?? null);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !data.session) {
        router.replace("/login");
        return;
      }
      const identity = resolveUserIdentity(data.session.user);
      setFullName(typeof data.session.user.user_metadata?.full_name === "string" ? data.session.user.user_metadata.full_name.trim() : identity.displayName);
      setEmail(identity.email);
      setUserId(data.session.user.id);
      await loadTrustState(data.session.user.id);
      setLoading(false);
    })();
  }, [router, loadTrustState]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = fullName.trim();
    if (!normalizedName || busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ data: { full_name: normalizedName } });
      if (updateError) throw updateError;
      setFullName(normalizedName);
      setMessage(text("تم حفظ اسمك بنجاح.", "Your name was saved successfully."));
    } catch {
      setError(text("تعذر حفظ بيانات الملف الشخصي. حاول مرة أخرى.", "Unable to save your profile. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function exportData(format: "json" | "csv") {
    if (!userId || busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const tables: Record<string, Array<Record<string, unknown>>> = {};
      const unavailableTables: string[] = [];
      for (const table of EXPORT_TABLES) {
        // Scoped to the signed-in user on top of organization RLS; the
        // export builder re-filters by owner before anything is downloaded.
        const result = await supabase.from(table).select("*").eq("user_id", userId);
        if (result.error) unavailableTables.push(table);
        else tables[table] = (result.data ?? []) as Array<Record<string, unknown>>;
      }
      const accountExport = buildAccountExport({
        exportedAt: new Date().toISOString(),
        account: { id: userId, email, fullName },
        memberships,
        tables,
        unavailableTables,
      });
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === "json") {
        download(`basoul-account-export-${stamp}.json`, JSON.stringify(accountExport, null, 2), "application/json");
      } else {
        download(`basoul-account-export-${stamp}.csv`, exportToCsv(accountExport), "text/csv;charset=utf-8");
      }
      setMessage(
        text(
          "تم تجهيز نسخة بياناتك الشخصية وتنزيلها. لا تتضمن بيانات أعضاء آخرين.",
          "Your personal data export was prepared and downloaded. It contains no other member's data.",
        ),
      );
    } catch {
      setError(text("تعذر تجهيز التصدير. حاول مرة أخرى أو راسل الدعم.", "Unable to prepare the export. Please try again or contact support."));
    } finally {
      setBusy(false);
    }
  }

  const eligibility = evaluateDeletionEligibility(memberships);
  const confirmationValid = isDeletionConfirmationValid(email, confirmation);

  async function requestDeletion() {
    if (!confirmationValid || !acknowledged || !eligibility.eligible || busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const { data, error: rpcError } = await supabase.rpc("request_account_deletion", {
        confirm_email: confirmation.trim(),
      });
      if (rpcError) throw rpcError;
      const row = Array.isArray(data) ? data[0] : data;
      setDeletionRequest(row as DeletionRequest);
      setConfirmation("");
      setAcknowledged(false);
      setMessage(
        text(
          `تم استلام طلب حذف حسابك. يمكنك إلغاؤه بتسجيل الدخول خلال ${DELETION_GRACE_DAYS} يوماً قبل التنفيذ.`,
          `Your account deletion request was received. You can cancel it by signing in within ${DELETION_GRACE_DAYS} days before it is executed.`,
        ),
      );
    } catch {
      setDeletionBackendReady(false);
      setError(
        text(
          "تعذر تسجيل الطلب داخل التطبيق الآن، ولم يُحذف شيء. استخدم مسار طلب الحذف اليدوي أو راسل الدعم.",
          "The in-app request could not be recorded right now and nothing was deleted. Use the manual deletion request path or contact support.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function cancelDeletion() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("cancel_account_deletion");
      if (rpcError) throw rpcError;
      setDeletionRequest(null);
      setMessage(text("تم إلغاء طلب حذف الحساب. حسابك وبياناتك كما هي.", "Your account deletion request was cancelled. Your account and data are unchanged."));
    } catch {
      setError(text("تعذر إلغاء الطلب الآن. راسل الدعم فوراً لإيقافه.", "Unable to cancel the request right now. Contact support immediately to stop it."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="basoul-password-page" dir={locale === "ar" ? "rtl" : "ltr"}><section className="basoul-password-card"><p>{text("جارٍ تحميل ملفك الشخصي…", "Loading your profile…")}</p></section></main>;

  return <main className="basoul-password-page" dir={locale === "ar" ? "rtl" : "ltr"}>
    <section className="basoul-password-card" aria-labelledby="profile-settings-title">
      <div className="basoul-password-copy">
        <span>BASOUL · PERSONAL PROFILE</span>
        <h1 id="profile-settings-title">{text("الملف الشخصي", "Personal profile")}</h1>
        <p>{text("هذه بيانات هويتك الشخصية داخل BASOUL، وهي مستقلة عن بيانات المؤسسة وعضويتك فيها.", "This is your personal BASOUL identity. It is independent from organization data and memberships.")}</p>
      </div>
      <form onSubmit={submit} className="basoul-password-form">
        <label><span>{text("الاسم الكامل", "Full name")}</span><input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required maxLength={120} /></label>
        <label><span>{text("البريد الإلكتروني", "Email")}</span><input type="email" value={email} readOnly /></label>
        <button type="submit" disabled={busy || !fullName.trim()}>{busy ? text("جارٍ الحفظ…", "Saving…") : text("حفظ الملف الشخصي", "Save profile")}</button>
        <button type="button" className="basoul-secondary-button" onClick={() => router.replace("/")}>{text("العودة إلى BASOUL", "Back to BASOUL")}</button>
      </form>

      <section style={sectionStyle} aria-labelledby="account-data-title">
        <h2 id="account-data-title" style={{ margin: 0, fontSize: 18 }}>{text("بياناتك: تصدير ودعم", "Your data: export and support")}</h2>
        <p style={bodyStyle}>
          {text(
            "صدّر نسخة قابلة للقراءة من بيانات حسابك الشخصية وعضوياتك فقط (مشاريعك ومهامك وعملاؤك ومحتواك ومعرفتك ومعاملاتك وإشعاراتك). لا تتضمن النسخة بيانات أعضاء آخرين ولا بيانات مؤسسة لا تملكها.",
            "Export a readable copy of your personal account data and memberships only (your projects, tasks, clients, content, knowledge, transactions and notifications). The export contains no other member's data and no organization data you do not own.",
          )}
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="basoul-signup-cta" style={{ flex: 1, minWidth: 140, cursor: "pointer" }} disabled={busy} onClick={() => void exportData("json")}>
            {text("تصدير JSON", "Export JSON")}
          </button>
          <button type="button" className="basoul-signup-cta" style={{ flex: 1, minWidth: 140, cursor: "pointer" }} disabled={busy} onClick={() => void exportData("csv")}>
            {text("تصدير CSV", "Export CSV")}
          </button>
        </div>
        <p style={bodyStyle}>
          {text("تحتاج مساعدة؟ راسل الدعم على ", "Need help? Email support at ")}
          <a className="basoul-password-link" href={supportMailto(text("طلب دعم BASOUL OS", "BASOUL OS support request"))}>{SUPPORT_EMAIL}</a>
          {text(" وسنرد على بريد حسابك.", " and we will reply to your account email.")}
        </p>
        <details>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>{text("أسئلة شائعة", "Frequently asked questions")}</summary>
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <p style={bodyStyle}><strong>{text("ماذا يشمل التصدير؟", "What does the export include?")}</strong><br />{text("بيانات حسابك الشخصية وعضوياتك فقط، بصيغة JSON أو CSV قابلة للقراءة.", "Your personal account data and memberships only, as readable JSON or CSV.")}</p>
            <p style={bodyStyle}><strong>{text("ماذا يحدث عند حذف حسابي؟", "What happens when I delete my account?")}</strong><br />{text(`تُحذف بياناتك الشخصية وعضوياتك بعد مهلة ${DELETION_GRACE_DAYS} يوماً يمكنك الإلغاء خلالها. المؤسسات المشتركة تبقى لأعضائها، والمؤسسة التي أنت عضوها الوحيد تُحذف مع حسابك.`, `Your personal data and memberships are deleted after a ${DELETION_GRACE_DAYS}-day grace period during which you can cancel. Shared organizations remain for their members, and an organization where you are the only member is deleted with your account.`)}</p>
            <p style={bodyStyle}><strong>{text("كيف أتواصل مع الدعم؟", "How do I reach support?")}</strong><br />{text(`راسل ${SUPPORT_EMAIL} من بريد حسابك، دون كلمات مرور أو رموز دخول.`, `Email ${SUPPORT_EMAIL} from your account email, without passwords or sign-in codes.`)}</p>
          </div>
        </details>
      </section>

      <section style={sectionStyle} aria-labelledby="account-deletion-title">
        <h2 id="account-deletion-title" style={{ margin: 0, fontSize: 18, color: "#FF8FA3" }}>{text("حذف الحساب", "Delete account")}</h2>
        {deletionRequest ? (
          <>
            <div className="basoul-password-info" role="status" style={{ marginTop: 0 }}>
              {text(
                `طلب حذف حسابك قيد الانتظار منذ ${new Date(deletionRequest.requested_at).toLocaleDateString(locale === "ar" ? "ar" : "en")}، ويُنفَّذ بعد ${new Date(deletionRequest.execute_after).toLocaleDateString(locale === "ar" ? "ar" : "en")} ما لم تلغِه.`,
                `Your account deletion request has been pending since ${new Date(deletionRequest.requested_at).toLocaleDateString("en")}, and will be executed after ${new Date(deletionRequest.execute_after).toLocaleDateString("en")} unless you cancel it.`,
              )}
            </div>
            <button type="button" className="basoul-signup-cta" style={{ cursor: "pointer" }} disabled={busy} onClick={() => void cancelDeletion()}>
              {text("إلغاء طلب الحذف والاحتفاظ بحسابي", "Cancel deletion and keep my account")}
            </button>
          </>
        ) : (
          <>
            <p style={bodyStyle}>
              {text(
                `سياسة الاحتفاظ والمهلة: عند تأكيد الطلب تبدأ مهلة ${DELETION_GRACE_DAYS} يوماً تبقى بياناتك خلالها كما هي ويمكنك إلغاء الطلب بتسجيل الدخول. بعد انتهاء المهلة تُحذف بياناتك الشخصية وعضوياتك نهائياً ولا يمكن استرجاعها. المؤسسات المشتركة لا تُحذف ولا تتأثر بيانات أعضائها الآخرين؛ يُزال وصولك وبياناتك الشخصية فقط. المؤسسة التي أنت عضوها الوحيد تُحذف مع حسابك. قد تبقى نسخ احتياطية لفترة محدودة ضمن دورة النسخ المعتادة ثم تُمحى، ولا نعد بمحو فوري منها.`,
                `Retention and grace policy: confirming starts a ${DELETION_GRACE_DAYS}-day grace period during which your data stays unchanged and you can cancel by signing in. After the grace period your personal data and memberships are permanently deleted and cannot be recovered. Shared organizations are not deleted and other members' data is unaffected; only your access and personal data are removed. An organization where you are the only member is deleted with your account. Backups may retain copies for a limited period within the normal backup cycle before they are erased; immediate erasure from backups is not promised.`,
              )}
            </p>
            {eligibility.blockingOrganizations.length ? (
              <div className="basoul-password-error" role="alert" style={{ marginTop: 0 }}>
                {text(
                  `لا يمكن حذف حسابك الآن: أنت المالك الوحيد في ${eligibility.blockingOrganizations.map((org) => org.organizationName).join("، ")} وفيها أعضاء آخرون. انقل الملكية إلى عضو آخر أولاً حتى لا تُترك المؤسسة بلا مالك.`,
                  `Your account cannot be deleted yet: you are the only owner of ${eligibility.blockingOrganizations.map((org) => org.organizationName).join(", ")}, which has other members. Transfer ownership to another member first so the organization is not left ownerless.`,
                )}
              </div>
            ) : null}
            {eligibility.soleMemberOrganizations.length ? (
              <p style={bodyStyle}>
                {text(
                  `تنبيه: المؤسسات التالية أنت عضوها الوحيد وستُحذف مع حسابك: ${eligibility.soleMemberOrganizations.map((org) => org.organizationName).join("، ")}.`,
                  `Note: you are the only member of the following organizations, which will be deleted with your account: ${eligibility.soleMemberOrganizations.map((org) => org.organizationName).join(", ")}.`,
                )}
              </p>
            ) : null}
            {deletionBackendReady ? (
              <form
                className="basoul-password-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void requestDeletion();
                }}
              >
                <label>
                  <span>{text(`للتأكيد الصريح اكتب بريد حسابك (${email})`, `To explicitly confirm, type your account email (${email})`)}</span>
                  <input type="email" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" />
                </label>
                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, color: "#CBD5E1", lineHeight: 1.7 }}>
                  <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} style={{ marginTop: 4 }} />
                  <span>{text(`أفهم أن الحذف نهائي بعد مهلة ${DELETION_GRACE_DAYS} يوماً، وأني صدّرت بياناتي إن احتجتها.`, `I understand deletion is permanent after the ${DELETION_GRACE_DAYS}-day grace period, and that I have exported my data if I need it.`)}</span>
                </label>
                <button
                  type="submit"
                  style={{ ...dangerButtonStyle, opacity: confirmationValid && acknowledged && eligibility.eligible && !busy ? 1 : 0.5 }}
                  disabled={!confirmationValid || !acknowledged || !eligibility.eligible || busy}
                >
                  {text("طلب حذف حسابي نهائياً", "Request permanent account deletion")}
                </button>
              </form>
            ) : (
              <div className="basoul-password-info" role="status" style={{ marginTop: 0 }}>
                {text(
                  "الحذف داخل التطبيق غير مفعّل بعد على هذا الخادم. يمكنك الآن تقديم طلب الحذف اليدوي وسنتحقق من ملكية بريدك وننفذه، دون أن يُحذف شيء تلقائياً قبل التحقق.",
                  "In-app deletion is not enabled on this server yet. You can submit the manual deletion request now; we verify your email ownership before acting, and nothing is deleted automatically before verification.",
                )}
              </div>
            )}
            <p style={bodyStyle}>
              <a className="basoul-password-link" href={ACCOUNT_DELETION_URL}>{text("طلب حذف الحساب دون تسجيل دخول", "Request account deletion without signing in")}</a>
              {" · "}
              <a className="basoul-password-link" href={PRIVACY_URL}>{text("سياسة الخصوصية والاحتفاظ", "Privacy and retention policy")}</a>
            </p>
          </>
        )}
      </section>

      {message ? <div className="basoul-password-success" role="status">{message}</div> : null}
      {error ? <div className="basoul-password-error" role="alert">{error}</div> : null}
    </section>
  </main>;
}
