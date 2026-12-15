// The engine API between the run directory and run objects (statewalker/statewalker-root#770):
// a call made through `runObjectApi` is served by `serveRunCall` on the object's engine API, as
// the actor the object authenticates, its refusals and failures thrown again with their names.
import { describe, expect, it } from "vitest";
import type { Actor } from "../../src/core/index.ts";
import type { EngineApi } from "../../src/debug/index.ts";
import { runObjectApi, serveRunCall } from "../../src/durable-object/run-calls.ts";

const alice: Actor = { kind: "person", id: "alice" };

/** An object whose engine API is `api`, its actor read from `x-actor`. */
function objectOf(api: Partial<EngineApi>, seen: string[] = []) {
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const request = new Request(input, init);
      seen.push(new URL(request.url).pathname);
      const actor = { kind: "person" as const, id: request.headers.get("x-actor") ?? "nobody" };
      return serveRunCall(request, api as EngineApi, actor);
    },
  };
}
const headers = (actor: Actor) => ({ "x-actor": actor.id });

describe("run object calls", () => {
  it("serves a call as the actor the object authenticates, its arguments as given", async () => {
    const calls: unknown[] = [];
    const seen: string[] = [];
    const remote = runObjectApi(
      objectOf(
        {
          async cancel(actor, run, options) {
            calls.push([actor.id, run, options]);
            return { run, status: "cancelled" } as never;
          },
        },
        seen,
      ),
      "r1",
      headers,
    );
    expect(await remote.cancel(alice, "r1")).toEqual({ run: "r1", status: "cancelled" });
    expect(calls).toEqual([["alice", "r1", undefined]]);
    expect(seen).toEqual(["/runs/r1/api"]);
  });

  it("throws a refusal again with its name, message and fields", async () => {
    const remote = runObjectApi(
      objectOf({
        async run() {
          const error = Object.assign(new Error("alice may not run.read r1"), {
            act: "run.read",
          });
          error.name = "AccessDeniedError";
          throw error;
        },
      }),
      "r1",
      headers,
    );
    await expect(remote.run(alice, "r1")).rejects.toMatchObject({
      name: "AccessDeniedError",
      message: "alice may not run.read r1",
      act: "run.read",
    });
  });

  it("refuses what is no engine API call", async () => {
    const response = await serveRunCall(
      new Request("https://o/runs/r1/api", {
        method: "POST",
        body: JSON.stringify({ method: "constructor", args: [] }),
      }),
      {} as EngineApi,
      alice,
    );
    expect(response.status).toBe(400);
    expect(((await response.json()) as { error: { name: string } }).error.name).toBe("RangeError");
  });

  it("streams watch's events until the run ends, and a failure as an error", async () => {
    const remote = runObjectApi(
      objectOf({
        async *watch(_actor, run) {
          if (run === "gone")
            throw Object.assign(new Error("no run gone"), { name: "UnknownRunError" });
          yield { type: "log", run } as never;
          yield { type: "log", run } as never;
        },
      }),
      "r1",
      headers,
    );
    const events: unknown[] = [];
    for await (const event of remote.watch(alice, "r1")) events.push(event);
    expect(events).toEqual([
      { type: "log", run: "r1" },
      { type: "log", run: "r1" },
    ]);
    const failing = async () => {
      for await (const _ of remote.watch(alice, "gone"));
    };
    await expect(failing()).rejects.toMatchObject({ name: "UnknownRunError" });
  });
});

describe("run copies (Restart from here across objects)", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  it("carry the bundle and the working files through one body", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const copy = {
      bundle: bytes("# v2 git bundle\n…"),
      working: [
        { path: "log/root/000.jsonl", content: bytes('{"a":1}\n') },
        { path: "run.json", content: bytes("{}") },
      ],
    };
    expect(decodeRunCopy(encodeRunCopy(copy))).toEqual(copy);
  });

  it("refuses a file that leaves the run folder, and a body shorter than its manifest", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const leaving = encodeRunCopy({
      bundle: bytes("b"),
      working: [{ path: "../other/run.json", content: bytes("{}") }],
    });
    expect(() => decodeRunCopy(leaving)).toThrow(/leaves its folder/);
    const intoGit = encodeRunCopy({
      bundle: bytes("b"),
      working: [{ path: ".git/refs/heads/main", content: bytes("x") }],
    });
    expect(() => decodeRunCopy(intoGit)).toThrow(/leaves its folder/);
    const whole = encodeRunCopy({ bundle: bytes("bundle"), working: [] });
    expect(() => decodeRunCopy(whole.subarray(0, whole.length - 2))).toThrow(/shorter/);
  });
});
