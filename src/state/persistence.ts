import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";

export type AppState = {
  profile: ProfileV1 | null;
  progress: ProgressV1 | null;
  attempts: AttemptV1[];
  drafts: DraftV1[];
};

export type LoadResult = {
  state: AppState;
  rejected: string[];
  degraded: boolean;
};

export interface PersistenceAdapter {
  load(): Promise<AppState>;
  loadDetailed(): Promise<LoadResult>;
  save(state: AppState): Promise<void>;
  addAttempt(attempt: AttemptV1): Promise<void>;
  saveDraft(draft: DraftV1): Promise<void>;
  deleteDraft(examId: string): Promise<void>;
  reset(): Promise<void>;
}

export function emptyState(): AppState {
  return { profile: null, progress: null, attempts: [], drafts: [] };
}
