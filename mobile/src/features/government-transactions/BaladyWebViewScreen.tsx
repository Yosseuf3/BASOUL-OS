import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from "react-native-webview";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { YvlButton } from "../../components/yvl-primitives";
import { localizedText, type MobileLocale } from "../../i18n/language";
// Shared pure core with the web app (Metro watches the repository root).
import { BALADY_PORTAL_URL } from "../../../../features/government-transactions/balady-sync-core.mjs";
import type { BaladyAssistantRow } from "../../../../features/government-transactions/balady-assistant-core.mjs";
import {
  baladyWebViewHost,
  buildBaladyMobileExtractScript,
  isAllowedBaladyWebViewNavigation,
  isBaladyUrl,
  parseBaladyMobileMessage,
} from "../../../../features/government-transactions/balady-mobile-core.mjs";

/**
 * Balady inside the app. The owner signs in themselves — Nafath/OTP/
 * CAPTCHA stay inside Balady; the app never asks for, reads, or stores
 * Balady credentials and never bypasses them. Nothing is read from the
 * page until the owner taps «قراءة الطلبات» while on balady.gov.sa, and
 * that tap extracts request numbers + raw status text only. There is
 * no background or scheduled reading.
 */
export function BaladyWebViewScreen({
  locale = "ar",
  onBack,
  onRows,
}: {
  locale?: MobileLocale;
  onBack: () => void;
  onRows: (rows: BaladyAssistantRow[]) => void;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const webView = useRef<WebView>(null);
  const [currentUrl, setCurrentUrl] = useState(BALADY_PORTAL_URL);
  const [loading, setLoading] = useState(true);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const onBalady = isBaladyUrl(currentUrl);
  const host = baladyWebViewHost(currentUrl);

  function handleMessage(event: WebViewMessageEvent) {
    setReading(false);
    const parsed = parseBaladyMobileMessage(event.nativeEvent.data);
    if (!parsed) return; // not our message — ignore page chatter
    if ("error" in parsed) {
      setNotice(
        parsed.error === "not_balady"
          ? t("القراءة تعمل فقط داخل صفحة بلدي. أكمل تسجيل الدخول وافتح قائمة طلباتك ثم اضغط «قراءة الطلبات».", "Reading works only inside the Balady page. Finish signing in, open your requests list, then tap \u201cRead requests\u201d.")
          : t("تعذرت قراءة الصفحة. تأكد أن قائمة الطلبات ظاهرة ثم حاول مرة أخرى.", "The page could not be read. Make sure the requests list is visible, then try again."),
      );
      return;
    }
    if (!parsed.rows.length) {
      setNotice(t("لم أجد طلبات بحالات في هذه الصفحة. تأكد أنك في قائمة «طلباتي» وأن الطلبات ظاهرة، ثم اضغط «قراءة الطلبات» مرة أخرى.", "No requests with statuses were found on this page. Make sure you are in the \u201cMy requests\u201d list with requests visible, then tap \u201cRead requests\u201d again."));
      return;
    }
    onRows(parsed.rows);
  }

  function readRequests() {
    if (!onBalady || reading) return;
    setNotice(null);
    setReading(true);
    webView.current?.injectJavaScript(buildBaladyMobileExtractScript());
  }

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("رجوع إلى المعاملات", "Back to transactions")}
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backText}>{t("‹ رجوع", "Back ›")}</Text>
        </TouchableOpacity>
        <View style={styles.barText}>
          <Text style={styles.barTitle}>{t("بلدي — سجّل دخولك بنفسك", "Balady — sign in yourself")}</Text>
          <Text style={styles.host} numberOfLines={1}>{host || "…"}</Text>
        </View>
        {loading ? <ActivityIndicator color={tokens.colors.accentText} /> : null}
      </View>
      <Text style={styles.hint}>
        {t("سجّل دخولك في بلدي كما تفعل في المتصفح (نفاذ/رمز التحقق يبقيان داخل بلدي)، وافتح قائمة «طلباتي»، ثم اضغط «قراءة الطلبات». لا يُقرأ شيء قبل ضغطتك، ولا تُحفظ كلمة مرورك.", "Sign in to Balady as you do in the browser (Nafath/verification code stay inside Balady), open the \u201cMy requests\u201d list, then tap \u201cRead requests\u201d. Nothing is read before your tap, and your sign-in details are never stored.")}
      </Text>
      <WebView
        ref={webView}
        source={{ uri: BALADY_PORTAL_URL }}
        style={styles.webView}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["https://*"]}
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={(nav: WebViewNavigation) => {
          setCurrentUrl(nav.url);
          setLoading(nav.loading);
        }}
        onShouldStartLoadWithRequest={(request) =>
          isAllowedBaladyWebViewNavigation(request.url)
        }
        onMessage={handleMessage}
      />
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <View style={styles.footer}>
        <YvlButton
          onPress={readRequests}
          disabled={!onBalady}
          loading={reading}
          accessibilityLabel={t("قراءة الطلبات من صفحة بلدي الحالية", "Read requests from the current Balady page")}
          style={styles.readButton}
        >
          <Text style={styles.readText}>{t("قراءة الطلبات", "Read requests")}</Text>
        </YvlButton>
        <Text style={styles.footerHint}>
          {onBalady
            ? t("تُقرأ أرقام الطلبات وحالاتها الظاهرة في هذه الصفحة فقط، ثم تراجع «ما تغيّر» قبل أي حفظ.", "Only the request numbers and statuses visible on this page are read; you then review what changed before anything is saved.")
            : t("زر القراءة يعمل فقط عندما تكون داخل نطاق بلدي.", "The read button works only while you are inside the Balady domain.")}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.colors.background },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.lg,
    paddingTop: tokens.space.md,
    paddingBottom: tokens.space.sm,
  },
  backButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  backText: { color: tokens.colors.accentText, fontWeight: "800", fontSize: 16 },
  barText: { flex: 1 },
  barTitle: { color: tokens.colors.textPrimary, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", fontSize: 17 },
  host: { color: tokens.colors.muted, textAlign: "left", writingDirection: "ltr", fontSize: 12, marginTop: 2 },
  hint: {
    color: tokens.colors.textSecondary,
    textAlign: "auto", writingDirection: "rtl",
    lineHeight: 21,
    paddingHorizontal: tokens.space.lg,
    paddingBottom: tokens.space.sm,
  },
  webView: { flex: 1, backgroundColor: tokens.colors.surface },
  notice: {
    color: tokens.colors.warning,
    textAlign: "auto", writingDirection: "rtl",
    lineHeight: 21,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.sm,
  },
  footer: { padding: tokens.space.lg, gap: tokens.space.sm, borderTopWidth: 1, borderTopColor: tokens.colors.border },
  readButton: { minHeight: 52 },
  readText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  footerHint: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 20, fontSize: 12 },
});
