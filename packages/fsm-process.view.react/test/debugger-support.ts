// A real engine with history, its engine API and the debugger's surfaces, all in process; each
// debugger connection over a MessageChannel, as a page reaches its Worker.
import {
  type Actor,
  buildLibrary,
  createDebuggerViews,
  createEngine,
  createEngineApi,
  createHistory,
  type DebuggerTarget,
  type EngineApi,
  filesProcessLibrary,
  filesRunStore,
  singleUserPolicy,
  systemClock,
  webrunVcs,
} from "@statewalker/fsm-process.core";
import { nodeBundler } from "@statewalker/fsm-process.core/node";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import { MemFilesApi } from "@statewalker/webrun-files-mem";

export const me: Actor = { kind: "person", id: "me" };

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const proposes = (state: string, event: string) =>
  `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const ${state} = observe({ watch: [] }, () => "${event}");\n`;
const rests = (state: string) =>
  `export const ${state} = { watch: [], observe: () => undefined };\n`;

type ChartState = Record<string, unknown> & { key: string; states?: ChartState[] };
const described = (s: ChartState): ChartState => ({
  description: `${s.key}.`,
  outcome: "Done.",
  ...s,
  ...(s.states ? { states: s.states.map(described) } : {}),
});

function processFiles(
  name: string,
  chart: { transitions: string[][]; states: ChartState[] },
  code: Record<string, string>,
) {
  const files: Record<string, string> = {
    [`${name}/process.json`]: file({ name, version: 1, description: `${name}.` }),
    [`${name}/process.fsm.json`]: file({
      key: name,
      description: `${name}.`,
      outcome: "Done.",
      transitions: chart.transitions,
      states: chart.states.map(described),
    }),
  };
  for (const [path, text] of Object.entries(code)) files[`${name}/${path}`] = text;
  return files;
}

/**
 * `Steps`: Main holds Prep → Inner → Final; Inner holds A → B; every leaf proposes at once.
 * `Fan`: Spread spawns `count` Leaf children and rests; a Leaf rests in Rest.
 */
export function library(count = 5): Record<string, string> {
  return {
    ...processFiles(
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
    ),
    ...processFiles(
      "Fan",
      {
        transitions: [["", "*", "Spread"]],
        states: [
          {
            key: "Spread",
            spawns: ["Leaf"],
            outputs: { variables: [{ name: "spread", description: "Spawned." }] },
            events: {},
          },
        ],
      },
      {
        "handlers/main/spread.ts": `export async function Spread(ctx: any) {\n  for (let i = 0; i < ${count}; i++) ctx.spawn("leaf" + i, { process: "Leaf" });\n}\n`,
        "triggers/spread.ts": rests("Spread"),
      },
    ),
    ...processFiles(
      "Leaf",
      { transitions: [["", "*", "Rest"]], states: [{ key: "Rest", events: {} }] },
      { "triggers/rest.ts": rests("Rest") },
    ),
  };
}

/** Waits (macrotask turns) until `ready()` holds. */
export async function until(ready: () => boolean | Promise<boolean>, what: string) {
  for (let i = 0; i < 1000; i++) {
    if (await ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`timed out waiting for ${what}`);
}

export async function setup(
  options: { maxTracks?: number; count?: number; sessionInstances?: number } = {},
) {
  const built = await buildLibrary(library(options.count), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
  const runStore = filesRunStore(new MemFilesApi());
  const processes = filesProcessLibrary(runStore.files);
  const history = createHistory(runStore, { vcs: webrunVcs({ reflog: false }) });
  const engine = createEngine({
    runStore,
    clock: systemClock(),
    loader: processes.loader,
    policy: singleUserPolicy(me),
    extensions: [history.extension],
  });
  const api: EngineApi = createEngineApi({
    engine,
    history,
    library: processes,
    ...(options.sessionInstances ? { sessionInstances: options.sessionInstances } : {}),
  });
  await api.publish(me, built.bundles);
  const views = createDebuggerViews(api, {
    ...(options.maxTracks ? { maxTracks: options.maxTracks } : {}),
  });
  const closers: Array<() => void> = [];

  /** A debugger connection: a client stub over a MessageChannel. */
  async function connect(target: DebuggerTarget) {
    const { port1, port2 } = new MessageChannel();
    const stop = await views.connect(target, me, port1);
    const client = new ClientStub(`page-${closers.length}`);
    client.connect(port2);
    const close = () => {
      stop();
      client.close();
      port1.close();
      port2.close();
    };
    closers.push(close);
    return client;
  }

  return {
    api,
    connect,
    async close() {
      for (const c of closers) c();
      for (const { run, live } of await api.runs(me)) {
        if (live) await api.terminate(me, run).catch(() => {});
      }
    },
  };
}
