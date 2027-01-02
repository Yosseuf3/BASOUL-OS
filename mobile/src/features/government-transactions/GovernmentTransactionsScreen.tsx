import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import { hasMobilePermission } from "../../permissions/organization";
import {
  applyMobileBaladyAutoSync,
  applyMobileBaladyDecisions,
  listMobileGovernmentTransactions,
  undoMobileBaladySyncBatch,
} from "../../services/governmentTransactions";
import { BaladyWebViewScreen } from "./BaladyWebViewScreen";
import { syncDeadlineReminders } from "../../services/pushNotifications";
import { GovernmentCsvImportPanel, GovernmentTransactionEditor } from "./GovernmentTransactionEditor";
import { loadBaladySyncState, saveBaladySyncState } from "./baladySyncPersistence";
// Shared pure cores with the web app (Metro watches the repository root):
// same labels, status mapping, matching and review gate as PR 253/254.
import {
  TRANSACTION_AUTHORITY_LABELS,
  TRANSACTION_STATUSES,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
  deadlineAlerts,
  deadlineLabel,
  deadlineState,
  filterTransactions,
  transactionsToCsv,
  type GovernmentTransaction,
} from "../../../../features/government-transactions/government-transactions-core.mjs";
import type {
  BaladyAutoSyncSummary,
  BaladySyncDecision,
  BaladySyncReviewItem,
  BaladySyncUndoRecord,
} from "../../../../features/government-transactions/balady-sync-core.mjs";
import type { BaladyAssistantRow } from "../../../../features/government-transactions/balady-assistant-core.mjs";
import { buildBaladyMobileReview } from "../../../../features/government-transactions/balady-mobile-core.mjs";

type Mode = "list" | "balady" | "review" | "editor";

const KIND_LABELS: Record<BaladySyncReviewItem["kind"], string> = {
  changed: "تغيّرت",
  unchanged: "بلا تغيير",
  dual_status: "حالتان — تُسجلان معاً",
  new_transaction: "جديدة — تُنشأ تلقائياً",
  unknown_status: "حالة غير معروفة — لن تُحفظ",
  duplicate_ours: "مكررة عندنا — تحتاج حسماً",
};

const CONFIRMABLE = ["changed", "dual_status", "new_transaction"];

