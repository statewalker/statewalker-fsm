import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { loadModel } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";

const dir = mkdtempSync(join(tmpdir(), "problems-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const talk = fileURLToPath(
  new URL(
    "../../docs/from-description-to-run/formalize3/examples/talk/model.json",
    import.meta.url,
  ),
);

describe("a model that does not compile", () => {
  it("is told all that is wrong with it at once, and what would be right", () => {
    // biome-ignore lint/suspicious/noExplicitAny: a model broken on purpose
    const m: any = JSON.parse(readFileSync(talk, "utf8"));
    const steps = m.processes[0].steps;
    // biome-ignore lint/suspicious/noExplicitAny: as above
    const form = steps.find((s: any) => s.kind === "form" && !s.deadline);
    // biome-ignore lint/suspicious/noExplicitAny: as above
    const agent = steps.find((s: any) => s.kind === "agent" && s !== form);
    form.onTimeout = "late";
    form.next.late = form.next[form.answers[0].event];
    agent.timeout = "PT15M";
    delete agent.goal;
    delete agent.acceptance;
    const file = join(dir, "model.json");
    writeFileSync(file, JSON.stringify(m));
    const { problems } = loadModel(file);
    const said = problems.join("\n");
    // the shape, with what the step may hold
    expect(said).toMatch(/unknown property onTimeout \(it also takes .*deadline\?: object/);
    // the routes, with where such an event is named
    expect(said).toMatch(
      /next names late, .* silence sends one named in the step's `deadline`: \{ "after"/,
    );
    expect(said).toMatch(/"PT15M" is not a duration \(like 30s/);
    // what only the later checks said before
    expect(said).toContain("[no-acceptance:");
  });

  it("says nothing of a model that is right", () => {
    expect(loadModel(talk).problems).toEqual([]);
  });
});
