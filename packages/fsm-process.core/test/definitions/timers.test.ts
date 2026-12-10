import { describe, expect, it } from "vitest";
import { parseDuration, validateLibrary } from "../../src/definitions/index.ts";
import { type Files, validLibrary, withJson } from "./fixtures.ts";

const issuesOf = (files: Files, rule: string) =>
  validateLibrary(files)
    .issues.filter((i) => i.rule === rule && i.severity === "error")
    .map((i) => i.message);

const stateOf = (chart: any, key: string) => chart.states.find((s: any) => s.key === key);

/** The library with `change` applied to Review's Draft state (a leaf). */
const withDraft = (change: (draft: any, chart: any) => void, files: Files = validLibrary()) =>
  withJson(files, "Review/process.fsm.json", (chart) => change(stateOf(chart, "Draft"), chart));

describe("durations", () => {
  it("reads one or more amounts of ms, s, m, h and d", () => {
    expect(parseDuration("500ms")).toBe(500);
    expect(parseDuration("30s")).toBe(30_000);
    expect(parseDuration("30m")).toBe(1_800_000);
    expect(parseDuration("2h")).toBe(7_200_000);
    expect(parseDuration("1d")).toBe(86_400_000);
    expect(parseDuration("1h30m")).toBe(5_400_000);
  });

  it("refuses anything else", () => {
    for (const text of ["", "30", "m", "-5m", "1.5h", "30 m", "5w", "0m"]) {
      expect(parseDuration(text), text).toBeUndefined();
    }
  });
});

describe("a state's timers (T1)", () => {
  it("accepts after and at timers of declared events, and a leaf's timeout", () => {
    const files = withDraft((draft) => {
      draft.after = { "30m": "drafted" };
      draft.at = { "doc.due": "drafted" };
      draft.timeout = "5m";
    });
    expect(issuesOf(files, "T1")).toEqual([]);
  });

  it("accepts an event an ancestor declares", () => {
    const files = withDraft((draft, chart) => {
      chart.events = { late: "Too late." };
      chart.transitions.push(["*", "late", ""]);
      draft.after = { "1h": "late" };
    });
    expect(issuesOf(files, "T1")).toEqual([]);
  });

  it("refuses a malformed duration, an undeclared event and a bad path", () => {
    const files = withDraft((draft) => {
      draft.after = { soon: "drafted", "5m": "nothing" };
      draft.at = { "": "drafted", "a..b": "drafted" };
    });
    expect(issuesOf(files, "T1")).toEqual([
      'after: "soon" is not a duration (like 30s, 5m, 1h30m)',
      'after "5m": the event "nothing" is not declared by Draft or its ancestors',
      'at: "" is not a path in the instance\'s variables (like order.dueAt)',
      'at: "a..b" is not a path in the instance\'s variables (like order.dueAt)',
    ]);
  });

  it("refuses a timeout that is not a duration, or on a state that is not a leaf", () => {
    const files = withDraft((draft, chart) => {
      draft.timeout = 5;
      chart.timeout = "5m";
    });
    expect(issuesOf(files, "T1")).toEqual([
      "timeout: only a leaf has a timeout",
      "timeout: 5 is not a duration (like 30s, 5m, 1h30m)",
    ]);
  });

  it("refuses after and at that are not objects", () => {
    const files = withDraft((draft) => {
      draft.after = ["5m"];
      draft.at = "due";
    });
    expect(issuesOf(files, "T1")).toEqual([
      "after: maps durations to events",
      "at: maps paths in the instance's variables to events",
    ]);
  });
});

describe("a request's deadline (H1)", () => {
  const ask = (extra: Record<string, unknown>) =>
    withDraft((draft) => {
      draft.asks = {
        ok: { kind: "approval", message: "Approve?", ...extra },
      };
    });

  it("keeps a deadline and its onExpiry", () => {
    const files = ask({ deadline: "2d", onExpiry: "default", default: { decision: "reject" } });
    expect(issuesOf(files, "H1")).toEqual([]);
    const draft = stateOf(validateLibrary(files).processes.get("Review")?.chart, "Draft");
    expect(draft.asks.ok).toMatchObject({ deadline: "2d", onExpiry: "default" });
  });

  it("expires by default", () => {
    const files = ask({ deadline: "1h" });
    expect(issuesOf(files, "H1")).toEqual([]);
    const draft = stateOf(validateLibrary(files).processes.get("Review")?.chart, "Draft");
    expect(draft.asks.ok.onExpiry).toBe("expire");
  });

  it("refuses a bad deadline, an onExpiry without one, and a default onExpiry without a default", () => {
    expect(issuesOf(ask({ deadline: "soon" }), "H1")).toEqual([
      'request "ok": the deadline "soon" is not a duration (like 30s, 5m, 1h30m)',
    ]);
    expect(issuesOf(ask({ onExpiry: "expire" }), "H1")).toEqual([
      'request "ok": onExpiry needs a deadline',
    ]);
    expect(issuesOf(ask({ deadline: "1h", onExpiry: "default" }), "H1")).toEqual([
      'request "ok": onExpiry "default" needs a default',
    ]);
    expect(issuesOf(ask({ deadline: "1h", onExpiry: "later" }), "H1")).toEqual([
      'request "ok": onExpiry is "expire" or "default"',
    ]);
  });
});
