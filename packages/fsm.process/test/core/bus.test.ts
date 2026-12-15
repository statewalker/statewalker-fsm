import { describe, expect, it } from "vitest";
import { EventBus } from "../../src/core/index.ts";

type Events = { step: { n: number }; end: { status: string } };

describe("EventBus", () => {
  it("delivers typed events to listeners in order, awaiting each", async () => {
    const bus = new EventBus<Events>();
    const seen: string[] = [];
    bus.on("step", async ({ n }) => {
      await Promise.resolve();
      seen.push(`a${n}`);
    });
    bus.on("step", ({ n }) => {
      seen.push(`b${n}`);
    });
    bus.on("end", ({ status }) => {
      seen.push(status);
    });
    await bus.emit("step", { n: 1 });
    await bus.emit("end", { status: "completed" });
    expect(seen).toEqual(["a1", "b1", "completed"]);
  });

  it("stops delivering after unsubscribe", async () => {
    const bus = new EventBus<Events>();
    const seen: number[] = [];
    const off = bus.on("step", ({ n }) => {
      seen.push(n);
    });
    await bus.emit("step", { n: 1 });
    off();
    await bus.emit("step", { n: 2 });
    expect(seen).toEqual([1]);
  });

  it("runs every listener and then rejects with the first error", async () => {
    const bus = new EventBus<Events>();
    const seen: number[] = [];
    bus.on("step", () => {
      throw new Error("first");
    });
    bus.on("step", ({ n }) => {
      seen.push(n);
    });
    await expect(bus.emit("step", { n: 1 })).rejects.toThrow("first");
    expect(seen).toEqual([1]);
  });
});
