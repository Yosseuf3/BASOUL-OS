import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { YvlButton } from "../../components/yvl-primitives";
// Shared pure core with the web app (Metro watches the repository root).
import {
  ARCHITECTURE_WEB_URL,
  isAllowedArchitectureNavigation,
} from "../../../../features/architecture/mobile-viewer-core.mjs";

/**
 * Full 3D architecture service on mobile (owner parity definition
 * 2027-01-02: no felt difference, no reduced copy). The saved-scene 3D
 * experience is the Pascal DOM/WebGL editor-viewer that already runs
 * authenticated at os.basoul.net/architecture; embedding that exact page
 * gives the same saved scene, same tools and touch orbit/pan/zoom.
 * A native re-implementation would be a different, lesser engine.
 *
 * Declared remaining difference: the WebView session is separate from the
 * mobile session, so sign-in happens once inside the viewer (cookies
 * persist). The mobile session token is never injected into the page, and
 * navigation is locked to os.basoul.net + Supabase auth hosts.
 */
export function Architecture3DWebViewScreen({ onBack }: { onBack: () => void }) {
  const webView = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(ARCHITECTURE_WEB_URL);
  const onArchitecture = currentUrl.startsWith(ARCHITECTURE_WEB_URL);

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="رجوع إلى المراجعة المعمارية"
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ رجوع</Text>
        </TouchableOpacity>
        <View style={styles.barText}>
          <Text style={styles.barTitle}>المشهد ثلاثي الأبعاد — نفس خدمة الويب</Text>
          <Text style={styles.host} numberOfLines={1}>{currentUrl}</Text>
        </View>
        {loading ? <ActivityIndicator color={tokens.colors.accentText} /> : null}
      </View>
      <Text style={styles.hint}>
        {onArchitecture
          ? "هذا هو عارض ومحرر 3D نفسه على الويب بمشهد منظمتك المحفوظ: اسحب للتدوير، وقرّب بإصبعين، وعدّل واحفظ كما على الويب."
          : "سجّل دخولك مرة واحدة داخل العارض (جلسته منفصلة عن جلسة التطبيق وتبقى محفوظة هنا)، وستصل مباشرة إلى مشهدك ثلاثي الأبعاد المحفوظ."}
      </Text>
      {failed ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>تعذّر تحميل عارض 3D. تحقق من الاتصال ثم حاول مرة أخرى.</Text>
          <YvlButton
            onPress={() => { setFailed(false); setLoading(true); webView.current?.reload(); }}
            accessibilityLabel="إعادة تحميل عارض 3D"
            style={styles.reloadButton}
          >
            <Text style={styles.reloadText}>إعادة التحميل</Text>
          </YvlButton>
        </View>
      ) : null}
      <WebView
        ref={webView}
        source={{ uri: ARCHITECTURE_WEB_URL }}
        style={styles.webView}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        originWhitelist={["https://*"]}
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => { setLoading(false); setFailed(true); }}
        onHttpError={() => setLoading(false)}
        onNavigationStateChange={(nav: WebViewNavigation) => {
          setCurrentUrl(nav.url);
          setLoading(nav.loading);
        }}
        onShouldStartLoadWithRequest={(request) =>
          isAllowedArchitectureNavigation(request.url)
        }
      />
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
  errorBox: { paddingHorizontal: tokens.space.lg, paddingBottom: tokens.space.sm, gap: tokens.space.sm },
  errorText: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl", lineHeight: 21 },
  reloadButton: { minHeight: 48 },
  reloadText: { color: tokens.colors.textPrimary, fontWeight: "900" },
});
