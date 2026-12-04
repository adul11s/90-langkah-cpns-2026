/**
 * Adapter konten untuk sisi aplikasi. Roadmap dan index dibaca dari salinan
 * hasil generate saat build (src/content/generated/), bukan dari filesystem
 * kurikulum pada runtime. Payload per hari dibaca client dari /content/<day>.json.
 */
import roadmapJson from "./generated/roadmap.generated.json";
import indexJson from "./generated/index.generated.json";
import type { ContentIndex, Roadmap } from "./types";

export function loadRoadmap(): Roadmap {
  return roadmapJson as unknown as Roadmap;
}

export function loadContentIndex(): ContentIndex {
  return indexJson as unknown as ContentIndex;
}
