export type Language = 'my' | 'en';

export type PermissionRole = 'admin' | 'supervisor' | 'verifier' | 'intake_staff' | 'learner';

export interface StaffUser {
  id: string;
  username: string;
  displayName: string;
  /** HR-confirmed official post title (user-supplied or HR record; never invented by app). */
  officialPostTitle: string;
  /** Operational app permission tier (strictly separated from official Ministry designation). */
  permissionRole: PermissionRole;
  /** Default operational responsibility selected in Case Desk. */
  defaultFunctionalRole: FunctionalRoleId;
  department: string;
  mfaEnabled?: boolean;
  mfaConfigured?: boolean;
  createdAt: string;
}

export type FunctionalRoleId =
  | 'reception'
  | 'case'
  | 'verifier'
  | 'supervisor'
  | 'senior'
  | 'approver'
  | 'records'
  | 'port'
  | 'hr'
  | 'field';

export interface FunctionalRoleDef {
  id: FunctionalRoleId;
  titleMy: string;
  titleEn: string;
  summaryMy: string;
  summaryEn: string;
  boundaryMy: string;
  boundaryEn: string;
  tasksMy: string[];
  tasksEn: string[];
}

export type ServiceId =
  | 'csc'
  | 'citizen'
  | 'household'
  | 'passport'
  | 'uid'
  | 'foreigner'
  | 'airport'
  | 'border'
  | 'seaport'
  | 'census'
  | 'admin';

export interface CaseServiceDef {
  id: ServiceId;
  departmentMy: string;
  departmentEn: string;
  titleMy: string;
  titleEn: string;
  questions: string[];
  docs: [string, string][];
  noteMy: string;
  noteEn: string;
  steps: string[];
  escalations: string[];
}

export interface CaseRecord {
  id: string;
  caseRef: string;
  serviceId: ServiceId;
  department: string;
  officeType: string;
  status: string;
  functionalRole: FunctionalRoleId;
  officialPostTitle: string;
  section: string;
  questionAnswers: Record<number, string>;
  docStatuses: Record<number, string>;
  issueSummary: string;
  missingSummary: string;
  nextAction: string;
  notes: string;
  createdBy: string;
  createdByName: string;
  updatedAt: string;
  createdAt: string;
}

export interface WorkflowDef {
  id: string;
  groupMy: string;
  groupEn: string;
  titleMy: string;
  titleEn: string;
  statusMy: string;
  statusEn: string;
  summaryMy: string;
  summaryEn: string;
  steps: [string, string][];
  check: string[];
  escalate: string[];
  legal: string;
  legalMy?: string;
  caveat: string;
  caveatMy?: string;
}

export type LawCategory = 'cit' | 'frn' | 'res' | 'pas' | 'rel';
export type LawStatus = 'rep' | 'chk' | 'new';

export interface LawCompendiumItem {
  index: number;
  category: LawCategory;
  year: number;
  title: string;
  titleMy?: string;
  status: LawStatus;
  summaryMy: string;
  sourceIndices: number[];
}

export interface LegalSourceEntry {
  title: string;
  titleMy?: string;
  kind: string;
  kindMy?: string;
  date: string;
  dateMy?: string;
  url: string;
  note: string;
  noteMy?: string;
}

export interface QuizItem {
  id: string;
  category: 'jia' | 'sop';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FlashcardItem {
  id: number;
  questionMy: string;
  questionEn: string;
  answerMy: string;
  answerEn: string;
}

export interface GlossaryItem {
  term: string;
  termMy?: string;
  definition: string;
  definitionMy?: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  username: string;
  action: string;
  targetRef: string;
  createdAt: string;
}

export interface AiTriageResult {
  serviceId: ServiceId;
  departmentMy: string;
  departmentEn: string;
  recommendedRole: FunctionalRoleId;
  urgencyLevel: 'standard' | 'priority' | 'escalate';
  applicableLaws: string[];
  intakeQuestions: string[];
  requiredDocs: string[];
  escalationTriggers: string[];
  redFlags: string[];
  burmeseActionPlan: string;
  applicantNoticeDraft: string;
  sopVerificationNote: string;
}

export interface AiDocumentScanResult {
  documentType: string;
  matchedServiceId: ServiceId;
  detectedItems: string[];
  missingOrUnclear: string[];
  discrepancies: string[];
  piiWarningDetected: boolean;
  burmeseSummary: string;
  sopVerificationNote: string;
}

export interface AiCounterTranslationResult {
  sourceLanguage: string;
  targetLanguage: string;
  translatedPhrase: string;
  phoneticGuide: string;
  burmeseBackTranslation: string;
  counterChecklistTip: string;
}

export interface AiCasePrefill {
  serviceId: ServiceId;
  functionalRole: FunctionalRoleId;
  section: string;
  status: string;
  issueSummary: string;
  missingSummary: string;
  nextAction: string;
  notes: string;
}
export interface PracticalScenarioOption {
  textMy: string;
  textEn: string;
  isCorrect: boolean;
  explanationMy: string;
  explanationEn: string;
}

export interface PracticalScenario {
  id: string;
  categoryMy: string;
  categoryEn: string;
  titleMy: string;
  titleEn: string;
  situationMy: string;
  situationEn: string;
  applicantDocs: string[];
  dilemmaMy: string;
  dilemmaEn: string;
  legalBasis: string;
  options: PracticalScenarioOption[];
}

export type VerificationStatus = 'VERIFIED' | 'PARTIALLY VERIFIED' | 'NEEDS REVIEW' | 'SUPERSEDED';

export interface BlueprintModule {
  id: string;
  moduleNumber: number;
  titleMy: string;
  titleEn: string;
  descriptionMy: string;
  descriptionEn: string;
  icon: string;
  topicsMy: string[];
}

export interface KnowledgeArticle {
  id: string;
  moduleId: string;
  titleMy: string;
  titleEn: string;
  summaryMy: string;
  summaryEn: string;
  contentMy: string;
  contentEn: string;
  verificationStatus: VerificationStatus;
  sourceOrg: string;
  documentRef: string;
  publicationDate: string;
  lastReviewedDate: string;
  applicableLaw?: string;
  sectionOrPage?: string;
}

