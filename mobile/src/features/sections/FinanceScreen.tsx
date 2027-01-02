import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { OrganizationContext } from "../../organizations/context";
import type { Project } from "../../types/domain";
import {
  deleteMobileFinance,
  loadMobileClients,
  loadMobileFinance,
  saveMobileFinance,
} from "../../services/sections";
import {
  FINANCE_STATUSES,
  FINANCE_STATUS_LABELS,
  FINANCE_TYPES,
  FINANCE_TYPE_LABELS,
  filterFinance,
  financeSummary,
  type FinanceTransaction,
  type FinanceTransactionType,
} from "../../../../features/sections/sections-core.mjs";
import {
  CardActions,
  ChipRow,
  CreateButton,
  DeleteConfirm,
  EmptyState,
  ErrorState,
  Field,
  FormShell,
  LoadingState,
  OptionList,
  SearchBox,
  SectionScreen,
  SummaryRow,
  sectionStyles,
} from "./section-ui";
import { errorMessage, useSectionData } from "./use-section-data";

type Filter = "All" | FinanceTransactionType;
type Editing = { mode: "create"; item: null } | { mode: "edit"; item: FinanceTransaction } | null;

const formatMoney = (value: number, currency = "SAR") => {
  try {
    return new Intl.NumberFormat("ar-SA", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
};
const monthLabel = (year: number, month: number) =>
  new Intl.DateTimeFormat("ar-SA", { month: "short" }).format(new Date(year, month, 1));
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("ar-SA", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

export function FinanceScreen({ context, projects, onBack }: {
  context: OrganizationContext;
  projects: Project[];
  onBack: () => void;
}) {
  const { data, loading, error, refresh } = useSectionData(context, async (ctx) => {
    const [items, clients] = await Promise.all([loadMobileFinance(ctx), loadMobileClients(ctx)]);
    return { items, clients };
  });
  const [query, setQuery] = useState("");
  const [type, setType] = useState<Filter>("All");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleteTarget, setDeleteTarget] = useState<FinanceTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const clients = data?.clients ?? [];
  const visible = useMemo(() => filterFinance(items, { query, type }), [items, query, type]);
  const summary = useMemo(() => financeSummary(items), [items]);
  const searching = Boolean(query.trim()) || type !== "All";
  // Web shows the latest 5 until a search/filter is active, then every match.
  const listed = searching ? visible : summary.recent;
  const metric = (value: number) => (items.length ? formatMoney(value, summary.primaryCurrency) : "—");

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteMobileFinance(context, deleteTarget);
      setDeleteTarget(null);
      await refresh();
    } catch (cause) {
      setActionError(errorMessage(cause, "تعذر حذف المعاملة."));
    } finally {
      setDeleting(false);
    }
  }

  return <SectionScreen title="الإدارة المالية" subtitle="سجّل الدخل والمصروفات وتابع صافي التدفق المالي." onBack={onBack}>
    {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={() => void refresh()} /> : <>
      <SummaryRow entries={[
        { label: "إجمالي الدخل", value: metric(summary.income) },
        { label: "إجمالي المصروفات", value: metric(summary.expense) },
        { label: "صافي التدفق", value: metric(summary.net) },
        { label: "المعاملات", value: items.length ? String(summary.count) : "—" },
      ]} />
      {summary.otherCurrencies.length ? (
        <Text style={sectionStyles.body}>
          المؤشرات محسوبة بعملة {summary.primaryCurrency} فقط. توجد معاملات إضافية بعملات: {summary.otherCurrencies.join("، ")}.
        </Text>
      ) : null}
      <SearchBox value={query} onChange={setQuery} placeholder="ابحث في الوصف أو التصنيف…" />
      <ChipRow
        value={type}
        onChange={setType}
        options={[
          { value: "All" as Filter, label: "كل المعاملات" },
          { value: "Income" as Filter, label: "الدخل" },
          { value: "Expense" as Filter, label: "المصروفات" },
        ]}
      />
      <View style={sectionStyles.toolbar}>
        <CreateButton label="معاملة جديدة" onPress={() => setEditing({ mode: "create", item: null })} />
        <Text style={sectionStyles.count}>{searching ? "نتائج البحث" : "آخر المعاملات"} · {listed.length}</Text>
      </View>
      {actionError ? <Text accessibilityRole="alert" style={sectionStyles.body}>{actionError}</Text> : null}
      {editing ? <FinanceForm
        key={editing.item?.id ?? "new"}
        item={editing.item}
        projects={projects}
        clients={clients}
        onCancel={() => setEditing(null)}
        onSave={async (raw) => {
          await saveMobileFinance(context, raw, editing.item);
          setEditing(null);
          await refresh();
        }}
      /> : null}
      {deleteTarget ? <DeleteConfirm
        title="حذف المعاملة؟"
        text={`سيتم حذف «${deleteTarget.description}» نهائيًا.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      /> : null}
      {items.length > 0 ? <>
        <View style={sectionStyles.card}>
          <Text style={styles.insightTitle}>الدخل والمصروفات</Text>
          <Text style={sectionStyles.meta}>آخر 6 أشهر · {summary.primaryCurrency}</Text>
          <View style={styles.chart} accessibilityLabel="مقارنة الدخل والمصروفات خلال آخر ستة أشهر">
            {summary.monthly.map((month) => (
              <View key={`${month.year}-${month.month}`} style={styles.chartMonth}>
                <View style={styles.bars}>
                  <View style={[styles.bar, styles.incomeBar, { height: `${Math.max(month.income ? 8 : 0, (month.income / summary.maxMonthly) * 100)}%` }]} />
                  <View style={[styles.bar, styles.expenseBar, { height: `${Math.max(month.expense ? 8 : 0, (month.expense / summary.maxMonthly) * 100)}%` }]} />
                </View>
                <Text style={styles.chartLabel}>{monthLabel(month.year, month.month)}</Text>
              </View>
            ))}
          </View>
          <Text style={sectionStyles.meta}>الدخل · المصروفات</Text>
        </View>
        <View style={sectionStyles.card}>
          <Text style={styles.insightTitle}>أعلى التصنيفات إنفاقًا</Text>
          {summary.topCategories.length ? summary.topCategories.map((entry) => (
            <View key={entry.category} style={styles.category}>
              <View style={styles.categoryTop}>
                <Text style={styles.categoryName}>{entry.category}</Text>
                <Text style={sectionStyles.meta}>{formatMoney(entry.amount, summary.primaryCurrency)}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(entry.amount / summary.maxCategory) * 100}%` }]} />
              </View>
            </View>
          )) : <Text style={sectionStyles.body}>لا توجد مصروفات مدفوعة بعد.</Text>}
        </View>
      </> : null}
      {listed.length === 0 ? (
        items.length
          ? <EmptyState text="لا توجد نتائج مطابقة. جرّب تغيير البحث أو عامل التصفية." />
          : <EmptyState text="ابدأ تسجيل حركة أعمالك المالية. أضف أول دخل أو مصروف لتحصل على مؤشرات وتقارير مفيدة هنا." actionLabel="أضف أول معاملة" onAction={() => setEditing({ mode: "create", item: null })} />
      ) : listed.map((item) => {
        const linked = projects.find((project) => project.id === item.project_id)?.name
          || clients.find((client) => client.id === item.client_id)?.name || "—";
        return <View key={item.id} style={sectionStyles.card}>
          <View style={sectionStyles.cardTop}>
            <Text style={item.type === "Income" ? styles.income : styles.expense}>
              {item.type === "Income" ? "+" : "-"}{formatMoney(Number(item.amount), item.currency)}
            </Text>
            <Text style={sectionStyles.badge}>{FINANCE_TYPE_LABELS[item.type]} · {FINANCE_STATUS_LABELS[item.status]}</Text>
          </View>
          <Text style={sectionStyles.name}>{item.description}</Text>
          <Text style={sectionStyles.body}>{item.category}</Text>
          <View style={sectionStyles.metaRow}>
            <Text style={sectionStyles.meta}>{dateLabel(item.transaction_date)}</Text>
            <Text style={sectionStyles.meta}>{linked}</Text>
          </View>
          {item.notes ? <Text style={sectionStyles.body}>{item.notes}</Text> : null}
          <CardActions onEdit={() => setEditing({ mode: "edit", item })} onDelete={() => setDeleteTarget(item)} />
        </View>;
      })}
    </>}
  </SectionScreen>;
}

