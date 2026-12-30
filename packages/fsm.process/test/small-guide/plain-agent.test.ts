// The plain agent's case: everything follows from the log.
import { describe, expect, it } from "vitest";
import {
  act,
  type Case,
  isDue,
  question,
  stateOf,
  talk,
  tally,
  turned,
} from "../../docs/from-description-to-run/plain-agent/core.ts";
import {
  pageHtml,
  pageText,
  reportText,
} from "../../docs/from-description-to-run/plain-agent/page.ts";

const T = Date.parse("2027-03-01T09:00:00Z");
const H = 36e5;
const rest = { messages: [], withdraw: [], askLead: "", wakeAt: "", ended: "" };
const begin = (): Case => ({
  source: "Ask Ada, then Bo.",
  answers: [],
  log: [{ at: T, kind: "start", text: "A talk is wanted.", people: { Ada: "host", Bo: "guest" } }],
});
const to = (who: string, text: string) => ({ to: who, text, why: "it is due" });

describe("a case with the plain agent", () => {
  it("nothing counts as sent before the lead sent it, and a change is told to the agent", () => {
    const c = begin();
    expect(isDue(stateOf(c.log), T)).toBe(true);
    c.log.push(turned(c, { ...rest, messages: [to("Ada", "Which day?")] }, T));
    const [d] = stateOf(c.log).drafts;
    expect(talk(c.log)).not.toMatch(/Which day/);
    expect(question(c, T).prompt).toMatch(/NOT sent yet: Which day/);
    c.log.push(act(c.log, T, { kind: "send", draft: d?.id, text: "Which day, please?" }));
    expect(talk(c.log)).toMatch(/To Ada: Which day, please\?\n\(The lead changed/);
    expect(isDue(stateOf(c.log), T)).toBe(false);
    // it can not be sent twice
    expect(() => act(c.log, T, { kind: "send", draft: d?.id })).toThrow(/no draft/);
  });
  it("a draft crossed by a message can be withdrawn; one that is left stays", () => {
    const c = begin();
    c.log.push(turned(c, { ...rest, messages: [to("Ada", "one"), to("Bo", "two")] }, T));
    const [a] = stateOf(c.log).drafts;
    c.log.push(act(c.log, T + H, { kind: "from", from: "Ada", text: "20 March." }));
    expect(isDue(stateOf(c.log), T + H)).toBe(true);
    c.log.push(turned(c, { ...rest, withdraw: [a?.id, "no such"] }, T + H));
    expect(stateOf(c.log).drafts.map((d) => d.text)).toEqual(["two"]);
  });
  it("wakes at its time, never in the past, and each turn sets it anew", () => {
    const c = begin();
    c.log.push(turned(c, { ...rest, wakeAt: "2027-02-01T09:00:00Z" }, T));
    expect(stateOf(c.log).wakeAt).toBe(T + 6e4);
    expect(isDue(stateOf(c.log), T + H)).toBe(true);
    c.log.push(turned(c, { ...rest, wakeAt: "2027-03-03 09:00" }, T + H));
    expect(isDue(stateOf(c.log), T + 47 * H)).toBe(false);
    expect(isDue(stateOf(c.log), T + 48 * H)).toBe(true);
  });
  it("only the lead closes; a message in between makes the end void", () => {
    const c = begin();
    c.log.push(turned(c, { ...rest, ended: "Done." }, T));
    expect(stateOf(c.log)).toMatchObject({ closed: false, ended: { text: "Done." } });
    c.log.push(act(c.log, T, { kind: "from", from: "Bo", text: "Wait!" }));
    expect(stateOf(c.log).ended).toBeUndefined();
    c.log.push(act(c.log, T, { kind: "close" }));
    expect(isDue(stateOf(c.log), T + 1e9)).toBe(false);
    expect(() => act(c.log, T, { kind: "tell", text: "x" })).toThrow(/closed/);
  });
  it("alongside: nothing of the agent's goes out; what the lead wrote does, and each proposal is judged", () => {
    const c: Case = { ...begin(), alongside: true };
    expect(question(c, T).system).toMatch(/None of your messages goes out/);
    expect(question(begin(), T).system).not.toMatch(/None of your messages goes out/);
    c.log.push(turned(c, { ...rest, messages: [to("Ada", "one"), to("Bo", "two")] }, T, 0.05));
    const [a, b] = stateOf(c.log).drafts;
    const mark = (x: object) => act(c.log, T, { kind: "mark", ...x });
    expect(() => mark({ draft: a?.id, verdict: "fine" })).toThrow(/say how/);
    expect(() => mark({ draft: a?.id, verdict: "grave" })).toThrow(/why/);
    c.log.push(mark({ draft: a?.id, verdict: "same" }));
    c.log.push(mark({ draft: b?.id, verdict: "grave", note: "Bo must not know" }));
    c.log.push(act(c.log, T, { kind: "wrote", to: "Ada", text: "Which day?" }));
    c.log.push(act(c.log, T, { kind: "missed", text: "tell the caretaker" }));
    expect(talk(c.log)).toMatch(/You proposed to Bo, which was NOT sent: two/);
    // the agent is not told how it was judged, and only what went out was said with somebody
    expect(talk(c.log)).not.toMatch(/must not know|caretaker/);
    expect(talk(c.log, "Bo")).toBe("");
    expect(talk(c.log, "Ada")).toMatch(/Which day/);
    expect(isDue(stateOf(c.log), T)).toBe(false);
    expect(tally(c)).toMatchObject({
      proposals: 2,
      same: 1,
      better: 0,
      missed: 1,
      unmarked: 0,
      usd: 0.05,
    });
    expect(reportText(c)).toMatch(/GRAVE\n- to Bo: two\n {2}why: Bo must not know/);
  });
  it("the lead sees beside a draft what was said with that person, and no markup of theirs", () => {
    const c = begin();
    c.log.push(act(c.log, T, { kind: "from", from: "Ada", text: "I am ill <script>" }));
    c.log.push(act(c.log, T, { kind: "from", from: "Bo", text: "Only between us." }));
    c.log.push(turned(c, { ...rest, messages: [to("Ada", "Get well."), to("Eve", "Who?")] }, T));
    expect(pageText(c, T)).toMatch(/To Ada \(host\)/);
    expect(pageText(c, T)).not.toMatch(/Eve/);
    expect(pageHtml(c, T)).not.toMatch(/<script>/);
    expect(talk(c.log, "Ada")).not.toMatch(/between us/);
    expect(() => act(c.log, T, { kind: "from", from: "Eve", text: "Hi" })).toThrow(/take part/);
  });
});
