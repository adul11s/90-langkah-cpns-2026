/** Reducer state aplikasi — murni, tanpa efek samping. */
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";
import type { AppState } from "@/state/browser-adapter";
import { buildInitialProgress, markLessonCompleted } from "@/domain/progress";

export type AppStatePlus = AppState & {
  hydrated: boolean;
  storageError: string | null;
  rejected: string[];
};

export type AppAction =
  | { type: "HYDRATE"; state: AppState; rejected?: string[] }
  | { type: "HYDRATE_FAILED"; error: string }
  | { type: "SET_PROFILE"; profile: ProfileV1; now: string }
  | { type: "UPDATE_PROFILE"; profile: Partial<ProfileV1>; now: string }
  | { type: "MARK_DAY_COMPLETED"; day: number; now: string }
  | { type: "UPSERT_DRAFT"; draft: DraftV1 }
  | { type: "DELETE_DRAFT"; examId: string }
  | { type: "ADD_ATTEMPT"; attempt: AttemptV1 }
  | { type: "REPLACE_STATE"; state: AppState }
  | { type: "RESET" };

export function initialState(): AppStatePlus {
  return { profile: null, progress: null, attempts: [], drafts: [], hydrated: false, storageError: null, rejected: [] };
}

export function reducer(state: AppStatePlus, action: AppAction): AppStatePlus {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        ...action.state,
        hydrated: true,
        rejected: action.rejected ?? [],
        storageError: null,
      };
    case "HYDRATE_FAILED":
      return { ...state, hydrated: true, storageError: action.error };
    case "SET_PROFILE":
      return {
        ...state,
        profile: action.profile,
        progress: state.progress ?? buildInitialProgress(action.now),
      };
    case "UPDATE_PROFILE":
      return state.profile === null
        ? state
        : { ...state, profile: { ...state.profile, ...action.profile, updatedAt: action.now } };
    case "MARK_DAY_COMPLETED": {
      const progress: ProgressV1 = state.progress ?? buildInitialProgress(action.now);
      return { ...state, progress: markLessonCompleted(progress, action.day, action.now) };
    }
    case "UPSERT_DRAFT": {
      const drafts = state.drafts.filter((item) => item.examId !== action.draft.examId);
      return { ...state, drafts: [...drafts, action.draft] };
    }
    case "DELETE_DRAFT":
      return { ...state, drafts: state.drafts.filter((item) => item.examId !== action.examId) };
    case "ADD_ATTEMPT": {
      if (state.attempts.some((item) => item.attemptId === action.attempt.attemptId)) {
        return state;
      }
      return { ...state, attempts: [...state.attempts, action.attempt] };
    }
    case "REPLACE_STATE":
      return { ...state, ...action.state, hydrated: true, storageError: null };
    case "RESET":
      return { ...initialState(), hydrated: true };
    default:
      return state;
  }
}
