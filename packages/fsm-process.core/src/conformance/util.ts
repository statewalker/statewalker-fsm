// Helpers shared by the engine scenarios and the port suites.

export class ConformanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConformanceError";
  }
}

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new ConformanceError(message);
}

export const json = (value: unknown) => JSON.stringify(value, null, 2);

/** A library of one process with one leaf, optionally spawning `spawns`. */
export function oneLeafProcess(name: string, spawns: string[] = []): Record<string, string> {
  return {
    [`${name}/process.json`]: json({ name, version: 1, description: `The ${name} process.` }),
    [`${name}/process.fsm.json`]: json({
      key: name,
      description: `Run ${name}.`,
      outcome: `${name} is done.`,
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Do the work.",
          outcome: "The work is done.",
          ...(spawns.length ? { spawns } : {}),
          events: { done: "The work is done." },
        },
      ],
    }),
    [`${name}/triggers/work.ts`]: `export const Work = { watch: [], observe: () => "done" };\n`,
  };
}
