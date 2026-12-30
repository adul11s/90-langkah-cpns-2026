/** Aturan SKD tahun berjalan — satu sumber untuk UI, tryout, dan jalur cepat. */
import config from "../../config/exam-config.json";
import type { ExamConfig } from "@/domain/scoring";

export const OFFICIAL_SKD = config.skd as ExamConfig["skd"] & { totalQuestions: number; durationMinutes: number; maximumScore: number };
export const OFFICIAL_STATUS: string = config.status;
export const SKD_WINDOW = { start: config.schedule.skd[0], end: config.schedule.skd[1] };
export const RULE_SOURCE = config.source;
