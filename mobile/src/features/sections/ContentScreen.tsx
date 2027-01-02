import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../../i18n/LocalizedText";
import type { OrganizationContext } from "../../organizations/context";
import type { Project } from "../../types/domain";
import {
  deleteMobileContent,
  loadMobileClients,
  loadMobileContent,
  saveMobileContent,
} from "../../services/sections";
import {
  CONTENT_PLATFORMS,
  CONTENT_PLATFORM_LABELS,
  CONTENT_STATUSES,
  CONTENT_STATUS_LABELS,
  contentSummary,
  filterContent,
  type ContentItem,
  type ContentPlatform,
  type ContentStatus,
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

type StatusFilter = "All" | ContentStatus;
type PlatformFilter = "All" | ContentPlatform;
type Editing = { mode: "create"; item: null } | { mode: "edit"; item: ContentItem } | null;

export function ContentScreen({ context, projects, onBack }: {
  context: OrganizationContext;
  projects: Project[];
  onBack: () => void;
}) {
  const { data, loading, error, refresh } = useSectionData(context, async (ctx) => {
    const [items, clients] = await Promise.all([loadMobileContent(ctx), loadMobileClients(ctx)]);
    return { items, clients };
  });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All");
  const [platform, setPlatform] = useState<PlatformFilter>("All");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const clients = data?.clients ?? [];
  const visible = useMemo(
    () => filterContent(items, { query, status, platform }),
    [items, query, status, platform],
  );
  const summary = contentSummary(items);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteMobileContent(context, deleteTarget);
      setDeleteTarget(null);
      await refresh();
    } catch (cause) {
      setActionError(errorMessage(cause, "تعذر حذف المحتوى."));
    } finally {
      setDeleting(false);
    }
  }

  return <SectionScreen title="استوديو المحتوى" subtitle="حوّل الأفكار إلى محتوى منشور عبر دورة إنتاج واضحة." onBack={onBack}>
    {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={() => void refresh()} /> : <>
      <SummaryRow entries={[
        { label: "الأفكار", value: summary.ideas },
        { label: "قيد الإنتاج", value: summary.inProduction },
        { label: "المجدول", value: summary.scheduled },
        { label: "المنشور", value: summary.published },
      ]} />
      <SearchBox value={query} onChange={setQuery} placeholder="ابحث بالعنوان أو Hook أو Script…" />
      <ChipRow
        value={status}
        onChange={setStatus}
        options={[{ value: "All" as StatusFilter, label: "الكل" }, ...CONTENT_STATUSES.map((item) => ({ value: item as StatusFilter, label: CONTENT_STATUS_LABELS[item] }))]}
      />
      <ChipRow
        value={platform}
        onChange={setPlatform}
        options={[{ value: "All" as PlatformFilter, label: "كل المنصات" }, ...CONTENT_PLATFORMS.map((item) => ({ value: item as PlatformFilter, label: CONTENT_PLATFORM_LABELS[item] }))]}
      />
      <View style={sectionStyles.toolbar}>
        <CreateButton label="محتوى جديد" onPress={() => setEditing({ mode: "create", item: null })} />
        <Text style={sectionStyles.count}>مكتبة المحتوى · {summary.total}</Text>
      </View>
      {actionError ? <Text accessibilityRole="alert" style={sectionStyles.body}>{actionError}</Text> : null}
      {editing ? <ContentForm
        key={editing.item?.id ?? "new"}
        item={editing.item}
        projects={projects}
        clients={clients}
        onCancel={() => setEditing(null)}
        onSave={async (raw) => {
          await saveMobileContent(context, raw, editing.item);
          setEditing(null);
          await refresh();
        }}
      /> : null}
      {deleteTarget ? <DeleteConfirm
        title="حذف المحتوى؟"
        text={`سيتم حذف «${deleteTarget.title}» نهائيًا.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      /> : null}
      {visible.length === 0 ? <EmptyState text="لا يوجد محتوى مطابق بعد." actionLabel="إنشاء محتوى" onAction={() => setEditing({ mode: "create", item: null })} />
        : visible.map((item) => {
          const project = projects.find((entry) => entry.id === item.project_id);
          const client = clients.find((entry) => entry.id === item.client_id);
          return <View key={item.id} style={sectionStyles.card}>
            <View style={sectionStyles.cardTop}>
              <Text style={sectionStyles.badge}>{CONTENT_STATUS_LABELS[item.status]}</Text>
              <Text style={sectionStyles.meta}>{CONTENT_PLATFORM_LABELS[item.platform]}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تعديل ${item.title}`} onPress={() => setEditing({ mode: "edit", item })}>
              <Text style={sectionStyles.name}>{item.title}</Text>
              <Text style={sectionStyles.body}>{item.hook || item.script || "فكرة محتوى جديدة"}</Text>
            </TouchableOpacity>
            {project ? <Text style={sectionStyles.meta}>المشروع: {project.name}</Text> : null}
            {client ? <Text style={sectionStyles.meta}>العميل: {client.name}</Text> : null}
            {item.hashtags ? <Text style={sectionStyles.meta}>{item.hashtags}</Text> : null}
            <View style={sectionStyles.metaRow}>
              <Text style={sectionStyles.meta}>{item.publish_date ? `النشر: ${item.publish_date}` : "بدون موعد نشر"}</Text>
              {item.cta ? <Text style={sectionStyles.meta}>CTA</Text> : null}
            </View>
            <CardActions onEdit={() => setEditing({ mode: "edit", item })} onDelete={() => setDeleteTarget(item)} />
          </View>;
        })}
    </>}
  </SectionScreen>;
}

