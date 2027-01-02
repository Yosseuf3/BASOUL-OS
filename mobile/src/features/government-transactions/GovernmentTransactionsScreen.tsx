import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Share, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../../i18n/LocalizedText";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { Screen } from "../../components/Screen";
import { YvlBadge, YvlButton, YvlCard } from "../../components/yvl-primitives";
import { InsightsCharts } from "../../components/InsightsCharts";
import { buildInsights } from "../../../features/insights/insights-core.mjs";
import type { OrganizationContext } from "../../organizations/context";
import { hasMobilePermission } from "../../permissions/organization";
import {
  applyMobileBaladyAutoSync,
  applyMobileBaladyDecisions,
  listMobileGovernmentTransactions,
  undoMobileBaladySyncBatch,
} from "../../services/governmentTransactions";
import { BaladyWebViewScreen } from "./BaladyWebViewScreen";
import { localizedErrorMessage, localizedText, type MobileLocale } from "../../i18n/language";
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
const KIND_LABELS_EN: Record<BaladySyncReviewItem["kind"], string> = {
  changed: "Changed",
  unchanged: "Unchanged",
  dual_status: "Two statuses — both recorded",
  new_transaction: "New — created automatically",
  unknown_status: "Unknown status — will not be saved",
  duplicate_ours: "Duplicated on our side — needs resolving",
};
// English mirrors of the shared-core Arabic label maps (the core stays
// Arabic for the web; mobile renders by locale, same keys/values).
const STATUS_LABELS_EN: Record<string, string> = {
  draft: "Draft", sent_to_office: "Sent to office", in_office: "In office",
  at_municipality: "At municipality",
  approved_awaiting_payment: "Approved, awaiting payment/issuance",
  completed: "Completed", returned: "Returned", rejected: "Rejected",
  cancelled: "Cancelled",
};
const AUTHORITY_LABELS_EN: Record<string, string> = {
  balady: "Balady", municipality: "Municipality", chamber: "Chamber",
  engineers_authority: "Engineers authority", other: "Other",
};
const TYPE_LABELS_EN: Record<string, string> = {
  survey_decision: "Survey decision", building_license: "Building license",
  structural_license: "Structural license", supervision: "Supervision",
  subdivision: "Subdivision", qualification: "Qualification", other: "Other",
};
const FIELD_LABELS_EN: Record<string, string> = {
  serviceName: "Transaction type/service",
  beneficiaryName: "Client/beneficiary name",
  city: "City/municipality",
  requestDate: "Request creation date",
  lastMovementText: "Last movement",
  lastMovementDate: "Last movement date",
  derivedType: "Type on our side",
};
function deadlineLabelEn(state: { kind: "none" | "done" | "overdue" | "due_soon" | "ok"; hoursLeft: number | null }): string {
  if (state.kind === "none") return "No deadline";
  if (state.kind === "done") return "Completed";
  const hours = Math.abs(state.hoursLeft ?? 0);
  const amount = hours < 1 ? "less than an hour"
    : hours < 48 ? `${Math.round(hours)} hour(s)` : `${Math.round(hours / 24)} day(s)`;
  if (state.kind === "overdue") return `Overdue by ${amount}`;
  if (state.kind === "due_soon") return `Deadline within ${amount}`;
  return `${amount} left`;
}

const CONFIRMABLE = ["changed", "dual_status", "new_transaction"];

