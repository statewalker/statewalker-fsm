// Process libraries the tests debug, written to a temporary folder as a person keeps one.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

type State = Record<string, unknown> & { key: string; states?: State[] };

/** A process folder: its manifest, its chart and its code. */
function processFiles(
  name: string,
  chart: { transitions: string[][]; states: State[] },
  code: Record<string, string>,
): Record<string, string> {
  const describe = (s: State): State => ({
    description: `${s.key}.`,
    outcome: "Done.",
    ...s,
    ...(s.states ? { states: s.states.map(describe) } : {}),
  });
  const files: Record<string, string> = {
    [`${name}/process.json`]: json({ name, version: 1, description: `${name}.` }),
    [`${name}/process.fsm.json`]: json({
      key: name,
      description: `${name}.`,
      outcome: "Done.",
      transitions: chart.transitions,
      states: chart.states.map(describe),
    }),
  };
  for (const [path, text] of Object.entries(code)) files[`${name}/${path}`] = text;
  return files;
}

const proposes = (state: string, event: string) =>
  `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const ${state} = observe({ watch: [] }, () => "${event}");\n`;

/**
 * `Steps`: Main holds Prep → Inner → Final; Inner holds A → B. Every leaf proposes at once:
 * Prep `go`, A `a`, B `b`, Final `fin`.
 */
export const stepsProcess = () =>
  processFiles(
    "Steps",
    {
      transitions: [
        ["", "*", "Main"],
        ["Main", "fin", ""],
      ],
      states: [
        {
          key: "Main",
          events: { fin: "Finished." },
          transitions: [
            ["", "*", "Prep"],
            ["Prep", "go", "Inner"],
            ["Inner", "b", "Final"],
            ["Final", "fin", ""],
          ],
          states: [
            { key: "Prep", events: { go: "Prepared." } },
            {
              key: "Inner",
              events: { b: "B is done." },
              transitions: [
                ["", "*", "A"],
                ["A", "a", "B"],
                ["B", "b", ""],
              ],
              states: [
                { key: "A", events: { a: "A is done." } },
                { key: "B", events: { b: "B is done." } },
              ],
            },
            { key: "Final", events: { fin: "Finished." } },
          ],
        },
      ],
    },
    {
      "triggers/prep.ts": proposes("Prep", "go"),
      "triggers/a.ts": proposes("A", "a"),
      "triggers/b.ts": proposes("B", "b"),
      "triggers/final.ts": proposes("Final", "fin"),
    },
  );

/** `Count` loops in its `Loop` state, counting in the variable `n`, `rounds` times, then ends. */
export const countProcess = (rounds = 3) =>
  processFiles(
    "Count",
    {
      transitions: [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "done", ""],
      ],
      states: [
        {
          key: "Loop",
          outputs: { variables: [{ name: "n", description: "The count." }] },
          events: { again: "Once more.", done: "Counted." },
        },
      ],
    },
    {
      "triggers/loop.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < ${rounds} ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );

/** A temporary folder holding a library of `files`, and an empty home beside it. */
export async function workspace(
  files: Record<string, string>,
): Promise<{ library: string; home: string; remove: () => Promise<void> }> {
  const root = await mkdtemp(join(tmpdir(), "fsm-dap-"));
  const library = join(root, "processes");
  for (const [path, text] of Object.entries(files)) {
    const full = join(library, path);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, text);
  }
  return {
    library,
    home: join(root, "home"),
    remove: () => rm(root, { recursive: true, force: true, maxRetries: 5 }),
  };
}