function FinanceForm({ item, projects, clients, onCancel, onSave }: {
  item: FinanceTransaction | null;
  projects: Project[];
  clients: Array<{ id: string; name: string }>;
  onCancel: () => void;
  onSave: (raw: Record<string, string>) => Promise<void>;
}) {
  const [type, setType] = useState<string>(item?.type ?? "Expense");
  const [status, setStatus] = useState<string>(item?.status ?? "Paid");
  const [description, setDescription] = useState(item?.description ?? "");
  const [category, setCategory] = useState(item?.category ?? "General");
  const [date, setDate] = useState(item?.transaction_date ?? new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState(item ? String(item.amount) : "");
  const [currency, setCurrency] = useState(item?.currency ?? "SAR");
  const [projectId, setProjectId] = useState(item?.project_id ?? "");
  const [clientId, setClientId] = useState(item?.client_id ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({
        type, status, description, category, transaction_date: date,
        amount, currency, project_id: projectId, client_id: clientId, notes,
      });
    } catch (cause) {
      setError(errorMessage(cause, "لم يتم حفظ المعاملة."));
      setSaving(false);
    }
  }

  return <FormShell title={item ? "تعديل المعاملة" : "معاملة مالية جديدة"} saving={saving} error={error} onCancel={onCancel} onSave={() => void save()}>
    <OptionList label="النوع" value={type} onChange={setType} options={FINANCE_TYPES.map((entry) => ({ value: entry, label: FINANCE_TYPE_LABELS[entry] }))} />
    <OptionList label="الحالة" value={status} onChange={setStatus} options={FINANCE_STATUSES.map((entry) => ({ value: entry, label: FINANCE_STATUS_LABELS[entry] }))} />
    <Field label="الوصف *" value={description} onChange={setDescription} />
    <Field label="التصنيف *" value={category} onChange={setCategory} />
    <Field label="التاريخ * (YYYY-MM-DD)" value={date} onChange={setDate} placeholder="2027-01-15" />
    <Field label="المبلغ *" value={amount} onChange={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
    <Field label="العملة" value={currency} onChange={setCurrency} maxLength={3} />
    <OptionList label="المشروع" value={projectId} onChange={setProjectId} options={[{ value: "", label: "بدون مشروع" }, ...projects.map((project) => ({ value: project.id, label: project.name }))]} />
    <OptionList label="العميل" value={clientId} onChange={setClientId} options={[{ value: "", label: "بدون عميل" }, ...clients.map((client) => ({ value: client.id, label: client.name }))]} />
    <Field label="ملاحظات" value={notes} onChange={setNotes} multiline />
  </FormShell>;
}

const styles = StyleSheet.create({
  insightTitle: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  chart: { flexDirection: "row", alignItems: "flex-end", height: 140, gap: 8, marginTop: tokens.space.md },
  chartMonth: { flex: 1, alignItems: "center", height: "100%", justifyContent: "flex-end" },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 112 },
  bar: { width: 10, borderRadius: 3 },
  incomeBar: { backgroundColor: tokens.colors.success },
  expenseBar: { backgroundColor: tokens.colors.danger },
  chartLabel: { color: tokens.colors.muted, fontSize: 11, marginTop: 6 },
  category: { marginTop: 12 },
  categoryTop: { flexDirection: "row", justifyContent: "space-between" },
  categoryName: { color: tokens.colors.text, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" },
  track: { height: 7, backgroundColor: tokens.colors.background, borderRadius: 5, overflow: "hidden", marginTop: 6 },
  fill: { height: "100%", backgroundColor: tokens.colors.primary },
  income: { color: tokens.colors.success, fontWeight: "900", fontSize: 17 },
  expense: { color: tokens.colors.danger, fontWeight: "900", fontSize: 17 },
});
