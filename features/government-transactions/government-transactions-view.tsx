"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, Building2, CheckCircle2, ClipboardList, Clock3, Download, ExternalLink,
  Check, FileText, History, Landmark, Paperclip, Plus, RefreshCw, Search, ShieldCheck, Smartphone, Trash2, Upload, Users, X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Project } from "@/lib/types";
import {
  createProjectFileDownloadUrl, listProjectFiles, type ProjectFile,
} from "@/lib/projects/project-file-service";
import {
  ATTACHMENT_STATUSES, ATTACHMENT_STATUS_LABELS,
  TRANSACTION_AUTHORITIES, TRANSACTION_AUTHORITY_LABELS,
  TRANSACTION_STATUSES, TRANSACTION_STATUS_LABELS,
  TRANSACTION_TYPES, TRANSACTION_TYPE_LABELS,
  deadlineAlerts, deadlineLabel, deadlineState, filterTransactions, kanbanColumns,
  parseTransactionCsv, transactionKey,
  type GovernmentAttachmentStatus, type GovernmentTransaction,
  type GovernmentTransactionAttachment, type GovernmentTransactionEvent,
  type GovernmentTransactionInput, type GovernmentTransactionStatus,
} from "./government-transactions-core.mjs";
import {
  applyBaladyAutoSyncBatch, applyBaladySyncDecisions, createGovernmentTransaction,
  deleteGovernmentTransaction, deleteTransactionAttachment,
  importGovernmentTransactions, listGovernmentTransactions, listMyTasks,
  listTransactionAttachments, listTransactionEvents, loadGovernmentContext, memberLabel,
  saveTransactionAttachment, undoBaladySyncBatch, updateGovernmentTransaction,
  type GovernmentWorkspaceContext, type MyTask,
} from "./government-transaction-service";
import {
  BALADY_PORTAL_URL, buildBaladySyncReview, parseBaladySessionPaste,
  type BaladyAutoSyncSummary, type BaladySyncDecision, type BaladySyncReviewItem,
  type BaladySyncUndoRecord,
} from "./balady-sync-core.mjs";
import {
  decodeBaladyAssistantHash, detectBaladyAssistantInstallSurface,
} from "./balady-assistant-core.mjs";
import { baladyXlsxToCsv } from "./balady-xlsx-core.mjs";
import {
  BALADY_EXTENSION_BASE_PATH, BALADY_EXTENSION_DOWNLOAD_NAME,
  BALADY_EXTENSION_FILES, BALADY_EXTENSION_FOLDER_NAME, buildStoreZip,
} from "./balady-extension-core.mjs";
import styles from "./government-transactions.module.css";

type Tab = "board" | "mine" | "my-tasks";

const emptyInput: GovernmentTransactionInput = {
  type: "building_license", authority: "balady", status: "sent_to_office",
  request_number: "", owner_name: null, project_id: null, assignee_id: null,
  received_date: null, deadline_at: null, external_url: null, notes: null,
};

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar-SA", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    .format(new Date(value));
}

