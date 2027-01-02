import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../../i18n/LocalizedText";
import type { OrganizationContext } from "../../organizations/context";
import {
  deleteMobileKnowledge,
  loadMobileKnowledge,
  saveMobileKnowledge,
} from "../../services/sections";
import {
  KNOWLEDGE_TYPES,
  KNOWLEDGE_TYPE_LABELS,
  filterKnowledge,
  knowledgeSummary,
  type KnowledgeItem,
  type KnowledgeType,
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
  ToggleField,
  sectionStyles,
} from "./section-ui";
import { errorMessage, useSectionData } from "./use-section-data";

type Filter = "All" | KnowledgeType;
type Editing = { mode: "create"; item: null } | { mode: "edit"; item: KnowledgeItem } | null;

const updatedLabel = (value: string) =>
  new Intl.DateTimeFormat("ar-SA", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

export function KnowledgeScreen({ context, onBack }: { context: OrganizationContext; onBack: () => void }) {
  const { data, loading, error, refresh } = useSectionData(context, loadMobileKnowledge);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = data ?? [];
  const visible = useMemo(
    () => filterKnowledge(items, { query, type: filter, favoriteOnly }),
    [items, query, filter, favoriteOnly],
  );
  const summary = knowledgeSummary(items);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteMobileKnowledge(context, deleteTarget);
      setDeleteTarget(null);
      await refresh();
    } catch (cause) {
      setActionError(errorMessage(cause, "تعذر حذف العنصر."));
    } finally {
      setDeleting(false);
    }
  }

  return <SectionScreen title="قاعدة المعرفة" subtitle="احفظ أفكارك وملاحظاتك وقوالبك ومراجعك في مكان واحد." onBack={onBack}>
    {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={() => void refresh()} /> : <>
      <SummaryRow entries={[
        { label: "الملاحظات", value: summary.notes },
        { label: "الأفكار", value: summary.ideas },
        { label: "المراجع", value: summary.references },
        { label: "المفضلة", value: summary.favorites },
      ]} />
      <SearchBox value={query} onChange={setQuery} placeholder="ابحث في العناوين والمحتوى والوسوم…" />
      <ChipRow
        value={filter}
        onChange={setFilter}
        options={[{ value: "All" as Filter, label: "الكل" }, ...KNOWLEDGE_TYPES.map((type) => ({ value: type as Filter, label: KNOWLEDGE_TYPE_LABELS[type] }))]}
      />
      <ToggleField label="المفضلة فقط" value={favoriteOnly} onChange={setFavoriteOnly} />
      <View style={sectionStyles.toolbar}>
        <CreateButton label="عنصر معرفة" onPress={() => setEditing({ mode: "create", item: null })} />
        <Text style={sectionStyles.count}>مكتبة المعرفة · {summary.total}</Text>
      </View>
      {actionError ? <Text accessibilityRole="alert" style={sectionStyles.body}>{actionError}</Text> : null}
      {editing ? <KnowledgeForm
        key={editing.item?.id ?? "new"}
        item={editing.item}
        onCancel={() => setEditing(null)}
        onSave={async (raw) => {
          await saveMobileKnowledge(context, raw, editing.item);
          setEditing(null);
          await refresh();
        }}
      /> : null}
      {deleteTarget ? <DeleteConfirm
        title="حذف عنصر المعرفة؟"
        text={`سيتم حذف «${deleteTarget.title}» نهائيًا.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      /> : null}
      {visible.length === 0 ? <EmptyState text="لا توجد عناصر معرفة مطابقة." actionLabel="إضافة عنصر معرفة" onAction={() => setEditing({ mode: "create", item: null })} />
        : visible.map((item) => (
          <View key={item.id} style={sectionStyles.card}>
            <View style={sectionStyles.cardTop}>
              <Text style={sectionStyles.badge}>{KNOWLEDGE_TYPE_LABELS[item.type]}</Text>
              {item.is_favorite ? <Text style={sectionStyles.badge}>★</Text> : null}
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تعديل ${item.title}`} onPress={() => setEditing({ mode: "edit", item })}>
              <Text style={sectionStyles.name}>{item.title}</Text>
              <Text style={sectionStyles.body}>{item.content || "عنصر معرفة جديد"}</Text>
            </TouchableOpacity>
            {item.tags ? <Text style={sectionStyles.meta}>{item.tags}</Text> : null}
            <View style={sectionStyles.metaRow}>
              <Text style={sectionStyles.meta}>{updatedLabel(item.updated_at)}</Text>
            </View>
            <CardActions onEdit={() => setEditing({ mode: "edit", item })} onDelete={() => setDeleteTarget(item)} />
          </View>
        ))}
    </>}
  </SectionScreen>;
}

function KnowledgeForm({ item, onCancel, onSave }: {
  item: KnowledgeItem | null;
  onCancel: () => void;
  onSave: (raw: { title: string; content: string; type: string; tags: string; is_favorite: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [type, setType] = useState<string>(item?.type ?? "Note");
  const [isFavorite, setIsFavorite] = useState(item?.is_favorite ?? false);
  const [content, setContent] = useState(item?.content ?? "");
  const [tags, setTags] = useState(item?.tags ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ title, content, type, tags, is_favorite: isFavorite });
    } catch (cause) {
      setError(errorMessage(cause, "لم يتم حفظ العنصر."));
      setSaving(false);
    }
  }

  return <FormShell title={item ? "تعديل عنصر المعرفة" : "إضافة عنصر معرفة"} saving={saving} error={error} onCancel={onCancel} onSave={() => void save()}>
    <Field label="العنوان *" value={title} onChange={setTitle} maxLength={180} />
    <OptionList label="النوع" value={type} onChange={setType} options={KNOWLEDGE_TYPES.map((entry) => ({ value: entry, label: KNOWLEDGE_TYPE_LABELS[entry] }))} />
    <ToggleField label="إضافة إلى المفضلة" value={isFavorite} onChange={setIsFavorite} />
    <Field label="المحتوى" value={content} onChange={setContent} multiline />
    <Field label="الوسوم — افصل بينها بفواصل" value={tags} onChange={setTags} />
  </FormShell>;
}
