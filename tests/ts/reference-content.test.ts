import { describe, expect, it } from "vitest";
import { loadHistoricalReference } from "@/lib/reference-content";

describe("historical SKD/SKB reference", () => {
  it("memuat materi historis dengan disclaimer dan sumber resmi", () => {
    const markdown = loadHistoricalReference();
    expect(markdown).toContain("Referensi Historis SKD dan SKB");
    expect(markdown).toContain("REFERENCE_ONLY");
    expect(markdown).toContain("data-jdih.menpan.go.id/dokumen/2023kepmenpanrb651.pdf");
    expect(markdown).toContain("5457_Materi-Pokok-SKB-dengan-CAT-Pengadaan-CPNS-TA-2024.pdf");
  });
});
