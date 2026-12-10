import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { listActiveMemberships } from "@/lib/membership";
import { loadFinancialReports, type FinancialReportsSnapshot } from "@/lib/reporting";
import { supabase } from "@/lib/supabase";

const navy = "#07152B";
const ink = "#14213D";
const muted = "#667085";
const cyan = "#25C2F5";
const danger = "#B42318";

export default function ReportsScreen() {
  const params = useLocalSearchParams<{ organizationId?: string }>();
  const organizationId = Array.isArray(params.organizationId) ? params.organizationId[0] : params.organizationId;
  const { width, height } = useWindowDimensions();
  const compact = width <= 380 || height <= 720;
  const [snapshot, setSnapshot] = useState<FinancialReportsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setMessage(null);
      setSnapshot(null);
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const userId = sessionData.session?.user.id;
        if (!userId) throw new Error("SESSION_REQUIRED");
        if (!organizationId) throw new Error("ORGANIZATION_REQUIRED");
        const memberships = await listActiveMemberships(userId);
        if (!memberships.some((membership) => membership.organizationId === organizationId)) {
          throw new Error("MEMBERSHIP_REQUIRED");
        }
        const next = await loadFinancialReports(organizationId);
        if (active) setSnapshot(next);
      } catch (error: unknown) {
        if (active) setMessage(formatReportError(error));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [organizationId, refreshNonce]);

  useEffect(() => {
    if (!message || loading) return;
    if (/انتهت جلسة|لم يتم تحديد المنشأة|لا توجد عضوية/.test(message)) return;
    const retryTimer = setTimeout(() => setRefreshNonce((value) => value + 1), 4000);
    return () => clearTimeout(retryTimer);
  }, [message, loading]);

  const money = useMemo(() => (value: number) => {
    const currency = snapshot?.currency ?? "SAR";
    try {
      return new Intl.NumberFormat("ar-SA", { style: "currency", currency }).format(value);
    } catch {
      return `${value.toFixed(2)} ${currency}`;
    }
  }, [snapshot?.currency]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: compact ? 12 : 20, paddingBottom: 32, gap: compact ? 10 : 16 }}>
      <Stack.Screen options={{ title: "التقارير المالية" }} />
      <View style={{ backgroundColor: navy, padding: compact ? 14 : 20, borderRadius: 24, gap: 8 }}>
        <Text selectable style={{ color: cyan, fontWeight: "800", textAlign: "right" }}>BASOUL · FINANCIAL REPORTS</Text>
        <Text selectable style={{ color: "white", fontSize: compact ? 22 : 26, fontWeight: "900", textAlign: "right" }}>التقارير المالية</Text>
        <Text selectable style={{ color: "#CFD8E8", textAlign: "right", flexShrink: 1 }}>{snapshot ? `${snapshot.from} ← ${snapshot.to}` : organizationId}</Text>
      </View>

      {loading ? <ActivityIndicator /> : null}
      {message ? (
        <View style={{ gap: 10 }}>
          <Text selectable style={{ color: danger, textAlign: "right" }}>{message}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="إعادة تحميل التقارير" onPress={() => setRefreshNonce((value) => value + 1)} style={{ minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: "#D0D5DD" }}>
            <Text selectable style={{ color: ink, fontWeight: "800" }}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : null}

      {snapshot ? (
        <>
          <ReportSection title="ميزان المراجعة" compact={compact}>
            <Metric label="افتتاحي مدين" value={money(snapshot.trialBalance.openingDebit)} compact={compact} />
            <Metric label="افتتاحي دائن" value={money(snapshot.trialBalance.openingCredit)} compact={compact} />
            <Metric label="حركة مدين" value={money(snapshot.trialBalance.periodDebit)} compact={compact} />
            <Metric label="حركة دائن" value={money(snapshot.trialBalance.periodCredit)} compact={compact} />
            <Metric label="ختامي مدين" value={money(snapshot.trialBalance.closingDebit)} compact={compact} />
            <Metric label="ختامي دائن" value={money(snapshot.trialBalance.closingCredit)} compact={compact} />
            <Metric label={snapshot.trialBalance.balanced ? "الحالة · متوازن" : "فرق الميزان"} value={money(snapshot.trialBalance.difference)} compact={compact} />
            {snapshot.trialBalance.rows.slice(0, 25).map((row) => (
              <View key={row.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#EAECF0" }}>
                <Text selectable style={{ color: ink, fontWeight: "800", textAlign: "right", flexShrink: 1 }}>{row.code} · {row.name}</Text>
                <Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>الرصيد الختامي: {money(row.closing)}</Text>
              </View>
            ))}
          </ReportSection>

          <ReportSection title="قائمة الدخل" compact={compact}>
            <Metric label="الإيرادات" value={money(snapshot.incomeStatement.revenue)} compact={compact} />
            <Metric label="المصروفات" value={money(snapshot.incomeStatement.expenses)} compact={compact} />
            <Metric label="صافي الربح / الخسارة" value={money(snapshot.incomeStatement.netResult)} compact={compact} />
            <Metric label="هامش صافي النتيجة" value={snapshot.incomeStatement.margin === null ? "—" : `${snapshot.incomeStatement.margin.toFixed(1)}%`} compact={compact} />
          </ReportSection>

          <ReportSection title="أعمار الذمم المدينة" compact={compact}>
            <AgingRows values={snapshot.receivablesAging} money={money} compact={compact} />
          </ReportSection>

          <ReportSection title="أعمار الذمم الدائنة" compact={compact}>
            <AgingRows values={snapshot.payablesAging} money={money} compact={compact} />
          </ReportSection>

          <ReportSection title="التدفقات النقدية" compact={compact}>
            <Metric label="نقدية أول الفترة" value={money(snapshot.cashFlow.openingCash)} compact={compact} />
            <Metric label="تشغيلية" value={money(snapshot.cashFlow.operating)} compact={compact} />
            <Metric label="استثمارية" value={money(snapshot.cashFlow.investing)} compact={compact} />
            <Metric label="تمويلية" value={money(snapshot.cashFlow.financing)} compact={compact} />
            <Metric label="تحتاج تصنيفًا" value={money(snapshot.cashFlow.unclassified)} compact={compact} />
            <Metric label="صافي الحركة" value={money(snapshot.cashFlow.netMovement)} compact={compact} />
            <Metric label="نقدية آخر الفترة" value={money(snapshot.cashFlow.closingCash)} compact={compact} />
          </ReportSection>

          <ReportSection title="تقييم المخزون" compact={compact}>
            <Metric label="عدد الأصناف ذات الرصيد" value={String(snapshot.inventory.itemCount)} compact={compact} />
            <Metric label="صافي الكمية" value={snapshot.inventory.netQuantity.toFixed(3)} compact={compact} />
            <Metric label="إجمالي القيمة" value={money(snapshot.inventory.totalValue)} compact={compact} />
          </ReportSection>

          <View style={{ padding: compact ? 12 : 14, borderRadius: 16, backgroundColor: "#EFF8FF" }}>
            <Text selectable style={{ color: "#175CD3", textAlign: "right", lineHeight: 21 }}>التقارير على الهاتف قراءة فقط، وتستخدم نفس مصادر القيود والذمم والمخزون المعتمدة في نسخة الويب.</Text>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function formatReportError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "SESSION_REQUIRED") return "انتهت جلسة تسجيل الدخول. سجّل الدخول مرة أخرى.";
  if (message === "ORGANIZATION_REQUIRED") return "لم يتم تحديد المنشأة.";
  if (message === "MEMBERSHIP_REQUIRED") return "لا توجد عضوية نشطة في المنشأة المطلوبة.";
  if (/fetch failed|network request failed|unable to resolve host|unknownhost|aborted|aborterror/i.test(message)) return "تعذر الاتصال بالخدمة. تحقق من الشبكة وحاول مرة أخرى.";
  return "تعذر تحميل التقارير المالية. حاول مرة أخرى.";
}

function ReportSection({ title, children, compact }: { title: string; children: React.ReactNode; compact: boolean }) {
  return (
    <View style={{ backgroundColor: "white", padding: compact ? 12 : 16, borderRadius: 18, gap: 8 }}>
      <Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>{title}</Text>
      {children}
    </View>
  );
}

function Metric({ label, value, compact }: { label: string; value: string; compact: boolean }) {
  return (
    <View style={{ flexDirection: compact ? "column" : "row-reverse", justifyContent: "space-between", alignItems: compact ? "stretch" : "center", gap: compact ? 4 : 12, paddingVertical: 8 }}>
      <Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{label}</Text>
      <Text selectable style={{ color: navy, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{value}</Text>
    </View>
  );
}

function AgingRows({ values, money, compact }: { values: FinancialReportsSnapshot["receivablesAging"]; money: (value: number) => string; compact: boolean }) {
  const rows: Array<[string, number]> = [
    ["غير مستحق", values.current],
    ["1–30 يوم", values["1_30"]],
    ["31–60 يوم", values["31_60"]],
    ["61–90 يوم", values["61_90"]],
    ["أكثر من 90 يوم", values["90_plus"]],
    ["الإجمالي", values.total],
  ];
  return <>{rows.map(([label, value]) => <Metric key={label} label={label} value={money(value)} compact={compact} />)}</>;
}
