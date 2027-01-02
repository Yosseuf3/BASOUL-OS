import { useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Screen } from "../../components/Screen";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import type { ArchitecturalFinding, ArchitecturalPlanElement, ArchitecturalReviewComment, MobileWorkspaceData } from "../../types/domain";
import type { MobileDrawingAnalysisResult, MobileFindingDecision } from "../../services/workspace";
import { localizedErrorMessage, localizedText, type MobileLocale } from "../../i18n/language";
import { Architecture3DWebViewScreen } from "./Architecture3DWebViewScreen";

export function ArchitectureReviewScreen({
  data,
  locale = "ar",
  onBack,
  onConvertFinding,
  convertingFindingId,
  onDecideFinding,
  decidingFindingId,
  onDecidePlanElement,
  updatingPlanElementId,
  onUpdateReviewComment,
  updatingReviewCommentId,
  onUploadDrawing,
  uploadingDrawing,
  onRetryDrawing,
  retryingDrawingId,
}: {
  data: MobileWorkspaceData;
  locale?: MobileLocale;
  onBack: () => void;
  onConvertFinding: (finding: ArchitecturalFinding, projectId: string) => void;
  convertingFindingId: string;
  onDecideFinding: (finding: ArchitecturalFinding, status: MobileFindingDecision) => void;
  decidingFindingId: string;
  onDecidePlanElement: (elementId: string, status: "confirmed" | "rejected") => void;
  updatingPlanElementId: string;
  onUpdateReviewComment: (comment: ArchitecturalReviewComment, status: ArchitecturalReviewComment["status"]) => void;
  updatingReviewCommentId: string;
  onUploadDrawing: (input: { projectId: string; revision: string; uri: string; name: string; mimeType: string; size: number }) => Promise<MobileDrawingAnalysisResult>;
  uploadingDrawing: boolean;
  onRetryDrawing: (drawingId: string) => Promise<MobileDrawingAnalysisResult>;
  retryingDrawingId: string;
}) {
  const t = (ar: string, en: string) => localizedText(locale, ar, en);
  const [show3d, setShow3d] = useState(false);
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? "");
  const [revision, setRevision] = useState("A");
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [message, setMessage] = useState("");
  const [elementFilter, setElementFilter] = useState<ArchitecturalPlanElement["element_type"] | "all">("all");
  const projectNames = new Map(data.projects.map((project) => [project.id, project.name]));
  const drawingNames = new Map(data.drawings.map((drawing) => [drawing.id, `${drawing.name} · ${drawing.revision}`]));
  const openFindings = data.reviews.flatMap((review) =>
    review.architectural_review_findings
      .filter((finding) => finding.status === "open" || finding.status === "accepted")
      .map((finding) => ({ finding, projectId: review.project_id })),
  );
  const acceptedCount = data.reviews.reduce(
    (total, review) => total + review.architectural_review_findings.filter((finding) => finding.status === "accepted").length,
    0,
  );
  const completedCount = data.reviews.reduce(
    (total, review) => total + review.architectural_review_findings.filter((finding) => ["rejected", "resolved", "converted_to_task"].includes(finding.status)).length,
    0,
  );
  const visiblePlanElements = data.planElements.filter((element) => elementFilter === "all" || element.element_type === elementFilter);
  const confirmedElementCount = data.planElements.filter((element) => element.status === "confirmed" || element.status === "corrected").length;
  const visibleReviewComments = data.reviewComments.filter((comment) => !projectId || comment.project_id === projectId);

  async function chooseDrawing() {
    setMessage("");
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (!result.canceled) setSelectedFile(result.assets[0]);
  }

  async function uploadDrawing() {
    if (!projectId || !selectedFile) {
      setMessage(t("اختر المشروع والملف أولًا.", "Choose the project and file first."));
      return;
    }
    try {
      const result = await onUploadDrawing({
        projectId,
        revision,
        uri: selectedFile.uri,
        name: selectedFile.name,
        mimeType: selectedFile.mimeType || "application/octet-stream",
        size: selectedFile.size || 0,
      });
      setSelectedFile(null);
      setMessage(result.analysisStatus === "completed"
        ? t(`تم تحليل المخطط بصريًا واستخراج ${result.detectedElements} عنصرًا للمراجعة.`, `The drawing was analyzed visually and ${result.detectedElements} element(s) extracted for review.`)
        : result.failureCode === "quota_exceeded"
          ? t("تم حفظ المخطط. فعّل رصيد OpenAI API ثم أعد التحليل دون رفع الملف مرة أخرى.", "The drawing was saved. Activate OpenAI API credit, then re-run analysis without uploading again.")
          : t("تم حفظ المخطط، لكن لم تُكتشف عناصر موثوقة. استخدم ملفًا أوضح أو PDF متجهيًا.", "The drawing was saved, but no reliable elements were detected. Use a clearer file or a vector PDF."));
    } catch (cause) {
      setMessage(cause instanceof Error ? (localizedErrorMessage(cause.message, locale) ?? cause.message) : t("تعذر رفع المخطط.", "The drawing could not be uploaded."));
    }
  }

  async function retryDrawing(drawingId: string) {
    setMessage("");
    try {
      const result = await onRetryDrawing(drawingId);
      setMessage(result.analysisStatus === "completed"
        ? t(`اكتمل التحليل واكتُشف ${result.detectedElements} عنصرًا للمراجعة.`, `Analysis complete; ${result.detectedElements} element(s) detected for review.`)
        : result.failureCode === "quota_exceeded"
          ? t("رصيد OpenAI API غير متاح بعد. يمكنك إعادة المحاولة لاحقًا دون رفع الملف.", "OpenAI API credit is not available yet. You can retry later without uploading the file.")
          : t("اكتملت المحاولة، لكن لم تُكتشف عناصر موثوقة.", "The attempt completed, but no reliable elements were detected."));
    } catch (cause) {
      setMessage(cause instanceof Error ? (localizedErrorMessage(cause.message, locale) ?? cause.message) : t("تعذرت إعادة تحليل المخطط.", "The drawing could not be re-analyzed."));
    }
  }

  if (show3d) {
    return <Architecture3DWebViewScreen onBack={() => setShow3d(false)} />;
  }

  return (
    <Screen>
      <View style={styles.header}>
        <View><Text style={styles.kicker}>YAI · MOBILE REVIEW</Text><Text selectable style={styles.title}>{t("المراجعة المعمارية", "Architectural review")}</Text></View>
        <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>{t("رجوع", "Back")}</Text></TouchableOpacity>
      </View>

      <View style={styles.metrics}>
        <Metric value={String(openFindings.length)} label={t("تحتاج قرارًا", "Need a decision")} />
        <Metric value={String(acceptedCount)} label={t("معتمدة", "Accepted")} />
        <Metric value={String(completedCount)} label={t("مغلقة", "Closed")} />
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="فتح المشهد ثلاثي الأبعاد المحفوظ بنفس خدمة الويب"
        onPress={() => setShow3d(true)}
        style={styles.threeDButton}
      >
        <Text style={styles.threeDButtonText}>المشهد ثلاثي الأبعاد المحفوظ — نفس خدمة الويب كاملة</Text>
        <Text style={styles.threeDButtonHint}>عارض ومحرر Pascal نفسه بمشهد منظمتك: تدوير وتقريب باللمس، تعديل وحفظ كما على الويب.</Text>
      </TouchableOpacity>

      <View style={styles.uploadCard}>
        <Text selectable style={styles.sectionTitleInline}>{t("رفع مخطط للمراجعة", "Upload a drawing for review")}</Text>
        <Text selectable style={styles.uploadHint}>{t("PDF أو PNG أو JPG أو WebP، بحد أقصى 50 MB.", "PDF, PNG, JPG or WebP, up to 50 MB.")}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.projectChoices}>
          {data.projects.map((project) => (
            <TouchableOpacity
              key={project.id}
              onPress={() => setProjectId(project.id)}
              style={[styles.projectChoice, projectId === project.id && styles.projectChoiceActive]}
            >
              <Text selectable style={[styles.projectChoiceText, projectId === project.id && styles.projectChoiceTextActive]}>{project.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.uploadRow}>
          <TextInput
            value={revision}
            onChangeText={setRevision}
            maxLength={12}
            placeholder={t("الإصدار A", "Revision A")}
            placeholderTextColor={tokens.colors.muted}
            style={styles.revisionInput}
            textAlign="right"
          />
          <TouchableOpacity style={styles.fileButton} onPress={() => void chooseDrawing()}>
            <Text style={styles.fileButtonText}>{selectedFile ? t("تغيير الملف", "Change file") : t("اختيار ملف", "Choose file")}</Text>
          </TouchableOpacity>
        </View>
        {selectedFile ? <Text selectable style={styles.fileName}>{selectedFile.name}</Text> : null}
        <TouchableOpacity
          style={[styles.uploadButton, (!projectId || !selectedFile || uploadingDrawing) && styles.uploadButtonDisabled]}
          disabled={!projectId || !selectedFile || uploadingDrawing}
          onPress={() => void uploadDrawing()}
        >
          <Text style={styles.uploadButtonText}>{uploadingDrawing ? t("جارٍ الرفع والتحليل", "Uploading and analyzing") : t("رفع وتحليل المخطط", "Upload and analyze drawing")}</Text>
        </TouchableOpacity>
        {message ? <Text selectable style={styles.uploadMessage}>{message}</Text> : null}
      </View>

      <Text style={styles.sectionTitle}>{t("المخططات المحفوظة", "Saved drawings")}</Text>
      {data.drawings.length === 0 ? (
        <View style={styles.empty}><Text selectable style={styles.emptyTitle}>{t("لا توجد مخططات محفوظة", "No saved drawings")}</Text><Text selectable style={styles.emptyText}>{t("ارفع أول مخطط لتشغيل المراجعة المعمارية.", "Upload the first drawing to run architectural review.")}</Text></View>
      ) : data.drawings.map((drawing) => (
        <View key={drawing.id} style={styles.drawingCard}>
          <View style={styles.reviewInfo}>
            <Text selectable style={styles.reviewTitle}>{drawing.name}</Text>
            <Text selectable style={styles.meta}>{t("الإصدار", "Revision")} {drawing.revision} · {drawing.format.toUpperCase()}</Text>
          </View>
          <TouchableOpacity
            disabled={Boolean(retryingDrawingId)}
            style={[styles.retryButton, retryingDrawingId === drawing.id && styles.uploadButtonDisabled]}
            onPress={() => void retryDrawing(drawing.id)}
          >
            <Text style={styles.retryButtonText}>{retryingDrawingId === drawing.id ? t("جارٍ التحليل", "Analyzing") : t("إعادة التحليل", "Re-analyze")}</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.sectionTitle}>{t("فهم عناصر المخطط", "Drawing element understanding")}</Text>
      <View style={styles.elementSummary}>
        <Metric value={String(data.planElements.length)} label={t("مكتشف", "Detected")} />
        <Metric value={String(confirmedElementCount)} label={t("مؤكد", "Confirmed")} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.elementFilters}>
        {(["all", "room", "dimension", "wall", "opening", "label"] as const).map((filter) => (
          <TouchableOpacity key={filter} onPress={() => setElementFilter(filter)} style={[styles.elementFilter, elementFilter === filter && styles.elementFilterActive]}>
            <Text style={[styles.elementFilterText, elementFilter === filter && styles.elementFilterTextActive]}>{filter === "all" ? t("الكل", "All") : (locale === "en" ? planElementTypeLabelsEn[filter] : planElementTypeLabels[filter])}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {data.planElements.length === 0 ? (
        <View style={styles.empty}>
          <Text selectable style={styles.emptyTitle}>{t("لا توجد عناصر مخطط منظمة بعد", "No structured drawing elements yet")}</Text>
          <Text selectable style={styles.emptyText}>{t("أضف العناصر أو صححها من الويب، ثم اعتمد النتائج هنا أثناء المراجعة الميدانية.", "Add or correct elements on the web, then approve results here during field review.")}</Text>
        </View>
      ) : visiblePlanElements.length === 0 ? (
        <View style={styles.empty}><Text selectable style={styles.emptyTitle}>{t("لا توجد نتائج مطابقة", "No matching results")}</Text><Text selectable style={styles.emptyText}>{t("غيّر نوع العنصر لعرض بقية النتائج.", "Change the element type to see the rest.")}</Text></View>
      ) : visiblePlanElements.map((element) => (
        <View key={element.id} style={styles.elementCard}>
          <View style={styles.elementTop}>
            <Text style={styles.elementStatus}>{locale === "en" ? planElementStatusLabelsEn[element.status] : planElementStatusLabels[element.status]}</Text>
            <Text selectable style={styles.elementTitle}>{element.label || (locale === "en" ? planElementTypeLabelsEn[element.element_type] : planElementTypeLabels[element.element_type])}</Text>
          </View>
          <Text selectable style={styles.meta}>
            {drawingNames.get(element.drawing_id) || t("مخطط معماري", "Architectural drawing")} · {locale === "en" ? planElementTypeLabelsEn[element.element_type] : planElementTypeLabels[element.element_type]}
          </Text>
          {element.value ? <Text selectable style={styles.elementValue}>{element.value}{element.unit ? ` ${element.unit}` : ""}</Text> : null}
          {element.geometry?.page ? <Text selectable style={styles.elementLocation}>
            {t("الصفحة", "Page")} {element.geometry.page}
            {typeof element.geometry.x === "number" && typeof element.geometry.y === "number" ? t(` · موضع ${Math.round(element.geometry.x)}, ${Math.round(element.geometry.y)}`, ` · position ${Math.round(element.geometry.x)}, ${Math.round(element.geometry.y)}`) : ""}
            {typeof element.geometry.width === "number" && typeof element.geometry.height === "number" ? t(` · حجم ${Math.round(element.geometry.width)}×${Math.round(element.geometry.height)}`, ` · size ${Math.round(element.geometry.width)}×${Math.round(element.geometry.height)}`) : ""}
          </Text> : null}
          {element.geometry?.kind !== "wall_gap" && element.geometry?.start && element.geometry?.end ? (
            <Text selectable style={styles.elementGeometry}>
              ({element.geometry.start.x}, {element.geometry.start.y}) ← ({element.geometry.end.x}, {element.geometry.end.y})
            </Text>
          ) : null}
          {element.geometry?.kind === "paired_lines" && element.geometry.centerline ? (
            <Text selectable style={styles.elementGeometry}>
              {t("محور الجدار:", "Wall centerline:")} ({element.geometry.centerline.start.x}, {element.geometry.centerline.start.y}) ← ({element.geometry.centerline.end.x}, {element.geometry.centerline.end.y})
              {"\n"}{t("السماكة المرشحة:", "Candidate thickness:")} {element.geometry.thickness} pt · {t("التداخل", "overlap")} {Math.round((element.geometry.overlapRatio ?? 0) * 100)}%
            </Text>
          ) : null}
          {element.geometry?.kind === "wall_gap" && element.geometry.start && element.geometry.end ? (
            <Text selectable style={styles.elementGeometry}>
              {t("فجوة مرشحة:", "Candidate gap:")} ({element.geometry.start.x}, {element.geometry.start.y}) ← ({element.geometry.end.x}, {element.geometry.end.y})
              {"\n"}{t("العرض المرشح:", "Candidate width:")} {element.geometry.width} pt · {t("سماكة الجدار المرجعية", "reference wall thickness")} {element.geometry.averageWallThickness} pt
            </Text>
          ) : null}
          <Text selectable style={styles.elementEvidence}>
            {t("المصدر:", "Source:")} {element.source === "manual" ? t("إدخال بشري", "Human entry") : t("اكتشاف آلي", "Machine detection")} · {t("الثقة", "confidence")} {element.confidence_score}%
          </Text>
          {element.status === "detected" ? (
            <View style={styles.decisionRow}>
              <TouchableOpacity disabled={updatingPlanElementId === element.id} style={[styles.decisionButton, styles.acceptButton]} onPress={() => onDecidePlanElement(element.id, "confirmed")}><Text style={styles.decisionText}>{t("تأكيد", "Confirm")}</Text></TouchableOpacity>
              <TouchableOpacity disabled={updatingPlanElementId === element.id} style={styles.decisionButton} onPress={() => onDecidePlanElement(element.id, "rejected")}><Text style={styles.decisionText}>{t("رفض", "Reject")}</Text></TouchableOpacity>
            </View>
          ) : null}
        </View>
      ))}

      <Text style={styles.sectionTitle}>{t("سجل المراجعة المكانية", "Spatial review log")}</Text>
      {visibleReviewComments.length === 0 ? (
        <View style={styles.empty}>
          <Text selectable style={styles.emptyTitle}>{t("لا توجد ملاحظات ميدانية لهذا المشروع", "No field notes for this project")}</Text>
          <Text selectable style={styles.emptyText}>{t("أضف ملاحظة من المخطط على الويب، وستظهر هنا فور المزامنة لاتخاذ القرار في الموقع.", "Add a note from the drawing on the web; it appears here as soon as it syncs, for on-site decisions.")}</Text>
        </View>
      ) : visibleReviewComments.map((comment) => (
        <View key={comment.id} style={[styles.commentCard, comment.status === "resolved" && styles.commentResolved]}>
          <View style={styles.commentTop}>
            <Text style={[styles.commentStatus, comment.status === "resolved" && styles.commentStatusResolved]}>
              {comment.status === "resolved" ? t("تمت المعالجة", "Resolved") : t("تحتاج متابعة", "Needs follow-up")}
            </Text>
            <Text selectable style={styles.commentTitle}>
              {drawingNames.get(comment.drawing_id) || t("مخطط معماري", "Architectural drawing")}
            </Text>
          </View>
          <Text selectable style={styles.commentBody}>{comment.body}</Text>
          <Text selectable style={styles.commentLocation}>
            {comment.page_number ? t(`الصفحة ${comment.page_number}`, `Page ${comment.page_number}`) : t("المخطط", "Drawing")}
            {comment.plan_element_id ? t(" · مرتبطة بعنصر", " · linked to an element") : ""}
            {comment.finding_id ? t(" · مرتبطة بملاحظة تحليل", " · linked to an analysis finding") : ""}
          </Text>
          <Text selectable style={styles.commentDate}>
            {new Date(comment.created_at).toLocaleString(locale === "en" ? "en-GB" : "ar-SA")}
          </Text>
          <TouchableOpacity
            disabled={updatingReviewCommentId === comment.id}
            style={[styles.commentAction, updatingReviewCommentId === comment.id && styles.uploadButtonDisabled]}
            onPress={() => onUpdateReviewComment(comment, comment.status === "open" ? "resolved" : "open")}
          >
            <Text style={styles.commentActionText}>
              {updatingReviewCommentId === comment.id
                ? t("جارٍ الحفظ", "Saving")
                : comment.status === "open" ? t("تعليم كمعالجة", "Mark resolved") : t("إعادة فتح", "Reopen")}
            </Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.sectionTitle}>{t("سجل جلسات المراجعة", "Review session log")}</Text>
      {data.reviews.length === 0 ? (
        <View style={styles.empty}><Text selectable style={styles.emptyTitle}>{t("لا توجد جلسة مراجعة بعد", "No review session yet")}</Text><Text selectable style={styles.emptyText}>{t("ارفع مخططًا من مشروع نشط لبدء التحليل المعماري.", "Upload a drawing from an active project to start architectural analysis.")}</Text></View>
      ) : data.reviews.map((review) => (
        <View key={review.id} style={styles.reviewCard}>
          <View style={styles.reviewTop}>
            <View><Text selectable style={styles.health}>{review.plan_health}%</Text><Text style={styles.healthLabel}>{t("صحة المخطط", "Drawing health")}</Text></View>
            <View style={styles.reviewInfo}>
              <Text selectable style={styles.reviewTitle}>{projectNames.get(review.project_id) || t("مشروع", "Project")}</Text>
              <Text selectable style={styles.meta}>{drawingNames.get(review.drawing_id) || t("مخطط معماري", "Architectural drawing")}</Text>
            </View>
          </View>
          <View style={styles.findings}>
            {review.architectural_review_findings.map((finding) => (
              <View key={finding.id} style={[styles.finding, finding.severity === "critical" && styles.critical]}>
                <View style={styles.findingTop}><Text style={styles.confidence}>{finding.confidence_score}% {t("ثقة", "confidence")}</Text><Text selectable style={styles.findingTitle}>{finding.title}</Text></View>
                <Text selectable style={styles.findingDescription}>{finding.description}</Text>
                <Text selectable style={styles.recommendation}>{t("التوصية:", "Recommendation:")} {finding.recommendation}</Text>
                {finding.evidence?.length ? <Text selectable style={styles.evidence}>{t("الأدلة:", "Evidence:")} {finding.evidence.map((item) => `${item.observation}${item.value == null ? "" : ` (${String(item.value)})`}`).join(" · ")}</Text> : null}
                <Text selectable style={styles.statusLabel}>{t("الحالة:", "Status:")} {locale === "en" ? statusLabelsEn[finding.status] : statusLabels[finding.status]}</Text>
                {finding.status === "open" ? <View style={styles.decisionRow}>
                  <TouchableOpacity disabled={decidingFindingId === finding.id} style={[styles.decisionButton, styles.acceptButton]} onPress={() => onDecideFinding(finding, "accepted")}><Text style={styles.decisionText}>{t("اعتماد", "Accept")}</Text></TouchableOpacity>
                  <TouchableOpacity disabled={decidingFindingId === finding.id} style={styles.decisionButton} onPress={() => onDecideFinding(finding, "rejected")}><Text style={styles.decisionText}>{t("رفض", "Reject")}</Text></TouchableOpacity>
                </View> : null}
                {finding.status === "accepted" ? <View style={styles.decisionRow}>
                  <TouchableOpacity disabled={decidingFindingId === finding.id} style={[styles.decisionButton, styles.resolveButton]} onPress={() => onDecideFinding(finding, "resolved")}><Text style={styles.decisionText}>{t("تمت المعالجة", "Resolved")}</Text></TouchableOpacity>
                </View> : null}
                <TouchableOpacity
                  style={[styles.taskButton, finding.status === "converted_to_task" && styles.taskButtonDone]}
                  disabled={finding.status !== "accepted" || convertingFindingId === finding.id}
                  onPress={() => onConvertFinding(finding, review.project_id)}
                >
                  <Text style={styles.taskButtonText}>
                    {finding.status === "converted_to_task" ? t("تم إنشاء مهمة", "Task created") : convertingFindingId === finding.id ? t("جارٍ الإنشاء", "Creating") : t("تحويل إلى مهمة", "Convert to task")}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const statusLabels: Record<ArchitecturalFinding["status"], string> = {
  open: "بانتظار القرار",
  accepted: "معتمدة",
  rejected: "مرفوضة",
  resolved: "تمت المعالجة",
  converted_to_task: "تحولت إلى مهمة",
};

const planElementTypeLabels: Record<ArchitecturalPlanElement["element_type"], string> = {
  wall: "جدار",
  opening: "فتحة",
  room: "غرفة",
  label: "تسمية",
  dimension: "بُعد",
};

const planElementStatusLabels: Record<ArchitecturalPlanElement["status"], string> = {
  detected: "بانتظار التحقق",
  confirmed: "مؤكد",
  corrected: "مصحح بشريًا",
  rejected: "مرفوض",
};

const statusLabelsEn: Record<ArchitecturalFinding["status"], string> = {
  open: "Awaiting decision",
  accepted: "Accepted",
  rejected: "Rejected",
  resolved: "Resolved",
  converted_to_task: "Converted to task",
};

const planElementTypeLabelsEn: Record<ArchitecturalPlanElement["element_type"], string> = {
  wall: "Wall",
  opening: "Opening",
  room: "Room",
  label: "Label",
  dimension: "Dimension",
};

const planElementStatusLabelsEn: Record<ArchitecturalPlanElement["status"], string> = {
  detected: "Awaiting verification",
  confirmed: "Confirmed",
  corrected: "Human-corrected",
  rejected: "Rejected",
};

function Metric({ value, label }: { value: string; label: string }) {
  return <View style={styles.metric}><Text selectable style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: tokens.space.md },
  back: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: 14, paddingVertical: 9 },
  backText: { color: tokens.colors.accentText, fontWeight: "800" },
  kicker: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  title: { color: tokens.colors.text, fontSize: 30, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 5 },
  metrics: { flexDirection: "row", gap: 8, marginTop: tokens.space.lg },
  metric: { flex: 1, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 12 },
  metricValue: { color: tokens.colors.accentText, fontSize: 21, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", fontVariant: ["tabular-nums"] },
  metricLabel: { color: tokens.colors.muted, fontSize: 10, textAlign: "auto", writingDirection: "rtl", marginTop: 3 },
  uploadCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.lg, padding: tokens.space.md, marginTop: tokens.space.lg, gap: 10 },
  sectionTitleInline: { color: tokens.colors.text, fontSize: 19, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  uploadHint: { color: tokens.colors.muted, fontSize: 12, textAlign: "auto", writingDirection: "rtl" },
  projectChoices: { flexDirection: "row", gap: 8 },
  projectChoice: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  projectChoiceActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.primarySubtle },
  projectChoiceText: { color: tokens.colors.muted, fontSize: 11, fontWeight: "700" },
  projectChoiceTextActive: { color: tokens.colors.accentText },
  uploadRow: { flexDirection: "row", gap: 8 },
  revisionInput: { width: 100, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, color: tokens.colors.text, paddingHorizontal: 12, paddingVertical: 10 },
  fileButton: { flex: 1, borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.md, alignItems: "center", justifyContent: "center", paddingVertical: 11 },
  fileButtonText: { color: tokens.colors.accentText, fontWeight: "900" },
  fileName: { color: tokens.colors.text, fontSize: 12, textAlign: "auto", writingDirection: "rtl" },
  uploadButton: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radius.md, alignItems: "center", paddingVertical: 13 },
  uploadButtonDisabled: { opacity: .45 },
  uploadButtonText: { color: tokens.colors.textPrimary, fontWeight: "900" },
  uploadMessage: { color: tokens.colors.success, lineHeight: 20, textAlign: "auto", writingDirection: "rtl" },
  elementSummary: { flexDirection: "row", gap: 8, marginBottom: 10 },
  elementFilters: { flexDirection: "row", gap: 7, paddingBottom: 10 },
  elementFilter: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  elementFilterActive: { borderColor: tokens.colors.primary, backgroundColor: tokens.colors.primarySubtle },
  elementFilterText: { color: tokens.colors.muted, fontSize: 11, fontWeight: "800" },
  elementFilterTextActive: { color: tokens.colors.accentText },
  elementLocation: { color: tokens.colors.accentText, fontSize: 11, textAlign: "auto", writingDirection: "rtl", marginTop: 7 },
  drawingCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 13, marginBottom: 9, flexDirection: "row", alignItems: "center", gap: 10 },
  retryButton: { borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.sm, paddingHorizontal: 12, paddingVertical: 9 },
  retryButtonText: { color: tokens.colors.accentText, fontWeight: "900", fontSize: 11 },
  elementCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 13, marginBottom: 9 },
  elementTop: { flexDirection: "row", justifyContent: "space-between", gap: 8, alignItems: "center" },
  elementTitle: { color: tokens.colors.text, flex: 1, fontSize: 16, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  elementStatus: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "800" },
  elementValue: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: 8 },
  elementGeometry: { color: tokens.colors.accentText, fontSize: 10, textAlign: "auto", writingDirection: "rtl", marginTop: 6, fontVariant: ["tabular-nums"] },
  elementEvidence: { color: tokens.colors.muted, fontSize: 11, textAlign: "auto", writingDirection: "rtl", marginTop: 7 },
  commentCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.md, padding: 14, marginBottom: 9 },
  commentResolved: { borderColor: tokens.colors.success, opacity: .82 },
  commentTop: { flexDirection: "row", justifyContent: "space-between", gap: 8, alignItems: "center" },
  commentTitle: { color: tokens.colors.text, flex: 1, fontSize: 15, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  commentStatus: { color: tokens.colors.accentText, fontSize: 10, fontWeight: "900" },
  commentStatusResolved: { color: tokens.colors.success },
  commentBody: { color: tokens.colors.text, lineHeight: 21, textAlign: "auto", writingDirection: "rtl", marginTop: 10 },
  commentLocation: { color: tokens.colors.accentText, fontSize: 11, textAlign: "auto", writingDirection: "rtl", marginTop: 8 },
  commentDate: { color: tokens.colors.muted, fontSize: 10, textAlign: "auto", writingDirection: "rtl", marginTop: 5 },
  commentAction: { alignSelf: "flex-start", borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.sm, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10 },
  commentActionText: { color: tokens.colors.accentText, fontWeight: "900", fontSize: 11 },
  sectionTitle: { color: tokens.colors.text, fontSize: 20, fontWeight: "900", textAlign: "auto", writingDirection: "rtl", marginTop: tokens.space.xl, marginBottom: tokens.space.md },
  empty: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.lg },
  emptyTitle: { color: tokens.colors.text, fontSize: 17, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  emptyText: { color: tokens.colors.muted, lineHeight: 22, textAlign: "auto", writingDirection: "rtl", marginTop: 6 },
  reviewCard: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.lg, padding: tokens.space.md, marginBottom: tokens.space.md },
  reviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewInfo: { flex: 1, marginStart: 12 },
  health: { color: tokens.colors.success, fontSize: 27, fontWeight: "900", fontVariant: ["tabular-nums"] },
  healthLabel: { color: tokens.colors.muted, fontSize: 10 },
  reviewTitle: { color: tokens.colors.text, fontSize: 18, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  meta: { color: tokens.colors.muted, fontSize: 11, textAlign: "auto", writingDirection: "rtl", marginTop: 4 },
  findings: { gap: 9, marginTop: tokens.space.md },
  finding: { backgroundColor: tokens.colors.background, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 13 },
  critical: { borderColor: tokens.colors.dangerBorder },
  findingTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  confidence: { color: tokens.colors.accentText, fontSize: 10, fontVariant: ["tabular-nums"] },
  findingTitle: { color: tokens.colors.text, flex: 1, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  findingDescription: { color: tokens.colors.muted, lineHeight: 20, textAlign: "auto", writingDirection: "rtl", marginTop: 7 },
  recommendation: { color: tokens.colors.text, lineHeight: 20, textAlign: "auto", writingDirection: "rtl", marginTop: 7 },
  evidence: { color: tokens.colors.accentText, fontSize: 11, lineHeight: 18, textAlign: "auto", writingDirection: "rtl", marginTop: 7 },
  statusLabel: { color: tokens.colors.muted, fontSize: 10, textAlign: "auto", writingDirection: "rtl", marginTop: 8 },
  decisionRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  decisionButton: { borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  acceptButton: { borderColor: tokens.colors.success },
  resolveButton: { borderColor: tokens.colors.primary },
  decisionText: { color: tokens.colors.text, fontWeight: "800", fontSize: 11 },
  taskButton: { alignSelf: "flex-start", borderWidth: 1, borderColor: tokens.colors.primary, borderRadius: tokens.radius.sm, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10 },
  taskButtonDone: { borderColor: tokens.colors.success, opacity: .7 },
  taskButtonText: { color: tokens.colors.accentText, fontWeight: "900", fontSize: 11 },

  threeDButton: { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.primary, borderWidth: 1, borderRadius: tokens.radius.md, padding: tokens.space.lg, marginTop: tokens.space.md, minHeight: 56, justifyContent: "center" },
  threeDButtonText: { color: tokens.colors.text, fontSize: 17, fontWeight: "900", textAlign: "auto", writingDirection: "rtl" },
  threeDButtonHint: { color: tokens.colors.muted, textAlign: "auto", writingDirection: "rtl", lineHeight: 21, marginTop: 4 },
});
