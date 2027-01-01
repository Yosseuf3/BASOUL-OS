import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from "react-native-webview";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { YvlButton } from "../../components/yvl-primitives";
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
  onBack,
  onRows,
}: {
  onBack: () => void;
  onRows: (rows: BaladyAssistantRow[]) => void;
}) {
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
          ? "القراءة تعمل فقط داخل صفحة بلدي. أكمل تسجيل الدخول وافتح قائمة طلباتك ثم اضغط «قراءة الطلبات»."
          : "تعذرت قراءة الصفحة. تأكد أن قائمة الطلبات ظاهرة ثم حاول مرة أخرى.",
      );
      return;
    }
    if (!parsed.rows.length) {
      setNotice("لم أجد طلبات بحالات في هذه الصفحة. تأكد أنك في قائمة «طلباتي» وأن الطلبات ظاهرة، ثم اضغط «قراءة الطلبات» مرة أخرى.");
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
          accessibilityLabel="رجوع إلى المعاملات"
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ رجوع</Text>
        </TouchableOpacity>
        <View style={styles.barText}>
          <Text style={styles.barTitle}>بلدي — سجّل دخولك بنفسك</Text>
          <Text style={styles.host} numberOfLines={1}>{host || "…"}</Text>
        </View>
        {loading ? <ActivityIndicator color={tokens.colors.accentText} /> : null}
      </View>
      <Text style={styles.hint}>
        سجّل دخولك في بلدي كما تفعل في المتصفح (نفاذ/رمز التحقق يبقيان داخل بلدي)، وافتح قائمة
        «طلباتي»، ثم اضغط «قراءة الطلبات». لا يُقرأ شيء قبل ضغطتك، ولا تُحفظ كلمة مرورك.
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
          accessibilityLabel="قراءة الطلبات من صفحة بلدي الحالية"
          style={styles.readButton}
        >
          <Text style={styles.readText}>قراءة الطلبات</Text>
        </YvlButton>
        <Text style={styles.footerHint}>
          {onBalady
            ? "تُقرأ أرقام الطلبات وحالاتها الظاهرة في هذه الصفحة فقط، ثم تراجع «ما تغيّر» قبل أي حفظ."
            : "زر القراءة يعمل فقط عندما تكون داخل نطاق بلدي."}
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
