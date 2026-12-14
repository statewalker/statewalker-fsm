// The scale scenario (statewalker-root#664): a run with many children and a long history stays
// within the budgets of core/budgets.ts. The root spawns its children; most end at once, the last
// ones wait for an answer. While they wait, only the hot set is held in memory (the waiting
// children are evicted); another engine reloads the run; the answers reload the evicted children
// on demand. The root then loops, writing files, until the run's history holds its entries, and
// a reader reads the next page of entries from a stamp in the middle of it.
//
// Runner-neutral: it measures, and checks the budgets only when the host passes them (the Node
// test does, at scale 1). Its counts are multiplied by the host's `scale`.
import {
  importLoader,
  REPLAY_SCALE_SIZE,
  ROOT_INSTANCE,
  SCALE_ANSWERS_WORK_BUDGETS,
  SCALE_BUDGETS,
  SCALE_WORK_BUDGETS,
  type ScaleBudgets,
  type ScaleWorkBudgets,
} from "../core/index.ts";
import { createEngineApi } from "../debug/index.ts";
import type { History } from "../history/index.ts";
import { type Setup, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import {
  countingLoader,
  countingRunStore,
  newScaleWork,
  overWorkBudget,
  type ScaleWork,
} from "./scale-work.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Files each visit of the root's `Loop` writes: one history entry each, plus the step's. */
const WRITES_PER_VISIT = 20;

/** The scenario's counts at a host's scale. */
export type ScaleSize = { children: number; waiting: number; entries: number };

export function scaleSize(scale = 1): ScaleSize {
  // The floors keep the checks meaningful at the smallest size (statewalker-root#775); the
  // replay-everything mode has its own, smaller size (`scaleSizeOf`).
  const of = (n: number, min: number) => Math.max(min, Math.round(n * scale));
  return {
    children: of(SCALE_BUDGETS.children, 5),
    waiting: of(SCALE_BUDGETS.waiting, 2),
    entries: of(SCALE_BUDGETS.entries, 100),
  };
}

/**
 * The scenario's size on a host: at its scale, or, in the replay-everything mode, the replay
 * size (`REPLAY_SCALE_SIZE`).
 */
export function scaleSizeOf(host: Pick<ScenarioHost, "scale" | "replay">): ScaleSize {
  return host.replay ? { ...REPLAY_SCALE_SIZE } : scaleSize(host.scale ?? 1);
}

/**
 * `Scale` spawns `children` `Part`s (item = their number) in `Spread`, joins them once every one
 * completed, then visits `Loop` until it is told to stop (`rounds`, a parameter), each visit
 * writing {@link WRITES_PER_VISIT} files. A `Part` whose item is at or past `children - waiting`
 * asks for a go-ahead (`go`) and ends once it is answered; the others end at once.
 */
export function scaleLibrary(size: ScaleSize): Record<string, string> {
  const firstWaiting = size.children - size.waiting;
  return {
    "Scale/process.json": file({
      name: "Scale",
      version: 1,
      description: "Spawn many parts, then loop.",
      parameters: {
        type: "object",
        properties: { rounds: { type: "integer", minimum: 1 } },
        required: ["rounds"],
      },
    }),
    "Scale/process.fsm.json": file({
      key: "Scale",
      description: "Spawn the parts, join them, then loop; continue once as a new run.",
      outcome: "Every part completed and the loop ran.",
      continue: ["more"],
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "more", ""],
        ["Loop", "done", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn one part per item and wait for all of them.",
          outcome: "Every part completed.",
          spawns: ["Part"],
          outputs: {
            variables: [{ name: "parts", required: false, description: "The parts spawned." }],
          },
          events: { joined: "Every part completed." },
        },
        {
          key: "Loop",
          description: "Write the round's files.",
          outcome: "The round's files are written.",
          inputs: { variables: [{ name: "rounds", required: true, description: "Rounds." }] },
          outputs: {
            files: [{ path: "f0.txt", description: "The round." }],
            variables: [{ name: "continued", required: false, description: "Continued." }],
          },
          events: {
            again: "Another round.",
            more: "Continue as a new run.",
            done: "The last round.",
          },
        },
      ],
    }),
    "Scale/handlers/main/scale.ts": [
      `export function Spread(ctx: any) {`,
      `  if (ctx.variables.continued) return;`,
      `  for (let i = 0; i < ${size.children}; i++) ctx.spawn("part-" + i, { process: "Part", item: i });`,
      `  ctx.variables.parts = ${size.children};`,
      `}`,
      // A continuation keeps the run's files: its rounds write what the run's did not, or the
      // declared output would not change (statewalker-fsm#259).
      `export async function Loop(ctx: any) {`,
      `  const round = (ctx.variables.continued ? "continued " : "") + ctx.visit;`,
      `  for (let j = 0; j < ${WRITES_PER_VISIT}; j++) await ctx.files.write("f" + j + ".txt", round);`,
      `}`,
      ``,
    ].join("\n"),
    "Scale/triggers/scale.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Spread = observe({ watch: ["child:*", "var:continued"] }, (d) => {`,
      `  if (d.get("var:continued")) return "joined";`,
      `  const kids = d.list("child:");`,
      `  if (kids.length < ${size.children}) return undefined;`,
      `  const done = kids.every((c) => (d.get("child:" + c.name) as any)?.status === "completed");`,
      `  return done ? "joined" : undefined;`,
      `});`,
      `export const Loop = observe({ watch: ["var:rounds", "var:continued"] }, (d) => {`,
      `  if ((d.get("state:visit") as number) < (d.get("var:rounds") as number)) return "again";`,
      `  if (d.get("var:continued")) return "done";`,
      `  return { event: "more", assign: { continued: true, rounds: 2 } };`,
      `});`,
      ``,
    ].join("\n"),
    "Part/process.json": file({ name: "Part", version: 1, description: "One part." }),
    "Part/process.fsm.json": file({
      key: "Part",
      description: "Do one part.",
      outcome: "The part is done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Do the part, after a go-ahead for the last ones.",
          outcome: "Done.",
          outputs: { variables: [{ name: "go", required: false, description: "The go-ahead." }] },
          events: { done: "Done." },
          asks: { go: { kind: "approval", message: "Go ahead?" } },
        },
      ],
    }),
    "Part/handlers/main/work.ts": [
      `export function Work(ctx: any) {`,
      `  if (ctx.item >= ${firstWaiting}) ctx.form("go");`,
      `}`,
      ``,
    ].join("\n"),
    "Part/triggers/work.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["var:item", "form:go"] }, (d) => {`,
      `  if ((d.get("var:item") as number) < ${firstWaiting}) return "done";`,
      `  const go = (d.get("form:go") as any)?.status === "answered";`,
      `  return go ? { event: "done", assign: { go: true } } : undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/** What the scale scenario measured. */
export type ScaleMeasures = {
  size: ScaleSize;
  /** The whole scenario, wall clock (ms). */
  totalMs: number;
  /** The reload of the run with its waiting children on another engine (ms). */
  reloadMs: number;
  /** Reading the next page of history entries from a stamp (ms), and how many it read. */
  nextEntriesMs: number;
  nextEntries: number;
  /** The run's history entries, across its instances. */
  entries: number;
  /**
   * Where the time went: spawning the children, answering the waiting ones (from the first answer
   * to the root's step out of `Spread`, once the last part ended), the root's loop.
   */
  phasesMs: { spread: number; answers: number; loop: number };
  /** The work of each phase (the reload's too): deterministic, unlike the times. */
  phaseWork: Record<ScalePhase, ScaleWork>;
  /** The answers phase per waiting part, wall clock (ms): a warning only. */
  answerMs: number;
  /** CPU time of the answers phase (ms), when the host measures it. */
  answersCpuMs?: number;
  /** The instances the engine held while the children waited, and after the reload. */
  heldWaiting: number;
  heldReloaded: number;
  /** CPU time of the whole scenario and of the reload (ms), when the host measures it. */
  cpuMs?: number;
  reloadCpuMs?: number;
  /** The work it did, the same on every runner (scale-work.ts). */
  work: ScaleWork;
};

/** The phases of the scale scenario whose work is counted apart. */
export type ScalePhase = "spread" | "reload" | "answers" | "loop";

/** The work done between two copies of the counts. */
const workSince = (before: ScaleWork, after: ScaleWork): ScaleWork =>
  Object.fromEntries(
    Object.entries(after).map(([key, value]) => [key, value - before[key as keyof ScaleWork]]),
  ) as ScaleWork;

/** Every entry of a run, counted through its run-wide pages. */
async function countEntries(history: History, run: string, limit: number) {
  let count = 0;
  let since: string | undefined;
  for (;;) {
    const page = await history.page(run, { ...(since ? { since } : {}), limit });
    count += page.entries.length;
    if (!page.next) return count;
    since = page.next;
  }
}

/**
 * Runs the scale workload at the host's scale; checks what it must hold at any size, and the
 * budgets when given. Resolves what it measured.
 */
export async function runScale(
  host: ScenarioHost,
  options: { budgets?: ScaleBudgets } = {},
): Promise<ScaleMeasures> {
  const size = scaleSizeOf(host);
  const work = newScaleWork();
  const cpu = host.cpuTime;
  const cpuBegin = cpu?.();
  const begin = performance.now();
  const s: Setup = await setup(host, scaleLibrary(size), {
    store: (store) => countingRunStore(store, work),
    loader: (bundles) =>
      countingLoader(
        host.loader?.(bundles) ?? importLoader(async (hash) => bundles.get(hash)),
        work,
      ),
  });
  // The root's loop: as many rounds as the history needs to reach its entries. A part writes
  // about four entries (start, two steps, end); the waiting ones a request and an answer more.
  const partEntries = 4 * size.children + 2 * size.waiting;
  const rounds = Math.max(1, Math.ceil((size.entries - partEntries) / (WRITES_PER_VISIT + 1)));
  const run = "scale";
  await s.engine.start({
    process: s.hashes.get("Scale") as string,
    actor: user,
    parameters: { rounds },
    runId: run,
  });
  await s.history.settled(run);
  const spreadMs = performance.now() - begin;
  const spreadWork = { ...work };

  // Every part but the waiting ones completed; the waiting ones ask. Only the hot set is held.
  const asks = (s.engine.data(run)?.list() ?? []).filter(
    ({ record }) => record.type === "request" && record.request.status === "open",
  );
  const started = asks.length;
  check(started > 0, "the waiting parts ask for a go-ahead");
  const heldWaiting = s.engine.held(run).length;
  check(
    heldWaiting <= 1,
    `only the hot set is held while the parts wait (the root): ${json(s.engine.held(run))}`,
  );

  // The run tree groups the parts under their spawning state, summed up and collapsed; the
  // timeline of the whole run sums the parts' tracks up per group.
  const api = createEngineApi({ engine: s.engine, history: s.history });
  const tree = await api.runTree(user, run);
  const [parts] = tree.groups;
  check(
    tree.groups.length === 1 &&
      parts.key === "root|Spread|Part" &&
      parts.count === size.children &&
      parts.counts.completed === size.children - size.waiting &&
      parts.members === undefined,
    `the run tree groups the parts: ${json(tree.groups)}`,
  );
  const half = Math.floor(size.children / 2);
  const page = await api.runTree(user, run, { expand: [parts.key], limit: half });
  check(
    page.groups[0].members?.length === half && page.groups[0].next === `root.${half}`,
    "an expanded group gives a page of its members",
  );
  const session = await api.attach(user, run, { window: { limit: size.entries } });
  const timeline = await api.timeline(user, session.id, { maxTracks: 5 });
  check(
    timeline.groups.length === 1 &&
      // Parts still waiting their turn (the concurrency limit) have no visit yet.
      timeline.groups[0].instances >= size.children - size.waiting &&
      timeline.groups[0].instances <= size.children &&
      timeline.visits.every((v) => v.instance === "root"),
    `the timeline sums the parts up: ${json(timeline.groups)}`,
  );

  // Another engine reloads the run: the parts that ended are not loaded, the waiting ones are not
  // either until something reaches them.
  const other = s.another();
  const reloadWorkStart = { ...work };
  const reloadStart = performance.now();
  const reloadCpuStart = cpu?.();
  const resumed = await other.history.resume(run);
  const reloadMs = performance.now() - reloadStart;
  const reloadCpuEnd = cpu?.();
  await other.history.settled(run);
  const reloadWork = workSince(reloadWorkStart, work);
  const heldReloaded = other.engine.held(run).length;
  check(heldReloaded <= 1, `a reloaded run holds its root only: ${json(other.engine.held(run))}`);
  check(resumed.snapshot().length === size.children + 1, "every instance is listed after reload");

  // The answers reach the evicted parts: each is reloaded on demand, then ends.
  const data = other.engine.data(run);
  check(data, "the reloaded run's state data");
  // The phase ends when the last part ended and the root stepped out of `Spread`: its loop, set
  // off by that step, is the next phase's (statewalker-fsm#199).
  let joined: { at: number; cpu?: number; work: ScaleWork } | undefined;
  const offStep = other.engine.bus.on("step", (step) => {
    if (step.run === run && step.instance === ROOT_INSTANCE && step.event === "joined") {
      joined ??= { at: performance.now(), cpu: cpu?.(), work: { ...work } };
    }
  });
  const answerWorkStart = { ...work };
  const answerCpuStart = cpu?.();
  const answerStart = performance.now();
  let answered = 0;
  while (answered < size.waiting) {
    const open = data
      .list()
      .filter(({ record }) => record.type === "request" && record.request.status === "open");
    check(open.length > 0, `waiting parts still ask (${answered} of ${size.waiting} answered)`);
    for (const { instance, record } of open) {
      const outcome = await data.answer(
        { instance, state: record.state, key: record.key },
        { action: "accept", value: { decision: "approve" } },
        user,
      );
      check(outcome.accepted, `the answer to ${instance} is taken: ${json(outcome)}`);
      answered++;
    }
    await other.history.settled(run);
  }
  offStep();
  check(joined, "the root steps out of Spread once every part ended");
  const answersMs = joined.at - answerStart;
  const answersWork = workSince(answerWorkStart, joined.work);
  const end = await resumed.finished;
  check(end.status === "completed" && end.event === "more", `the run ends: ${json(end)}`);
  await other.history.settled(run);
  // It continues as a new linked run, which skips the parts and loops twice.
  const continuedAs = (await other.history.record(run))?.continuedAs;
  check(continuedAs === `${run}.2`, `the run continues as ${run}.2: ${continuedAs}`);
  await other.engine.handle(continuedAs)?.finished;
  await other.history.settled(continuedAs);
  const record = await other.history.record(continuedAs);
  const continuedRoot = (await other.history.restore(continuedAs)).instances[0];
  const continued = continuedRoot?.machine;
  check(
    continued?.event === "done" &&
      record?.continuedFrom === run &&
      record.status === "completed" &&
      record.hash === (await other.history.record(run))?.hash,
    `the continuation ran on the same closure: ${json({ continued, reasons: continuedRoot?.reasons, record })}`,
  );
  const loopMs = performance.now() - joined.at;
  const loopWork = workSince(joined.work, work);

  // The history holds the run's entries; a page from the middle reads fast.
  const pageLimit = Math.max(10, Math.round(SCALE_BUDGETS.nextEntries * (host.scale ?? 1)));
  const entries = await countEntries(other.history, run, pageLimit * 10);
  check(entries >= size.entries, `the history holds ${size.entries} entries: ${entries}`);
  const middle = await other.history.page(run, { limit: Math.floor(entries / 2) });
  const since = middle.next as string;
  const readStart = performance.now();
  const next = await other.history.page(run, { since, limit: pageLimit });
  const nextEntriesMs = performance.now() - readStart;
  check(next.entries.length === pageLimit, `a page of ${pageLimit}: ${next.entries.length}`);
  check(
    next.entries.every(
      (e, i) => e.stamp > since && (i === 0 || next.entries[i - 1].stamp < e.stamp),
    ),
    "the page continues from the stamp, in stamp order",
  );

  const measures: ScaleMeasures = {
    size,
    totalMs: performance.now() - begin,
    reloadMs,
    nextEntriesMs,
    nextEntries: next.entries.length,
    entries,
    phasesMs: { spread: spreadMs, answers: answersMs, loop: loopMs },
    phaseWork: { spread: spreadWork, reload: reloadWork, answers: answersWork, loop: loopWork },
    answerMs: answersMs / size.waiting,
    ...(joined.cpu !== undefined && answerCpuStart !== undefined
      ? { answersCpuMs: joined.cpu - answerCpuStart }
      : {}),
    heldWaiting,
    heldReloaded,
    ...(cpu && cpuBegin !== undefined && reloadCpuStart !== undefined && reloadCpuEnd !== undefined
      ? { cpuMs: cpu() - cpuBegin, reloadCpuMs: reloadCpuEnd - reloadCpuStart }
      : {}),
    work,
  };
  const budgets = options.budgets;
  if (budgets) {
    const over = overBudget(measures, budgets);
    check(!over.length, `over budget: ${over.join(", ")} (${json(measures)})`);
  }
  return measures;
}

/**
 * The work budgets a run exceeded: the whole scenario's, then its answers phase's (named
 * `answers: …`). The same on every runner: never retried as noise.
 */
export function overScaleWork(
  measures: ScaleMeasures,
  workBudgets: ScaleWorkBudgets = SCALE_WORK_BUDGETS,
  answersWorkBudgets: ScaleWorkBudgets = SCALE_ANSWERS_WORK_BUDGETS,
): string[] {
  return [
    ...overWorkBudget(measures.work, workBudgets),
    ...overWorkBudget(measures.phaseWork.answers, answersWorkBudgets).map((o) => `answers: ${o}`),
  ];
}

/**
 * The budgets a run of the scale scenario exceeded, each named with its measure: what the gate
 * checks (core/budgets.ts): CPU time (the whole run's, the reload's, the answers'), reading the
 * next page, and the work. A run whose CPU time was not measured fails: the gate cannot pass
 * unseen.
 */
export function overBudget(
  measures: ScaleMeasures,
  budgets: ScaleBudgets,
  workBudgets: ScaleWorkBudgets = SCALE_WORK_BUDGETS,
  answersWorkBudgets: ScaleWorkBudgets = SCALE_ANSWERS_WORK_BUDGETS,
): string[] {
  const over: string[] = [];
  if (measures.cpuMs === undefined) over.push("CPU time not measured");
  else if (measures.cpuMs > budgets.cpuMs) over.push(`CPU ${measures.cpuMs} ms`);
  if (measures.reloadCpuMs !== undefined && measures.reloadCpuMs > budgets.reloadCpuMs) {
    over.push(`reload CPU ${measures.reloadCpuMs} ms`);
  }
  if (measures.answersCpuMs !== undefined && measures.answersCpuMs > budgets.answersCpuMs) {
    over.push(`answers CPU ${measures.answersCpuMs} ms`);
  }
  if (measures.nextEntriesMs > budgets.nextEntriesMs) {
    over.push(`next entries ${measures.nextEntriesMs} ms`);
  }
  over.push(...overScaleWork(measures, workBudgets, answersWorkBudgets));
  return over;
}

/**
 * The wall-time budgets a run exceeded: reported, not gated. On shared runners wall time follows
 * the runner's latency as much as the code (statewalker-fsm#195).
 */
export function wallWarnings(measures: ScaleMeasures, budgets: ScaleBudgets): string[] {
  const over: string[] = [];
  if (measures.totalMs > budgets.totalMs) over.push(`total ${measures.totalMs} ms`);
  if (measures.reloadMs > budgets.reloadMs) over.push(`reload ${measures.reloadMs} ms`);
  if (measures.answerMs > budgets.answerMs) over.push(`answer ${measures.answerMs} ms`);
  return over;
}

export const scaleScenarios: Scenario[] = [
  {
    name: "scale: many children and a long history; waiting children evicted and reloaded on demand",
    replay: true,
    async run(host) {
      await runScale(host);
    },
  },
];
