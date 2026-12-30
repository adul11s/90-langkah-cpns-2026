"use client";
import { useCallback, useEffect, useRef } from "react";
import { saveDraftAnswer, isExpired, type SavePayload } from "@/domain/exam";
import type { DraftV1 } from "@/types/exam";

/**
 * Menambahkan detik yang dipakai pada soal aktif setiap kali draft disimpan.
 * Waktu ketika halaman tertutup tidak dihitung ke soal mana pun.
 */
export function useQuestionTimer() {
  const since = useRef<number | null>(null);
  useEffect(() => {
    since.current = Date.now();
  }, []);
  return useCallback((draft: DraftV1, payload: Omit<SavePayload, "now" | "timeSpentSeconds">): DraftV1 => {
    const now = Date.now();
    const spent = since.current === null ? 0 : Math.max(0, Math.floor((now - since.current) / 1000));
    since.current = now - (since.current === null ? 0 : (now - since.current) % 1000);
    const iso = new Date(now).toISOString();
    if (isExpired(draft, iso)) return draft;
    const before = draft.answers[payload.questionId]?.timeSpentSeconds ?? 0;
    return saveDraftAnswer(draft, { ...payload, timeSpentSeconds: before + spent, now: iso });
  }, []);
}
