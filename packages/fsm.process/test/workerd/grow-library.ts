// A process whose run grows its history (statewalker-fsm#491): `Grow<rounds>` visits Grow `rounds`
// times; each visit writes a small file and a large one (above the 1 MiB at which a write refers
// to its content: an LFS object), different at each visit, so that each commit holds a new
// version of both.
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** The library of `Grow<n>` for each of `rounds`. */
export function growLibrary(...rounds: number[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const n of rounds) {
    const name = `Grow${n}`;
    out[`${name}/process.json`] = file({ name, version: 1, description: "Grow a history." });
    out[`${name}/process.fsm.json`] = file({
      key: name,
      description: "Grow a history.",
      outcome: "Grown.",
      transitions: [
        ["", "*", "Grow"],
        ["Grow", "again", "Grow"],
        ["Grow", "done", ""],
      ],
      states: [
        {
          key: "Grow",
          description: "Write a version.",
          outcome: "Written.",
          outputs: {
            files: [
              { path: "small.txt", description: "A small file." },
              { path: "big.txt", description: "A large file." },
            ],
          },
          events: { again: "Again.", done: "Grown." },
        },
      ],
    });
    out[`${name}/handlers/main/grow.ts`] = [
      `export async function Grow(ctx: any) {`,
      `  await ctx.files.write("small.txt", "visit " + ctx.visit);`,
      `  await ctx.files.write("big.txt", String(ctx.visit).repeat(1025 * 1024));`,
      `}`,
      ``,
    ].join("\n");
    out[`${name}/triggers/grow.ts`] = [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Grow = observe({ watch: ["file:/small.txt"] }, (d) => {`,
      `  const visit = d.get("state:visit") as number;`,
      `  if (d.get("file:/small.txt") !== "visit " + visit) return undefined;`,
      `  return visit < ${n} ? "again" : "done";`,
      `});`,
      ``,
    ].join("\n");
  }
  return out;
}
