import { useState } from "react";
import { ActivityIndicator, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { localizedText, type MobileLocale } from "../../i18n/language";

// Privacy / terms inside the app, from account settings (owner parity
// mandate 2027-01-02). The document shown is the exact approved web text
// (os.basoul.net/privacy and /terms, owner-approved 2027-01-02, Arabic and
// English on the same page; terms section 5 names provider categories
// only) rendered in an in-app WebView, so mobile and web can never drift
// into two versions. The store policy remains at legal.basoul.net/privacy
// and is linked from the privacy document itself and below.
export type LegalDocumentKind = "privacy" | "terms";

const LEGAL_URLS: Record<LegalDocumentKind, string> = {
  privacy: "https://os.basoul.net/privacy",
  terms: "https://os.basoul.net/terms",
};
const STORE_PRIVACY_URL = "https://legal.basoul.net/privacy/";

export function LegalScreen({ kind, locale = "ar", onBack }: {
  kind: LegalDocumentKind;
  locale?: MobileLocale;
  onBack: () => void;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const url = LEGAL_URLS[kind];
  const title = kind === "privacy"
    ? t("سياسة الخصوصية", "Privacy policy")
    : t("شروط الاستخدام", "Terms of use");

  function allowNavigation(request: WebViewNavigation): boolean {
    if (request.url.startsWith("mailto:")) {
      void Linking.openURL(request.url);
      return false;
    }
    // Keep the reader inside the approved legal surfaces; any other link
    // opens in the system browser instead of trapping the user here.
    if (request.url.startsWith("https://os.basoul.net/")
      || request.url.startsWith("https://legal.basoul.net/")) return true;
    if (request.url.startsWith("https://") || request.url.startsWith("http://")) {
      void Linking.openURL(request.url);
      return false;
    }
    return false;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>
            {t("النص المعتمد نفسه المنشور على الويب — آخر تحديث 2 يناير 2027.",
              "The same approved text published on the web — last updated January 2, 2027.")}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("العودة إلى الحساب", "Back to account")}
          onPress={onBack}
          style={styles.back}
        >
          <Text style={styles.backText}>{t("العودة", "Back")}</Text>
        </TouchableOpacity>
      </View>
      {failed ? (
        <View style={styles.errorCard}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {t("تعذر تحميل المستند داخل التطبيق. تحقق من الاتصال ثم أعد المحاولة، أو افتحه في المتصفح.",
              "The document could not load inside the app. Check the connection and retry, or open it in the browser.")}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t("إعادة المحاولة", "Retry")}
            onPress={() => { setFailed(false); setLoading(true); setReloadKey((value) => value + 1); }}
            style={styles.action}
          >
            <Text style={styles.actionText}>{t("إعادة المحاولة", "Retry")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t("فتح في المتصفح", "Open in browser")}
            onPress={() => void Linking.openURL(url)}
            style={styles.action}
          >
            <Text style={styles.actionText}>{t("فتح في المتصفح", "Open in browser")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.webWrap}>
          <WebView
            key={reloadKey}
            source={{ uri: url }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={() => { setLoading(false); setFailed(true); }}
            onHttpError={() => { setLoading(false); setFailed(true); }}
            onShouldStartLoadWithRequest={allowNavigation}
            startInLoadingState
            style={styles.web}
          />
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={tokens.colors.accentText} size="large" />
              <Text style={styles.loadingText}>{t("جارٍ تحميل المستند…", "Loading the document…")}</Text>
            </View>
          ) : null}
        </View>
      )}
      <View style={styles.footer}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("فتح في المتصفح", "Open in browser")}
          onPress={() => void Linking.openURL(url)}
          style={styles.footerAction}
        >
          <Text style={styles.footerText}>{t("فتح في المتصفح", "Open in browser")}</Text>
        </TouchableOpacity>
        {kind === "privacy" ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t("سياسة المتجر على legal.basoul.net", "Store policy at legal.basoul.net")}
            onPress={() => void Linking.openURL(STORE_PRIVACY_URL)}
            style={styles.footerAction}
          >
            <Text style={styles.footerText}>{t("سياسة المتجر: legal.basoul.net/privacy", "Store policy: legal.basoul.net/privacy")}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tokens.colors.background, paddingHorizontal: tokens.space.md, paddingTop: tokens.space.md },
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: tokens.space.md, marginBottom: tokens.space.md },
  heading: { flex: 1, gap: tokens.space.xs },
  title: { color: tokens.colors.textPrimary, fontSize: 24, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" },
  subtitle: { color: tokens.colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: "auto", writingDirection: "rtl" },
  back: { minHeight: 44, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14 },
  backText: { color: tokens.colors.accentText, fontWeight: "800" },
  webWrap: { flex: 1, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, overflow: "hidden", backgroundColor: tokens.colors.surface },
  web: { flex: 1, backgroundColor: tokens.colors.surface },
  loading: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center", gap: tokens.space.sm },
  loadingText: { color: tokens.colors.textSecondary, fontWeight: "700" },
  errorCard: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, backgroundColor: tokens.colors.surface, padding: tokens.space.lg, gap: tokens.space.md },
  errorText: { color: tokens.colors.danger, lineHeight: 22, textAlign: "auto", writingDirection: "rtl" },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md },
  actionText: { color: tokens.colors.accentText, fontWeight: "800" },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space.md, paddingVertical: tokens.space.md },
  footerAction: { minHeight: 44, justifyContent: "center" },
  footerText: { color: tokens.colors.accentText, fontWeight: "800" },
});
