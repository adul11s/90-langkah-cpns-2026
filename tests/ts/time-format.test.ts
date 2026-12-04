import { describe, expect, it } from "vitest";
import { formatTimer } from "@/lib/time";

describe("formatTimer", () => {
  it("menampilkan latihan 30 menit sebagai MM:SS", () => {
    expect(formatTimer(1800)).toBe("30:00");
  });

  it("menampilkan tryout 100 menit sebagai H:MM:SS", () => {
    expect(formatTimer(6000)).toBe("1:40:00");
  });

  it("menjaga padding menit/detik dan membatasi nilai negatif", () => {
    expect(formatTimer(3661)).toBe("1:01:01");
    expect(formatTimer(61)).toBe("01:01");
    expect(formatTimer(-1)).toBe("00:00");
  });
});
