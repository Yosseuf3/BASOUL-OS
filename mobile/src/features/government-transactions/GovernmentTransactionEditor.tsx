import { useCallback, useEffect, useState } from "react";
import {
  Alert, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { YvlBadge, YvlButton, YvlCard } from "../../components/yvl-primitives";
import type { OrganizationContext } from "../../organizations/context";
import { hasMobilePermission } from "../../permissions/organization";
import {
  createMobileGovernmentTransaction,
  createMobileProjectFileUrl,
  deleteMobileGovernmentTransaction,
  deleteMobileProjectFile,
  deleteMobileTransactionAttachment,
  importMobileGovernmentTransactions,
  listMobileProjectFiles,
  listMobileTransactionAttachments,
  loadMobileGovernmentFormOptions,
  mobileMemberLabel,
  saveMobileTransactionAttachment,
  updateMobileGovernmentTransaction,
  uploadMobileProjectFile,
  type MobileGovernmentMember,
  type MobileGovernmentProject,
  type MobileProjectFile,
} from "../../services/governmentTransactions";
// Shared pure cores with the web app: identical labels, validation and CSV
// parsing, so the service behaves the same on web and mobile.
import {
  ATTACHMENT_STATUSES,
  ATTACHMENT_STATUS_LABELS,
  TRANSACTION_AUTHORITIES,
  TRANSACTION_AUTHORITY_LABELS,
  TRANSACTION_STATUSES,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_LABELS,
  parseTransactionCsv,
  transactionKey,
  validateTransactionInput,
  type GovernmentAttachmentStatus,
  type GovernmentTransaction,
  type GovernmentTransactionAttachment,
  type GovernmentTransactionInput,
} from "../../../../features/government-transactions/government-transactions-core.mjs";

const emptyInput: GovernmentTransactionInput = {
  type: "building_license", authority: "balady", status: "sent_to_office",
  request_number: "", owner_name: null, service_name: null, city: null,
  last_movement_text: null, last_movement_at: null,
  project_id: null, assignee_id: null,
  received_date: null, deadline_at: null, external_url: null, notes: null,
};

/** Deadline shown/entered in Riyadh time, like the web datetime field. */
function deadlineToField(value: string | null): string {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

function deadlineFromField(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return `${text}T23:59:00+03:00`;
  const match = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/);
  if (match) return `${match[1]}T${match[2]}:00+03:00`;
  return text; // core validation reports the bad format, nothing is guessed
}

function dateField(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

function ChipRow<T extends string>({
  label, options, value, onChange, disabled,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityState={{ selected: value === option.value, disabled: Boolean(disabled) }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.chip, value === option.value && styles.chipActive]}
          >
            <Text style={styles.chipText}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function TextField({
  label, value, onChangeText, placeholder, keyboardType, multiline, disabled,
}: {
  label: string;
  value: string;
  onChangeText: (next: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "url" | "numbers-and-punctuation";
  multiline?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={tokens.colors.muted}
        accessibilityLabel={label}
        keyboardType={keyboardType ?? "default"}
        multiline={multiline}
        editable={!disabled}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );
}

/**
 * Manual create/edit with the full web field set, plus the attachment
 * checklist (status, link, upload, open, delete) against the existing
 * project-files storage. `transaction` null = create.
 */
export function GovernmentTransactionEditor({
  context,
  transaction,
  onDone,
  onCancel,
}: {
  context: OrganizationContext;
  transaction: GovernmentTransaction | null;
  onDone: (notice: string) => void;
  onCancel: () => void;
}) {
  const canUpdate = hasMobilePermission(context.role, "update");
  const canDelete = hasMobilePermission(context.role, "delete");
  const [input, setInput] = useState<GovernmentTransactionInput>(() =>
    transaction
      ? {
          type: transaction.type, authority: transaction.authority, status: transaction.status,
          request_number: transaction.request_number, owner_name: transaction.owner_name,
          service_name: transaction.service_name ?? null, city: transaction.city ?? null,
          last_movement_text: transaction.last_movement_text ?? null,
          last_movement_at: transaction.last_movement_at ?? null,
          project_id: transaction.project_id, assignee_id: transaction.assignee_id,
          received_date: transaction.received_date, deadline_at: transaction.deadline_at,
          external_url: transaction.external_url, notes: transaction.notes,
        }
      : emptyInput);
  const [deadlineField, setDeadlineField] = useState(() => deadlineToField(transaction?.deadline_at ?? null));
  const [members, setMembers] = useState<MobileGovernmentMember[]>([]);
  const [projects, setProjects] = useState<MobileGovernmentProject[]>([]);
  const [attachments, setAttachments] = useState<GovernmentTransactionAttachment[]>([]);
  const [projectFiles, setProjectFiles] = useState<MobileProjectFile[]>([]);
  const [newAttachment, setNewAttachment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const set = <K extends keyof GovernmentTransactionInput>(key: K, value: GovernmentTransactionInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));
  const setText = (key: "owner_name" | "service_name" | "city" | "last_movement_text" | "external_url" | "notes") =>
    (value: string) => set(key, value || null);

  const loadAttachments = useCallback(async () => {
    if (!transaction) return;
    const [rows, files] = await Promise.all([
      listMobileTransactionAttachments(context, transaction.id),
      transaction.project_id
        ? listMobileProjectFiles(context, transaction.project_id).catch(() => [] as MobileProjectFile[])
        : Promise.resolve([] as MobileProjectFile[]),
    ]);
    setAttachments(rows);
    setProjectFiles(files);
  }, [context, transaction]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const options = await loadMobileGovernmentFormOptions(context);
        if (!active) return;
        setMembers(options.members);
        setProjects(options.projects);
        await loadAttachments();
      } catch {
        if (active) setError("تعذر تحميل الأعضاء والمشاريع والمرفقات.");
      }
    })();
    return () => { active = false; };
  }, [context, loadAttachments]);

  async function run(action: () => Promise<void>, success: string) {
    setSaving(true);
    setError(null);
    try {
      await action();
      setNotice(success);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "تعذر تنفيذ العملية.");
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!canUpdate || saving) return;
    const payload: GovernmentTransactionInput = {
      ...input,
      deadline_at: deadlineFromField(deadlineField),
      last_movement_at: input.last_movement_at
        ? (/^\d{4}-\d{2}-\d{2}$/.test(input.last_movement_at)
            ? `${input.last_movement_at}T00:00:00+03:00`
            : input.last_movement_at)
        : null,
    };
    const errors = validateTransactionInput(payload, {
      memberIds: members.map((m) => m.user_id),
      projectIds: projects.map((p) => p.id),
    });
    if (errors.length) {
      setError(errors.join(" "));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (transaction) {
        await updateMobileGovernmentTransaction(context, transaction.id, payload);
        onDone("حُفظت المعاملة وسُجّل ما تغيّر.");
      } else {
        await createMobileGovernmentTransaction(context, payload);
        onDone("أُضيفت المعاملة مع قائمة مرفقاتها المطلوبة.");
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "تعذر حفظ المعاملة.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteTransaction() {
    if (!transaction) return;
    Alert.alert("حذف المعاملة", `حذف المعاملة ${transaction.request_number} نهائياً؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف", style: "destructive",
        onPress: () => void (async () => {
          setSaving(true);
          try {
            await deleteMobileGovernmentTransaction(context, transaction.id);
            onDone("حُذفت المعاملة.");
          } catch (deleteError) {
            setError(deleteError instanceof Error ? deleteError.message : "تعذر حذف المعاملة.");
          } finally {
            setSaving(false);
          }
        })(),
      },
    ]);
  }

  async function pickAndUpload(attachment: GovernmentTransactionAttachment) {
    if (!transaction?.project_id) return;
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    await run(async () => {
      const file = await uploadMobileProjectFile(context, transaction.project_id as string, {
        uri: asset.uri, name: asset.name,
        mimeType: asset.mimeType ?? "application/octet-stream", size: asset.size ?? 0,
      });
      await saveMobileTransactionAttachment(context, transaction.id, {
        id: attachment.id, label: attachment.label, status: "uploaded",
        project_file_id: file.id, note: attachment.note,
      });
      await loadAttachments();
    }, `رُفع «${asset.name}» ورُبط بالمرفق.`);
  }

  async function openFile(file: MobileProjectFile) {
    try {
      const url = await createMobileProjectFileUrl(context, file);
      await Linking.openURL(url);
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "تعذر فتح الملف.");
    }
  }

  function confirmDeleteFile(file: MobileProjectFile) {
    Alert.alert("حذف الملف", `حذف «${file.name}» من التخزين نهائياً؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف", style: "destructive",
        onPress: () => void run(async () => {
          await deleteMobileProjectFile(context, file);
          await loadAttachments();
        }, "حُذف الملف."),
      },
    ]);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        {transaction ? `تعديل المعاملة ${transaction.request_number}` : "معاملة جديدة"}
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {!canUpdate ? <Text style={styles.body}>دورك الحالي للاطّلاع فقط — الحفظ غير متاح.</Text> : null}

      <ChipRow
        label="الحالة" value={input.status} disabled={!canUpdate}
        options={TRANSACTION_STATUSES.map((status) => ({ value: status, label: TRANSACTION_STATUS_LABELS[status] }))}
        onChange={(status) => set("status", status)}
      />
      <ChipRow
        label="النوع" value={input.type} disabled={!canUpdate}
        options={TRANSACTION_TYPES.map((type) => ({ value: type, label: TRANSACTION_TYPE_LABELS[type] }))}
        onChange={(type) => set("type", type)}
      />
      <ChipRow
        label="الجهة" value={input.authority} disabled={!canUpdate}
        options={TRANSACTION_AUTHORITIES.map((authority) => ({ value: authority, label: TRANSACTION_AUTHORITY_LABELS[authority] }))}
        onChange={(authority) => set("authority", authority)}
      />
      <TextField label="رقم الطلب/الرخصة" value={input.request_number} disabled={!canUpdate}
        onChangeText={(value) => set("request_number", value)} placeholder="مثال: 10000000001" />
      <TextField label="المالك" value={input.owner_name ?? ""} disabled={!canUpdate}
        onChangeText={setText("owner_name")} />
      <TextField label="نوع/خدمة المعاملة" value={input.service_name ?? ""} disabled={!canUpdate}
        onChangeText={setText("service_name")} />
      <TextField label="المدينة" value={input.city ?? ""} disabled={!canUpdate}
        onChangeText={setText("city")} />
      <ChipRow
        label="المهندس المسؤول" value={input.assignee_id ?? ""} disabled={!canUpdate}
        options={[
          { value: "", label: "غير مسندة" },
          ...members.map((member) => ({
            value: member.user_id,
            label: mobileMemberLabel(context, members, member.user_id),
          })),
        ]}
        onChange={(value) => set("assignee_id", value || null)}
      />
      <ChipRow
        label="المشروع المرتبط" value={input.project_id ?? ""} disabled={!canUpdate}
        options={[
          { value: "", label: "بدون مشروع" },
          ...projects.map((project) => ({ value: project.id, label: project.name })),
        ]}
        onChange={(value) => set("project_id", value || null)}
      />
      <TextField label="تاريخ الاستلام (YYYY-MM-DD)" value={input.received_date ?? ""} disabled={!canUpdate}
        onChangeText={(value) => set("received_date", value.trim() || null)} placeholder="2027-01-02" />
      <TextField label="المهلة (YYYY-MM-DD أو مع الوقت HH:mm بتوقيت الرياض)" value={deadlineField} disabled={!canUpdate}
        onChangeText={setDeadlineField} placeholder="2027-01-05 14:00" />
      <TextField label="آخر حركة" value={input.last_movement_text ?? ""} disabled={!canUpdate}
        onChangeText={setText("last_movement_text")} />
      <TextField label="تاريخ آخر حركة (YYYY-MM-DD)" value={dateField(input.last_movement_at)} disabled={!canUpdate}
        onChangeText={(value) => set("last_movement_at", value.trim() || null)} placeholder="2027-01-02" />
      <TextField label="رابط بلدي" value={input.external_url ?? ""} disabled={!canUpdate} keyboardType="url"
        onChangeText={setText("external_url")} placeholder="https://…" />
      <TextField label="ملاحظات داخلية" value={input.notes ?? ""} disabled={!canUpdate} multiline
        onChangeText={setText("notes")} />

      <YvlButton onPress={() => void save()} disabled={!canUpdate} loading={saving}
        accessibilityLabel={transaction ? "حفظ المعاملة" : "إضافة المعاملة"} style={styles.primaryButton}>
        <Text style={styles.primaryText}>{transaction ? "حفظ" : "إضافة المعاملة"}</Text>
      </YvlButton>
      <YvlButton tone="neutral" onPress={onCancel} accessibilityLabel="رجوع دون حفظ">
        <Text style={styles.decisionText}>رجوع دون حفظ</Text>
      </YvlButton>
      {transaction && canDelete ? (
        <YvlButton tone="danger" onPress={confirmDeleteTransaction} disabled={saving}
          accessibilityLabel="حذف المعاملة">
          <Text style={styles.primaryText}>حذف المعاملة</Text>
        </YvlButton>
      ) : null}

      {transaction ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>المرفقات المطلوبة</Text>
          {attachments.map((attachment) => {
            const linked = projectFiles.find((file) => file.id === attachment.project_file_id) ?? null;
            return (
              <YvlCard key={attachment.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.attachmentLabel}>{attachment.label}</Text>
                  <YvlBadge tone={attachment.status === "uploaded" ? "success" : attachment.status === "returned" ? "danger" : "warning"}>
                    {ATTACHMENT_STATUS_LABELS[attachment.status]}
                  </YvlBadge>
                </View>
                {linked ? <Text style={styles.body}>الملف المرتبط: {linked.name} ({linked.category})</Text> : null}
                <ChipRow
                  label={`حالة ${attachment.label}`} value={attachment.status} disabled={!canUpdate}
                  options={ATTACHMENT_STATUSES.map((status) => ({ value: status, label: ATTACHMENT_STATUS_LABELS[status] }))}
                  onChange={(status: GovernmentAttachmentStatus) => void run(async () => {
                    await saveMobileTransactionAttachment(context, transaction.id, {
                      id: attachment.id, label: attachment.label, status,
                      project_file_id: attachment.project_file_id, note: attachment.note,
                    });
                    await loadAttachments();
                  }, "حُدّثت حالة المرفق.")}
                />
                {projectFiles.length > 0 ? (
                  <ChipRow
                    label={`ربط ${attachment.label} بملف مشروع`} value={attachment.project_file_id ?? ""} disabled={!canUpdate}
                    options={[
                      { value: "", label: "بدون ربط" },
                      ...projectFiles.map((file) => ({ value: file.id, label: file.name })),
                    ]}
                    onChange={(value) => void run(async () => {
                      await saveMobileTransactionAttachment(context, transaction.id, {
                        id: attachment.id, label: attachment.label,
                        status: value ? "uploaded" : attachment.status,
                        project_file_id: value || null, note: attachment.note,
                      });
                      await loadAttachments();
                    }, "رُبط المرفق بملف المشروع.")}
                  />
                ) : null}
                <View style={styles.decisionRow}>
                  {transaction.project_id && canUpdate ? (
                    <YvlButton tone="neutral" disabled={saving} style={styles.decisionButton}
                      accessibilityLabel={`رفع ملف للمرفق ${attachment.label}`}
                      onPress={() => void pickAndUpload(attachment)}>
                      <Text style={styles.decisionText}>رفع ملف</Text>
                    </YvlButton>
                  ) : null}
                  {linked ? (
                    <YvlButton tone="neutral" style={styles.decisionButton}
                      accessibilityLabel={`فتح ملف ${linked.name}`}
                      onPress={() => void openFile(linked)}>
                      <Text style={styles.decisionText}>فتح الملف</Text>
                    </YvlButton>
                  ) : null}
                  {canDelete ? (
                    <YvlButton tone="danger" disabled={saving} style={styles.decisionButton}
                      accessibilityLabel={`حذف ${attachment.label} من القائمة`}
                      onPress={() => void run(async () => {
                        await deleteMobileTransactionAttachment(context, attachment.id);
                        await loadAttachments();
                      }, "حُذف المرفق من القائمة.")}>
                      <Text style={styles.primaryText}>حذف من القائمة</Text>
                    </YvlButton>
                  ) : null}
                </View>
              </YvlCard>
            );
          })}
          {canUpdate ? (
            <View style={styles.field}>
              <Text style={styles.label}>مرفق مطلوب جديد</Text>
              <TextInput
                value={newAttachment} onChangeText={setNewAttachment}
                placeholder="اسم المرفق…" placeholderTextColor={tokens.colors.muted}
                accessibilityLabel="مرفق جديد" style={styles.input}
              />
              <YvlButton tone="neutral" disabled={saving || !newAttachment.trim()}
                accessibilityLabel="إضافة مرفق مطلوب"
                onPress={() => void run(async () => {
                  await saveMobileTransactionAttachment(context, transaction.id, {
                    label: newAttachment, status: "missing", project_file_id: null, note: null,
                  });
                  setNewAttachment("");
                  await loadAttachments();
                }, "أُضيف مرفق مطلوب.")}>
                <Text style={styles.decisionText}>إضافة مرفق</Text>
              </YvlButton>
            </View>
          ) : null}
          {!transaction.project_id ? (
            <Text style={styles.body}>اربط المعاملة بمشروع واحفظ لتظهر ملفاته هنا وقابلة للرفع والربط بالمرفقات.</Text>
          ) : null}
          {projectFiles.length > 0 ? (
            <View style={styles.field}>
              <Text style={styles.label}>ملفات المشروع</Text>
              {projectFiles.map((file) => (
                <View key={file.id} style={styles.fileRow}>
                  <Text style={[styles.body, styles.fileName]}>{file.name} ({file.category})</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`فتح ${file.name}`}
                    onPress={() => void openFile(file)} style={styles.smallButton}>
                    <Text style={styles.refreshText}>فتح</Text>
                  </TouchableOpacity>
                  {canDelete ? (
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`حذف ملف ${file.name}`}
                      onPress={() => confirmDeleteFile(file)} style={styles.smallButton}>
                      <Text style={styles.dangerText}>حذف الملف</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={styles.body}>تُنشأ قائمة المرفقات المطلوبة تلقائياً حسب النوع، وتُرفع ملفاتها بعد الحفظ من تعديل المعاملة.</Text>
      )}
    </View>
  );
}

/**
 * CSV import with the web preview contract: parse + validate first, show
 * valid rows and every error line, import only on explicit confirmation.
 */
export function GovernmentCsvImportPanel({
  context,
  transactions,
  onImported,
}: {
  context: OrganizationContext;
  transactions: GovernmentTransaction[];
  onImported: (notice: string) => void;
}) {
  const canUpdate = hasMobilePermission(context.role, "update");
  const [csvText, setCsvText] = useState("");
  const [result, setResult] = useState<ReturnType<typeof parseTransactionCsv> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function preview(text: string) {
    setCsvText(text);
    setResult(parseTransactionCsv(text, {
      existingKeys: new Set(transactions.map(transactionKey)),
    }));
  }

  async function pickCsv() {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "application/vnd.ms-excel"],
      copyToCacheDirectory: true, multiple: false,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    try {
      const response = await fetch(picked.assets[0].uri);
      preview(await response.text());
    } catch {
      setError("تعذر قراءة ملف CSV من الجهاز.");
    }
  }

  async function importRows() {
    if (!result?.rows.length || saving) return;
    setSaving(true);
    setError(null);
    try {
      const outcome = await importMobileGovernmentTransactions(context, result.rows);
      setCsvText("");
      setResult(null);
      if (outcome.failures.length) {
        setError(
          `استُوردت ${outcome.inserted} معاملة، وفشلت ${outcome.failures.length}: `
          + outcome.failures.map((f) => `${f.request_number} (${f.message})`).join("؛ "),
        );
      }
      onImported(`استُوردت ${outcome.inserted} معاملة من CSV.`);
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "تعذر استيراد CSV.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <YvlCard style={styles.card}>
      <Text style={styles.sectionTitleInline}>استيراد CSV</Text>
      <Text style={styles.body}>
        اختر ملف CSV أو الصق نصه؛ تُعاين الصفوف الصالحة والأخطاء قبل أي استيراد،
        والمكرر بنفس الرقم والجهة لا يُستورد.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <YvlButton tone="neutral" onPress={() => void pickCsv()} disabled={!canUpdate}
        accessibilityLabel="اختيار ملف CSV">
        <Text style={styles.decisionText}>اختيار ملف CSV</Text>
      </YvlButton>
      <TextInput
        value={csvText} onChangeText={preview} multiline
        placeholder="النوع,رقم الطلب,الجهة,اسم المالك,الحالة…"
        placeholderTextColor={tokens.colors.muted}
        accessibilityLabel="نص CSV"
        style={[styles.input, styles.inputMultiline]}
      />
      {result ? (
        <View style={styles.field}>
          <Text style={styles.body}>
            صفوف صالحة: {result.rows.length} · أخطاء: {result.errors.length}
          </Text>
          {result.errors.slice(0, 20).map((csvError, index) => (
            <Text key={index} style={styles.error}>السطر {csvError.line}: {csvError.message}</Text>
          ))}
          <YvlButton onPress={() => void importRows()}
            disabled={saving || result.rows.length === 0 || !canUpdate}
            loading={saving}
            accessibilityLabel={`استيراد ${result.rows.length} معاملة`}
            style={styles.primaryButton}>
            <Text style={styles.primaryText}>استيراد {result.rows.length} معاملة</Text>
          </YvlButton>
        </View>
      ) : null}
    </YvlCard>
  );
}

const styles = StyleSheet.create({
  section: { gap: tokens.space.md, marginTop: tokens.space.lg },
  sectionTitle: { color: tokens.colors.textPrimary, fontSize: 21, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  sectionTitleInline: { color: tokens.colors.textPrimary, fontSize: 19, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  body: { color: tokens.colors.textSecondary, textAlign: "auto", writingDirection: "rtl", lineHeight: 22 },
  error: { color: tokens.colors.danger, textAlign: "auto", writingDirection: "rtl", lineHeight: 22 },
  notice: { color: tokens.colors.success, textAlign: "auto", writingDirection: "rtl", lineHeight: 22 },
  field: { gap: tokens.space.xs },
  label: { color: tokens.colors.textPrimary, fontWeight: "800", textAlign: "auto", writingDirection: "rtl" },
  input: { minHeight: 48, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.md, paddingVertical: tokens.space.sm, color: tokens.colors.textPrimary, textAlign: "auto", writingDirection: "rtl", backgroundColor: tokens.colors.background },
  inputMultiline: { minHeight: 96, textAlignVertical: "top" },
  chipRow: { gap: tokens.space.sm, paddingVertical: tokens.space.xs },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: tokens.space.md },
  chipActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.surface },
  chipText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  card: { gap: tokens.space.sm },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  attachmentLabel: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 16, textAlign: "auto", writingDirection: "rtl" },
  decisionRow: { flexDirection: "row", gap: tokens.space.md, flexWrap: "wrap" },
  decisionButton: { flex: 1, minHeight: 48 },
  decisionText: { color: tokens.colors.textPrimary, fontWeight: "800" },
  primaryButton: { minHeight: 54 },
  primaryText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 17 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  fileName: { flex: 1 },
  smallButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: tokens.space.sm },
  refreshText: { color: tokens.colors.accentText, fontWeight: "800" },
  dangerText: { color: tokens.colors.danger, fontWeight: "800" },
});
