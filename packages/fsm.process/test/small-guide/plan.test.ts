import { describe, expect, it } from "vitest";
import { checkPlan, planText } from "../../docs/from-description-to-run/small-guide/plan.ts";
import { foreign, numbers } from "../../docs/from-description-to-run/small-guide/shared/rules.ts";
import { type Json, planNamed } from "./helpers.ts";

const names = ["guest-talk", "boat-repair"];
/** A copy of the boat's plan with one fault in it. */
const broken = (to: (p: Json) => void) => {
  const p = planNamed("boat-repair");
  to(p);
  return checkPlan(p).join("\n");
};
const stage = (p: Json, line: string, id: string) =>
  p.storylines.find((l: Json) => l.id === line).stages.find((s: Json) => s.id === id);
const fact = (p: Json, id: string) => p.facts.find((f: Json) => f.id === id);

describe("a plan", () => {
  it.each(names)("%s passes the check and fits on two pages", (name) => {
    expect(checkPlan(planNamed(name))).toEqual([]);
    expect(planText(planNamed(name)).split(/\s+/).length).toBeLessThan(1000);
  });
  it.each<[string, (p: Json) => void, RegExp]>([
    [
      "a question without a limit",
      (p) => delete stage(p, "Judging", "Judge").limit,
      /needs a limit/,
    ],
    [
      "a question nobody asked can answer",
      (p) => (stage(p, "Judging", "Judge").asks = "yard"),
      /may say none of worth/,
    ],
    ["a decision nobody is told", (p) => (fact(p, "worth").tell = []), /who must be told/],
    ["a no without a next step", (p) => delete stage(p, "Money", "Agree").to, /both just lead on/],
    [
      "going back without a last round",
      (p) => delete stage(p, "Money", "Agree").rounds,
      /how often/,
    ],
    ["going back to a settled answer", (p) => delete fact(p, "agrees").again, /needs "again"/],
    [
      "a role with nothing to do",
      (p) => p.roles.push({ id: "mayor", name: "Mayor", does: "" }),
      /neither asked nor told/,
    ],
    ["a fact nobody asks for", (p) => delete fact(p, "damage").unasked, /no stage asks for it/],
    [
      "an option that changes nothing",
      (p) => {
        delete stage(p, "Work", "Check").to;
      },
      /which option/,
    ],
    [
      "a message that can not be taken back, not marked",
      (p) => delete stage(p, "Work", "Eve").final,
      /"final"/,
    ],
    [
      "an unknown stage",
      (p) => (fact(p, "worth").moves.Money.giveUp = "Nowhere"),
      /no stage "Nowhere"/,
    ],
    ["an unknown fact in an end", (p) => (p.ends[0].when = "sunk"), /no fact "sunk"/],
  ])("the check finds %s", (_, to, says) => expect(broken(to)).toMatch(says));
  it("the check finds words that are not in the text", () => {
    expect(checkPlan(planNamed("boat-repair"), "Something else entirely.").join("\n")).toMatch(
      /do not stand in the text/,
    );
  });
});

describe("numbers of a draft", () => {
  it("knows a date and a time in any form", () => {
    expect([...numbers("2027-03-18T16:00:00Z")]).toEqual(["d:03-18", "t:16:00"]);
    expect([...numbers("on 18 March 2027 at 4pm")]).toEqual(["d:03-18", "t:16:00"]);
    expect([...numbers("March 18th, 16:00")]).toEqual(["d:03-18", "t:16:00"]);
  });
  it("finds one that stands nowhere", () => {
    const r = Object.fromEntries(
      ["plan", "cast", "inbox", "facts", "owed", "post"].map((f) => [f, {}]),
    ) as Json;
    r.inbox = { 1: { at: Date.parse("2027-03-01T09:00:00Z"), text: "Score 8.1, on 18 March." } };
    expect(foreign("The score is 8.1, the day 18 March.", r)).toEqual([]);
    expect(foreign("The score is 9.1, the day 19 March.", r)).toEqual(["d:03-19", "9.1"]);
  });
});
