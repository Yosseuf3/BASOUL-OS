import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../../i18n/LocalizedText";
import type { OrganizationContext } from "../../organizations/context";
import {
  deleteMobileClient,
  loadMobileClientProjectCounts,
  loadMobileClients,
  saveMobileClient,
} from "../../services/sections";
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  clientSummary,
  filterClients,
  type Client,
  type ClientStatus,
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

type Filter = "All" | ClientStatus;
type Editing = { mode: "create"; client: null } | { mode: "edit"; client: Client } | null;

export function ClientsScreen({ context, onBack }: { context: OrganizationContext; onBack: () => void }) {
  const { data, loading, error, refresh } = useSectionData(context, async (ctx) => {
    const [clients, projectCounts] = await Promise.all([
      loadMobileClients(ctx),
      loadMobileClientProjectCounts(ctx),
    ]);
    return { clients, projectCounts };
  });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const clients = data?.clients ?? [];
  const visible = useMemo(() => filterClients(clients, { query, status: filter }), [clients, query, filter]);
  const summary = clientSummary(clients);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteMobileClient(context, deleteTarget);
      setDeleteTarget(null);
      await refresh();
    } catch (cause) {
      setActionError(errorMessage(cause, "تعذر حذف العميل."));
    } finally {
      setDeleting(false);
    }
  }

  return <SectionScreen title="إدارة العملاء" subtitle="نظّم بيانات العملاء واربطهم بأعمالك." onBack={onBack}>
    {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={() => void refresh()} /> : <>
      <SummaryRow entries={[
        { label: "العملاء المحتملون", value: summary.leads },
        { label: "العملاء النشطون", value: summary.active },
        { label: "المكتملون", value: summary.completed },
        { label: "غير النشطين", value: summary.inactive },
      ]} />
      <SearchBox value={query} onChange={setQuery} placeholder="ابحث بالاسم أو الشركة أو البريد…" />
      <ChipRow
        value={filter}
        onChange={setFilter}
        options={[{ value: "All" as Filter, label: "الكل" }, ...CLIENT_STATUSES.map((status) => ({ value: status as Filter, label: CLIENT_STATUS_LABELS[status] }))]}
      />
      <View style={sectionStyles.toolbar}>
        <CreateButton label="عميل جديد" onPress={() => setEditing({ mode: "create", client: null })} />
        <Text style={sectionStyles.count}>دليل العملاء · {summary.total}</Text>
      </View>
      {actionError ? <Text accessibilityRole="alert" style={sectionStyles.body}>{actionError}</Text> : null}
      {editing ? <ClientForm
        key={editing.client?.id ?? "new"}
        client={editing.client}
        onCancel={() => setEditing(null)}
        onSave={async (raw) => {
          await saveMobileClient(context, raw, editing.client);
          setEditing(null);
          await refresh();
        }}
      /> : null}
      {deleteTarget ? <DeleteConfirm
        title="حذف العميل؟"
        text={`سيتم حذف «${deleteTarget.name}». ستبقى المشاريع المرتبطة دون عميل.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      /> : null}
      {visible.length === 0 ? <EmptyState text="لا توجد عملاء مطابقة." actionLabel="إضافة عميل" onAction={() => setEditing({ mode: "create", client: null })} />
        : visible.map((client) => (
          <View key={client.id} style={sectionStyles.card}>
            <View style={sectionStyles.cardTop}>
              <Text style={sectionStyles.badge}>{CLIENT_STATUS_LABELS[client.status]}</Text>
              <Text style={sectionStyles.meta}>{data?.projectCounts[client.id] ?? 0} مشروع</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تعديل ${client.name}`} onPress={() => setEditing({ mode: "edit", client })}>
              <Text style={sectionStyles.name}>{client.name}</Text>
              <Text style={sectionStyles.body}>{client.company || "عميل فردي"}</Text>
            </TouchableOpacity>
            {client.email ? <Text selectable style={sectionStyles.meta}>{client.email}</Text> : null}
            {client.phone ? <Text selectable style={sectionStyles.meta}>{client.phone}</Text> : null}
            {client.source ? <Text style={sectionStyles.meta}>المصدر: {client.source}</Text> : null}
            {client.notes ? <Text style={sectionStyles.body}>{client.notes}</Text> : null}
            <View style={sectionStyles.metaRow}>
              <Text style={sectionStyles.meta}>{client.next_follow_up ? `المتابعة: ${client.next_follow_up}` : "لا توجد متابعة محددة"}</Text>
            </View>
            <CardActions onEdit={() => setEditing({ mode: "edit", client })} onDelete={() => setDeleteTarget(client)} />
          </View>
        ))}
    </>}
  </SectionScreen>;
}

function ClientForm({ client, onCancel, onSave }: {
  client: Client | null;
  onCancel: () => void;
  onSave: (raw: Record<string, string>) => Promise<void>;
}) {
  const [name, setName] = useState(client?.name ?? "");
  const [company, setCompany] = useState(client?.company ?? "");
  const [status, setStatus] = useState<string>(client?.status ?? "Lead");
  const [email, setEmail] = useState(client?.email ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [source, setSource] = useState(client?.source ?? "");
  const [nextFollowUp, setNextFollowUp] = useState(client?.next_follow_up ?? "");
  const [notes, setNotes] = useState(client?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ name, company, status, email, phone, source, next_follow_up: nextFollowUp, notes });
    } catch (cause) {
      setError(errorMessage(cause, "لم يتم حفظ العميل."));
      setSaving(false);
    }
  }

  return <FormShell title={client ? "تعديل بيانات العميل" : "إضافة عميل جديد"} saving={saving} error={error} onCancel={onCancel} onSave={() => void save()}>
    <Field label="اسم العميل *" value={name} onChange={setName} />
    <Field label="الشركة" value={company} onChange={setCompany} />
    <OptionList label="الحالة" value={status} onChange={setStatus} options={CLIENT_STATUSES.map((item) => ({ value: item, label: CLIENT_STATUS_LABELS[item] }))} />
    <Field label="البريد الإلكتروني" value={email} onChange={setEmail} keyboardType="email-address" />
    <Field label="رقم الهاتف" value={phone} onChange={setPhone} keyboardType="phone-pad" />
    <Field label="مصدر العميل" value={source} onChange={setSource} />
    <Field label="موعد المتابعة (YYYY-MM-DD)" value={nextFollowUp} onChange={setNextFollowUp} placeholder="2027-01-15" />
    <Field label="الملاحظات" value={notes} onChange={setNotes} multiline />
  </FormShell>;
}
