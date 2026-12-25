import {it,expect} from "vitest";
import {placementBank} from "@/lib/placement-bank";
import {assess,placementId} from "@/domain/placement";
import {startDraft, finishAttempt} from "@/domain/exam";
import {parseAttempt,parseDraft} from "@/state/storage";
import type {DayBundleLike} from "@/domain/exam";
import {readFileSync} from "node:fs";

const pool=placementBank();
it("mengukur lima soal per kompetensi, tanpa menyarankan hari dari jawaban kosong",()=>{
  expect(["TWK","TIU","TKP"].map(k=>pool.filter(q=>q.category===k).length)).toEqual([15,20,15]);
  expect(assess([])).toBeNull();
  const answers=pool.map(q=>({...q,selectedOptionId:"A",earnedPoints:5,maximumPoints:5}));
  expect(assess(answers)?.day).toBe(7);
  expect(assess(answers.slice(2))).toBeNull();
  for(const a of answers) if(["tiu-persen","tiu-hitung"].includes(a.competencyId)) a.earnedPoints=0;
  expect(assess(answers)?.day).toBe(2);
});
it("mempertahankan draft dan hasil tes setelah serialisasi",()=>{
  const bundle:DayBundleLike=JSON.parse(readFileSync("public/content/day-001.json","utf8"));
  bundle.practice.diagnostic=pool;
  const now=new Date().toISOString();
  const draft=startDraft(bundle,"diagnostic",now,"placement");
  draft.examId=placementId;
  const restored=parseDraft(JSON.parse(JSON.stringify(draft)))!;
  const result=finishAttempt(restored,now,1);
  expect(result.summary.maximumPoints).toBe(250);
  expect(parseAttempt(JSON.parse(JSON.stringify(result)))).toEqual(result);
});
