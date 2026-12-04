import { describe, expect, it } from "vitest";
import { persistThenCommit } from "@/state/commit";

describe("persistThenCommit", () => {
  it("tidak commit bila persistence gagal", async () => {
    let committed = false;
    await expect(
      persistThenCommit(
        { progress: "new" },
        async () => { throw new Error("quota exceeded"); },
        () => { committed = true; },
      ),
    ).rejects.toThrow(/quota/i);
    expect(committed).toBe(false);
  });

  it("commit setelah persistence sukses", async () => {
    const order: string[] = [];
    await persistThenCommit(
      { progress: "new" },
      async () => { order.push("persist"); },
      () => { order.push("commit"); },
    );
    expect(order).toEqual(["persist", "commit"]);
  });
});
