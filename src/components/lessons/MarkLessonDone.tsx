"use client";

import { useApp } from "@/state/AppProvider";
import { lessonStatus } from "@/domain/progress";

export default function MarkLessonDone({ day }: { day: number }) {
  const { state, dispatch } = useApp();

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat status materi…</p>;
  }
  const done = state.progress !== null && lessonStatus(state.progress, day) === "COMPLETED";
  if (done) {
    return <p className="done-note">Materi hari ini ditandai selesai.</p>;
  }
  return (
    <button
      type="button"
      className="btn btn--primary"
      onClick={() => {
        dispatch({ type: "MARK_DAY_COMPLETED", day, now: new Date().toISOString() });
      }}
      disabled={state.profile === null}
    >
      Tandai materi selesai
    </button>
  );
}
