import { readFileSync } from "node:fs";
import { join } from "node:path";

const HISTORICAL_REFERENCE_PATH = join(process.cwd(), "references", "historical-skd-skb.md");

export function loadHistoricalReference(): string {
  return readFileSync(HISTORICAL_REFERENCE_PATH, "utf8");
}
