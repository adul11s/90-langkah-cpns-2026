/**
 * Tipe konten kurikulum. Mencerminkan schema JSON di curriculum/ dan schemas/.
 * Kontrak: bidang `status` dan nilai regulasi tidak boleh dihapus — UI wajib
 * menampilkan label status (mis. UNVERIFIED/DRAFT) apa adanya.
 */

export type LessonStatus = "DRAFT" | "VALIDATED" | "PUBLISHED";
export type QuestionStatus = "PLANNED" | "DRAFT" | "VALIDATED" | "PUBLISHED";
export type QuestionCategory = "TWK" | "TIU" | "TKP" | "SKB";

export type SourceRef = {
  id: string;
  title: string;
  locator: string;
  status: "VERIFIED" | "UNVERIFIED";
  url: string | null;
  verifiedOn: string | null;
};

export type Flashcard = {
  prompt: string;
  answer: string;
};

export type QuestionCounts = {
  examples: number;
  guided: number;
  independent: number;
  diagnostic: number;
};

/** Entri manifest per hari (curriculum/manifest.json → lessons[]). */
export type ManifestLesson = {
  id: string;
  day: number;
  version: number;
  status: LessonStatus;
  title: string;
  prerequisites: string[];
  durationMinutes: number;
  competencies: string[];
  questionCounts: QuestionCounts;
  sourceIds: string[];
  files: {
    metadata: string;
    lesson: string;
    examples: string;
    practice: string;
  };
};

export type Manifest = {
  schemaVersion: string;
  status: LessonStatus;
  defaultStartDate: string;
  totalDays: number;
  timezone: string;
  lessons: ManifestLesson[];
};

/** Metadata per paket hari (curriculum/day-XXX/metadata.json). */
export type DayMetadata = {
  schemaVersion: string;
  id: string;
  day: number;
  version: number;
  title: string;
  status: LessonStatus;
  prerequisites: string[];
  durationMinutes: number;
  competencies: string[];
  questionCounts: QuestionCounts;
  objectives: string[];
  sources: SourceRef[];
  flashcards: Flashcard[];
  reviewOffsetsDays: number[];
};

/** Satu gambar figural: bentuk, putaran searah jarum jam, isian, dan jumlah titik. */
export type FigureCell = { k: string; r: number; f: 0 | 1 | 2; n: number };
export type FigureMedia = { type: "figure"; layout: "serial" | "analogi" | "matriks"; cells: FigureCell[] };

export type QuestionOption = {
  id: string;
  /** Untuk opsi bergambar, teks ini menjadi keterangan bagi pembaca layar. */
  text: string;
  figure?: FigureCell;
};

/** Soal latihan (guided/independent/diagnostic) dan contoh. */
export type PracticeQuestion = {
  schemaVersion: string;
  id: string;
  version: number;
  category: QuestionCategory;
  subcategory: string;
  topic?: string;
  competencyId: string;
  difficulty: number;
  question: string;
  options: QuestionOption[];
  explanation: string;
  solutionSteps: string[];
  estimatedTimeSeconds: number;
  sourceType: string;
  sourceReference: string | null;
  media: unknown[];
  status: QuestionStatus;
  /** Kunci jawaban; UI latihan tidak menampilkannya sebelum submit. */
  correctOptionId?: string;
  optionScores?: Record<string, number>;
  /** Bobot TKP 1–5; soal objektif TKA/TIU tidak memilikinya. */
  weights?: Record<string, number>;
  hints: string[];
};

export type ExamplesFile = {
  schemaVersion: string;
  lessonId: string;
  questions: PracticeQuestion[];
};

export type PracticeFile = {
  schemaVersion: string;
  lessonId: string;
  guided: PracticeQuestion[];
  independent: PracticeQuestion[];
  diagnostic: PracticeQuestion[];
};

/** Entri roadmap per hari (curriculum/roadmap.json → days[]). */
export type RoadmapDay = {
  day: number;
  phase: string;
  title: string;
  objectives: string[];
  topics: string[];
  prerequisiteDays: number[];
  durationMinutes: number;
  competencies: string[];
  activities: unknown[];
  evaluation: unknown;
  target: string;
  status: LessonStatus;
};

export type Roadmap = {
  schemaVersion: string;
  scheduling: Record<string, unknown>;
  extensionPlan: Record<string, unknown>;
  days: RoadmapDay[];
};

/** Payload konten satu hari yang dihasilkan saat build ke public/content/. */
export type DayContentBundle = {
  id: string;
  day: number;
  metadata: DayMetadata;
  lessonMarkdown: string;
  examples: ExamplesFile;
  practice: PracticeFile;
  /** Snapshot konfigurasi scoring (status UNVERIFIED ditampilkan apa adanya). */
  scoringConfig: {
    schemaVersion: string;
    status: string;
    skd: import("@/domain/scoring").ExamConfig["skd"];
  };
};

export type ContentIndexEntry = {
  id: string;
  day: number;
  title: string;
  status: LessonStatus;
};

export type ContentIndex = {
  schemaVersion: string;
  generatedAt: string;
  totalDays: number;
  indexedDays: ContentIndexEntry[];
};

/** ===== Tryout SKD (spec docs/superpowers/specs/2026-12-04-tryout-design.md) ===== */

export type TryoutLevel = 1 | 2 | 3 | 4 | 5;

export type TryoutQuestion = PracticeQuestion & { sourceQuestionId?: string };

export type TryoutSet = {
  schemaVersion: string;
  setId: string;
  title: string;
  examType: "tryout-skd";
  level: TryoutLevel;
  status: "DRAFT" | "VALIDATED";
  version: number;
  sourceIds: string[];
  blueprint: { TWK: number; TIU: number; TKP: number };
  questionCount: number;
  questions: TryoutQuestion[];
};

export type TryoutManifestEntry = {
  setId: string;
  title: string;
  level: TryoutLevel;
  status: "DRAFT" | "VALIDATED";
  version: number;
  blueprint: { TWK: number; TIU: number; TKP: number };
  questionCount: number;
  file: string;
};

export type TryoutManifest = {
  schemaVersion: string;
  examType: "tryout-skd";
  sets: TryoutManifestEntry[];
};
