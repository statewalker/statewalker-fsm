/** The rules a build checks beside fsm-validator's (reported as `fsm/<id>`). */
export const buildRules = {
  F1: "The manifest (process.json) exists and is valid: name equal to its folder, integer version, description, parameter schema, a known bundle format",
  F2: "The chart (process.fsm.json) parses, and its events are objects with a description (or sentences), its spawns are well formed, its states a list of objects and its transitions a list of [from, event, to], and each state's inputs and outputs list files by path and variables by name",
  P1: "Every leaf has a trigger",
  P2: "A trigger proposes only events its state (or an ancestor) declares",
  P3: "Triggers, handlers, scripted stand-ins and prompts are named after states, one trigger per state",
  P4: "A leaf with a handler or a prompt declares at least one output",
  P5: "Paths stay in the instance's files: declared paths, and the literal paths of ctx.files calls and file display blocks in process code, are relative to the instance's folder",
  P6: "Process code imports only its own files, the engine's contract types and the trigger helpers (no engine imports)",
  P7: "Process code imports no node: modules",
  P8: "Triggers are declarations (observe or subscribe over the data they watch), not functions",
  P9: "A scripted stand-in reads only the inputs its state declares (`call.inputs.<name>`): a warning, since an undeclared name reads as undefined",
  A1: "An agent state with file outputs lists Claude Code's Write (Bash, Edit or MultiEdit alone are not enough): a warning, since other adapters write without it",
  A2: "An agent state does not declare as an output a variable its trigger assigns (the agent could write it, and a guard on it never pass): a warning",
  A3: "A leaf with its own agent block has its prompt (prompts/<State>.md): without it the leaf runs as a plain leaf and waits for outputs no agent writes (a composite's agent block gives defaults to its descendants)",
  H1: "A state's asks are well formed: a kind this engine runs, a message, an answer schema in the subset Claude structured outputs and MCP elicitation accept, a default that fits it, a valid addressee",
  C1: "A chart's `continue` lists end events of its root, and only the root has one (continuation)",
  R1: 'Run commits a chart asks for: a state\'s `commit` is "on-exit", a declared file\'s `commit` is "on-write"',
  T1: "A state's timers are well formed: after maps durations to declared events, at maps paths in the instance's variables to declared events, only a leaf has a timeout, a duration",
  H2: "Hand-written surfaces (surfaces/<State>.json) name a state, map its asks to A2UI components with a root",
  M1: "Migration steps (migrations/<from>-<to>.json, optionally with a .ts exporting a pure migrate) go forward, make one chain up to the process's version, and rename states to states of the chart",
  B1: "Spawned processes exist in the library",
  B2: "Parameters passed to a sub-process match its parameter schema",
  B3: "The spawn graph has no cycles",
  B4: "The process code bundles into one module",
} as const;

export type BuildRuleId = keyof typeof buildRules;
