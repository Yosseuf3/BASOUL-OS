import { useEffect, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { YvlButton, YvlTextInput } from "../../components/yvl-primitives";
import { isMobileConfigured, supabase } from "../../config/supabase";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";

export function LoginScreen({ initialError = null }: { initialError?: string | null } = {}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(initialError);

  // An auth-link failure can arrive while this screen is already mounted;
  // it must be visible here, not swallowed by the boot flow.
  useEffect(() => {
    if (initialError) setMessage(initialError);
  }, [initialError]);

  async function signIn() {
    setMessage(null);

    if (!supabase) {
      setMessage("أضف مفاتيح Supabase داخل ملف .env أولًا.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setMessage("أدخل البريد الإلكتروني وكلمة المرور.");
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
      if (value.includes("invalid login credentials")) setMessage("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      else if (value.includes("email not confirmed")) setMessage("البريد الإلكتروني غير مؤكد بعد.");
      else if (value.includes("rate limit")) setMessage("تمت محاولات كثيرة خلال فترة قصيرة. حاول لاحقًا.");
      else setMessage("تعذر تسجيل الدخول. تحقق من البيانات والاتصال ثم أعد المحاولة.");
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Image source={require("../../../../brand/basoul/assets/product-lockups/BASOUL_OS_Lockup_Transparent.png")} style={styles.logo} resizeMode="contain" accessible accessibilityLabel="BASOUL OS" />
        <Text style={styles.title}>مركز القيادة معك دائمًا</Text>
        <Text style={styles.subtitle}>استخدم البريد الإلكتروني وكلمة المرور للوصول إلى مساحة BASOUL.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>تسجيل الدخول</Text>
        <Text style={styles.label}>البريد الإلكتروني</Text>
        <YvlTextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="name@example.com"
          placeholderTextColor={tokens.colors.muted}
          style={styles.input}
          textAlign="right"
          editable={!loading}
          returnKeyType="next"
        />
        <Text style={styles.label}>كلمة المرور</Text>
        <YvlTextInput
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor={tokens.colors.muted}
          style={styles.input}
          textAlign="right"
          editable={!loading}
          onSubmitEditing={() => void signIn()}
          returnKeyType="done"
        />
        {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
        <YvlButton style={[styles.button, loading && styles.disabled]} onPress={() => void signIn()} disabled={loading}>
          {loading ? <ActivityIndicator color={tokens.colors.textPrimary} /> : <Text style={styles.buttonText}>تسجيل الدخول</Text>}
        </YvlButton>
        <Text style={styles.help}>مسار التطوير المعتمد: Email + Password. لا يعتمد تسجيل الدخول الأساسي على Magic Link.</Text>
        <Text style={styles.config}>{isMobileConfigured ? "الاتصال بالمنصة جاهز" : "إعداد Supabase مطلوب"}</Text>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tokens.colors.background },
  content: { flexGrow: 1, padding: tokens.space.lg, direction: "rtl" },
  hero: { marginTop: tokens.space.xl, marginBottom: tokens.space.xl },
  logo: { width: "100%", maxWidth: 320, height: 56, alignSelf: "flex-start" },
  title: { color: tokens.colors.text, fontSize: 34, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm, lineHeight: 46 },
  subtitle: { color: tokens.colors.muted, fontSize: 16, lineHeight: 26, textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.sm },
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg },
  cardTitle: { color: tokens.colors.text, fontSize: 24, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginBottom: tokens.space.lg },
  label: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginBottom: 7, fontWeight: "700" },
  input: { color: tokens.colors.text, backgroundColor: tokens.colors.background, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, paddingVertical: 14, marginBottom: tokens.space.md },
  error: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl", lineHeight: 21, marginBottom: tokens.space.md },
  button: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, padding: tokens.space.md, alignItems: "center" },
  disabled: { opacity: 0.7 },
  buttonText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  help: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.md, fontSize: 12, lineHeight: 19 },
  config: { color: tokens.colors.muted, textAlign: "center", marginTop: tokens.space.sm },
});
