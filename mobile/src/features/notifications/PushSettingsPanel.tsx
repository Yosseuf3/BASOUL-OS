import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { OrganizationContext } from "../../organizations/context";
import { listMobileGovernmentTransactions } from "../../services/governmentTransactions";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPushStatus,
  sendLocalTestNotification,
  type PushStatus,
} from "../../services/pushNotifications";

/**
 * Deadline notifications panel. Enabling is an explicit tap (the OS
 * permission prompt never fires on its own), schedules this organization's
 * transaction deadlines on-device, and registers the Expo push token.
 * The remaining remote-delivery gate (FCM/APNs credentials in EAS) is
 * stated in the UI, not hidden — local reminders work without it.
 */
export function PushSettingsPanel({ context }: { context: OrganizationContext }) {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getPushStatus().then((next) => { if (active) setStatus(next); });
    return () => { active = false; };
  }, [context.organizationId]);

  async function enable() {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const transactions = await listMobileGovernmentTransactions(context).catch(() => []);
      const next = await enablePushNotifications(context, transactions);
      setStatus(next);
      setNotice(
        next.permission !== "granted"
          ? "لم يُمنح إذن الإشعارات. فعّله من إعدادات النظام ثم حاول مرة أخرى."
          : `مفعّلة: ${next.scheduledReminders} تذكير مهلة مجدول على هذا الجهاز`
            + (next.tokenRegistered ? "، وسُجّل توكن الدفع." : ". تعذّر تسجيل توكن الدفع على هذا البناء؛ التذكيرات المحلية تعمل."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (busy) return;
    setBusy(true);
    try {
      await disablePushNotifications();
      setStatus(await getPushStatus());
      setNotice("أُوقفت تذكيرات المهل على هذا الجهاز.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    const sent = await sendLocalTestNotification();
    setNotice(sent ? "سيصلك إشعار تجريبي خلال ثوانٍ." : "فعّل الإشعارات أولاً.");
  }

  const enabled = Boolean(status?.enabled && status.permission === "granted");
  return (
    <View style={styles.panel}>
      <Text style={styles.title}>إشعارات مهل المعاملات</Text>
      <Text style={styles.body}>
        تذكير على جهازك قبل مهلة كل معاملة حكومية بـ48 ساعة و24 ساعة وساعتين — نفس مهل
        الويب، دون أن تفتح التطبيق. الضغط على التذكير يفتح المعاملات الحكومية.
      </Text>
      <Text style={styles.body}>
        {status === null
          ? "جارٍ التحقق من حالة الإشعارات…"
          : enabled
            ? `مفعّلة · ${status.scheduledReminders} تذكير مجدول${status.tokenRegistered ? " · توكن الدفع مسجّل" : ""}`
            : status.permission === "denied"
              ? "الإذن مرفوض من إعدادات النظام."
              : "غير مفعّلة على هذا الجهاز."}
      </Text>
      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={enabled ? "إيقاف إشعارات مهل المعاملات" : "تفعيل إشعارات مهل المعاملات"}
          disabled={busy}
          onPress={() => void (enabled ? disable() : enable())}
          style={[styles.primary, busy && styles.disabled]}
        >
          {busy ? <ActivityIndicator color={tokens.colors.text} /> : (
            <Text style={styles.primaryText}>{enabled ? "إيقاف التذكيرات" : "تفعيل التذكيرات"}</Text>
          )}
        </TouchableOpacity>
        {enabled ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="إرسال إشعار تجريبي محلي"
            disabled={busy}
            onPress={() => void test()}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>إشعار تجريبي</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Text style={styles.limit}>
        حدّ معلن: التذكيرات المحلية تعمل فوراً في البناء التالي. الإشعار عن بُعد من الخادم
        يحتاج اعتماد منصّة بيد المالك (FCM لأندرويد / APNs لآيفون) قبل أن يصل.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.primary, borderWidth: 1, borderRadius: tokens.radius.md, padding: tokens.space.lg, marginBottom: tokens.space.lg },
  title: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  body: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 22, marginTop: tokens.space.sm },
  actions: { flexDirection: "row", gap: tokens.space.sm, marginTop: tokens.space.md },
  primary: { minHeight: 48, justifyContent: "center", borderRadius: tokens.radius.md, backgroundColor: tokens.colors.primary, paddingHorizontal: tokens.space.lg },
  primaryText: { color: tokens.colors.text, fontWeight: "900" },
  secondary: { minHeight: 48, justifyContent: "center", borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, paddingHorizontal: tokens.space.lg },
  secondaryText: { color: tokens.colors.accentText, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  notice: { color: tokens.colors.success, textAlign: "auto", writingDirection: "rtl", lineHeight: 21, marginTop: tokens.space.sm },
  limit: { color: tokens.colors.warning, textAlign: "auto", writingDirection: "rtl", lineHeight: 20, fontSize: 12, marginTop: tokens.space.md },
});