export function GovernmentTransactionsView({ projects }: { projects: Project[] }) {
  const [context, setContext] = useState<GovernmentWorkspaceContext | null>(null);
  const [transactions, setTransactions] = useState<GovernmentTransaction[]>([]);
  const [myTasks, setMyTasks] = useState<MyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("board");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [authorityFilter, setAuthorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [quick, setQuick] = useState<GovernmentTransactionInput>(emptyInput);
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [events, setEvents] = useState<GovernmentTransactionEvent[]>([]);
  const [attachments, setAttachments] = useState<GovernmentTransactionAttachment[]>([]);
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([]);
  const [newAttachment, setNewAttachment] = useState("");
  const [csvText, setCsvText] = useState("");
  const [csvResult, setCsvResult] = useState<{ rows: GovernmentTransactionInput[]; errors: { line: number; message: string }[] } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncReview, setSyncReview] = useState<BaladySyncReviewItem[] | null>(null);
  const [syncDecisions, setSyncDecisions] = useState<Record<string, BaladySyncDecision>>({});
  // Auto-sync ON by default (owner decision 2026-12-30: no per-item
  // manual confirmation). Turning it off restores the manual review.
  const [autoSync, setAutoSync] = useState(true);
  const [syncSummary, setSyncSummary] = useState<BaladyAutoSyncSummary | null>(null);
  const [lastSyncBatch, setLastSyncBatch] = useState<BaladySyncUndoRecord[]>([]);
  const [pendingAssistantText, setPendingAssistantText] = useState<string | null>(null);
  // Successive page reads merge into ONE review (dedupe by number in
  // the parser); decisions already taken survive the merge.
  const [syncSourceText, setSyncSourceText] = useState("");
  // The Chrome extension installs from a computer browser only.
  // Detect once; default "mobile" until detected so a phone never
  // flashes the desktop install steps.
  const [installSurface, setInstallSurface] = useState<"mobile" | "desktop">("mobile");
  const [downloadingExtension, setDownloadingExtension] = useState(false);

  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const selected = transactions.find((t) => t.id === selectedId) ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { setError("يلزم تسجيل الدخول."); return; }
      const ctx = await loadGovernmentContext(data.session);
      setContext(ctx);
      if (!ctx) {
        setTransactions([]);
        setError("لا توجد منظمة نشطة مرتبطة بحسابك، لذلك لا تُعرض أي معاملات.");
        return;
      }
      const [rows, tasks] = await Promise.all([
        listGovernmentTransactions(ctx.organizationId),
        listMyTasks(ctx).catch(() => [] as MyTask[]),
      ]);
      setTransactions(rows);
      setMyTasks(tasks);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "تعذر تحميل المعاملات الحكومية.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("basoul.baladyAutoSync");
      if (saved !== null) setAutoSync(saved === "1");
    } catch { /* default stays on */ }
  }, []);

  function toggleAutoSync(next: boolean) {
    setAutoSync(next);
    try { window.localStorage.setItem("basoul.baladyAutoSync", next ? "1" : "0"); } catch { /* ignore */ }
  }

  // Balady extension intake: the popup opens OS with extracted rows
  // in the URL fragment. Read them once, wipe the fragment from the
  // address bar/history immediately, and hold the rows until the
  // organization context and transactions are loaded for matching.
  useEffect(() => {
    const intake = () => {
      const text = decodeBaladyAssistantHash(window.location.hash);
      if (!text) return;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setSyncOpen(true);
      setPendingAssistantText(text);
      setNotice("وصلت قائمة بلدي أعمال من الإضافة — تُزامَن تلقائياً والاستثناءات وحدها تنتظر قرارك.");
    };
    intake();
    window.addEventListener("hashchange", intake);
    return () => window.removeEventListener("hashchange", intake);
  }, []);

  useEffect(() => {
    setInstallSurface(detectBaladyAssistantInstallSurface({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
      coarsePointer: window.matchMedia("(pointer: coarse)").matches,
      viewportWidth: window.innerWidth,
    }));
  }, []);

  // Primary flow: one press opens Balady in a new tab (the owner signs
  // in there themselves) and shows the extension steps here. After
  // login, one press on the extension popup sends the visible rows
  // back to this tab's «ما تغيّر» review — no copy, no paste.
  const openBaladySync = useCallback(() => {
    if (syncOpen) {
      setSyncOpen(false);
      return;
    }
    setSyncOpen(true);
    window.open(BALADY_PORTAL_URL, "_blank", "noopener,noreferrer");
    setNotice(
      "فتحنا بلدي في تبويب جديد — سجّل دخولك بنفسك وادخل «طلباتي»، ثم اضغط أيقونة إضافة «تحديث بلدي في OS» وزر القراءة فيها. أول مرة؟ خطوات التثبيت مرة واحدة بالأسفل.",
    );
  }, [syncOpen]);

  // Bundle the extension package (same-origin files) into a .zip in
  // the browser so it downloads from this tab itself.
  const downloadExtensionPackage = useCallback(async () => {
    setDownloadingExtension(true);
    setError(null);
    try {
      const entries = await Promise.all(
        BALADY_EXTENSION_FILES.map(async (name) => {
          const response = await fetch(`${BALADY_EXTENSION_BASE_PATH}/${name}`);
          if (!response.ok) throw new Error(name);
          return {
            name: `${BALADY_EXTENSION_FOLDER_NAME}/${name}`,
            data: new Uint8Array(await response.arrayBuffer()),
          };
        }),
      );
      const blob = new Blob([buildStoreZip(entries) as BlobPart], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = BALADY_EXTENSION_DOWNLOAD_NAME;
      link.click();
      URL.revokeObjectURL(url);
      setNotice("نُزّلت حزمة الإضافة ✓ — فك ضغطها ثم أكمل خطوة التثبيت التالية.");
    } catch {
      setError("تعذر تنزيل حزمة الإضافة من هنا — حدّث الصفحة وحاول مرة أخرى.");
    } finally {
      setDownloadingExtension(false);
    }
  }, []);

  useEffect(() => {
    if (!context || !selected) { setEvents([]); setAttachments([]); setProjectFiles([]); return; }
    let cancelled = false;
    void (async () => {
      try {
        const [eventRows, attachmentRows, files] = await Promise.all([
          listTransactionEvents(context, selected.id),
          listTransactionAttachments(context, selected.id),
          selected.project_id ? listProjectFiles(selected.project_id).catch(() => [] as ProjectFile[]) : Promise.resolve([] as ProjectFile[]),
        ]);
        if (cancelled) return;
        setEvents(eventRows);
        setAttachments(attachmentRows);
        setProjectFiles(files);
      } catch (detailError) {
        if (!cancelled) setError(detailError instanceof Error ? detailError.message : "تعذر تحميل تفاصيل المعاملة.");
      }
    })();
    return () => { cancelled = true; };
  }, [context, selected]);

  const visible = useMemo(() => filterTransactions(transactions, {
    type: typeFilter,
    authority: authorityFilter,
    assigneeId: assigneeFilter,
    query,
    mineOnly: tab === "mine",
    currentUserId: context?.currentUserId ?? null,
  }), [transactions, typeFilter, authorityFilter, assigneeFilter, query, tab, context]);

  const { columns, unplaced } = useMemo(() => kanbanColumns(visible), [visible]);
  const alerts = useMemo(() => deadlineAlerts(transactions), [transactions]);

  async function run(action: () => Promise<void>, success: string) {
    setSaving(true);
    setError(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "تعذر تنفيذ العملية.");
    } finally {
      setSaving(false);
    }
  }

  async function submitQuick(event: FormEvent) {
    event.preventDefault();
    if (!context) return;
    await run(async () => {
      const created = await createGovernmentTransaction(context, quick, projectIds);
      setQuick(emptyInput);
      setSelectedId(created.id);
    }, "أُضيفت المعاملة مع قائمة مرفقاتها المطلوبة.");
  }

  async function moveTo(transaction: GovernmentTransaction, status: GovernmentTransactionStatus) {
    if (!context || transaction.status === status) return;
    await run(async () => {
      await updateGovernmentTransaction(context, transaction.id, { ...transaction, status }, projectIds);
    }, `نُقلت المعاملة إلى «${TRANSACTION_STATUS_LABELS[status]}».`);
  }

  function previewCsv(text: string) {
    setCsvText(text);
    setCsvResult(parseTransactionCsv(text, {
      existingKeys: new Set(transactions.map(transactionKey)),
    }));
  }

  async function importCsv() {
    if (!context || !csvResult?.rows.length) return;
    await run(async () => {
      const result = await importGovernmentTransactions(context, csvResult.rows);
      setCsvText("");
      setCsvResult(null);
      if (result.failures.length) {
        throw new Error(
          `استُوردت ${result.inserted} معاملة، وفشلت ${result.failures.length}: `
          + result.failures.map((f) => `${f.request_number} (${f.message})`).join("؛ "),
        );
      }
    }, "اكتمل استيراد المعاملات.");
  }

  // Balady session sync. Auto-sync ON (default): clean items
  // create/update immediately, only exceptions wait for a decision,
  // and a summary + undo are shown after saving. OFF: the old manual
  // per-item review. Nothing is ever auto-deleted either way.
  async function analyzeSync(text: string, merge = true) {
    if (!context) { setSyncReview(null); return; }
    if (autoSync) {
      const parsed = parseBaladySessionPaste(text);
      const review = buildBaladySyncReview(parsed, transactions, context.organizationId);
      setSyncDecisions({});
      setSaving(true);
      setError(null);
      try {
        const result = await applyBaladyAutoSyncBatch(context, transactions, review, projectIds);
        setSyncSummary(result.summary);
        setLastSyncBatch(result.saved);
        // Only exceptions remain on screen, awaiting a decision.
        setSyncReview(result.exceptions.length ? result.exceptions : null);
        setNotice(
          `اكتملت المزامنة التلقائية: أُنشئت ${result.summary.created}، حُدّثت ${result.summary.updated}، `
          + `بلا تغيير ${result.summary.unchanged}، استثناءات ${result.summary.exceptions}. `
          + "سجل «ما تغيّر» محفوظ في أحداث كل معاملة، ويمكنك التراجع عن هذه الدفعة.",
        );
        if (result.failures.length) {
          setError(`تعذر حفظ: ${result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("؛ ")}`);
        }
        await load();
      } catch (syncError) {
        setError(syncError instanceof Error ? syncError.message : "تعذرت المزامنة التلقائية.");
        setSyncReview(review);
      } finally {
        setSaving(false);
      }
      return;
    }
    const combined = merge && syncSourceText ? `${syncSourceText}\n${text}` : text;
    setSyncSourceText(combined);
    const parsed = parseBaladySessionPaste(combined);
    setSyncReview(buildBaladySyncReview(parsed, transactions, context.organizationId));
    if (!merge) setSyncDecisions({});
  }

  async function importBaladyExportFile(file: File) {
    try {
      const text = /\.xlsx$/i.test(file.name)
        ? await baladyXlsxToCsv(await file.arrayBuffer())
        : await file.text();
      setSyncOpen(true);
      await analyzeSync(text, false);
      if (!autoSync) {
        setNotice("قُرئ ملف تصدير بلدي إلى مراجعة «ما تغيّر» — راجع وأكّد قبل أي حفظ أو إنشاء.");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "تعذر قراءة ملف التصدير.");
    }
  }

  async function undoLastSync() {
    if (!context || !lastSyncBatch.length) return;
    await run(async () => {
      const result = await undoBaladySyncBatch(context, lastSyncBatch, projectIds);
      setLastSyncBatch([]);
      setSyncSummary(null);
      if (result.failures.length) {
        throw new Error(
          `تُراجع عن ${result.undone}، وتعذر ${result.failures.length}: `
          + result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("؛ "),
        );
      }
    }, "تُراجع عن آخر مزامنة: حُذف ما أُنشئ فيها واستُعيدت الحالات والحقول السابقة.");
  }

  const confirmedSyncCount = (syncReview ?? [])
    .filter((item) => ["changed", "dual_status", "new_transaction"].includes(item.kind)
      && syncDecisions[item.id] === "confirm").length;

  // Extension rows go through the parser/matcher/review — one analysis
  // path, one human gate before saving.
  useEffect(() => {
    if (!pendingAssistantText || !context || loading) return;
    void analyzeSync(pendingAssistantText);
    setPendingAssistantText(null);
    // analyzeSync reads current transactions; run once when ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAssistantText, context, loading]);

  async function saveConfirmedSync() {
    if (!context || !syncReview || confirmedSyncCount === 0) return;
    await run(async () => {
      const result = await applyBaladySyncDecisions(
        context, transactions, syncReview, syncDecisions, projectIds,
      );
      if (result.failures.length) {
        throw new Error(
          `حُفظت ${result.saved.length} حالة مؤكدة، وفشلت ${result.failures.length}: `
          + result.failures.map((f) => `${f.requestNumber} (${f.message})`).join("؛ "),
        );
      }
      setSyncReview(null);
      setSyncDecisions({});
      setSyncSourceText("");
    }, `حُفظت ${confirmedSyncCount} معاملة مؤكدة من بلدي (تحديثاً أو إنشاءً).`);
  }

  if (loading && !context) {
    return <section className={styles.panel}><p className={styles.muted}>جارٍ تحميل المعاملات الحكومية…</p></section>;
  }

  return (
    <section className={styles.panel} dir="rtl">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}><Landmark size={15} /> GOVERNMENT TRANSACTIONS</span>
          <h2>المعاملات الحكومية</h2>
          <p className={styles.muted}>
            متابعة يدوية لمعاملات بلدي والجهات داخل منظمتك فقط — بلا تكامل رسمي وبلا بيانات دخول.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={openBaladySync}
            aria-expanded={syncOpen}
          >
            <RefreshCw size={16} /> تحديث من بلدي
          </button>
          <button type="button" className={styles.ghostButton} onClick={() => void load()} disabled={loading}>
            <RefreshCw size={16} /> تحديث القائمة
          </button>
        </div>
      </header>

      {error && <div className={styles.error} role="alert"><AlertTriangle size={17} /> {error}</div>}
      {notice && !error && <div className={styles.notice} role="status"><CheckCircle2 size={17} /> {notice}</div>}

      {alerts.length > 0 && (
        <div className={styles.alerts} role="alert">
          <strong><Clock3 size={16} /> تنبيهات المهلة ({alerts.length})</strong>
          <ul>
            {alerts.slice(0, 6).map(({ transaction, state }) => (
              <li key={transaction.id}>
                <button type="button" onClick={() => setSelectedId(transaction.id)}>
                  {TRANSACTION_TYPE_LABELS[transaction.type]} · {transaction.request_number}
                  {transaction.owner_name ? ` · ${transaction.owner_name}` : ""} — {deadlineLabel(state)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <nav className={styles.tabs} aria-label="عروض المعاملات">
        <button type="button" className={tab === "board" ? styles.activeTab : ""} onClick={() => setTab("board")}>لوحة الحالات</button>
        <button type="button" className={tab === "mine" ? styles.activeTab : ""} onClick={() => setTab("mine")}>
          معاملاتي ({transactions.filter((t) => t.assignee_id === context?.currentUserId).length})
        </button>
        <button type="button" className={tab === "my-tasks" ? styles.activeTab : ""} onClick={() => setTab("my-tasks")}>
          مهامي ({myTasks.length})
        </button>
      </nav>

      {tab === "my-tasks" ? (
        <div className={styles.taskList}>
          {myTasks.length === 0
            ? <p className={styles.muted}><ClipboardList size={16} /> لا مهام مسندة إليك في هذه المنظمة.</p>
            : myTasks.map((task) => (
              <article key={task.id} className={styles.taskRow}>
                <div>
                  <strong>{task.title}</strong>
                  <small>{projects.find((p) => p.id === task.project_id)?.name ?? "مشروع"} · {task.status} · {task.priority}</small>
                </div>
                <span>{task.due_date ? `الاستحقاق ${task.due_date}` : "بلا استحقاق"}</span>
              </article>
            ))}
        </div>
      ) : (
        <>
          <div className={styles.filters}>
            <label className={styles.search}>
              <Search size={16} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث برقم الطلب أو المالك…" aria-label="بحث" />
            </label>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="فلتر النوع">
              <option value="all">كل الأنواع</option>
              {TRANSACTION_TYPES.map((type) => <option key={type} value={type}>{TRANSACTION_TYPE_LABELS[type]}</option>)}
            </select>
            <select value={authorityFilter} onChange={(e) => setAuthorityFilter(e.target.value)} aria-label="فلتر الجهة">
              <option value="all">كل الجهات</option>
              {TRANSACTION_AUTHORITIES.map((authority) => <option key={authority} value={authority}>{TRANSACTION_AUTHORITY_LABELS[authority]}</option>)}
            </select>
            <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} aria-label="فلتر المهندس">
              <option value="all">كل المهندسين</option>
              <option value="unassigned">غير مسندة</option>
              {context?.members.map((member) => (
                <option key={member.user_id} value={member.user_id}>{memberLabel(context, member.user_id)}</option>
              ))}
            </select>
          </div>

          <form className={styles.quickForm} onSubmit={submitQuick}>
            <strong><Plus size={16} /> إدخال سريع</strong>
            <input
              value={quick.request_number}
              onChange={(e) => setQuick({ ...quick, request_number: e.target.value })}
              placeholder="الصق رقم الطلب/الرخصة *"
              aria-label="رقم الطلب"
              required
            />
            <select value={quick.type} onChange={(e) => setQuick({ ...quick, type: e.target.value as GovernmentTransactionInput["type"] })} aria-label="النوع">
              {TRANSACTION_TYPES.map((type) => <option key={type} value={type}>{TRANSACTION_TYPE_LABELS[type]}</option>)}
            </select>
            <select value={quick.authority} onChange={(e) => setQuick({ ...quick, authority: e.target.value as GovernmentTransactionInput["authority"] })} aria-label="الجهة">
              {TRANSACTION_AUTHORITIES.map((authority) => <option key={authority} value={authority}>{TRANSACTION_AUTHORITY_LABELS[authority]}</option>)}
            </select>
            <input
              value={quick.owner_name ?? ""}
              onChange={(e) => setQuick({ ...quick, owner_name: e.target.value || null })}
              placeholder="المالك"
              aria-label="المالك"
            />
            <select
              value={quick.assignee_id ?? ""}
              onChange={(e) => setQuick({ ...quick, assignee_id: e.target.value || null })}
              aria-label="المهندس المسؤول"
            >
              <option value="">المهندس المسؤول…</option>
              {context?.members.map((member) => (
                <option key={member.user_id} value={member.user_id}>{memberLabel(context, member.user_id)}</option>
              ))}
            </select>
            <input
              type="datetime-local"
              aria-label="المهلة"
              onChange={(e) => setQuick({ ...quick, deadline_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
            />
            <button type="submit" className={styles.primaryButton} disabled={saving || !context}>إضافة</button>
          </form>

          <details className={styles.importBox}>
            <summary><Upload size={16} /> استيراد CSV</summary>
            <p className={styles.muted}>
              الترويسة: النوع، رقم الطلب، الجهة، المالك، الحالة، المهلة، تاريخ الاستلام، رابط بلدي، ملاحظات.
              تُقبل التسميات العربية أو المفاتيح الإنجليزية، وتظهر أخطاء كل سطر قبل الاستيراد.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              aria-label="ملف CSV"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void file.text().then(previewCsv);
              }}
            />
            <textarea
              value={csvText}
              onChange={(e) => previewCsv(e.target.value)}
              placeholder={"النوع,رقم الطلب,الجهة,المالك,الحالة,المهلة\nرخصة بناء,123456,بلدي,اسم المالك,داخل المكتب,2027-01-05"}
              rows={5}
              aria-label="نص CSV"
            />
            {csvResult && (
              <div>
                <p>صفوف صالحة: <strong>{csvResult.rows.length}</strong> · أخطاء: <strong>{csvResult.errors.length}</strong></p>
                {csvResult.errors.length > 0 && (
                  <ul className={styles.csvErrors}>
                    {csvResult.errors.slice(0, 20).map((csvError, index) => (
                      <li key={index}>السطر {csvError.line}: {csvError.message}</li>
                    ))}
                  </ul>
                )}
                <button type="button" className={styles.primaryButton} disabled={saving || csvResult.rows.length === 0} onClick={() => void importCsv()}>
                  استيراد {csvResult.rows.length} معاملة
                </button>
              </div>
            )}
          </details>

          {syncOpen && (
            <section className={styles.syncBox} aria-label="تحديث الحالات من بلدي">
              <strong><Landmark size={16} /> تحديث من بلدي — بجلسة دخولك أنت</strong>
              <div className={styles.extensionBox}>
                <strong>إضافة Chrome «تحديث بلدي في OS» — الطريقة الأساسية، تُثبَّت مرة واحدة</strong>
                <p className={styles.muted}>
                  بعد التثبيت تصبح الخطوات: «تحديث من بلدي» هنا يفتح بلدي أعمال ← تسجّل دخولك
                  بنفسك وتدخل «طلباتي» ← تضغط أيقونة الإضافة وزر القراءة فيها ← تصل
                  الطلبات إلى OS هنا وتُزامَن تلقائياً: تُنشأ الجديدة وتُحدّث
                  الموجودة دون تأكيد لكل بند، والاستثناءات وحدها تنتظر قرارك.
                </p>
                <div className={styles.extensionVisual} aria-hidden="true">
                  <div className={styles.extensionVisualCard}>
                    <span className={styles.extensionVisualStep}>١</span>
                    <Download size={22} />
                    <span>نزّل الحزمة وفك ضغطها</span>
                  </div>
                  <div className={styles.extensionVisualCard}>
                    <span className={styles.extensionVisualStep}>٢</span>
                    <span dir="ltr" className={styles.extensionVisualCode}>chrome://extensions</span>
                    <span>وضع المطور ← تحميل غير مضغوط</span>
                  </div>
                  <div className={styles.extensionVisualCard}>
                    <span className={styles.extensionVisualStep}>٣</span>
                    <ShieldCheck size={22} />
                    <span>ثبّت الأيقونة، واضغطها داخل بلدي</span>
                  </div>
                </div>
                {installSurface === "mobile" ? (
                  <p className={styles.installWarning} role="note">
                    <Smartphone size={16} /> إضافة Chrome تُثبَّت من متصفح كمبيوتر فقط.
                    افتح هذه الصفحة على كمبيوترك مرة واحدة للتثبيت، أو استخدم
                    مساعد الجوال داخل تطبيق OS.
                  </p>
                ) : (
                  <ol className={styles.syncSteps}>
                    <li>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void downloadExtensionPackage()}
                        disabled={downloadingExtension}
                      >
                        <Download size={15} />
                        {downloadingExtension ? "جارٍ تجهيز الحزمة…" : "١ — تنزيل حزمة الإضافة"}
                      </button>{" "}
                      ثم فك ضغطها في مجلد ثابت لا تحذفه لاحقاً (داخله مجلد
                      <span dir="ltr"> basoul-balady-extension</span>).
                    </li>
                    <li>
                      افتح في Chrome العنوان <span dir="ltr">chrome://extensions</span>،
                      وفعّل «وضع المطور» (Developer mode) أعلى الصفحة، ثم اضغط
                      «تحميل غير مضغوط» (Load unpacked) واختر مجلد الإضافة المفكوك
                      (الذي فيه <span dir="ltr">manifest.json</span>).
                    </li>
                    <li>
                      ثبّت أيقونة «تحديث بلدي في OS» في شريط الأدوات: أيقونة القطعة
                      ثم الدبوس بجانب الإضافة — لتصل إليها بضغطة واحدة.
                    </li>
                    <li>
                      الاستخدام كل مرة: اضغط «تحديث من بلدي» في OS فيفتح بلدي أعمال، سجّل
                      دخولك بنفسك (نفاذ/رمز التحقق يبقيان في بلدي)، ادخل «طلباتي»،
                      اضغط أيقونة الإضافة ثم «قراءة الطلبات الظاهرة وإرسالها إلى OS».
                    </li>
                    <li>
                      تصل القراءة هنا فتُزامَن تلقائياً ويظهر ملخص (أُنشئت/حُدّثت/
                      بلا تغيير/استثناءات) مع زر تراجع عن الدفعة. الاستثناءات
                      وحدها — حالة غير معروفة، حالتان مختلفتان، تكرار عندنا —
                      تنتظر قرارك، والحالات غير المعروفة لا تُخمَّن أبداً.
                    </li>
                  </ol>
                )}
                <p className={styles.muted}>
                  حدود صريحة: التثبيت يدوي بوضع المطور حتى نشر الإضافة في متجر
                  Chrome. تعمل فقط بضغطتك داخل صفحة بلدي (نافذة منبثقة فقط — لا
                  خلفية ولا جدولة)، بأذونات <span dir="ltr">activeTab</span> و
                  <span dir="ltr"> scripting</span> فقط. ترسل إلى OS هذا ما هو ظاهر
                  في بطاقة كل طلب: الرقم، نوع/خدمة المعاملة، اسم العميل/المستفيد،
                  المدينة/الأمانة، تاريخ الإنشاء، والحالة وآخر حركة — وهي بيانات
                  منظمتك، وتُزامَن تلقائياً عند وصولها (يمكن إيقاف المزامنة
                  التلقائية أدناه للعودة للمراجعة اليدوية)، ولا كلمة مرور أبداً.
                  تقرأ الظاهر في الصفحة الحالية فقط؛ إن كانت القائمة مقسّمة صفحات
                  أو تمريراً، قلّب/مرّر ثم اضغط قراءة جديدة — كل قراءة دفعة
                  مزامنة مستقلة بملخصها وتراجعها. أو استورد ملف تصدير بلدي
                  (XLSX/CSV) لبذر كامل بنفس المزامنة.
                </p>
              </div>
              <div className={styles.extensionBox}>
                <strong>أو استورد ملف تصدير بلدي (XLSX/CSV)</strong>
                <p className={styles.muted}>
                  ملف «كل الطلبات» من بلدي أعمال بأعمدة رقم/خدمة/مدينة/مستفيد/حالة/تاريخ
                  يدخل نفس المزامنة: الموجود يُحدَّث والجديد يُنشأ تلقائياً،
                  والاستثناءات وحدها تنتظر قرارك. الملف يُقرأ في متصفحك فقط
                  ولا يُرفع لأي جهة.
                </p>
                <input
                  type="file"
                  accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  aria-label="ملف تصدير بلدي"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void importBaladyExportFile(file);
                    e.target.value = "";
                  }}
                />
              </div>
              <div className={styles.extensionBox}>
                <label>
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={(e) => toggleAutoSync(e.target.checked)}
                  />{" "}
                  <strong>مزامنة تلقائية</strong>
                </label>
                <p className={styles.muted}>
                  {autoSync
                    ? "مفعّلة: عند وصول قراءة الإضافة أو استيراد التصدير تُنشأ المعاملات الجديدة وتُحدّث الموجودة فوراً دون تأكيد لكل بند، ويظهر ملخص النتيجة. الاستثناءات وحدها (حالة غير معروفة، حالتان مختلفتان حقيقيتان، رقم مكرر عندنا، حقل ملوث/ناقص جوهرياً) تنتظر قرارك. لا حذف تلقائياً أبداً، ويمكن التراجع عن آخر دفعة."
                    : "موقوفة: كل قراءة تدخل مراجعة «ما تغيّر» اليدوية، ولا يُحفظ أي شيء قبل تأكيدك بنداً بنداً."}
                </p>
                {syncSummary && (
                  <p>
                    آخر مزامنة: أُنشئت <strong>{syncSummary.created}</strong>
                    {" · "}حُدّثت <strong>{syncSummary.updated}</strong>
                    {" · "}بلا تغيير {syncSummary.unchanged}
                    {" · "}استثناءات {syncSummary.exceptions}
                    {lastSyncBatch.length > 0 && (
                      <>
                        {" "}
                        <button type="button" className={styles.ghostButton} disabled={saving} onClick={() => void undoLastSync()}>
                          تراجع عن آخر مزامنة ({lastSyncBatch.length})
                        </button>
                      </>
                    )}
                  </p>
                )}
              </div>
              {syncReview && (
                <div className={styles.syncReview} aria-label="مراجعة ما تغيّر من بلدي">
                  <p>
                    متغيّرة: <strong>{syncReview.filter((i) => i.kind === "changed").length}</strong>
                    {" · "}بلا تغيير: {syncReview.filter((i) => i.kind === "unchanged").length}
                    {" · "}حالة غير معروفة: {syncReview.filter((i) => i.kind === "unknown_status").length}
                    {" · "}جديدة: {syncReview.filter((i) => i.kind === "new_transaction").length}
                    {" · "}بحالتين تُسجلان معاً: {syncReview.filter((i) => i.kind === "dual_status").length}
                    {" · "}مكررة عندنا تحتاج حسماً: {syncReview.filter((i) => i.kind === "duplicate_ours").length}
                  </p>
                  {syncReview.length === 0 && (
                    <p className={styles.muted}>لم يُستخرج أي رقم طلب بحالة من المحتوى الواصل. تأكد أنك في قائمة الطلبات نفسها.</p>
                  )}
                  <ul className={styles.syncList}>
                    {syncReview.map((item) => (
                      <li key={item.id} className={styles.syncItem}>
                        <div>
                          <strong>{item.requestNumber}</strong>
                          {item.isNew ? <small> · جديدة</small> : null}
                          <small className={styles.muted}>
                            {" "}حالة بلدي: {item.statuses.map((st) => `«${st.rawStatus}»`).join(" ثم ") || "—"}
                          </small>
                          <div className={styles.muted}>
                            نوع/خدمة المعاملة: {item.serviceName ?? "غير مقروءة"}
                            {" · "}اسم العميل/المستفيد: {item.beneficiaryName ?? "غير مقروء"}
                            {" · "}المدينة/الأمانة: {item.city ?? "غير مقروءة"}
                            {" · "}تاريخ الإنشاء: {item.requestDate ?? "غير مقروء"}
                            {" · "}آخر حركة: {item.lastMovementText ?? "غير مقروءة"}
                            {item.lastMovementDate ? ` (${item.lastMovementDate})` : ""}
                          </div>
                          {item.fieldChanges.length > 0 && (
                            <div>
                              {item.fieldChanges.map((change) => (
                                <div key={change.field}>
                                  {change.isNew ? "جديد" : "معدّل"} — {change.label}:{" "}
                                  {change.before ? `${change.before} ← ` : ""}{change.after}
                                </div>
                              ))}
                            </div>
                          )}
                          <div>
                            {item.kind === "changed" && item.currentStatus && item.mappedStatus && (
                              <span>{TRANSACTION_STATUS_LABELS[item.currentStatus]} ← {TRANSACTION_STATUS_LABELS[item.mappedStatus]}</span>
                            )}
                            {item.kind === "unchanged" && item.currentStatus && (
                              <span className={styles.muted}>بلا تغيير — {TRANSACTION_STATUS_LABELS[item.currentStatus]}</span>
                            )}
                            {item.kind === "unknown_status" && (
                              <span className={styles.deadlineWarn}>حالة غير معروفة — لن تُخمَّن ولن تُحفظ؛ حدّثها يدوياً إن لزم.</span>
                            )}
                            {item.kind === "new_transaction" && item.mappedStatus && (
                              <span>غير موجودة عندنا — تُنشأ بحالة {TRANSACTION_STATUS_LABELS[item.mappedStatus]} ونوع {TRANSACTION_TYPE_LABELS[item.derivedType]}.</span>
                            )}
                            {item.kind === "dual_status" && item.mappedStatus && (
                              <span>حالتان من بلدي لنفس الرقم — تُسجلان معاً في السجل، والأخيرة ({TRANSACTION_STATUS_LABELS[item.mappedStatus]}) هي الحالية{item.isNew ? "، وتُنشأ المعاملة" : ""}.</span>
                            )}
                            {"exceptionReason" in item && item.exceptionReason ? (
                              <span className={styles.deadlineWarn}>استثناء: {String(item.exceptionReason)} — ينتظر قرارك.</span>
                            ) : null}
                            {item.kind === "duplicate_ours" && (
                              <span className={styles.deadlineWarn}>
                                رقم مكرر عندنا ({item.duplicateCount} معاملات بنفس الرقم في منظمتك) — يحتاج حسمك يدوياً قبل أي حفظ، وهو غير تعارض حالتي بلدي.
                              </span>
                            )}
                          </div>
                        </div>
                        {["changed", "dual_status", "new_transaction"].includes(item.kind) && (
                          <div className={styles.syncDecision}>
                            <button
                              type="button"
                              className={syncDecisions[item.id] === "confirm" ? styles.primaryButton : styles.ghostButton}
                              aria-pressed={syncDecisions[item.id] === "confirm"}
                              onClick={() => setSyncDecisions({ ...syncDecisions, [item.id]: "confirm" })}
                            >
                              <Check size={15} /> تأكيد
                            </button>
                            <button
                              type="button"
                              className={syncDecisions[item.id] === "reject" ? styles.dangerButton : styles.ghostButton}
                              aria-pressed={syncDecisions[item.id] === "reject"}
                              onClick={() => setSyncDecisions({ ...syncDecisions, [item.id]: "reject" })}
                            >
                              <X size={15} /> رفض
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    disabled={saving || confirmedSyncCount === 0}
                    onClick={() => void saveConfirmedSync()}
                  >
                    حفظ المؤكد فقط ({confirmedSyncCount})
                  </button>{" "}
                  <button
                    type="button"
                    className={styles.ghostButton}
                    onClick={() => { setSyncReview(null); setSyncDecisions({}); setSyncSourceText(""); }}
                  >
                    مسح المراجعة
                  </button>
                  <p className={styles.muted}>
                    قراءة صفحة أخرى من بلدي الآن تندمج في هذه المراجعة دون تكرار،
                    وقراراتك السابقة تبقى.
                  </p>
                </div>
              )}
            </section>
          )}

          {unplaced > 0 && <div className={styles.error} role="alert">توجد {unplaced} معاملة بحالة غير معروفة لم تظهر في اللوحة.</div>}

          <div className={styles.board} aria-label="كانبان حالات المعاملات">
            {columns.map((column) => (
              <section
                key={column.status}
                className={styles.column}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const transaction = transactions.find((t) => t.id === dragId);
                  setDragId(null);
                  if (transaction) void moveTo(transaction, column.status);
                }}
              >
                <header>
                  <strong>{column.label}</strong>
                  <span>{column.items.length}</span>
                </header>
                {column.items.map((transaction) => {
                  const state = deadlineState(transaction);
                  return (
                    <article
                      key={transaction.id}
                      className={`${styles.card} ${state.kind === "overdue" ? styles.cardOverdue : state.kind === "due_soon" ? styles.cardSoon : ""}`}
                      draggable
                      onDragStart={() => setDragId(transaction.id)}
                      onClick={() => setSelectedId(transaction.id)}
                    >
                      <div className={styles.cardTop}>
                        <span className={styles.typePill}>{TRANSACTION_TYPE_LABELS[transaction.type]}</span>
                        <span className={styles.authority}><Building2 size={13} /> {TRANSACTION_AUTHORITY_LABELS[transaction.authority]}</span>
                      </div>
                      <strong className={styles.requestNumber}>{transaction.request_number}</strong>
                      {transaction.owner_name && <small>{transaction.owner_name}</small>}
                      <small><Users size={13} /> {context ? memberLabel(context, transaction.assignee_id) : "—"}</small>
                      <small className={state.kind === "overdue" ? styles.deadlineDanger : state.kind === "due_soon" ? styles.deadlineWarn : styles.muted}>
                        <Clock3 size={13} /> {deadlineLabel(state)}
                      </small>
                      {transaction.external_url && (
                        <a
                          href={transaction.external_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          onClick={(e) => e.stopPropagation()}
                          className={styles.baladyLink}
                        >
                          <ExternalLink size={13} /> افتح في بلدي
                        </a>
                      )}
                    </article>
                  );
                })}
                {column.items.length === 0 && <p className={styles.emptyColumn}>لا معاملات</p>}
              </section>
            ))}
          </div>
        </>
      )}

      {selected && context && (
        <div className={styles.drawerOverlay} role="dialog" aria-modal="true" aria-label="تفاصيل المعاملة">
          <aside className={styles.drawer}>
            <header className={styles.drawerHeader}>
              <div>
                <span className={styles.typePill}>{TRANSACTION_TYPE_LABELS[selected.type]}</span>
                <h3>{selected.request_number}</h3>
                <small>{TRANSACTION_AUTHORITY_LABELS[selected.authority]} · {TRANSACTION_STATUS_LABELS[selected.status]}</small>
              </div>
              <button type="button" className={styles.ghostButton} onClick={() => setSelectedId(null)} aria-label="إغلاق">
                <X size={18} />
              </button>
            </header>

            <div className={styles.drawerActions}>
              {selected.external_url && (
                <a href={selected.external_url} target="_blank" rel="noreferrer noopener" className={styles.primaryButton}>
                  <ExternalLink size={15} /> افتح في بلدي
                </a>
              )}
              <span className={styles.muted}><Clock3 size={14} /> {deadlineLabel(deadlineState(selected))}</span>
              <button
                type="button"
                className={styles.dangerButton}
                disabled={saving}
                onClick={() => void run(async () => {
                  await deleteGovernmentTransaction(context, selected.id);
                  setSelectedId(null);
                }, "حُذفت المعاملة.")}
              >
                <Trash2 size={15} /> حذف
              </button>
            </div>

            <form
              className={styles.detailForm}
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const deadline = String(form.get("deadline_at") || "");
                void run(async () => {
                  await updateGovernmentTransaction(context, selected.id, {
                    type: String(form.get("type")) as GovernmentTransactionInput["type"],
                    authority: String(form.get("authority")) as GovernmentTransactionInput["authority"],
                    status: String(form.get("status")) as GovernmentTransactionStatus,
                    request_number: String(form.get("request_number") || ""),
                    owner_name: String(form.get("owner_name") || "") || null,
                    project_id: String(form.get("project_id") || "") || null,
                    assignee_id: String(form.get("assignee_id") || "") || null,
                    received_date: String(form.get("received_date") || "") || null,
                    deadline_at: deadline ? new Date(deadline).toISOString() : null,
                    external_url: String(form.get("external_url") || "") || null,
                    notes: String(form.get("notes") || "") || null,
                  }, projectIds);
                }, "حُفظت المعاملة وسُجّل ما تغيّر.");
              }}
            >
              <label>الحالة
                <select name="status" defaultValue={selected.status}>
                  {TRANSACTION_STATUSES.map((status) => <option key={status} value={status}>{TRANSACTION_STATUS_LABELS[status]}</option>)}
                </select>
              </label>
              <label>النوع
                <select name="type" defaultValue={selected.type}>
                  {TRANSACTION_TYPES.map((type) => <option key={type} value={type}>{TRANSACTION_TYPE_LABELS[type]}</option>)}
                </select>
              </label>
              <label>الجهة
                <select name="authority" defaultValue={selected.authority}>
                  {TRANSACTION_AUTHORITIES.map((authority) => <option key={authority} value={authority}>{TRANSACTION_AUTHORITY_LABELS[authority]}</option>)}
                </select>
              </label>
              <label>رقم الطلب/الرخصة
                <input name="request_number" defaultValue={selected.request_number} required />
              </label>
              <label>المالك
                <input name="owner_name" defaultValue={selected.owner_name ?? ""} />
              </label>
              <label>المهندس المسؤول
                <select name="assignee_id" defaultValue={selected.assignee_id ?? ""}>
                  <option value="">غير مسندة</option>
                  {context.members.map((member) => (
                    <option key={member.user_id} value={member.user_id}>{memberLabel(context, member.user_id)}</option>
                  ))}
                </select>
              </label>
              <label>المشروع المرتبط
                <select name="project_id" defaultValue={selected.project_id ?? ""}>
                  <option value="">بدون مشروع</option>
                  {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
              </label>
              <label>تاريخ الاستلام
                <input name="received_date" type="date" defaultValue={selected.received_date ?? ""} />
              </label>
              <label>المهلة
                <input
                  name="deadline_at"
                  type="datetime-local"
                  defaultValue={selected.deadline_at ? selected.deadline_at.slice(0, 16) : ""}
                />
              </label>
              <label className={styles.fullField}>رابط بلدي
                <input name="external_url" type="url" dir="ltr" placeholder="https://…" defaultValue={selected.external_url ?? ""} />
              </label>
              <label className={styles.fullField}>ملاحظات داخلية
                <textarea name="notes" rows={3} defaultValue={selected.notes ?? ""} />
              </label>
              <p className={styles.muted}>
                آخر تغيير حالة: {formatDateTime(selected.status_changed_at)} · آخر تحديث: {formatDateTime(selected.updated_at)}
              </p>
              <button type="submit" className={styles.primaryButton} disabled={saving}>حفظ</button>
            </form>

            <section className={styles.drawerSection}>
              <h4><Paperclip size={16} /> المرفقات المطلوبة</h4>
              {attachments.map((attachment) => (
                <div key={attachment.id} className={styles.attachmentRow}>
                  <span>{attachment.label}</span>
                  <select
                    value={attachment.status}
                    aria-label={`حالة ${attachment.label}`}
                    onChange={(e) => void run(async () => {
                      await saveTransactionAttachment(context, selected.id, {
                        id: attachment.id,
                        label: attachment.label,
                        status: e.target.value as GovernmentAttachmentStatus,
                        project_file_id: attachment.project_file_id,
                        note: attachment.note,
                      });
                      setAttachments(await listTransactionAttachments(context, selected.id));
                    }, "حُدّثت حالة المرفق.")}
                  >
                    {ATTACHMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>{ATTACHMENT_STATUS_LABELS[status]}</option>
                    ))}
                  </select>
                  <select
                    value={attachment.project_file_id ?? ""}
                    aria-label={`ملف ${attachment.label}`}
                    onChange={(e) => void run(async () => {
                      await saveTransactionAttachment(context, selected.id, {
                        id: attachment.id,
                        label: attachment.label,
                        status: e.target.value ? "uploaded" : attachment.status,
                        project_file_id: e.target.value || null,
                        note: attachment.note,
                      });
                      setAttachments(await listTransactionAttachments(context, selected.id));
                    }, "رُبط المرفق بملف المشروع.")}
                  >
                    <option value="">ربط بملف مشروع…</option>
                    {projectFiles.map((file) => <option key={file.id} value={file.id}>{file.name} ({file.category})</option>)}
                  </select>
                  <button
                    type="button"
                    className={styles.ghostButton}
                    aria-label={`حذف ${attachment.label}`}
                    onClick={() => void run(async () => {
                      await deleteTransactionAttachment(context, attachment.id);
                      setAttachments(await listTransactionAttachments(context, selected.id));
                    }, "حُذف المرفق من القائمة.")}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <form
                className={styles.addAttachment}
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!newAttachment.trim()) return;
                  void run(async () => {
                    await saveTransactionAttachment(context, selected.id, {
                      label: newAttachment, status: "missing", project_file_id: null, note: null,
                    });
                    setNewAttachment("");
                    setAttachments(await listTransactionAttachments(context, selected.id));
                  }, "أُضيف مرفق مطلوب.");
                }}
              >
                <input value={newAttachment} onChange={(e) => setNewAttachment(e.target.value)} placeholder="مرفق مطلوب جديد…" aria-label="مرفق جديد" />
                <button type="submit" className={styles.ghostButton} disabled={saving}><Plus size={15} /> إضافة</button>
              </form>
              {!selected.project_id && (
                <p className={styles.muted}>اربط المعاملة بمشروع لتظهر ملفاته هنا وقابلة للربط بالمرفقات.</p>
              )}
              {projectFiles.length > 0 && (
                <ul className={styles.fileList}>
                  {projectFiles.map((file) => (
                    <li key={file.id}>
                      <FileText size={14} /> {file.name} <small>({file.category})</small>
                      <button
                        type="button"
                        className={styles.ghostButton}
                        onClick={() => void createProjectFileDownloadUrl(file)
                          .then((url) => window.open(url, "_blank", "noopener,noreferrer"))
                          .catch((downloadError) => setError(downloadError instanceof Error ? downloadError.message : "تعذر فتح الملف."))}
                      >
                        فتح
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={styles.drawerSection}>
              <h4><History size={16} /> ما تغيّر</h4>
              {events.length === 0
                ? <p className={styles.muted}>لا أحداث مسجلة بعد.</p>
                : (
                  <ol className={styles.eventList}>
                    {events.map((eventRow) => (
                      <li key={eventRow.id}>
                        <strong>
                          {eventRow.event_type === "status_changed" && eventRow.from_status && eventRow.to_status
                            ? `الحالة: ${TRANSACTION_STATUS_LABELS[eventRow.from_status]} ← ${TRANSACTION_STATUS_LABELS[eventRow.to_status]}`
                            : eventRow.summary}
                        </strong>
                        <small>
                          {formatDateTime(eventRow.created_at)} · {memberLabel(context, eventRow.user_id)}
                        </small>
                      </li>
                    ))}
                  </ol>
                )}
            </section>
          </aside>
        </div>
      )}
    </section>
  );
}
