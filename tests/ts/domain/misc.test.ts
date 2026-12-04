import { describe, it, expect } from "vitest";
import { deadlineAt, remainingSeconds } from "@/domain/deadline";
import { randomizeQuestions, type PoolQuestion } from "@/domain/randomization";
import { buildInitialProgress, markLessonCompleted, lessonStatus, type ProgressV1 } from "@/domain/progress";

describe("deadline: port core/deadline.py", () => {
  it("deadline_at menambah durasi ke waktu mulai", () => {
    expect(
      deadlineAt("2026-12-04T10:00:00+00:00", 3600).toISOString()
    ).toBe("2026-12-04T11:00:00.000Z");
  });

  it("remaining_seconds membulatkan ke atas dan dibatasi [0, duration]", () => {
    expect(remainingSeconds("2026-12-04T10:00:00+00:00", 1800, "2026-12-04T10:00:30.200Z")).toBe(1770);
    expect(remainingSeconds("2026-12-04T10:00:00+00:00", 1800, "2026-12-04T10:29:59.200Z")).toBe(1);
    expect(remainingSeconds("2026-12-04T10:00:00+00:00", 1800, "2026-12-04T10:31:00Z")).toBe(0);
  });
});

describe("randomization: seed tersimpan dan reproducible", () => {
  const pool: PoolQuestion[] = Array.from({ length: 10 }, (_, i) => ({
    id: `Q-${i}`,
    category: "TWK",
    options: [{ id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" }],
    shuffleOptions: i % 2 === 0,
  }));

  it("seed yang sama menghasilkan urutan sama; seed berbeda memungkinkan beda", () => {
    const a = randomizeQuestions(pool, "seed-1");
    const b = randomizeQuestions(pool, "seed-1");
    const c = randomizeQuestions(pool, "seed-2");
    expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id));
    // seed berbeda menghasilkan urutan berbeda (10 item, kebetulan identik nyaris mustahil)
    expect(a.map((q) => q.id)).not.toEqual(c.map((q) => q.id));
    // urutan acak bukan urutan asli (hampir pasti untuk 10 item)
    expect(a.map((q) => q.id)).not.toEqual(pool.map((q) => q.id));
  });

  it("shuffleOptions memindahkan urutan opsi; tanpa flag urutan opsi tetap", () => {
    const shuffled = randomizeQuestions(pool, "opt-seed");
    const withShuffle = shuffled.filter((q) => q.shuffleOptions === true);
    for (const q of withShuffle) {
      expect(q.options.map((o) => o.id)).not.toEqual(["A", "B", "C", "D"]);
    }
    const noShuffle = shuffled.filter((q) => q.shuffleOptions !== true);
    for (const q of noShuffle) {
      expect(q.options.map((o) => o.id)).toEqual(["A", "B", "C", "D"]);
    }
  });

  it("tolak ID duplikat", () => {
    expect(() => randomizeQuestions([pool[0], pool[0]], "s")).toThrow(/Duplicate/);
  });

  it("tidak memutasi pool asli", () => {
    const original = JSON.parse(JSON.stringify(pool));
    randomizeQuestions(pool, "x");
    expect(pool).toEqual(original);
  });
});

describe("progress: idempotent dan sesuai kontrak ProgressV1", () => {
  it("state awal kosong untuk 90 hari", () => {
    const progress = buildInitialProgress();
    expect(progress.schemaVersion).toBe(1);
    expect(progress.completedDays).toEqual([]);
    expect(progress.currentDay).toBe(1);
    expect(Object.keys(progress.lessonStates).length).toBe(0);
  });

  it("tandai materi selesai idempotent (tandai dua kali tidak mengubah data)", () => {
    let progress: ProgressV1 = buildInitialProgress();
    progress = markLessonCompleted(progress, 3, "2026-12-04T01:00:00Z");
    const afterFirst = JSON.parse(JSON.stringify(progress));
    progress = markLessonCompleted(progress, 3, "2026-12-05T01:00:00Z");
    expect(progress).toEqual(afterFirst);
    expect(lessonStatus(progress, 3)).toBe("COMPLETED");
    expect(progress.completedDays).toEqual([3]);
    expect(progress.currentDay).toBe(4);
  });

  it("hari belum selesai tetap NOT_STARTED", () => {
    const progress = buildInitialProgress();
    expect(lessonStatus(progress, 9)).toBe("NOT_STARTED");
  });
});