export function GovernmentTransactionsScreen({
  context,
  locale = "ar",
  onBack,
}: {
  context: OrganizationContext;
  locale?: MobileLocale;
  onBack: () => void;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const statusLabel = (status: string) =>
    locale === "en" ? (STATUS_LABELS_EN[status] ?? status)
      : TRANSACTION_STATUS_LABELS[status as keyof typeof TRANSACTION_STATUS_LABELS];
  const deadlineText = (state: { kind: "none" | "done" | "overdue" | "due_soon" | "ok"; hoursLeft: number | null }) =>
    locale === "en" ? deadlineLabelEn(state) : deadlineLabel(state);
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
  const governmentInsights = useMemo(() => buildInsights({ governmentTransactions: transactions }).government, [transactions]);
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
      setError(t("تعذر تحميل المعاملات. تحقق من الاتصال ثم حاول مرة أخرى.", "Transactions could not be loaded. Check the connection and try again."));
    } finally {
      setLoading(false);
    }
  }, [context, locale]);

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
        t(`اكتملت المزامنة التلقائية: أُنشئت ${result.summary.created}، حُدّثت ${result.summary.updated}، `
          + `بلا تغيير ${result.summary.unchanged}، استثناءات ${result.summary.exceptions}.`,
          `Automatic sync complete: ${result.summary.created} created, ${result.summary.updated} updated, `
          + `${result.summary.unchanged} unchanged, ${result.summary.exceptions} exception(s).`),
      );
      if (result.failures.length) {
        setError(t(`تعذر حفظ: ${result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("، ")}`, `Could not save: ${result.failures.map((f) => `${f.requestNumber} (${localizedErrorMessage(f.message, locale)})`).join(", ")}`));
      }
      setMode(result.exceptions.length ? "review" : "list");
      await load();
    } catch {
      setError(t("تعذرت المزامنة التلقائية — البنود معروضة للمراجعة اليدوية.", "Automatic sync failed — items are shown for manual review."));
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
      setNotice(t(`تُراجع عن آخر مزامنة (${result.undone}).`, `Last sync undone (${result.undone}).`));
      if (result.failures.length) {
        setError(t(`تعذر التراجع عن: ${result.failures.map((f) => f.requestNumber).join("، ")}`, `Could not undo: ${result.failures.map((f) => f.requestNumber).join(", ")}`));
      }
      await load();
    } catch {
      setError(t("تعذر التراجع عن آخر مزامنة.", "The last sync could not be undone."));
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
      const parts = [t(`حُفظت ${result.saved.length} حالة مؤكدة.`, `${result.saved.length} confirmed status(es) saved.`)];
      if (result.failures.length) {
        parts.push(
          t(`تعذر حفظ: ${result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("، ")}`,
            `Could not save: ${result.failures.map((f) => `${f.requestNumber} (${localizedErrorMessage(f.message, locale)})`).join(", ")}`),
        );
      }
      setNotice(parts.join(" "));
      setReview(null);
      setDecisions({});
      setMode("list");
      await load();
    } catch {
      setError(t("تعذر الحفظ. لم يُحفظ شيء من هذه المراجعة — حاول مرة أخرى.", "Saving failed. Nothing from this review was saved — try again."));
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
    return <BaladyWebViewScreen locale={locale} onBack={() => setMode("list")} onRows={handleRows} />;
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
          <Text style={styles.title}>{t("المعاملات الحكومية", "Government transactions")}</Text>
          <Text style={styles.subtitle}>{context.name}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("رجوع", "Back")}
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backText}>{t("‹ رجوع", "Back ›")}</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {mode === "review" && review ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {autoSync ? t("استثناءات تنتظر قرارك", "Exceptions awaiting your decision") : t("ما تغيّر — راجع قبل الحفظ", "What changed — review before saving")}
          </Text>
          <Text style={styles.body}>
            {autoSync
              ? t("زُومنت البنود النظيفة تلقائياً؛ هذه الاستثناءات وحدها تنتظر قرارك. الحالات غير المعروفة لا تُخمّن ولا تُحفظ.", "Clean items synced automatically; only these exceptions await your decision. Unknown statuses are never guessed or saved.")
              : t("المزامنة التلقائية موقوفة: لم يُحفظ شيء بعد، أكّد كل تغيير تريده. الحالات غير المعروفة لا تُخمّن ولا تُحفظ.", "Automatic sync is off: nothing is saved yet; confirm each change you want. Unknown statuses are never guessed or saved.")}
          </Text>
          {syncSummary ? (
            <Text style={styles.body}>
              {t(`آخر مزامنة: أُنشئت ${syncSummary.created} · حُدّثت ${syncSummary.updated} · بلا تغيير ${syncSummary.unchanged} · استثناءات ${syncSummary.exceptions}`,
                `Last sync: ${syncSummary.created} created · ${syncSummary.updated} updated · ${syncSummary.unchanged} unchanged · ${syncSummary.exceptions} exception(s)`)}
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
                  {locale === "en" ? KIND_LABELS_EN[item.kind] : KIND_LABELS[item.kind]}
                </YvlBadge>
              </View>
              {item.ownerName ? <Text style={styles.body}>{item.ownerName}</Text> : null}
              {CONFIRMABLE.includes(item.kind) && item.mappedStatus ? (
                <Text style={styles.change}>
                  {item.currentStatus
                    ? `${statusLabel(item.currentStatus)} ← `
                    : t("جديدة ← ", "New ← ")}
                  {statusLabel(item.mappedStatus)}
                </Text>
              ) : null}
              <Text style={styles.body}>
                {t("نوع/خدمة المعاملة:", "Transaction type/service:")} {item.serviceName ?? t("غير مقروءة", "Unread")} · {t("العميل:", "Client:")}{" "}
                {item.beneficiaryName ?? t("غير مقروء", "Unread")} · {t("المدينة:", "City:")} {item.city ?? t("غير مقروءة", "Unread")} ·
                {t("تاريخ الإنشاء:", "Created:")} {item.requestDate ?? t("غير مقروء", "Unread")} · {t("آخر حركة:", "Last movement:")}{" "}
                {item.lastMovementText ?? t("غير مقروءة", "Unread")}
                {item.lastMovementDate ? ` (${item.lastMovementDate})` : ""}
              </Text>
              {item.fieldChanges.map((change) => (
                <Text key={change.field} style={styles.body}>
                  {change.isNew ? t("جديد", "New") : t("معدّل", "Changed")} — {locale === "en" ? (FIELD_LABELS_EN[change.field] ?? change.label) : change.label}:{" "}
                  {change.before ? `${change.before} ← ` : ""}{change.after}
                </Text>
              ))}
              {item.kind === "unchanged" && item.currentStatus ? (
                <Text style={styles.body}>
                  {t("بلا تغيير —", "Unchanged —")} {statusLabel(item.currentStatus)}
                </Text>
              ) : null}
              <Text style={styles.raw}>
                {t("حالة بلدي:", "Balady status:")} {item.statuses.map((st) => `«${st.rawStatus}»`).join(t(" ثم ", " then ")) || "—"}
              </Text>
              {item.kind === "duplicate_ours" ? (
                <Text style={styles.body}>
                  {t(`${item.duplicateCount} معاملات بنفس الرقم عندنا — احسم التكرار يدوياً قبل الحفظ.`, `${item.duplicateCount} transactions with the same number on our side — resolve the duplication manually before saving.`)}
                </Text>
              ) : null}
              {CONFIRMABLE.includes(item.kind) ? (
                <View style={styles.decisionRow}>
                  <YvlButton
                    tone={decisions[item.id] === "confirm" ? "accent" : "neutral"}
                    onPress={() =>
                      setDecisions((prev) => ({ ...prev, [item.id]: "confirm" }))
                    }
                    accessibilityLabel={t(`تأكيد تغيير الطلب ${item.requestNumber}`, `Confirm change for request ${item.requestNumber}`)}
                    style={styles.decisionButton}
                  >
                    <Text style={styles.decisionText}>{t("تأكيد", "Confirm")}</Text>
                  </YvlButton>
                  <YvlButton
                    tone={decisions[item.id] === "reject" ? "danger" : "neutral"}
                    onPress={() =>
                      setDecisions((prev) => ({ ...prev, [item.id]: "reject" }))
                    }
                    accessibilityLabel={t(`رفض تغيير الطلب ${item.requestNumber}`, `Reject change for request ${item.requestNumber}`)}
                    style={styles.decisionButton}
                  >
                    <Text style={styles.decisionText}>{t("رفض", "Reject")}</Text>
                  </YvlButton>
                </View>
              ) : null}
            </YvlCard>
          ))}
          {!canUpdate ? (
            <Text style={styles.body}>{t("دورك الحالي للاطّلاع فقط — الحفظ غير متاح.", "Your current role is view-only — saving is not available.")}</Text>
          ) : null}
          <YvlButton
            onPress={() => void saveConfirmed()}
            disabled={confirmedCount === 0 || !canUpdate}
            loading={saving}
            accessibilityLabel={t("حفظ الحالات المؤكدة فقط", "Save confirmed statuses only")}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>{t("حفظ المؤكد", "Save confirmed")} ({confirmedCount})</Text>
          </YvlButton>
          <YvlButton
            tone="neutral"
            onPress={() => {
              setReview(null);
              setDecisions({});
              setMode("list");
            }}
            accessibilityLabel={t("إلغاء المراجعة دون حفظ", "Cancel review without saving")}
          >
            <Text style={styles.decisionText}>{t("إلغاء دون حفظ", "Cancel without saving")}</Text>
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
            accessibilityLabel={t("مزامنة تلقائية", "Automatic sync")}
            disabled={!syncStateRestored}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>
              {t("مزامنة تلقائية:", "Automatic sync:")} {autoSync ? t("مفعّلة", "On") : t("موقوفة", "Off")}
            </Text>
          </YvlButton>
          <Text style={styles.body}>
            {autoSync
              ? t("عند قراءة بلدي تُنشأ الجديدة وتُحدّث الموجودة فوراً دون تأكيد لكل بند، والاستثناءات وحدها تنتظر قرارك. لا حذف تلقائياً أبداً.", "When Balady is read, new items are created and existing ones updated immediately without per-item confirmation; only exceptions await your decision. Nothing is ever deleted automatically.")
              : t("موقوفة: كل قراءة تدخل مراجعة يدوية ولا يُحفظ شيء قبل تأكيدك.", "Off: every read enters manual review and nothing is saved before your confirmation.")}
          </Text>
          {syncSummary ? (
            <Text style={styles.body}>
              {t(`آخر مزامنة: أُنشئت ${syncSummary.created} · حُدّثت ${syncSummary.updated} · بلا تغيير ${syncSummary.unchanged} · استثناءات ${syncSummary.exceptions}`,
                `Last sync: ${syncSummary.created} created · ${syncSummary.updated} updated · ${syncSummary.unchanged} unchanged · ${syncSummary.exceptions} exception(s)`)}
            </Text>
          ) : null}
          {lastBatch.length > 0 ? (
            <YvlButton
              tone="neutral"
              onPress={() => void undoLastSync()}
              disabled={saving}
              accessibilityLabel={t("تراجع عن آخر مزامنة", "Undo last sync")}
            >
              <Text style={styles.decisionText}>{t("تراجع عن آخر مزامنة", "Undo last sync")} ({lastBatch.length})</Text>
            </YvlButton>
          ) : null}
          <YvlButton
            onPress={() => setMode("balady")}
            accessibilityLabel={t("تحديث من بلدي", "Update from Balady")}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>{t("تحديث من بلدي", "Update from Balady")}</Text>
          </YvlButton>
          <Text style={styles.body}>
            {t("يفتح بلدي داخل التطبيق لتسجّل دخولك بنفسك، ثم تقرأ حالات طلباتك بضغطة صريحة وتراجع «ما تغيّر» قبل أي حفظ.", "Opens Balady inside the app so you sign in yourself, then read your request statuses with one explicit tap and review what changed before anything is saved.")}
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
            <Text style={styles.sectionTitleInline}>{t("معاملاتك", "Your transactions")}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t("تحديث القائمة", "Refresh list")}
              onPress={() => void load()}
              style={styles.refreshButton}
            >
              <Text style={styles.refreshText}>{loading ? "…" : t("تحديث", "Refresh")}</Text>
            </TouchableOpacity>
          </View>
          <InsightsCharts locale={locale} titleAr="مؤشرات المعاملات والمهل" titleEn="Transaction and deadline insights" metrics={[{ labelAr: "إجمالي المعاملات", labelEn: "Total transactions", value: governmentInsights.total }, { labelAr: "مهل متأخرة", labelEn: "Overdue deadlines", value: governmentInsights.overdue, tone: "danger" }, { labelAr: "مهل قريبة", labelEn: "Near deadlines", value: governmentInsights.nearDeadline }, { labelAr: "بلا مهلة", labelEn: "No deadline", value: governmentInsights.noDeadline }]} bars={[{ labelAr: "مهل متأخرة", labelEn: "Overdue", value: governmentInsights.overdue, tone: "danger" }, { labelAr: "مهل قريبة", labelEn: "Near deadline", value: governmentInsights.nearDeadline }, { labelAr: "بلا مهلة", labelEn: "No deadline", value: governmentInsights.noDeadline }, { labelAr: "قيد المراجعة", labelEn: "Under review", value: governmentInsights.byStatus.under_review }, { labelAr: "بانتظار مستندات", labelEn: "Awaiting documents", value: governmentInsights.byStatus.awaiting_documents }]} />
        {alerts.length > 0 ? (
            <YvlCard style={styles.alertCard}>
              <Text style={styles.alertTitle}>{t("مهل تحتاج انتباهك", "Deadlines needing your attention")} ({alerts.length})</Text>
              {alerts.slice(0, 5).map(({ transaction, state }) => (
                <Text key={transaction.id} style={styles.body}>
                  {transaction.request_number} — {deadlineText(state)}
                </Text>
              ))}
            </YvlCard>
          ) : null}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("ابحث برقم الطلب أو العميل أو الخدمة…", "Search by request number, client or service…")}
            placeholderTextColor={tokens.colors.muted}
            accessibilityLabel={t("بحث في المعاملات الحكومية", "Search government transactions")}
            style={styles.searchInput}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {["all", ...TRANSACTION_STATUSES].map((status) => (
              <TouchableOpacity
                key={status}
                accessibilityRole="button"
                accessibilityLabel={status === "all" ? t("كل الحالات", "All statuses") : statusLabel(status)}
                accessibilityState={{ selected: statusFilter === status }}
                onPress={() => setStatusFilter(status)}
                style={[styles.chip, statusFilter === status && styles.chipActive]}
              >
                <Text style={styles.chipText}>
                  {status === "all" ? t("الكل", "All") : statusLabel(status)}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t("معاملاتي فقط", "My transactions only")}
              accessibilityState={{ selected: mineOnly }}
              onPress={() => setMineOnly((v) => !v)}
              style={[styles.chip, mineOnly && styles.chipActive]}
            >
              <Text style={styles.chipText}>{t("معاملاتي", "Mine")}</Text>
            </TouchableOpacity>
          </ScrollView>
          {loading ? (
            <ActivityIndicator color={tokens.colors.accentText} size="large" />
          ) : transactions.length === 0 ? (
            <Text style={styles.body}>{t("لا توجد معاملات حكومية في هذه المنظمة بعد.", "No government transactions in this organization yet.")}</Text>
          ) : visibleTransactions.length === 0 ? (
            <Text style={styles.body}>{t("لا معاملات مطابقة للبحث أو الفلتر الحالي.", "No transactions match the current search or filter.")}</Text>
          ) : (
            visibleTransactions.map((transaction) => {
              const state = deadlineState(transaction);
              const expanded = expandedId === transaction.id;
              return (
              <YvlCard key={transaction.id} style={styles.card}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t(`تفاصيل الطلب ${transaction.request_number}`, `Request ${transaction.request_number} details`)}
                  accessibilityState={{ expanded }}
                  onPress={() => setExpandedId(expanded ? null : transaction.id)}
                >
                <View style={styles.cardTop}>
                  <Text style={styles.requestNumber}>{transaction.request_number}</Text>
                  <YvlBadge tone={transaction.status === "returned" ? "danger" : "neutral"}>
                    {statusLabel(transaction.status)}
                  </YvlBadge>
                </View>
                <Text style={styles.body}>
                  {locale === "en" ? (AUTHORITY_LABELS_EN[transaction.authority] ?? transaction.authority) : TRANSACTION_AUTHORITY_LABELS[transaction.authority]} ·{" "}
                  {locale === "en" ? (TYPE_LABELS_EN[transaction.type] ?? transaction.type) : TRANSACTION_TYPE_LABELS[transaction.type]}
                  {transaction.owner_name ? ` · ${transaction.owner_name}` : ""}
                </Text>
                {state.kind !== "none" ? (
                  <Text style={state.kind === "overdue" ? styles.deadlineOverdue : state.kind === "due_soon" ? styles.deadlineSoon : styles.body}>
                    {deadlineText(state)}
                  </Text>
                ) : null}
                </TouchableOpacity>
                {expanded ? (
                  <View style={styles.detailBox}>
                    <Text style={styles.body}>{t("نوع/خدمة المعاملة:", "Transaction type/service:")} {transaction.service_name ?? t("غير مقروءة", "Unread")}</Text>
                    <Text style={styles.body}>{t("العميل:", "Client:")} {transaction.owner_name ?? t("غير مقروء", "Unread")} · {t("المدينة:", "City:")} {transaction.city ?? t("غير مقروءة", "Unread")}</Text>
                    <Text style={styles.body}>{t("آخر حركة:", "Last movement:")} {transaction.last_movement_text ?? t("غير مقروءة", "Unread")}{transaction.last_movement_at ? ` (${transaction.last_movement_at})` : ""}</Text>
                    <Text style={styles.body}>{t("المهلة:", "Deadline:")} {transaction.deadline_at ?? t("بلا مهلة", "No deadline")}</Text>
                    {transaction.notes ? <Text style={styles.body}>{t("ملاحظات:", "Notes:")} {transaction.notes}</Text> : null}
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
  title: { color: tokens.colors.textPrimary, fontSize: 28, fontWeight: "900", textAlign: "auto", marginTop: 6 },
  subtitle: { color: tokens.colors.muted, textAlign: "auto", marginTop: 4 },
  backButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  backText: { color: tokens.colors.accentText, fontWeight: "800", fontSize: 16 },
  section: { gap: tokens.space.md, marginTop: tokens.space.lg },
  sectionTitle: { color: tokens.colors.textPrimary, fontSize: 21, fontWeight: "900", textAlign: "auto" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space.md },
  sectionTitleInline: { color: tokens.colors.textPrimary, fontSize: 19, fontWeight: "900", textAlign: "auto" },
  refreshButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  refreshText: { color: tokens.colors.accentText, fontWeight: "800" },
  body: { color: tokens.colors.textSecondary, textAlign: "auto", lineHeight: 22 },
  error: { color: tokens.colors.danger, textAlign: "auto", lineHeight: 22, marginTop: tokens.space.md },
  notice: { color: tokens.colors.success, textAlign: "auto", lineHeight: 22, marginTop: tokens.space.md },
  card: { gap: tokens.space.sm },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  requestNumber: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17, writingDirection: "ltr" },
  change: { color: tokens.colors.textPrimary, fontWeight: "800", textAlign: "auto", fontSize: 16, lineHeight: 24 },
  raw: { color: tokens.colors.muted, textAlign: "auto", lineHeight: 21 },
  decisionRow: { flexDirection: "row", gap: tokens.space.md },
  decisionButton: { flex: 1, minHeight: 48 },
  decisionText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  primaryButton: { minHeight: 54 },
  primaryText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  alertCard: { gap: tokens.space.xs, borderColor: tokens.colors.danger },
  alertTitle: { color: tokens.colors.danger, fontWeight: "900", fontSize: 16, textAlign: "auto" },
  searchInput: { minHeight: 48, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, color: tokens.colors.textPrimary, textAlign: "auto" },
  chipRow: { gap: tokens.space.sm, paddingVertical: tokens.space.xs },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: tokens.space.md },
  chipActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.surface },
  chipText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  deadlineOverdue: { color: tokens.colors.danger, fontWeight: "900", textAlign: "auto" },
  deadlineSoon: { color: tokens.colors.warning, fontWeight: "900", textAlign: "auto" },
  detailBox: { gap: tokens.space.xs, marginTop: tokens.space.sm },
});
