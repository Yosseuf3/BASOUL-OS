import { useEffect, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../../i18n/LocalizedText";
import { YvlButton, YvlTextInput } from "../../components/yvl-primitives";
import { isMobileConfigured, supabase } from "../../config/supabase";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { layoutDirection, localizedErrorMessage, localizedText, type MobileLocale } from "../../i18n/language";

export function LoginScreen({ initialError = null, locale = "ar" }: { initialError?: string | null; locale?: MobileLocale } = {}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(localizedErrorMessage(initialError, locale));

  // An auth-link failure can arrive while this screen is already mounted;
  // it must be visible here, not swallowed by the boot flow.
  useEffect(() => {
    if (initialError) setMessage(localizedErrorMessage(initialError, locale));
  }, [initialError, locale]);

  async function signIn() {
    setMessage(null);

    if (!supabase) {
      setMessage(t("أضف مفاتيح Supabase داخل ملف .env أولًا.", "Add the Supabase keys to the .env file first."));
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setMessage(t("أدخل البريد الإلكتروني وكلمة المرور.", "Enter your email and password."));
      return;
    }

    setLoading(true);
    let error: { message: string } | null = null;
    try {
      ({ error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      }));
    } catch {
      error = { message: "network" };
    } finally {
      setLoading(false);
    }

    if (error) {
      const value = error.message.toLowerCase();
      if (value.includes("invalid login credentials")) setMessage(t("البريد الإلكتروني أو كلمة المرور غير صحيحة.", "Email or password is incorrect."));
      else if (value.includes("email not confirmed")) setMessage(t("البريد الإلكتروني غير مؤكد بعد.", "Email is not confirmed yet."));
      else if (value.includes("rate limit")) setMessage(t("تمت محاولات كثيرة خلال فترة قصيرة. حاول لاحقًا.", "Too many attempts in a short time. Try again later."));
      else setMessage(t("تعذر تسجيل الدخول. تحقق من البيانات والاتصال ثم أعد المحاولة.", "Sign-in failed. Check your details and connection, then try again."));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { direction: layoutDirection(locale) }]} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Image source={require("../../../../brand/basoul/assets/product-lockups/BASOUL_OS_Lockup_Transparent.png")} style={styles.logo} resizeMode="contain" accessible accessibilityLabel="BASOUL OS" />
        <Text style={styles.title}>{t("مركز القيادة معك دائمًا", "Your command center, always with you")}</Text>
        <Text style={styles.subtitle}>{t("استخدم البريد الإلكتروني وكلمة المرور للوصول إلى مساحة BASOUL.", "Use your email and password to reach your BASOUL workspace.")}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("تسجيل الدخول", "Sign in")}</Text>
        <Text style={styles.label}>{t("البريد الإلكتروني", "Email")}</Text>
        <YvlTextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="name@example.com"
          placeholderTextColor={tokens.colors.muted}
          style={styles.input}
          textAlign={locale === "en" ? "left" : "right"}
          editable={!loading}
          returnKeyType="next"
        />
        <Text style={styles.label}>{t("كلمة المرور", "Password")}</Text>
        <YvlTextInput
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor={tokens.colors.muted}
          style={styles.input}
          textAlign={locale === "en" ? "left" : "right"}
          editable={!loading}
          onSubmitEditing={() => void signIn()}
          returnKeyType="done"
        />
        {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
        <YvlButton style={[styles.button, loading && styles.disabled]} onPress={() => void signIn()} disabled={loading}>
          {loading ? <ActivityIndicator color={tokens.colors.textPrimary} /> : <Text style={styles.buttonText}>{t("تسجيل الدخول", "Sign in")}</Text>}
        </YvlButton>
        <Text style={styles.help}>{t("مسار التطوير المعتمد: Email + Password. لا يعتمد تسجيل الدخول الأساسي على Magic Link.", "Approved development path: Email + Password. Primary sign-in does not rely on Magic Link.")}</Text>
        <Text style={styles.config}>{isMobileConfigured ? t("الاتصال بالمنصة جاهز", "Platform connection ready") : t("إعداد Supabase مطلوب", "Supabase setup required")}</Text>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tokens.colors.background },
  content: { flexGrow: 1, padding: tokens.space.lg },
  hero: { marginTop: tokens.space.xl, marginBottom: tokens.space.xl },
  logo: { width: "100%", maxWidth: 320, height: 56, alignSelf: "flex-start" },
  title: { color: tokens.colors.text, fontSize: 34, fontWeight: "900", textAlign: "auto", marginTop: tokens.space.sm, lineHeight: 46 },
  subtitle: { color: tokens.colors.muted, fontSize: 16, lineHeight: 26, textAlign: "auto", marginTop: tokens.space.sm },
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg },
  cardTitle: { color: tokens.colors.text, fontSize: 24, fontWeight: "900", textAlign: "auto", marginBottom: tokens.space.lg },
  label: { color: tokens.colors.muted, textAlign: "auto", marginBottom: 7, fontWeight: "700" },
  input: { color: tokens.colors.text, backgroundColor: tokens.colors.background, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, paddingVertical: 14, marginBottom: tokens.space.md },
  error: { color: tokens.colors.danger, textAlign: "auto", lineHeight: 21, marginBottom: tokens.space.md },
  button: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, padding: tokens.space.md, alignItems: "center" },
  disabled: { opacity: 0.7 },
  buttonText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  help: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.md, fontSize: 12, lineHeight: 19 },
  config: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.sm },
});
