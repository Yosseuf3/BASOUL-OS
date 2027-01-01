import { useState } from "react";
import { Linking, Share, StyleSheet, Switch, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlButton, YvlCard, YvlTextInput } from "../../components/yvl-primitives";
import { supabase } from "../../config/supabase";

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

export function AccountScreen({ email, onBack, onSignOut, signingOut, error, biometricLockEnabled = false, biometricBusy = false, biometricError = null, onToggleBiometricLock }: {
  email?: string;
  onBack: () => void;
  onSignOut: () => void;
  signingOut: boolean;
  error: string | null;
  biometricLockEnabled?: boolean;
  biometricBusy?: boolean;
  biometricError?: string | null;
  onToggleBiometricLock?: () => void;
}) {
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
      setNotice("تم تجهيز نسخة بياناتك الشخصية للمشاركة أو الحفظ. لا تتضمن بيانات أعضاء آخرين.");
    } catch {
      setTrustError("تعذر تجهيز التصدير. حاول مرة أخرى أو صدّر من إعدادات الملف الشخصي على الويب.");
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
        `تم استلام طلب حذف حسابك. يمكنك إلغاؤه بتسجيل الدخول خلال ${DELETION_GRACE_DAYS} يوماً قبل التنفيذ، من الويب أو بمراسلة الدعم.`,
      );
    } catch {
      setTrustError(
        "تعذر تسجيل طلب الحذف داخل التطبيق الآن، ولم يُحذف شيء. استخدم صفحة حذف الحساب أو راسل الدعم.",
      );
    } finally {
      setBusy(false);
    }
  }

  return <Screen>
    <View style={styles.header}>
      <Text style={styles.title}>الحساب</Text>
      <YvlButton tone="neutral" onPress={onBack} accessibilityLabel="العودة إلى مساحة العمل"><Text style={styles.text}>العودة</Text></YvlButton>
    </View>
    <YvlCard>
      <Text style={styles.text}>الجلسة الحالية</Text>
      {email ? <Text selectable style={styles.email}>{email}</Text> : null}
      <Text style={styles.body}>تبقى جلستك نشطة حتى تسجّل الخروج بنفسك.</Text>
    </YvlCard>
    {/* Explicit account-settings section, placed before the sign-out
        control so the optional biometric lock is findable, not buried
        under it. Lock logic itself is unchanged (App.tsx owns it). */}
    <YvlCard raised style={styles.biometricCard}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>إعدادات الحساب — الدخول بالخواص الحيوية</Text>
      <Text style={styles.body}>
        تبقى جلستك نشطة حتى تسجّل الخروج بنفسك. يمكنك اختيارياً قفل التطبيق بـFace ID أو البصمة عند فتحه أو عودته بعد غياب، دون أن يُفرض عليك.
      </Text>
      <View style={styles.biometricRow}>
        <Text style={styles.text}>قفل Face ID / البصمة: {biometricLockEnabled ? "مفعّل" : "موقوف"}</Text>
        <Switch
          value={biometricLockEnabled}
          onValueChange={() => onToggleBiometricLock?.()}
          disabled={biometricBusy || !onToggleBiometricLock}
          accessibilityRole="switch"
          accessibilityLabel="قفل التطبيق بـFace ID أو البصمة"
          accessibilityState={{ checked: biometricLockEnabled, disabled: biometricBusy || !onToggleBiometricLock, busy: biometricBusy }}
          trackColor={{ false: tokens.colors.border, true: tokens.colors.accent }}
          thumbColor={tokens.colors.textPrimary}
        />
      </View>
      {biometricBusy ? <Text accessibilityLiveRegion="polite" style={styles.body}>جارٍ التحقق…</Text> : null}
      {biometricError ? <Text accessibilityRole="alert" style={styles.error}>{biometricError}</Text> : null}
    </YvlCard>
    <YvlCard>
      <YvlButton tone="neutral" onPress={onSignOut} loading={signingOut} disabled={signingOut} accessibilityLabel="تسجيل الخروج"><Text style={styles.text}>تسجيل الخروج</Text></YvlButton>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </YvlCard>
    <YvlCard>
      <Text style={styles.text}>بياناتك ودعمك</Text>
      <Text style={styles.body}>
        صدّر نسخة قابلة للقراءة من بيانات حسابك الشخصية وعضوياتك فقط بصيغة JSON، دون بيانات أعضاء آخرين. وللمساعدة راسل الدعم على {SUPPORT_EMAIL} من بريد حسابك، دون كلمة مرور أو رمز دخول.
      </Text>
      <YvlButton tone="neutral" onPress={() => void exportData()} loading={busy} disabled={busy} accessibilityLabel="تصدير بياناتي">
        <Text style={styles.text}>تصدير بياناتي JSON</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("طلب دعم BASOUL OS")}`)}
        accessibilityLabel="مراسلة الدعم"
      >
        <Text style={styles.text}>مراسلة الدعم</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL("https://os.basoul.net/welcome#faq")}
        accessibilityLabel="الأسئلة الشائعة"
      >
        <Text style={styles.text}>الأسئلة الشائعة</Text>
      </YvlButton>
    </YvlCard>
    <YvlCard>
      <Text style={styles.dangerTitle}>حذف الحساب</Text>
      <Text style={styles.body}>
        سياسة الاحتفاظ والمهلة: عند تأكيد الطلب تبدأ مهلة {DELETION_GRACE_DAYS} يوماً تبقى بياناتك خلالها كما هي ويمكنك إلغاء الطلب. بعدها تُحذف بياناتك الشخصية وعضوياتك نهائياً. المؤسسات المشتركة لا تُحذف ولا تتأثر بيانات أعضائها الآخرين، والمؤسسة التي أنت عضوها الوحيد تُحذف مع حسابك. إن كنت المالك الوحيد لمؤسسة فيها أعضاء آخرون فانقل الملكية أولاً.
      </Text>
      <Text style={styles.body}>للتأكيد الصريح اكتب بريد حسابك{email ? ` (${email})` : ""}:</Text>
      <YvlTextInput
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        accessibilityLabel="تأكيد حذف الحساب بكتابة البريد الإلكتروني"
        placeholder={email ?? ""}
      />
      <YvlButton
        tone="danger"
        onPress={() => void requestDeletion()}
        loading={busy}
        disabled={busy || !confirmationValid}
        accessibilityLabel="طلب حذف حسابي نهائياً"
      >
        <Text style={styles.text}>طلب حذف حسابي نهائياً</Text>
      </YvlButton>
      <YvlButton
        tone="neutral"
        onPress={() => void Linking.openURL("https://legal.basoul.net/account-deletion/")}
        accessibilityLabel="طلب حذف الحساب دون تسجيل دخول"
      >
        <Text style={styles.text}>طلب الحذف دون تسجيل دخول</Text>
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
