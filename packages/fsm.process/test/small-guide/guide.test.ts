import { describe, expect, it } from "vitest";
import { type Json, planNamed, play } from "./helpers.ts";

const TALK = { Hanna: ["host"], Gus: ["guest"], Cara: ["caretaker"] };
const BOAT = {
  Finn: ["finder"],
  Kim: ["keeper"],
  Bo: ["board"],
  Bea: ["board"],
  Yard: ["yard"],
  Rowers: ["rowers"],
};
const talk = () => play(planNamed("guest-talk"), TALK);
const boat = () => play(planNamed("boat-repair"), BOAT);
const yes = (fact: string, more = {}) => ({ fact, ...more });
const at = (value: string) => ({ fact: "day", value });

describe("the small guide", () => {
  it("goes from the first message to the end, and the lead closes it", async () => {
    const p = await talk();
    expect(p.to("Hanna")).toEqual(["ask: Which day do you propose for the talk?"]);
    await p.says("Hanna", "Let us take 20 March.", at("2027-03-20"));
    expect(p.to("Gus")).toEqual(["ask: Can you come on the day proposed?"]);
    await p.says("Gus", "I will come.", yes("comes"));
    await p.says("Cara", "The room is booked.", yes("roomBooked"));
    // told to host and guest, by the plan
    expect(p.to("Gus").at(-1)).toMatch(/room is booked/);
    await p.until("2027-03-21T09:10:00Z");
    expect(p.to("Hanna").at(-1)).toMatch(/Did the talk take place/);
    await p.says("Hanna", "It was given.", yes("held"));
    expect(p.to("Gus").at(-1)).toMatch(/Thanks/);
    const [close] = await p.desk();
    expect(close).toMatchObject({ kind: "close", end: "given" });
    await p.act({ do: "close", desk: close?.id });
    expect(p.g.closed()).toBe(true);
    // what can not be taken back was looked at by a checker
    expect(p.o.checks).toBe(1);
  });

  it("silence: reminds once, then asks the lead, and goes on as the lead says", async () => {
    const p = await talk();
    await p.until("2027-03-03T09:05:00Z");
    expect(p.to("Hanna")).toHaveLength(2);
    expect(p.to("Hanna")[1]).toMatch(/^reminder/);
    expect(await p.desk()).toEqual([]);
    await p.until("2027-03-05T09:10:00Z");
    const [late] = await p.desk();
    expect(late).toMatchObject({ kind: "late", who: "Hanna" });
    // the lead knows the day from somewhere else
    await p.act({
      do: "settle",
      desk: late?.id,
      why: "on the phone",
      lines: [{ kind: "fact", fact: "day", value: "2027-03-20" }],
    });
    expect(p.to("Gus")).toHaveLength(1);
    await p.until("2027-03-05T20:00:00Z");
    expect(p.to("Hanna")).toHaveLength(2);
  });

  it("a yes with a condition is never a yes, and its words reach the lead", async () => {
    const p = await talk();
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    await p.says("Gus", "Yes, if you pay the train.", yes("comes"));
    expect((await p.records()).facts.comes).toBeUndefined();
    const [d] = await p.desk();
    expect(d).toMatchObject({
      kind: "unclear",
      from: "Gus",
      line: { sentence: "Yes, if you pay the train." },
    });
    expect(p.to("Cara")).toEqual([]);
    await p.act({
      do: "settle",
      desk: d?.id,
      lines: [
        { kind: "fact", fact: "comes" },
        { kind: "tell", to: "Gus", what: "We pay the train." },
      ],
    });
    expect(p.to("Cara")).toHaveLength(1);
    expect(p.to("Gus").at(-1)).toMatch(/We pay the train/);
  });

  it("code refuses a line whose sentence was not said, or that this person may not say", async () => {
    const p = await talk();
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    await p.says("Hanna", "Gus told me he comes.", yes("comes"), {
      fact: "held",
      sentence: "it was given",
    });
    expect((await p.desk()).map((d) => d.why)).toEqual([
      "only guest can say this",
      "the sentence is not in the message",
    ]);
    expect((await p.records()).facts.comes).toBeUndefined();
  });

  it("a no twice: another round first, then the lead decides", async () => {
    const p = await boat();
    await p.says("Finn", "A hole in the bow.", { fact: "damage", value: "a hole in the bow" });
    await p.says(
      "Kim",
      "Repair it.",
      { fact: "worth", value: "repair" },
      { fact: "launch", value: "2027-05-01" },
    );
    expect(p.to("Bo").filter((t) => /agree to the cost/.test(t))).toHaveLength(1);
    await p.says("Bo", "I agree.", yes("agrees"));
    await p.says("Bea", "Too dear.", { fact: "objects", value: "too dear" });
    // everybody is asked anew, with the reason
    expect(p.to("Bo").at(-1)).toMatch(/objects.*too dear[\s\S]*Do you agree/);
    expect(p.to("Bea").filter((t) => /Do you agree/.test(t))).toHaveLength(2);
    await p.says("Bea", "Still too dear.", { fact: "objects", value: "still too dear" });
    expect(p.to("Bea").filter((t) => /Do you agree/.test(t))).toHaveLength(2);
    const [d] = await p.desk();
    expect(d).toMatchObject({ kind: "rounds", line: "Money" });
    await p.act({
      do: "settle",
      desk: d?.id,
      why: "the majority agrees",
      lines: [{ kind: "move", line: "Money", stage: "over" }],
    });
    expect(p.to("Yard").at(-1)).toMatch(/Please repair/);
  });

  it("of two people with one role, only who has not answered is reminded", async () => {
    const p = await boat();
    await p.says("Finn", "A hole.", { fact: "damage", value: "a hole" });
    await p.says(
      "Kim",
      "Repair it.",
      { fact: "worth", value: "repair" },
      { fact: "launch", value: "2027-05-01" },
    );
    await p.says("Bo", "I agree.", yes("agrees"));
    await p.until("2027-03-05T12:00:00Z");
    expect(p.to("Bo").some((t) => /reminder/.test(t))).toBe(false);
    expect(p.to("Bea").at(-1)).toMatch(/reminder/);
    await p.says("Bea", "Fine with me.", yes("agrees"));
    expect(p.to("Yard").at(-1)).toMatch(/Please repair/);
  });

  it("a limit counted back from a date moves with the date", async () => {
    const p = await boat();
    await p.says("Finn", "A hole.", { fact: "damage", value: "a hole" });
    await p.says(
      "Kim",
      "Repair it.",
      { fact: "worth", value: "repair" },
      { fact: "launch", value: "2027-05-01" },
    );
    await p.says("Bo", "I agree.", yes("agrees"));
    await p.says("Bea", "I agree.", yes("agrees"));
    await p.says("Kim", "The launch is on 15 May now.", { fact: "launch", value: "2027-05-15" });
    expect(p.to("Rowers").at(-1)).toMatch(/2027-05-15/);
    await p.until("2027-05-08T08:00:00Z");
    expect(p.to("Yard").some((t) => /reminder/.test(t))).toBe(false);
    await p.until("2027-05-08T09:10:00Z");
    expect(p.to("Yard").at(-1)).toMatch(/reminder/);
    await p.says("Yard", "Done.", yes("repaired"));
    await p.says("Kim", "It leaks.", { fact: "checked", value: "notGood" });
    expect(p.to("Yard").at(-1)).toMatch(/notGood[\s\S]*Please repair/);
    await p.says("Yard", "Done now.", yes("repaired"));
    await p.says("Kim", "Good.", { fact: "checked", value: "good" });
    await p.until("2027-05-14T08:00:00Z");
    expect(p.to("Rowers").some((t) => /tomorrow/.test(t))).toBe(false);
    await p.until("2027-05-14T09:10:00Z");
    expect(p.to("Rowers").at(-1)).toMatch(/tomorrow/);
    expect((await p.desk())[0]).toMatchObject({ kind: "close", end: "afloat" });
  });

  it("a crossing: an answer that comes while the draft waits takes the question back", async () => {
    const p = await talk();
    p.o.holds = true;
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    const before = (await p.records()).drafts;
    expect(before["Gus#1"]).toMatchObject({ ready: true });
    await p.says("Gus", "I heard of 20 March and I will come.", yes("comes"));
    const r = await p.records();
    expect(r.drafts["Gus#1"].is).toBe("old");
    // the lead was slower: sending it now does nothing
    await p.act({ do: "send", draft: "Gus#1" });
    expect(p.to("Gus")).toEqual([]);
  });

  it("news nobody asked for moves a storyline that was settled", async () => {
    const p = await talk();
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    await p.says("Gus", "I come.", yes("comes"));
    await p.says("Cara", "Booked.", yes("roomBooked"));
    await p.says("Gus", "I am ill, sorry.", yes("ill"));
    expect(p.to("Cara").at(-1)).toMatch(/fallen ill/);
    expect(p.to("Hanna").at(-1)).toMatch(/fallen ill[\s\S]*Which day/);
    await p.says("Hanna", "Then 3 April.", at("2027-04-03"));
    // asked anew: the old yes was for the old day, and the room with it
    expect(p.to("Gus").at(-1)).toMatch(/Can you come/);
    await p.says("Gus", "Yes.", yes("comes"));
    expect(p.to("Cara").at(-1)).toMatch(/Please book/);
  });

  it("the same thing in other words is no news, a new word is", async () => {
    const p = await boat();
    await p.says("Finn", "A hole in the bow.", { fact: "damage", value: "a hole in the bow" });
    const told = p.to("Rowers").length;
    await p.says("Finn", "As I said, there is a hole.", {
      fact: "damage",
      value: "there is a hole",
      repeat: true,
    });
    expect(p.to("Rowers")).toHaveLength(told);
    expect(await p.desk()).toEqual([]);
    await p.says("Finn", "And the rudder is gone.", {
      fact: "damage",
      value: "the rudder is gone",
    });
    expect((await p.desk())[0]?.why).toMatch(/settled before/);
  });

  it("a promise is remembered, and its day is the limit", async () => {
    const p = await talk();
    await p.says(
      "Hanna",
      "20 March. I will send the poster by 5 March.",
      { ...at("2027-03-20"), sentence: "20 March" },
      {
        kind: "promise",
        what: "send the poster",
        by: "2027-03-05T12:00:00Z",
        sentence: "I will send the poster by 5 March",
      },
    );
    await p.until("2027-03-05T11:00:00Z");
    expect(p.to("Hanna").some((t) => /poster/.test(t))).toBe(false);
    await p.until("2027-03-05T12:30:00Z");
    expect(p.to("Hanna").at(-1)).toBe("reminder: send the poster");
    const owed = Object.entries((await p.records()).owed).find(([, o]) => o.promised)?.[0];
    await p.says("Hanna", "Here it is.", { kind: "kept", owed });
    await p.until("2027-03-09T12:30:00Z");
    expect(p.to("Hanna").filter((t) => /poster/.test(t))).toHaveLength(1);
  });

  it("a number that stands nowhere is written once more, then shown to the lead", async () => {
    const p = await talk();
    const hints: (string | undefined)[] = [];
    p.o.holds = true;
    p.o.writes = (_, hint) => {
      hints.push(hint);
      return "Can you come on 21 March?";
    };
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    const r = await p.records();
    expect(hints.at(-1)).toMatch(/d:03-21/);
    expect(r.drafts["Gus#2"]).toMatchObject({
      ready: true,
      warnings: [expect.stringMatching(/d:03-21/)],
    });
  });

  it("goes on after a stop, at every step, and says nothing twice", async () => {
    const p = await talk();
    await p.restart();
    await p.says("Hanna", "20 March.", at("2027-03-20"));
    await p.restart();
    await p.until("2027-03-06T10:00:00Z");
    expect(p.to("Gus")).toEqual([
      "ask: Can you come on the day proposed?",
      "reminder: Can you come on the day proposed?",
    ]);
    await p.restart();
    await p.says("Gus", "I come.", yes("comes"));
    await p.restart();
    expect(p.to("Cara")).toHaveLength(1);
    expect(p.sent).toHaveLength(new Set(p.sent.map((s) => s.to + s.text)).size);
  });
});

