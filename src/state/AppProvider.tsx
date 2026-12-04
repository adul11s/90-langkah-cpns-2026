"use client";

/**
 * Satu-satunya tempat yang memilih persistence adapter dari env mode.
 * Komponen halaman tidak boleh membaca process.env atau window.localStorage sendiri.
 */
import { createContext, useContext, useEffect, useReducer, type ReactNode } from "react";
import { BrowserStorageAdapter, emptyState, type AppState } from "@/state/browser-adapter";
import { FileStorageAdapter } from "@/state/file-adapter-client";
import { initialState, reducer, type AppStatePlus, type AppAction } from "@/state/reducer";

export type PersistenceMode = "browser" | "filesystem";

function getMode(): PersistenceMode {
  const raw = process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE;
  if (raw === "filesystem") return "filesystem";
  return "browser";
}

type AppContextValue = {
  state: AppStatePlus;
  dispatch: (action: AppAction) => void;
  mode: PersistenceMode;
  persist: (state: AppState) => Promise<void>;
  addAttempt: NonNullable<AdapterLike>["addAttempt"];
  saveDraft: NonNullable<AdapterLike>["saveDraft"];
  deleteDraft: NonNullable<AdapterLike>["deleteDraft"];
  reset: NonNullable<AdapterLike>["reset"];
};

type AdapterLike = {
  loadDetailed: () => Promise<{ state: AppState; rejected: string[]; degraded: boolean }>;
  save: (state: AppState) => Promise<void>;
  addAttempt: (attempt: AppState["attempts"][number]) => Promise<unknown>;
  saveDraft: (draft: AppState["drafts"][number]) => Promise<unknown>;
  deleteDraft: (examId: string) => Promise<unknown>;
  reset: () => Promise<unknown>;
};

const AppContext = createContext<AppContextValue | null>(null);

function createAdapter(mode: PersistenceMode): AdapterLike {
  if (mode === "filesystem") {
    return new FileStorageAdapter() as unknown as AdapterLike;
  }
  return new BrowserStorageAdapter() as unknown as AdapterLike;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const mode = getMode();
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  useEffect(() => {
    let cancelled = false;
    const adapter = createAdapter(mode);
    adapter
      .loadDetailed()
      .then((result) => {
        if (!cancelled) {
          dispatch({ type: "HYDRATE", state: result.state, rejected: result.rejected });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Storage tidak tersedia.";
          dispatch({ type: "HYDRATE_FAILED", error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const value: AppContextValue = {
    state,
    dispatch,
    mode,
    persist: async (next: AppState) => {
      const adapter = createAdapter(mode);
      await adapter.save(next);
    },
    addAttempt: async (attempt) => {
      const adapter = createAdapter(mode);
      await adapter.addAttempt(attempt);
    },
    saveDraft: async (draft) => {
      const adapter = createAdapter(mode);
      await adapter.saveDraft(draft);
    },
    deleteDraft: async (examId) => {
      const adapter = createAdapter(mode);
      await adapter.deleteDraft(examId);
    },
    reset: async () => {
      const adapter = createAdapter(mode);
      await adapter.reset();
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (context === null) {
    throw new Error("useApp harus dipakai di dalam AppProvider.");
  }
  return context;
}

export { emptyState };