function ContentForm({ item, projects, clients, onCancel, onSave }: {
  item: ContentItem | null;
  projects: Project[];
  clients: Array<{ id: string; name: string }>;
  onCancel: () => void;
  onSave: (raw: Record<string, string>) => Promise<void>;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [status, setStatus] = useState<string>(item?.status ?? "Idea");
  const [platform, setPlatform] = useState<string>(item?.platform ?? "TikTok");
  const [projectId, setProjectId] = useState(item?.project_id ?? "");
  const [clientId, setClientId] = useState(item?.client_id ?? "");
  const [publishDate, setPublishDate] = useState(item?.publish_date ?? "");
  const [hook, setHook] = useState(item?.hook ?? "");
  const [script, setScript] = useState(item?.script ?? "");
  const [cta, setCta] = useState(item?.cta ?? "");
  const [hashtags, setHashtags] = useState(item?.hashtags ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({
        title, status, platform, project_id: projectId, client_id: clientId,
        publish_date: publishDate, hook, script, cta, hashtags, notes,
      });
    } catch (cause) {
      setError(errorMessage(cause, "لم يتم حفظ المحتوى."));
      setSaving(false);
    }
  }

  return <FormShell title={item ? "تعديل المحتوى" : "إنشاء محتوى جديد"} saving={saving} error={error} onCancel={onCancel} onSave={() => void save()}>
    <Field label="عنوان المحتوى *" value={title} onChange={setTitle} maxLength={180} />
    <OptionList label="مرحلة الإنتاج" value={status} onChange={setStatus} options={CONTENT_STATUSES.map((entry) => ({ value: entry, label: CONTENT_STATUS_LABELS[entry] }))} />
    <OptionList label="المنصة" value={platform} onChange={setPlatform} options={CONTENT_PLATFORMS.map((entry) => ({ value: entry, label: CONTENT_PLATFORM_LABELS[entry] }))} />
    <OptionList label="المشروع المرتبط" value={projectId} onChange={setProjectId} options={[{ value: "", label: "بدون مشروع" }, ...projects.map((project) => ({ value: project.id, label: project.name }))]} />
    <OptionList label="العميل المرتبط" value={clientId} onChange={setClientId} options={[{ value: "", label: "بدون عميل" }, ...clients.map((client) => ({ value: client.id, label: client.name }))]} />
    <Field label="موعد النشر (YYYY-MM-DD)" value={publishDate} onChange={setPublishDate} placeholder="2027-01-15" />
    <Field label="Hook" value={hook} onChange={setHook} multiline />
    <Field label="Script" value={script} onChange={setScript} multiline />
    <Field label="CTA" value={cta} onChange={setCta} />
    <Field label="Hashtags" value={hashtags} onChange={setHashtags} />
    <Field label="ملاحظات الإنتاج" value={notes} onChange={setNotes} multiline />
  </FormShell>;
}