describe("a case never stands still unseen", () => {
  const plan = (needs: Json): Json => ({
    name: "Two days",
    about: "A day is chosen, and may be chosen again.",
    roles: [{ id: "chief", says: "Chooses." }],
    facts: [
      {
        id: "free",
        kind: "yes",
        says: "The hall is free.",
        mayBeSaidBy: ["chief"],
        again: true,
        tell: [],
        nobody: "own",
      },
      {
        id: "sooner",
        kind: "yes",
        says: "It is to be sooner.",
        mayBeSaidBy: ["chief"],
        again: true,
        tell: [],
        nobody: "own",
        moves: { Day: "Choose" },
      },
      {
        id: "day",
        kind: "date",
        says: "The day.",
        mayBeSaidBy: ["chief"],
        again: true,
        tell: [],
        nobody: "own",
      },
      {
        id: "done",
        kind: "yes",
        says: "It is done.",
        mayBeSaidBy: ["chief"],
        tell: [],
        nobody: "own",
      },
    ],
    storylines: [
      {
        id: "Day",
        says: "The day",
        stages: [
          {
            id: "Choose",
            needs,
            asks: "chief",
            ask: "Which day?",
            until: "day",
            limit: { after: "2d", remind: 1 },
            rounds: 3,
          },
        ],
      },
    ],
    ends: [{ id: "over", says: "It is done.", when: "done" }],
    rules: [],
  });
  it("what a stage builds on still counts after going back", async () => {
    const p = await play(plan("free"), { Ada: ["chief"] });
    await p.says("Ada", "The hall is free.", yes("free"));
    await p.says("Ada", "20 March.", at("2027-03-20"));
    await p.says("Ada", "Sooner, please.", yes("sooner"));
    expect(p.to("Ada").at(-1)).toMatch(/Which day/);
    expect((await p.records()).lines.Day.is).toBe("open");
  });
  it("asks the lead when nothing is due and nobody owes anything, once for each time", async () => {
    const p = await play(plan("free"), { Ada: ["chief"] });
    await p.says("Ada", "Good morning.", { kind: "unclear", why: "?" });
    const [q] = await p.desk();
    await p.act({ do: "settle", desk: q?.id, lines: [] });
    const [still] = await p.desk();
    expect(still).toMatchObject({ kind: "stuck", waiting: "Day" });
    expect(p.g.wake()).toBe(Number.POSITIVE_INFINITY);
    await p.act({ do: "settle", desk: still?.id, lines: [yes("free", { kind: "fact" })] });
    expect(p.to("Ada").at(-1)).toMatch(/Which day/);
    expect(await p.desk()).toEqual([]);
  });
});
