import { useState } from "react";
import { Linking, Share, StyleSheet, Switch, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlButton, YvlCard, YvlTextInput } from "../../components/yvl-primitives";
import { supabase } from "../../config/supabase";
import { localizedErrorMessage, localizedText, type MobileLocale } from "../../i18n/language";
import type { LegalDocumentKind } from "./LegalScreen";

// Keep in sync with lib/config/support.ts and lib/account/trust.ts on web.
// A mailbox on the basoul.net domain is not assumed to exist yet.
const SUPPORT_EMAIL = "yosseuf.radwan@gmail.com";
const DELETION_GRACE_DAYS = 30;
const EXPORT_TABLES = [
  "projects",
  "tasks",
  "clients",
  "content_items",
  "knowledge_items",
  "finance_transactions",
  "activity_events",
  "notifications",
] as const;

export function AccountScreen({ email, locale = "ar", onBack, onSignOut, signingOut, error, biometricLockEnabled = false, biometricBusy = false, biometricError = null, onToggleBiometricLock, onOpenLegal }: {
  email?: string;
  locale?: MobileLocale;
  onBack: () => void;
  onOpenLegal?: (kind: LegalDocumentKind) => void;
  onSignOut: () => void;
  signingOut: boolean;
  error: string | null;
  biometricLockEnabled?: boolean;
  biometricBusy?: boolean;
  biometricError?: string | null;
  onToggleBiometricLock?: () => void;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [trustError, setTrustError] = useState<string | null>(null);
  const confirmationValid = Boolean(email) &&
    confirmation.trim().toLowerCase() === (email ?? "").trim().toLowerCase();

  async function exportData() {
    if (!supabase || busy) return;
    setBusy(true);
    setNotice(null);
    setTrustError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) throw new Error("no-session");
      const tables: Record<string, unknown[]> = {};
      const unavailableTables: string[] = [];
      for (const table of EXPORT_TABLES) {
        // Scoped to the signed-in user on top of organization RLS, then
        // re-filtered by owner so no other member's rows can be shared.
        const result = await supabase.from(table).select("*").eq("user_id", user.id);
        if (result.error) unavailableTables.push(table);
        else {
          tables[table] = (result.data ?? []).filter(
            (row) => (row as { user_id?: string }).user_id === user.id,
          );
        }
      }
      const memberships = await supabase
        .from("organization_memberships")
        .select("organization_id,role,status")
        .eq("user_id", user.id);
      const payload = {
        exportedAt: new Date().toISOString(),
        account: { id: user.id, email: user.email ?? email ?? "" },
        memberships: memberships.data ?? [],
        data: tables,
        unavailableTables,
      };
      await Share.share({
        title: "BASOUL account export",
        message: JSON.stringify(payload, null, 2),
      });
      setNotice(t("تم تجهيز نسخة بياناتك الشخصية للمشاركة أو الحفظ. لا تتضمن بيانات أعضاء آخرين.", "Your personal data copy is ready to share or save. It contains no other member's data."));
    } catch {
      setTrustError(t("تعذر تجهيز التصدير. حاول مرة أخرى أو صدّر من إعدادات الملف الشخصي على الويب.", "Export could not be prepared. Try again, or export from profile settings on the web."));
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    if (!supabase || !confirmationValid || busy) return;
    setBusy(true);
    setNotice(null);
    setTrustError(null);
    try {
      const { error: rpcError } = await supabase.rpc("request_account_deletion", {
        confirm_email: confirmation.trim(),
      });
      if (rpcError) throw rpcError;
      setConfirmation("");
      setNotice(
        t(`تم استلام طلب حذف حسابك. يمكنك إلغاؤه بتسجيل الدخول خلال ${DELETION_GRACE_DAYS} يوماً قبل التنفيذ، من الويب أو بمراسلة الدعم.`,
          `Your account-deletion request was received. You can cancel it by signing in within ${DELETION_GRACE_DAYS} days before it takes effect, on the web or by contacting support.`),
      );
    } catch {
      setTrustError(
        t("تعذر تسجيل طلب الحذف داخل التطبيق الآن، ولم يُحذف شيء. استخدم صفحة حذف الحساب أو راسل الدعم.",
          "The deletion request could not be recorded in the app right now, and nothing was deleted. Use the account-deletion page or contact support."),
      );
    } finally {
      setBusy(false);
    }
  }

  return <Screen>
    <View style={styles.header}>
      <Text style={styles.title}>{t("الحساب", "Account")}</Text>
      <YvlButton tone="neutral" onPress={onBack} accessibilityLabel={t("العودة إلى مساحة العمل", "Back to workspace")}><Text style={styles.text}>{t("العودة", "Back")}</Text></YvlButton>
    </View>
    <YvlCard>
      <Text style={styles.text}>{t("الجلسة الحالية", "Current session")}</Text>
      {email ? <Text selectable style={styles.email}>{email}</Text> : null}
      <Text style={styles.body}>{t("تبقى جلستك نشطة حتى تسجّل الخروج بنفسك.", "Your session stays active until you sign out yourself.")}</Text>
    </YvlCard>
    {/* Explicit account-settings section, placed before the sign-out
        control so the optional biometric lock is findable, not buried
        under it. Lock logic itself is unchanged (App.tsx owns it). */}
    <YvlCard raised style={styles.biometricCard}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{t("إعدادات الحساب — الدخول بالخواص الحيوية", "Account settings — biometric sign-in")}</Text>
      <Text style={styles.body}>
        {t("تبقى جلستك نشطة حتى تسجّل الخروج بنفسك. يمكنك اختيارياً قفل التطبيق بـFace ID أو البصمة عند فتحه أو عودته بعد غياب، دون أن يُفرض عليك.", "Your session stays active until you sign out yourself. You can optionally lock the app with Face ID or fingerprint when it opens or returns after an absence; it is never forced on you.")}
      </Text>
      <View style={styles.biometricRow}>
        <Text style={styles.text}>{t("قفل Face ID / البصمة:", "Face ID / fingerprint lock:")} {biometricLockEnabled ? t("مفعّل", "On") : t("موقوف", "Off")}</Text>
        <Switch
          value={biometricLockEnabled}
          onValueChange={() => onToggleBiometricLock?.()}
          disabled={biometricBusy || !onToggleBiometricLock}
          accessibilityRole="switch"
          accessibilityLabel={t("قفل التطبيق بـFace ID أو البصمة", "Lock the app with Face ID or fingerprint")}
          accessibilityState={{ checked: biometricLockEnabled, disabled: biometricBusy || !onToggleBiometricLock, busy: biometricBusy }}
          trackColor={{ false: tokens.colors.border, true: tokens.colors.accent }}
          thumbColor={tokens.colors.textPrimary}
        />
      </View>
      {biometricBusy ? <Text accessibilityLiveRegion="polite" style={styles.body}>{t("جارٍ التحقق…", "Verifying…")}</Text> : null}
      {biometricError ? <Text accessibilityRole="alert" style={styles.error}>{localizedErrorMessage(biometricError, locale)}</Text> : null}
    </YvlCard>
    <YvlCard>
      <YvlButton tone="neutral" onPress={onSignOut} loading={signingOut} disabled={signingOut} accessibilityLabel={t("تسجيل الخروج", "Sign out")}><Text style={styles.text}>{t("تسجيل الخروج", "Sign out")}</Text></YvlButton>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{localizedErrorMessage(error, locale)}</Text> : null}
    </YvlCard>
    <YvlCard>
      <Text style={styles.text}>{t("بياناتك ودعمك", "Your data and support")}</Text>
      <Text style={styles.body}>
        {t("صدّر نسخة قابلة للقراءة من بيانات حسابك الشخصية وعضوياتك فقط بصيغة JSON، دون بيانات أعضاء آخرين. وللمساعدة راسل الدعم على", "Export a readable JSON copy of only your personal account data and memberships, with no other member's data. For help, contact support at")} {SUPPORT_EMAIL} {t("من بريد حسابك، دون كلمة مرور أو رمز دخول.", "from your account email, without a password or sign-in code.")}
      </Text>
      <YvlButton tone="neutral" onPress={() => void exportData()} loading={busy} disabled={busy} accessibilityLabel={t("تصدير بياناتي", "Export my data")}>
        <Text style={styles.text}>{t("تصدير بياناتي JSON", "Export my data (JSON)")}</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t("طلب دعم BASOUL OS", "BASOUL OS support request"))}`)}
        accessibilityLabel={t("مراسلة الدعم", "Contact support")}
      >
        <Text style={styles.text}>{t("مراسلة الدعم", "Contact support")}</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL("https://os.basoul.net/welcome#faq")}
        accessibilityLabel={t("الأسئلة الشائعة", "Frequently asked questions")}
      >
        <Text style={styles.text}>{t("الأسئلة الشائعة", "Frequently asked questions")}</Text>
      </YvlButton>
    </YvlCard>
    <YvlCard>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{t("الخصوصية والشروط", "Privacy and terms")}</Text>
      <Text style={styles.body}>
        {t("سياسة الخصوصية وشروط الاستخدام المعتمدة نفسها المنشورة على الويب، تُعرض داخل التطبيق دون مغادرته.", "The same approved privacy policy and terms of use published on the web, shown inside the app without leaving it.")}
      </Text>
      <YvlButton
        tone="neutral"
        onPress={() => onOpenLegal ? onOpenLegal("privacy") : void Linking.openURL("https://os.basoul.net/privacy")}
        accessibilityLabel={t("سياسة الخصوصية", "Privacy policy")}
      >
        <Text style={styles.text}>{t("سياسة الخصوصية", "Privacy policy")}</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => onOpenLegal ? onOpenLegal("terms") : void Linking.openURL("https://os.basoul.net/terms")}
        accessibilityLabel={t("شروط الاستخدام", "Terms of use")}
      >
        <Text style={styles.text}>{t("شروط الاستخدام", "Terms of use")}</Text>
      </YvlButton>
    </YvlCard>
    <YvlCard>
      <Text style={styles.dangerTitle}>{t("حذف الحساب", "Delete account")}</Text>
      <Text style={styles.body}>
        {t(`سياسة الاحتفاظ والمهلة: عند تأكيد الطلب تبدأ مهلة ${DELETION_GRACE_DAYS} يوماً تبقى بياناتك خلالها كما هي ويمكنك إلغاء الطلب. بعدها تُحذف بياناتك الشخصية وعضوياتك نهائياً. المؤسسات المشتركة لا تُحذف ولا تتأثر بيانات أعضائها الآخرين، والمؤسسة التي أنت عضوها الوحيد تُحذف مع حسابك. إن كنت المالك الوحيد لمؤسسة فيها أعضاء آخرون فانقل الملكية أولاً.`,
          `Retention and grace policy: once the request is confirmed, a ${DELETION_GRACE_DAYS}-day grace period starts during which your data stays as it is and you can cancel. After that, your personal data and memberships are permanently deleted. Shared organizations are not deleted and other members' data is unaffected; an organization where you are the only member is deleted with your account. If you are the sole owner of an organization with other members, transfer ownership first.`)}
      </Text>
      <Text style={styles.body}>{t("للتأكيد الصريح اكتب بريد حسابك", "For explicit confirmation, type your account email")}{email ? ` (${email})` : ""}:</Text>
      <YvlTextInput
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        accessibilityLabel={t("تأكيد حذف الحساب بكتابة البريد الإلكتروني", "Confirm account deletion by typing your email")}
        placeholder={email ?? ""}
      />
      <YvlButton
        tone="danger"
        onPress={() => void requestDeletion()}
        loading={busy}
        disabled={busy || !confirmationValid}
        accessibilityLabel={t("طلب حذف حسابي نهائياً", "Request permanent deletion of my account")}>
        <Text style={styles.text}>{t("طلب حذف حسابي نهائياً", "Request permanent deletion of my account")}</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL("https://legal.basoul.net/account-deletion/")}
        accessibilityLabel={t("طلب حذف الحساب دون تسجيل دخول", "Request deletion without signing in")}>
        <Text style={styles.text}>{t("طلب الحذف دون تسجيل دخول", "Request deletion without signing in")}</Text>
      </YvlButton>
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
      {trustError ? <Text accessibilityRole="alert" style={styles.error}>{trustError}</Text> : null}
    </YvlCard>
  </Screen>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: tokens.space.lg },
  title: { color: tokens.colors.textPrimary, fontSize: 24, fontWeight: "700" },
  text: { color: tokens.colors.textPrimary, fontWeight: "700", textAlign: "auto", writingDirection: "rtl" },
  body: { color: tokens.colors.textSecondary, textAlign: "auto", writingDirection: "rtl", lineHeight: 24, marginBottom: tokens.space.md },
  sectionTitle: { color: tokens.colors.textPrimary, fontSize: 17, fontWeight: "800", textAlign: "auto", writingDirection: "rtl", marginBottom: tokens.space.sm },
  biometricCard: { borderColor: tokens.colors.accent, borderWidth: 1 },
  biometricRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 48, gap: tokens.space.md },
  dangerTitle: { color: tokens.colors.danger, fontWeight: "700", textAlign: "auto", writingDirection: "rtl", marginBottom: tokens.space.md },
  notice: { color: tokens.colors.textSecondary, textAlign: "auto", writingDirection: "rtl", lineHeight: 24, marginTop: tokens.space.md },
  email: { color: tokens.colors.textSecondary, textAlign: "left", writingDirection: "ltr", marginBottom: tokens.space.md },
  error: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl" },
});
