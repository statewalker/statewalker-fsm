import { describe, expect, it } from "vitest";
import { completionsAt } from "../src/index.ts";
import { examples, offsetOf } from "./fixtures.ts";

const CHART = "Travel/process.fsm.json";

const labels = (items: { label: string }[]) => items.map((i) => i.label).sort();

describe("completionsAt", () => {
  it("offers the states' child names in a transition's source and target", async () => {
    const files = await examples();
    const text = files[CHART];
    // Inside the empty target of ["Choose", "rail", ""].
    const at = offsetOf(text, '["Choose", "rail", ""]') + '["Choose", "rail", "'.length;
    expect(labels(completionsAt(files, CHART, at))).toEqual(["Choose"]);
    // Inside the source "Choose" of the same transition.
    const from = offsetOf(text, '["Choose", "rail", ""]') + 2;
    expect(labels(completionsAt(files, CHART, from))).toContain("Choose");
  });

  it("offers the events a state and its ancestors declare, and the engine's, in an event", async () => {
    const files = await examples();
    const at = offsetOf(files[CHART], '["Choose", "rail", ""]') + '["Choose", "r'.length;
    const got = labels(completionsAt(files, CHART, at));
    expect(got).toEqual(expect.arrayContaining(["rail", "air", "failed", "cancel"]));
  });

  it("offers the library's processes in a spawn's process", async () => {
    const files = await examples((f) => {
      f[CHART] = f[CHART].replace(
        '"key": "Choose",',
        '"key": "Choose", "spawns": [{ "process": "" }],',
      );
    });
    const at = offsetOf(files[CHART], '"process": ""') + '"process": "'.length;
    const got = labels(completionsAt(files, CHART, at));
    expect(got).toEqual(expect.arrayContaining(["Ballot", "TeamPoll", "Travel", "Triage"]));
  });

  it("replaces the string under the cursor, or inserts a quoted name outside one", async () => {
    const files = await examples((f) => {
      f[CHART] = f[CHART].replace('["Choose", "air", ""]', '["Choose", "air", ""], [ ]');
    });
    const text = files[CHART];
    const inString = offsetOf(text, '["Choose", "rail", ""]') + 3;
    const [item] = completionsAt(files, CHART, inString);
    expect(item.textEdit && "range" in item.textEdit).toBe(true);
    expect(item.textEdit?.newText).toBe(item.label);

    const outside = offsetOf(text, "[ ]") + 2;
    const [quoted] = completionsAt(files, CHART, outside);
    expect(quoted.textEdit?.newText).toBe(`"${quoted.label}"`);
  });

  it("completes inside a string the client left unterminated", () => {
    const head = '{"key":"P","states":[{"key":"B"},{"key":"C"}],"transitions":[\n  ["';
    const files = { "P/process.fsm.json": `${head}\n  ]\n}\n` };
    const [item] = completionsAt(files, "P/process.fsm.json", head.length);
    expect(item.label).toBe("B");
    expect(item.textEdit).toEqual({
      range: { start: { line: 1, character: 4 }, end: { line: 1, character: 4 } },
      newText: 'B"',
    });
    const typed = `${head}B", "x`;
    const files2 = { "P/process.fsm.json": `${typed}\n  ]\n}\n` };
    const events = completionsAt(files2, "P/process.fsm.json", typed.length);
    const failed = events.find((e) => e.label === "failed");
    expect(failed?.textEdit).toEqual({
      range: { start: { line: 1, character: 9 }, end: { line: 1, character: 10 } },
      newText: 'failed"',
    });
  });

  it("offers nothing elsewhere", async () => {
    const files = await examples();
    expect(completionsAt(files, CHART, offsetOf(files[CHART], '"description"') + 3)).toEqual([]);
    expect(completionsAt(files, "Travel/process.json", 3)).toEqual([]);
  });
});
