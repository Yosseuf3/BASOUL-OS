export type ProjectStatus = "Planning" | "Active" | "On Hold" | "Completed";
export type PriorityLevel = "Low" | "Medium" | "High" | "Critical";

export type Project = {
  id: string;
  name: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  progress: number;
  client_name: string | null;
  project_number: string | null;
  location: string | null;
  design_phase: string | null;
  due_date: string | null;
  updated_at: string;
};

export type Task = {
  id: string;
  project_id: string;
  title: string;
  status: "To Do" | "In Progress" | "Review" | "Done";
  priority: PriorityLevel;
  progress: number;
  due_date: string | null;
};

export type Notification = {
  id: string;
  title: string;
  message: string | null;
  priority: "info" | "medium" | "high";
  is_read: boolean;
  created_at: string;
};

export type ArchitecturalDrawing = {
  id: string;
  project_id: string;
  name: string;
  revision: string;
  format: "pdf" | "image";
  status: "uploaded" | "reviewed" | "archived";
  page_count: number | null;
  created_at: string;
};

export type ArchitecturalFinding = {
  id: string;
  review_id: string;
  drawing_id: string;
  code: string;
  title: string;
  description: string;
  recommendation: string;
  severity: "info" | "opportunity" | "warning" | "critical";
  status: "open" | "accepted" | "rejected" | "resolved" | "converted_to_task";
  confidence_score: number;
  evidence?: Array<{ source: string; observation: string; value?: string | number | boolean | null }>;
  analysis_run_id?: string | null;
  task_id: string | null;
};

export type ArchitecturalReview = {
  id: string;
  drawing_id: string;
  project_id: string;
  status: "draft" | "ready" | "completed";
  plan_health: number;
  created_at: string;
  architectural_review_findings: ArchitecturalFinding[];
};

export type ArchitecturalPlanElement = {
  id: string;
  project_id: string;
  drawing_id: string;
  element_type: "wall" | "opening" | "room" | "label" | "dimension";
  label: string;
  value: string | null;
  unit: string | null;
  geometry: {
    kind?: string;
    coordinateSystem?: string;
    page?: number;
    x?: number;
    y?: number;
    height?: number;
    orientation?: "horizontal" | "vertical";
    thickness?: number;
    width?: number;
    averageWallThickness?: number;
    hostWallCandidateIndexes?: number[];
    overlapRatio?: number;
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    firstLine?: { start: { x: number; y: number }; end: { x: number; y: number } };
    secondLine?: { start: { x: number; y: number }; end: { x: number; y: number } };
    centerline?: { start: { x: number; y: number }; end: { x: number; y: number } };
  };
  confidence_score: number;
  source: "automatic" | "manual";
  status: "detected" | "confirmed" | "corrected" | "rejected";
  notes: string | null;
  created_at: string;
};

export type ArchitecturalReviewComment = {
  id: string;
  project_id: string;
  drawing_id: string;
  plan_element_id: string | null;
  finding_id: string | null;
  page_number: number | null;
  geometry: ArchitecturalPlanElement["geometry"] | null;
  body: string;
  status: "open" | "resolved";
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MobileWorkspaceData = {
  projects: Project[];
  tasks: Task[];
  notifications: Notification[];
  drawings: ArchitecturalDrawing[];
  reviews: ArchitecturalReview[];
  planElements: ArchitecturalPlanElement[];
  reviewComments: ArchitecturalReviewComment[];
};

// Clients / content / knowledge / finance / activity rows mirror the web
// types (lib/types.ts) via the shared sections core, so both surfaces
// read and write the same shape.
export type {
  ActivityAction,
  ActivityEvent,
  ActivityModule,
  Client,
  ClientInput,
  ClientStatus,
  ContentInput,
  ContentItem,
  ContentPlatform,
  ContentStatus,
  FinanceStatus,
  FinanceTransaction,
  FinanceTransactionInput,
  FinanceTransactionType,
  KnowledgeInput,
  KnowledgeItem,
  KnowledgeType,
} from "../../../features/sections/sections-core.mjs";
