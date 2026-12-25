import { readFileSync } from "node:fs";
import { join } from "node:path";
import { topics } from "@/domain/placement";
import type { PracticeQuestion } from "@/content/types";

export function placementBank(): PracticeQuestion[] {
  const pool = topics.flatMap(([day,id]) => {
    const path = join(process.cwd(),"curriculum","day-"+String(day).padStart(3,"0"),"practice.json");
    const { independent }: {independent: PracticeQuestion[]} = JSON.parse(readFileSync(path,"utf8"));
    const selected = independent.filter(q=>q.status==="VALIDATED" && q.competencyId===id).slice(0,5);
    if(selected.length!==5) throw new Error("Soal diagnostik kurang untuk "+id);
    return selected;
  });
  if(new Set(pool.map(q=>q.question.trim())).size!==50) throw new Error("Soal diagnostik berulang");
  return pool;
}
