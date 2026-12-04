/** Promosi eksplisit set level 4–5 setelah review editorial semantik. */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SETS_DIR = join(REPO_ROOT, "curriculum", "tryouts", "sets");

export function promoteEditorialLevel45() {
  const promoted = [];
  for (const level of [4, 5]) {
    const setPath = join(SETS_DIR, `tryout-skd-l${level}-s01.json`);
    const set = JSON.parse(readFileSync(setPath, "utf8"));
    if (set.status === "VALIDATED") {
      promoted.push(set.setId);
      continue;
    }
    if (set.status !== "DRAFT") throw new Error(`${set.setId}: status tidak dapat dipromosikan`);
    const sourceId = `editorial-bank-${set.setId}`;
    const questions = set.questions.map((question) => ({
      ...question,
      sourceQuestionId: `editorial-source-${question.id}`,
      sourceType: "original-practice",
      sourceReference: sourceId,
      status: "VALIDATED",
    }));
    const promotedSet = {
      ...set,
      status: "VALIDATED",
      sourceIds: [sourceId],
      questions,
    };
    writeFileSync(setPath, JSON.stringify(promotedSet, null, 1), "utf8");
    promoted.push(set.setId);
  }
  return promoted;
}

export function main() {
  console.log(`promote-editorial-level45: ${promoteEditorialLevel45().join(", ")}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
