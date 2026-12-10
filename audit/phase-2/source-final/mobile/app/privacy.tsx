import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { Stack } from "expo-router";

const navy = "#07152B";
const blue = "#155EEF";
const ink = "#14213D";
const muted = "#667085";
const privacyUrl = "https://accounting.basoul.net/privacy";

export default function PrivacyScreen() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Stack.Screen options={{ title: "سياسة الخصوصية" }} />
      <View style={{ backgroundColor: navy, padding: 20, borderRadius: 24, gap: 8 }}>
        <Text selectable style={{ color: "#25C2F5", fontWeight: "800", textAlign: "right" }}>BASOUL ACCOUNTING</Text>
        <Text selectable style={{ color: "white", fontSize: 26, fontWeight: "900", textAlign: "right" }}>سياسة الخصوصية</Text>
        <Text selectable style={{ color: "#CFD8E8", textAlign: "right" }}>سارية من 2 سبتمبر 2026</Text>
      </View>

      <Section title="البيانات التي يعالجها التطبيق">
        يعالج بسول المحاسبي بيانات الحساب اللازمة للمصادقة، وعضوية المنشأة والأدوار، وبيانات الأعمال المحاسبية التي أدخلتها المنشأة مثل العملاء والموردين والفواتير والمشتريات والمدفوعات والقيود والتقارير وإعدادات المنشأة.
      </Section>
      <Section title="الاستخدام">
        تستخدم البيانات لتسجيل الدخول، وتطبيق حدود الصلاحيات والمنشآت، وعرض السجلات المحاسبية، وإنتاج التقارير، والحفاظ على استمرارية الجلسة، وتشغيل الخدمة وتأمينها. النسخة الحالية لا تستخدم البيانات للإعلانات.
      </Section>
      <Section title="المشاركة ومزود الخدمة">
        يستخدم بسول المحاسبي بنية Supabase للمصادقة وخدمات بيانات التطبيق. لا يبيع بسول المحاسبي البيانات الشخصية، وتتم مشاركة البيانات مع بنية الخدمة بالقدر اللازم لتشغيل المنتج وتأمينه أو عند وجود التزام قانوني واجب التطبيق.
      </Section>
      <Section title="الأمان">
        يستخدم التطبيق جلسات مصادقًا عليها، وعزلًا حسب المنشأة، وضوابط وصول لقاعدة البيانات، واتصالًا مشفرًا. لا يتضمن تطبيق Android مفتاح Supabase من نوع service-role.
      </Section>
      <Section title="الاحتفاظ والحذف">
        تحتفظ المنشآت بالسجلات المحاسبية بالقدر اللازم للتشغيل والتدقيق والالتزامات النظامية. تطبيق Android الحالي يتيح تسجيل الدخول إلى حسابات مهيأة مسبقًا ولا يوفر إنشاء حساب ذاتيًا. لطلبات إزالة الوصول أو حذف البيانات المؤهلة، يرجى التواصل عبر مسؤول المنشأة أو وسيلة اتصال المطور الموثقة في صفحة BASOUL Accounting على Google Play.
      </Section>
      <Section title="الأطفال">
        بسول المحاسبي منتج أعمال ومحاسبة وليس مصممًا أو موجهًا للأطفال.
      </Section>
      <Section title="المطور والاستفسارات">
        المطور: ELSHENAWY RADWAN. يمكن إرسال استفسارات الخصوصية عبر وسيلة اتصال المطور الموثقة في صفحة التطبيق على Google Play أو عبر مسؤول المنشأة.
      </Section>

      <Pressable accessibilityRole="link" accessibilityLabel="فتح سياسة الخصوصية على الويب" onPress={() => void Linking.openURL(privacyUrl)} style={{ minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: blue, paddingHorizontal: 16 }}>
        <Text style={{ color: "white", fontWeight: "900" }}>فتح النسخة العامة على الويب</Text>
      </Pressable>
      <Text selectable style={{ color: muted, textAlign: "center" }}>Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.</Text>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <View style={{ backgroundColor: "white", padding: 16, borderRadius: 18, gap: 8 }}>
      <Text selectable style={{ color: ink, fontSize: 19, fontWeight: "900", textAlign: "right" }}>{title}</Text>
      <Text selectable style={{ color: muted, lineHeight: 23, textAlign: "right" }}>{children}</Text>
    </View>
  );
}
