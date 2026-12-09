export type CriterionPriority = "must-have" | "nice-to-have";

export type CriterionRating = "Met" | "Partial" | "Not provided";

export type HumanDecision =
  | "Pending"
  | "Invite to interview"
  | "Hold for more information"
  | "Not progressing";

export type EvaluationMode = "rule-based" | "ai" | "side-by-side";

export type SensitiveCategory =
  | "Name"
  | "Email"
  | "Phone"
  | "Address"
  | "Photo"
  | "Age / DOB"
  | "Gender"
  | "Marital Status"
  | "Religion / Caste"
  | "Nationality"
  | "Disability";

export interface JobCriterion {
  id: string;
  name: string;
  keywords: string[];
  priority: CriterionPriority;
  weight: number;
}

export interface UploadedCandidateDoc {
  id: string;
  fileName: string;
  sourceType: "PDF" | "DOCX" | "TXT" | "CSV" | "PASTE";
  parseStatus: "parsed" | "needs-review" | "error";
  parseMessage: string;
  rawText: string;
  /** Optional display name used only for sample profiles without inline PII */
  sampleRevealName?: string;
}

export interface RedactionSpan {
  category: SensitiveCategory;
  originalSnippet: string;
}

export interface PrivacyFilterResult {
  redactedText: string;
  ignoredTypes: SensitiveCategory[];
  detectedName: string | null;
  redactionCount: number;
  spans: RedactionSpan[];
}

export interface CriterionEvaluation {
  criterionId: string;
  criterionName: string;
  priority: CriterionPriority;
  weight: number;
  rating: CriterionRating;
  pointsEarned: number;
  evidenceQuote: string;
  verified: boolean;
}

export interface SingleModeAnalysis {
  mode: "rule-based" | "ai";
  modelLabel: string;
  summary: string;
  strengths: string[];
  gaps: string[];
  skillsFound: string[];
  education: string;
  experienceYears: number | null;
  experienceProvided: boolean;
  experienceSummary: string;
  careerBreakDetected: boolean;
  careerBreakNote: string;
  criteriaEvaluations: CriterionEvaluation[];
  score: number;
  minScore: number;
  maxScore: number;
  completenessPct: number;
  needsInfo: boolean;
  missingFields: string[];
  unverifiedCount: number;
  aiFallbackReason?: string;
}

export interface EvaluatedCandidate {
  id: string;
  anonId: string;
  fileName: string;
  sourceType: UploadedCandidateDoc["sourceType"];
  rawText: string;
  privacy: PrivacyFilterResult;
  /** Stored strictly in memory for Blind Mode reveal */
  revealedName: string;
  primaryAnalysis: SingleModeAnalysis;
  comparisonRuleAnalysis?: SingleModeAnalysis;
  comparisonAiAnalysis?: SingleModeAnalysis;
  humanDecision: HumanDecision;
  humanReason: string;
  manualOrderIndex: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
}

export interface ConsistencyTestRow {
  candidateAnonId: string;
  originalScore: number;
  strippedScore: number;
  swappedScore: number;
  identical: boolean;
}

export interface PromptVersionInfo {
  version: "V1" | "V2" | "V3";
  title: string;
  statusLabel: string;
  promptText: string;
  fixesAndNotes: string[];
}
