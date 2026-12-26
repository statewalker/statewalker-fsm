// The example processes of `examples/processes` (statewalker-root#769): what each shows, what it
// starts with, how it ends when its scripted answers are given, and the paths of its own files.
// The tests of every runtime, the `pnpm example` command and the explorer's end-to-end tests read
// the examples through this module only.
//
//   processes/<Name>/README.md                what it shows, how to run it, what the user sees
//   processes/<Name>/examples/answers.json    its scripted answers (src/hitl/answer-script.ts)
//   processes/<Name>/examples/agent.json      the fake agent CLI's script (scripts/fake-agent-script.mjs),
//                                             for the examples with agent states
// Both are outside the process's definition (src/definitions/source-layout.ts).

/** What an example shows. */
export type ExampleKind = "deterministic" | "sub-processes" | "agents";

export type ExampleSpec = {
  name: string;
  kind: ExampleKind;
  /** Its start parameters. */
  parameters?: Record<string, unknown>;
  /** How its root ends when the scripted answers are given. */
  ends: { status: "completed" | "failed" | "cancelled"; event: string };
  /** Root variables its end holds (a subset), when the scripted answers are given. */
  variables?: Record<string, unknown>;
  /** The processes of the library it spawns (not examples of their own). */
  children?: string[];
  /**
   * The runtimes (the apps' test/runtimes.ts names, or `fake-cli`: the fake agent CLI of
   * test/examples/command.test.ts) on which its whole run takes longer than a CI test's time budget
   * (statewalker-root#775): the tests run it there only with `FSM_E2E_FULL`.
   */
  overBudgetOn?: string[];
};

/** Whether the examples tests run `spec` on `runtime` (see `overBudgetOn`). */
export const runsOn = (spec: ExampleSpec, runtime: string) =>
  !spec.overBudgetOn?.includes(runtime) || !!process.env.FSM_E2E_FULL;

export const EXAMPLES: ExampleSpec[] = [
  {
    name: "Expense",
    kind: "deterministic",
    ends: { status: "completed", event: "approve" },
    variables: { decision: "approve", expense: { title: "Taxi to the airport", amount: 42 } },
  },
  {
    name: "LeaveRequest",
    kind: "deterministic",
    parameters: { employee: "Ada" },
    ends: { status: "completed", event: "approve" },
    variables: { request: { start: "2027-01-11", days: 3, type: "vacation" }, revisions: 1 },
  },
  {
    name: "TeamPoll",
    kind: "sub-processes",
    children: ["Ballot"],
    ends: { status: "completed", event: "carried" },
    variables: { tally: { yes: 2, no: 1, abstain: 0 } },
  },
  {
    name: "Trip",
    kind: "sub-processes",
    children: ["Travel", "Stay"],
    parameters: { destination: "Lisbon" },
    ends: { status: "completed", event: "approve" },
    variables: { booking: { travel: "rail", stay: "hotel" } },
  },
  {
    name: "Summarize",
    kind: "agents",
    ends: { status: "completed", event: "approve" },
    variables: { title: "Short: why the build broke" },
  },
  {
    name: "Triage",
    kind: "agents",
    ends: { status: "completed", event: "high" },
    variables: { severity: "high", component: "billing" },
  },
  {
    name: "Proposal",
    kind: "agents",
    ends: { status: "completed", event: "finance" },
    variables: { decision: "approve", amount: 1240, label: "1240 EUR", Draft_rounds: 0 },
  },
  {
    name: "Newsletter",
    kind: "sub-processes",
    children: ["NewsSection"],
    parameters: { title: "The December issue" },
    ends: { status: "completed", event: "published" },
    variables: {
      Plan_rounds: 0,
      decision: "publish",
      redo: ["events"],
      written: ["section-events-v2"],
      sections: [
        { id: "releases", heading: "Releases" },
        { id: "events", heading: "Events" },
        { id: "hiring", heading: "Hiring" },
      ],
    },
  },
  {
    name: "DocSite",
    kind: "agents",
    children: ["DocSection"],
    parameters: { source: "/tmp/webrun-vcs", project: "webrun-vcs" },
    // 11 sub-processes in a tab's Worker on OPFS: about 4 s; through the fake agent CLI, about
    // 30 agent processes: over 3 s on CI's runners. Its debugger flows run on statewalker-platform
    // (apps/processes, tests/docsite.test.ts), its stand-ins in test/examples.
    overBudgetOn: ["browser", "cellb-browser", "fake-cli"],
    ends: { status: "completed", event: "approve" },
    variables: { round: 1, revised: { "tutorial-first-repo": "written" } },
  },
];

/** The example's own files, beside its definition. */
const FILES = {
  readme: "README.md",
  answers: "examples/answers.json",
  agent: "examples/agent.json",
};

/** A file of an example, as a path in the library (`<Name>/…`). */
export const exampleFile = (name: string, file: keyof typeof FILES) => `${name}/${FILES[file]}`;

/** The example of that name; throws on an unknown one, listing the known ones. */
export function exampleOf(name: string): ExampleSpec {
  const found = EXAMPLES.find((e) => e.name === name);
  if (!found) {
    throw new Error(`no example "${name}"; known: ${EXAMPLES.map((e) => e.name).join(", ")}`);
  }
  return found;
}

/** The examples a runtime without CLI agents runs end to end with its own engine. */
export const portableExamples = () => EXAMPLES.filter((e) => e.kind !== "agents");
