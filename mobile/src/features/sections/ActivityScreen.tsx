import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../../i18n/LocalizedText";
import type { OrganizationContext } from "../../organizations/context";
import type { MobileSectionKey } from "../../navigation/sections";
import { clearMobileActivity, loadMobileActivity } from "../../services/sections";
import {
  ACTIVITY_ACTION_LABELS,
  ACTIVITY_MODULES,
  ACTIVITY_MODULE_LABELS,
  activityRelativeTime,
  filterActivity,
  groupActivityByDay,
  type ActivityModule,
} from "../../../../features/sections/sections-core.mjs";
import {
  ChipRow,
  DeleteConfirm,
  EmptyState,
  ErrorState,
  LoadingState,
  SearchBox,
  SectionScreen,
  sectionStyles,
} from "./section-ui";
import { errorMessage, useSectionData } from "./use-section-data";

type Filter = "all" | ActivityModule;

// Same navigation targets as the web activity rows (system is inert).
const TARGETS: Partial<Record<ActivityModule, MobileSectionKey>> = {
  projects: "projects",
  tasks: "tasks",
  clients: "clients",
  content: "content",
  knowledge: "knowledge",
  finance: "finance",
};

export function ActivityScreen({ context, onBack, onNavigate }: {
  context: OrganizationContext;
  onBack: () => void;
  onNavigate: (screen: MobileSectionKey) => void;
}) {
  const { data, loading, error, refresh } = useSectionData(context, loadMobileActivity);
  const [query, setQuery] = useState("");
  const [module, setModule] = useState<Filter>("all");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const events = data ?? [];
  const grouped = useMemo(
    () => groupActivityByDay(filterActivity(events, { query, module })),
    [events, query, module],
  );

  async function confirmClearLog() {
    setClearing(true);
    setActionError(null);
    try {
      await clearMobileActivity(context);
      setConfirmClear(false);
      await refresh();
    } catch (cause) {
      setActionError(errorMessage(cause, "تعذر مسح سجل النشاط."));
    } finally {
      setClearing(false);
    }
  }

  return <SectionScreen title="سجل النشاط" subtitle="تابع كل ما يحدث داخل وحدات النظام في خط زمني واحد." onBack={onBack}>
    {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={() => void refresh()} /> : <>
      <SearchBox value={query} onChange={setQuery} placeholder="ابحث داخل سجل النشاط…" />
      <ChipRow
        value={module}
        onChange={setModule}
        options={[{ value: "all" as Filter, label: "الكل" }, ...ACTIVITY_MODULES.map((item) => ({ value: item as Filter, label: ACTIVITY_MODULE_LABELS[item] }))]}
      />
      <View style={sectionStyles.toolbar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="مسح السجل"
          accessibilityState={{ disabled: !events.length }}
          disabled={!events.length}
          onPress={() => setConfirmClear(true)}
          style={sectionStyles.card}
        >
          <Text style={sectionStyles.badge}>مسح السجل</Text>
        </TouchableOpacity>
        <Text style={sectionStyles.count}>{events.length} حدث</Text>
      </View>
      {actionError ? <Text accessibilityRole="alert" style={sectionStyles.body}>{actionError}</Text> : null}
      {confirmClear ? <DeleteConfirm
        title="مسح سجل النشاط؟"
        text="سيتم حذف أحداثك في المؤسسة الحالية نهائيًا."
        busy={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => void confirmClearLog()}
      /> : null}
      {grouped.length === 0 ? <EmptyState text="لا يوجد نشاط مطابق. ستظهر هنا العمليات التي تتم داخل وحدات النظام." />
        : grouped.map((group) => (
          <View key={group.key}>
            <View style={sectionStyles.metaRow}>
              <Text style={sectionStyles.badge}>{group.label}</Text>
              <Text style={sectionStyles.meta}>{group.items.length} أحداث</Text>
            </View>
            {group.items.map((event) => {
              const target = TARGETS[event.module];
              return <TouchableOpacity
                key={event.id}
                accessibilityRole="button"
                accessibilityState={{ disabled: !target }}
                accessibilityLabel={event.title}
                disabled={!target}
                onPress={() => target && onNavigate(target)}
                style={sectionStyles.card}
              >
                <View style={sectionStyles.cardTop}>
                  <Text style={sectionStyles.badge}>
                    {ACTIVITY_MODULE_LABELS[event.module]} · {ACTIVITY_ACTION_LABELS[event.action]}
                  </Text>
                  <Text style={sectionStyles.meta}>{activityRelativeTime(event.created_at)}</Text>
                </View>
                <Text style={sectionStyles.name}>{event.title}</Text>
                {event.description ? <Text style={sectionStyles.body}>{event.description}</Text> : null}
              </TouchableOpacity>;
            })}
          </View>
        ))}
    </>}
  </SectionScreen>;
}
