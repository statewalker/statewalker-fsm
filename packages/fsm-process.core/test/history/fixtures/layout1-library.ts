// The library of the layout 1 fixture (statewalker-fsm#243): Fan spawns a child per item, joins
// them, then holds until its `go.txt` is written. `layout1-run.json` was written with it by the
// engine of layout 1 (main before #243), stopped while Fan holds; `generate-layout1.test.ts.txt`
// is the script that wrote it. Both sides use this file, so it changes only with the fixture.
import { fanLibrary } from "../../../src/conformance/spawn-scenarios.ts";

const file = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

export function holdLibrary(): Record<string, string> {
  return {
    ...fanLibrary({ recover: false }),
    "Fan/process.fsm.json": file({
      key: "Fan",
      description: "Fan out, join, then hold.",
      outcome: "Every child ended and the run was let go.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", "Hold"],
        ["Hold", "go", ""],
        ["*", "failed", "Failed"],
        ["Failed", "failed", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn a child per item and wait for all of them.",
          outcome: "Every child completed.",
          spawns: ["Child"],
          outputs: { variables: [{ name: "joined", description: "Every child completed." }] },
          events: { joined: "Every child completed." },
        },
        {
          key: "Hold",
          description: "Wait until go.txt is written.",
          outcome: "Let go.",
          events: { go: "go.txt is written." },
        },
        {
          key: "Failed",
          description: "End failed.",
          outcome: "The run failed.",
          events: { failed: "The run failed." },
        },
      ],
    }),
    "Fan/triggers/hold.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Hold = observe({ watch: ["file:/go.txt"] }, (d) =>`,
      `  d.get("file:/go.txt") !== undefined ? "go" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
}

/** The run of the fixture, its items and its id. */
export const HOLD_RUN = "layout1";
export const HOLD_ITEMS = ["a", "b", "c"];