export function GovernmentTransactionsScreen({
  context,
  onBack,
}: {
  context: OrganizationContext;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<Mode>("list");
  const [transactions, setTransactions] = useState<GovernmentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [review, setReview] = useState<BaladySyncReviewItem[] | null>(null);
  const [decisions, setDecisions] = useState<Record<string, BaladySyncDecision>>({});
  const [saving, setSaving] = useState(false);
  // Auto-sync ON by default (owner decision 2026-12-30).
  const [autoSync, setAutoSync] = useState(true);
  const [syncSummary, setSyncSummary] = useState<BaladyAutoSyncSummary | null>(null);
  const [lastBatch, setLastBatch] = useState<BaladySyncUndoRecord[]>([]);
  const canUpdate = hasMobilePermission(context.role, "update");
  const [syncStateRestored, setSyncStateRestored] = useState(false);
  // Web parity (2027-01-02): search, status filter, mine-only, deadline
  // alerts and expandable details — same shared core as the web kanban.
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [mineOnly, setMineOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Manual create/edit + CSV (full web parity): null editing = new transaction.
  const [editing, setEditing] = useState<GovernmentTransaction | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const visibleTransactions = filterTransactions(transactions, {
    query, status: statusFilter, mineOnly, currentUserId: context.userId,
  });
  const alerts = deadlineAlerts(transactions);

  // Restore the persisted auto-sync preference and last undo batch so
  // closing this screen no longer drops either (per user + organization).
  useEffect(() => {
    let active = true;
    void loadBaladySyncState(context.userId, context.organizationId).then((saved) => {
      if (!active) return;
      if (saved) {
        setAutoSync(saved.autoSync);
        setLastBatch(saved.lastBatch);
        setSyncSummary(saved.syncSummary);
      }
      setSyncStateRestored(true);
    });
    return () => { active = false; };
  }, [context.userId, context.organizationId]);

  function persistSyncState(next: {
    autoSync: boolean;
    lastBatch: BaladySyncUndoRecord[];
    syncSummary: BaladyAutoSyncSummary | null;
  }) {
    void saveBaladySyncState(context.userId, context.organizationId, next);
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listMobileGovernmentTransactions(context);
      setTransactions(rows);
      // Keep on-device deadline reminders in step with the acting
      // organization's transactions (no-op until the user enables them;
      // also clears a previous organization's reminders on switch).
      void syncDeadlineReminders(rows).catch(() => undefined);
    } catch {
      setError("تعذر تحميل المعاملات. تحقق من الاتصال ثم حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, [context]);

  useEffect(() => {
    void load();
  }, [load]);

  // Rows arrive only from the explicit «قراءة الطلبات» tap inside
  // Balady. Auto-sync ON (default): clean items save immediately and
  // only exceptions wait; OFF restores the manual per-item review.
  async function handleRows(rows: BaladyAssistantRow[]) {
    const built = buildBaladyMobileReview(rows, transactions, context.organizationId);
    setDecisions({});
    setNotice(null);
    if (!autoSync || !canUpdate) {
      setReview(built);
      setMode("review");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await applyMobileBaladyAutoSync(context, transactions, built);
      setSyncSummary(result.summary);
      setLastBatch(result.saved);
      persistSyncState({ autoSync, lastBatch: result.saved, syncSummary: result.summary });
      setReview(result.exceptions.length ? result.exceptions : null);
      setNotice(
        `اكتملت المزامنة التلقائية: أُنشئت ${result.summary.created}، حُدّثت ${result.summary.updated}، `
        + `بلا تغيير ${result.summary.unchanged}، استثناءات ${result.summary.exceptions}.`,
      );
      if (result.failures.length) {
        setError(`تعذر حفظ: ${result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("، ")}`);
      }
      setMode(result.exceptions.length ? "review" : "list");
      await load();
    } catch {
      setError("تعذرت المزامنة التلقائية — البنود معروضة للمراجعة اليدوية.");
      setReview(built);
      setMode("review");
    } finally {
      setSaving(false);
    }
  }

  async function undoLastSync() {
    if (!lastBatch.length || saving) return;
    setSaving(true);
    try {
      const result = await undoMobileBaladySyncBatch(context, lastBatch);
      setLastBatch([]);
      setSyncSummary(null);
      persistSyncState({ autoSync, lastBatch: [], syncSummary: null });
      setNotice(`تُراجع عن آخر مزامنة (${result.undone}).`);
      if (result.failures.length) {
        setError(`تعذر التراجع عن: ${result.failures.map((f) => f.requestNumber).join("، ")}`);
      }
      await load();
    } catch {
      setError("تعذر التراجع عن آخر مزامنة.");
    } finally {
      setSaving(false);
    }
  }

  async function saveConfirmed() {
    if (!review || saving || !canUpdate) return;
    setSaving(true);
    setError(null);
    try {
      const result = await applyMobileBaladyDecisions(context, transactions, review, decisions);
      const parts = [`حُفظت ${result.saved.length} حالة مؤكدة.`];
      if (result.failures.length) {
        parts.push(
          `تعذر حفظ: ${result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("، ")}`,
        );
      }
      setNotice(parts.join(" "));
      setReview(null);
      setDecisions({});
      setMode("list");
      await load();
    } catch {
      setError("تعذر الحفظ. لم يُحفظ شيء من هذه المراجعة — حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  async function exportCsv() {
    try {
      await Share.share({
        title: "المعاملات الحكومية CSV",
        message: transactionsToCsv(visibleTransactions),
      });
    } catch {
      setError("تعذر مشاركة ملف CSV.");
    }
  }

  if (mode === "editor") {
    return (
      <Screen>
        <GovernmentTransactionEditor
          context={context}
          transaction={editing}
          onCancel={() => setMode("list")}
          onDone={(doneNotice) => {
            setNotice(doneNotice);
            setEditing(null);
            setMode("list");
            void load();
          }}
        />
      </Screen>
    );
  }

  if (mode === "balady") {
    return <BaladyWebViewScreen onBack={() => setMode("list")} onRows={handleRows} />;
  }

  const confirmedCount = review
    ? review.filter((item) => CONFIRMABLE.includes(item.kind) && decisions[item.id] === "confirm").length
    : 0;

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, marginEnd: tokens.space.md }}>
          {/* Approved lockup artwork unchanged; lighten blend drops its
              near-black backdrop so the logo melts into the screen. */}
          <View style={{ alignSelf: "flex-start" }}>
            <Image
              source={require("../../../../brand/basoul/assets/product-lockups/BASOUL_OS_Lockup_Transparent.png")}
              style={{ width: 220, height: 42 }}
              resizeMode="contain"
              accessible
              accessibilityLabel="BASOUL OS"
            />
          </View>
          <Text style={styles.title}>المعاملات الحكومية</Text>
          <Text style={styles.subtitle}>{context.name}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ رجوع</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {mode === "review" && review ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {autoSync ? "استثناءات تنتظر قرارك" : "ما تغيّر — راجع قبل الحفظ"}
          </Text>
          <Text style={styles.body}>
            {autoSync
              ? "زُومنت البنود النظيفة تلقائياً؛ هذه الاستثناءات وحدها تنتظر قرارك. الحالات غير المعروفة لا تُخمّن ولا تُحفظ."
              : "المزامنة التلقائية موقوفة: لم يُحفظ شيء بعد، أكّد كل تغيير تريده. الحالات غير المعروفة لا تُخمّن ولا تُحفظ."}
          </Text>
          {syncSummary ? (
            <Text style={styles.body}>
              آخر مزامنة: أُنشئت {syncSummary.created} · حُدّثت {syncSummary.updated} ·
              بلا تغيير {syncSummary.unchanged} · استثناءات {syncSummary.exceptions}
            </Text>
          ) : null}
          {review.map((item) => (
            <YvlCard key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.requestNumber}>{item.requestNumber}</Text>
                <YvlBadge
                  tone={
                    CONFIRMABLE.includes(item.kind)
                      ? "warning"
                      : item.kind === "unchanged"
                        ? "success"
                        : "danger"
                  }
                >
                  {KIND_LABELS[item.kind]}
                </YvlBadge>
              </View>
              {item.ownerName ? <Text style={styles.body}>{item.ownerName}</Text> : null}
              {CONFIRMABLE.includes(item.kind) && item.mappedStatus ? (
                <Text style={styles.change}>
                  {item.currentStatus
                    ? `${TRANSACTION_STATUS_LABELS[item.currentStatus]} ← `
                    : "جديدة ← "}
                  {TRANSACTION_STATUS_LABELS[item.mappedStatus]}
                </Text>
              ) : null}
              <Text style={styles.body}>
                نوع/خدمة المعاملة: {item.serviceName ?? "غير مقروءة"} · العميل:{" "}
                {item.beneficiaryName ?? "غير مقروء"} · المدينة: {item.city ?? "غير مقروءة"} ·
                تاريخ الإنشاء: {item.requestDate ?? "غير مقروء"} · آخر حركة:{" "}
                {item.lastMovementText ?? "غير مقروءة"}
                {item.lastMovementDate ? ` (${item.lastMovementDate})` : ""}
              </Text>
              {item.fieldChanges.map((change) => (
                <Text key={change.field} style={styles.body}>
                  {change.isNew ? "جديد" : "معدّل"} — {change.label}:{" "}
                  {change.before ? `${change.before} ← ` : ""}{change.after}
                </Text>
              ))}
              {item.kind === "unchanged" && item.currentStatus ? (
                <Text style={styles.body}>
                  بلا تغيير — {TRANSACTION_STATUS_LABELS[item.currentStatus]}
                </Text>
              ) : null}
              <Text style={styles.raw}>
                حالة بلدي: {item.statuses.map((st) => `«${st.rawStatus}»`).join(" ثم ") || "—"}
              </Text>
              {item.kind === "duplicate_ours" ? (
                <Text style={styles.body}>
                  {item.duplicateCount} معاملات بنفس الرقم عندنا — احسم التكرار يدوياً قبل الحفظ.
                </Text>
              ) : null}
              {CONFIRMABLE.includes(item.kind) ? (
                <View style={styles.decisionRow}>
                  <YvlButton
                    tone={decisions[item.id] === "confirm" ? "accent" : "neutral"}
                    onPress={() =>
                      setDecisions((prev) => ({ ...prev, [item.id]: "confirm" }))
                    }
                    accessibilityLabel={`تأكيد تغيير الطلب ${item.requestNumber}`}
                    style={styles.decisionButton}
                  >
                    <Text style={styles.decisionText}>تأكيد</Text>
                  </YvlButton>
                  <YvlButton
                    tone={decisions[item.id] === "reject" ? "danger" : "neutral"}
                    onPress={() =>
                      setDecisions((prev) => ({ ...prev, [item.id]: "reject" }))
                    }
                    accessibilityLabel={`رفض تغيير الطلب ${item.requestNumber}`}
                    style={styles.decisionButton}
                  >
                    <Text style={styles.decisionText}>رفض</Text>
                  </YvlButton>
                </View>
              ) : null}
            </YvlCard>
          ))}
          {!canUpdate ? (
            <Text style={styles.body}>دورك الحالي للاطّلاع فقط — الحفظ غير متاح.</Text>
          ) : null}
          <YvlButton
            onPress={() => void saveConfirmed()}
            disabled={confirmedCount === 0 || !canUpdate}
            loading={saving}
            accessibilityLabel="حفظ الحالات المؤكدة فقط"
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>حفظ المؤكد ({confirmedCount})</Text>
          </YvlButton>
          <YvlButton
            tone="neutral"
            onPress={() => {
              setReview(null);
              setDecisions({});
              setMode("list");
            }}
            accessibilityLabel="إلغاء المراجعة دون حفظ"
          >
            <Text style={styles.decisionText}>إلغاء دون حفظ</Text>
          </YvlButton>
        </View>
      ) : (
        <View style={styles.section}>
          <YvlButton
            tone={autoSync ? "accent" : "neutral"}
            onPress={() => {
                const next = !autoSync;
                setAutoSync(next);
                persistSyncState({ autoSync: next, lastBatch, syncSummary });
              }}
            accessibilityLabel="مزامنة تلقائية"
            disabled={!syncStateRestored}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>
              مزامنة تلقائية: {autoSync ? "مفعّلة" : "موقوفة"}
            </Text>
          </YvlButton>
          <Text style={styles.body}>
            {autoSync
              ? "عند قراءة بلدي تُنشأ الجديدة وتُحدّث الموجودة فوراً دون تأكيد لكل بند، والاستثناءات وحدها تنتظر قرارك. لا حذف تلقائياً أبداً."
              : "موقوفة: كل قراءة تدخل مراجعة يدوية ولا يُحفظ شيء قبل تأكيدك."}
          </Text>
          {syncSummary ? (
            <Text style={styles.body}>
              آخر مزامنة: أُنشئت {syncSummary.created} · حُدّثت {syncSummary.updated} ·
              بلا تغيير {syncSummary.unchanged} · استثناءات {syncSummary.exceptions}
            </Text>
          ) : null}
          {lastBatch.length > 0 ? (
            <YvlButton
              tone="neutral"
              onPress={() => void undoLastSync()}
              disabled={saving}
              accessibilityLabel="تراجع عن آخر مزامنة"
            >
              <Text style={styles.decisionText}>تراجع عن آخر مزامنة ({lastBatch.length})</Text>
            </YvlButton>
          ) : null}
          <YvlButton
            onPress={() => setMode("balady")}
            accessibilityLabel="تحديث من بلدي"
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>تحديث من بلدي</Text>
          </YvlButton>
          <Text style={styles.body}>
            يفتح بلدي داخل التطبيق لتسجّل دخولك بنفسك، ثم تقرأ حالات طلباتك بضغطة صريحة
            وتراجع «ما تغيّر» قبل أي حفظ.
          </Text>
          {canUpdate ? (
            <YvlButton
              onPress={() => { setEditing(null); setMode("editor"); }}
              accessibilityLabel="معاملة جديدة يدوياً"
              style={styles.primaryButton}
            >
              <Text style={styles.primaryText}>معاملة جديدة</Text>
            </YvlButton>
          ) : null}
          <View style={styles.decisionRow}>
            <YvlButton
              tone="neutral"
              onPress={() => setCsvOpen((open) => !open)}
              accessibilityLabel="استيراد CSV"
              accessibilityState={{ expanded: csvOpen }}
              style={styles.decisionButton}
            >
              <Text style={styles.decisionText}>استيراد CSV</Text>
            </YvlButton>
            <YvlButton
              tone="neutral"
              onPress={() => void exportCsv()}
              disabled={visibleTransactions.length === 0}
              accessibilityLabel="تصدير المعاملات المعروضة CSV"
              style={styles.decisionButton}
            >
              <Text style={styles.decisionText}>تصدير CSV ({visibleTransactions.length})</Text>
            </YvlButton>
          </View>
          {csvOpen ? (
            <GovernmentCsvImportPanel
              context={context}
              transactions={transactions}
              onImported={(importNotice) => { setNotice(importNotice); void load(); }}
            />
          ) : null}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitleInline}>معاملاتك</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="تحديث القائمة"
              onPress={() => void load()}
              style={styles.refreshButton}
            >
              <Text style={styles.refreshText}>{loading ? "…" : "تحديث"}</Text>
            </TouchableOpacity>
          </View>
          {alerts.length > 0 ? (
            <YvlCard style={styles.alertCard}>
              <Text style={styles.alertTitle}>مهل تحتاج انتباهك ({alerts.length})</Text>
              {alerts.slice(0, 5).map(({ transaction, state }) => (
                <Text key={transaction.id} style={styles.body}>
                  {transaction.request_number} — {deadlineLabel(state)}
                </Text>
              ))}
            </YvlCard>
          ) : null}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث برقم الطلب أو العميل أو الخدمة…"
            placeholderTextColor={tokens.colors.muted}
            accessibilityLabel="بحث في المعاملات الحكومية"
            style={styles.searchInput}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {["all", ...TRANSACTION_STATUSES].map((status) => (
              <TouchableOpacity
                key={status}
                accessibilityRole="button"
                accessibilityLabel={status === "all" ? "كل الحالات" : TRANSACTION_STATUS_LABELS[status as keyof typeof TRANSACTION_STATUS_LABELS]}
                accessibilityState={{ selected: statusFilter === status }}
                onPress={() => setStatusFilter(status)}
                style={[styles.chip, statusFilter === status && styles.chipActive]}
              >
                <Text style={styles.chipText}>
                  {status === "all" ? "الكل" : TRANSACTION_STATUS_LABELS[status as keyof typeof TRANSACTION_STATUS_LABELS]}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="معاملاتي فقط"
              accessibilityState={{ selected: mineOnly }}
              onPress={() => setMineOnly((v) => !v)}
              style={[styles.chip, mineOnly && styles.chipActive]}
            >
              <Text style={styles.chipText}>معاملاتي</Text>
            </TouchableOpacity>
          </ScrollView>
          {loading ? (
            <ActivityIndicator color={tokens.colors.accentText} size="large" />
          ) : transactions.length === 0 ? (
            <Text style={styles.body}>لا توجد معاملات حكومية في هذه المنظمة بعد.</Text>
          ) : visibleTransactions.length === 0 ? (
            <Text style={styles.body}>لا معاملات مطابقة للبحث أو الفلتر الحالي.</Text>
          ) : (
            visibleTransactions.map((transaction) => {
              const state = deadlineState(transaction);
              const expanded = expandedId === transaction.id;
              return (
              <YvlCard key={transaction.id} style={styles.card}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`تفاصيل الطلب ${transaction.request_number}`}
                  accessibilityState={{ expanded }}
                  onPress={() => setExpandedId(expanded ? null : transaction.id)}
                >
                <View style={styles.cardTop}>
                  <Text style={styles.requestNumber}>{transaction.request_number}</Text>
                  <YvlBadge tone={transaction.status === "returned" ? "danger" : "neutral"}>
                    {TRANSACTION_STATUS_LABELS[transaction.status]}
                  </YvlBadge>
                </View>
                <Text style={styles.body}>
                  {TRANSACTION_AUTHORITY_LABELS[transaction.authority]} ·{" "}
                  {TRANSACTION_TYPE_LABELS[transaction.type]}
                  {transaction.owner_name ? ` · ${transaction.owner_name}` : ""}
                </Text>
                {state.kind !== "none" ? (
                  <Text style={state.kind === "overdue" ? styles.deadlineOverdue : state.kind === "due_soon" ? styles.deadlineSoon : styles.body}>
                    {deadlineLabel(state)}
                  </Text>
                ) : null}
                </TouchableOpacity>
                {expanded ? (
                  <View style={styles.detailBox}>
                    <Text style={styles.body}>نوع/خدمة المعاملة: {transaction.service_name ?? "غير مقروءة"}</Text>
                    <Text style={styles.body}>العميل: {transaction.owner_name ?? "غير مقروء"} · المدينة: {transaction.city ?? "غير مقروءة"}</Text>
                    <Text style={styles.body}>آخر حركة: {transaction.last_movement_text ?? "غير مقروءة"}{transaction.last_movement_at ? ` (${transaction.last_movement_at})` : ""}</Text>
                    <Text style={styles.body}>المهلة: {transaction.deadline_at ?? "بلا مهلة"}</Text>
                    {transaction.notes ? <Text style={styles.body}>ملاحظات: {transaction.notes}</Text> : null}
                    <YvlButton
                      tone="neutral"
                      onPress={() => { setEditing(transaction); setMode("editor"); }}
                      accessibilityLabel={`تعديل المعاملة ${transaction.request_number} والمرفقات`}
                    >
                      <Text style={styles.decisionText}>
                        {canUpdate ? "تعديل المعاملة والمرفقات" : "عرض المعاملة والمرفقات"}
                      </Text>
                    </YvlButton>
                  </View>
                ) : null}
              </YvlCard>
              );
            })
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "flex-start", marginTop: tokens.space.md },
  title: { color: tokens.colors.textPrimary, fontSize: 28, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 6 },
  subtitle: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", marginTop: 4 },
  backButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  backText: { color: tokens.colors.accentText, fontWeight: "800", fontSize: 16 },
  section: { gap: tokens.space.md, marginTop: tokens.space.lg },
  sectionTitle: { color: tokens.colors.textPrimary, fontSize: 21, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space.md },
  sectionTitleInline: { color: tokens.colors.textPrimary, fontSize: 19, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  refreshButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  refreshText: { color: tokens.colors.accentText, fontWeight: "800" },
  body: { color: tokens.colors.textSecondary, textAlign: "auto", writingDirection: "rtl", lineHeight: 22 },
  error: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl", lineHeight: 22, marginTop: tokens.space.md },
  notice: { color: tokens.colors.success, textAlign: "auto", writingDirection: "rtl", lineHeight: 22, marginTop: tokens.space.md },
  card: { gap: tokens.space.sm },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  requestNumber: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17, writingDirection: "ltr" },
  change: { color: tokens.colors.textPrimary, fontWeight: "800", textAlign: "auto", writingDirection: "rtl", fontSize: 16, lineHeight: 24 },
  raw: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 21 },
  decisionRow: { flexDirection: "row", gap: tokens.space.md },
  decisionButton: { flex: 1, minHeight: 48 },
  decisionText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  primaryButton: { minHeight: 54 },
  primaryText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  alertCard: { gap: tokens.space.xs, borderColor: tokens.colors.danger },
  alertTitle: { color: tokens.colors.danger, fontWeight: "900", fontSize: 16, textAlign: "auto", writingDirection: "rtl" },
  searchInput: { minHeight: 48, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, color: tokens.colors.textPrimary, textAlign: "auto", writingDirection: "rtl" },
  chipRow: { gap: tokens.space.sm, paddingVertical: tokens.space.xs },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: tokens.space.md },
  chipActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.surface },
  chipText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  deadlineOverdue: { color: tokens.colors.danger, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  deadlineSoon: { color: tokens.colors.warning, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  detailBox: { gap: tokens.space.xs, marginTop: tokens.space.sm },
});
