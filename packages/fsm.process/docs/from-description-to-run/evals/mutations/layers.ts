// A model written by layers: the big blocks and the contracts between them first, proven by code; then the inside of
// each block, which may be split again the same way.
//   roles        the main roles and what passes between them first, then the secondary ones, layer by layer
//   grow         a very simple version of the process first, modelled and run, then one ring of detail after another
//   plots        a storyline for each aspect with its own lifecycle, then the scenes that move several at once
//   staged       storylines and scenes with contracts in one session, then each scene's inside by a fork of it, side by side
//   stage        the same, and the storylines too are each written by a fork, before one session aligns them
//   held         scenes, and code holds the model to them: none lost, none merged, a big one split inside
//   zoom         each block one step held to its contract, opened only where one step cannot keep it
//   stitch       the scenes first, each then written by a fork; code joins the pieces of each storyline, one session stitches them,
//                then each scene's inside by a fork
//   layers       one session does both
//   layers-fork  each block is written by its own fork of the session that wrote the contract; code merges them

import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { stitched } from "./stitch.mjs";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
type Used = { cost: number; out: number; read: number; written: number };

const READ = `You are the **model writer**. A written process in \`source.md\` becomes \`model.json\`, the intermediate model a compiler builds a whole library from. You write it by layers: first the big blocks and the contracts between them, then the inside of each block.

Read, in this order and once each, one file per call with the file-reading tool (a command that prints two of them is cut short):
1. \`kit/GUIDE.md\`: what the model holds and the rules it is checked against.
2. \`kit/model.schema.json\`: the model's exact shape.
3. \`kit/talk/source.md\` and \`kit/talk/model.json\`: a worked example of another process.
4. \`source.md\`: the process to model. Read it whole.`;

const CONTRACTS = `**The first layer.** Write \`contracts.json\`. It is the model without its insides: \`{ title, roles, questions, assumptions, outOfScope, processes }\`, where each process has \`name\`, \`description\`, \`outcome\`, \`goal\`, \`acceptance\`, \`parameters\`, \`entities\`, \`ends\`, \`exports\`, \`cancel\` and \`src\` as in the model, and, in place of \`steps\` and \`phases\`:
- \`cells\`: only the cells that pass from one block to another, or that an end hands back (declared as in the model). What a block needs only inside itself is not mentioned.
- \`blocks\`: two to seven big blocks, the first being where the process starts, each \`{ id, description, outcome, goal, acceptance, src, needs, exits, starts? }\`:
  - \`needs\`: the cells and parameters it takes (\`"notes?"\` when some route in has not written it);
  - \`exits\`: \`[{ event, description, to, gives }]\`: each way it can finish, as a fact; \`to\` is the next block's id or an end; \`gives\` the cells it has written by then;
  - \`starts\`: the names of other processes it starts, which are contracts of their own in \`processes\`.

Place the seams where little passes between the blocks and each can be judged by its contract alone: a loop, a person's decision and what it sends back, or a file and its checks belong inside one block. Cover every sentence of the source with some block, end or note. Say nothing of how a block does its work.

What the source leaves open and a route depends on goes in \`questions\` (at most 8; none when the source settles every route), with a \`default\` you build on.

Run \`node kit/seams.mjs contracts\` and fix the contracts until it prints \`seams: ok\`.`;

const ONE = `${READ}

${CONTRACTS}

**The next layers.** Then take each block in turn, holding it to its contract and treating the others as black boxes. A block that needs more than about seven steps is split first the same way, into inner blocks with contracts of their own (nested phases). A block of several steps that share cells becomes a phase with the block's goal and acceptance; a block of one step is that step. Write all of it into \`model.json\`.

Run \`node kit/check.mjs\` and fix the model until it prints \`model: ok\`: each finding is one line, \`[id] what is wrong\`: fix its cause, not the wording that triggered it, and put one you judge wrong in the model's \`departures\` with \`finding: "<id>"\` and why. Fix all it prints before you run it again. Where a finding shows a contract wrong, change the contract too.

Work quickly, from these files only.`;

const CHECK = `Run \`node kit/check.mjs\` and fix the model until it prints \`model: ok\`: each finding is one line, \`[id] what is wrong\`: fix its cause, not the wording that triggered it, and put one you judge wrong in the model's \`departures\` with \`finding: "<id>"\` and why. Fix all it prints before you run it again.`;

const how = (by: string) =>
  READ.replace(
    "You write it by layers: first the big blocks and the contracts between them, then the inside of each block.",
    by,
  );

const ROLES = `${how("You write it as a play is staged: first the main roles and what passes between them, then the secondary roles, layer by layer.")}

**The main roles.** Write \`cast.json\`: \`{ given, roles, exchanges, start, ends }\`.
- \`roles\`: only the two to four without whom there is no process (people, agents, outside systems), each \`{ id, kind, goal, behaviour }\`: what they want, and how they act on what they are told (what they decide and by what rule, what they never do).
- \`exchanges\`: the seams between them, each \`{ id, from, to, says, carries, makes?, then }\`: one fact told or one thing handed over; \`carries\` names what passes, \`makes\` what the sender made for it; \`then\` names the exchanges that may follow, or ends. The one who was told acts next, so what follows comes from them. Refusals, repeats and silence are exchanges too.
- \`given\`: what the one who opens the play holds from the start; \`ends\`: \`[{ event, description }]\`, the facts it may end with; \`start\`: the first exchange.

Run \`node kit/cast.mjs\` until it prints \`cast: ok\`.

**The secondary roles, layer by layer.** Where an exchange hides more work than its sender does alone (a reviewer who checks, a helper that gathers, a system that is called, someone who stands in, several workers side by side), give it \`inside: { roles, exchanges, start }\`: the secondary roles and their exchanges, opened by the exchange's sender and leaving by its \`then\`. Do the same inside those where they hide more. The outer exchanges stay as they are: they are the contract. Run the same check until it prints \`cast: ok\`. Cover every sentence of the source.

**The model.** Then write \`model.json\` from the cast: a role's turn is a step (its behaviour is the step's brief, answers and rules; what it sends are the step's events; what passes are cells); an exchange with an inside is a phase, or another process where several run side by side; the behaviour a role owes is its goal and acceptance. Whatever the source leaves open and a route depends on goes in \`questions\` (at most 8), built on their \`default\`.

${CHECK}

Work quickly, from these files only.`;

const GROW = `${how("You write it in versions: first a very simple version of the process that already runs, then one ring of detail after another.")}

**Version 1.** Write \`versions/1.md\`: the process retold in at most eight short sentences, with the fewest participants it can have (two or three), the main thing that passes between them, the main way through and the ends that way can reach. Leave the rest out on purpose. Then model exactly that text in \`model.json\`: the global shape, whose steps name big pieces of work (a later version opens them). Run \`node kit/grown.mjs 1\` until it prints \`version 1: kept\`.

**Each next version** adds one ring around the last, the most important first: the decisions and refusals; then repeats, limits and silence; then secondary participants, side work and what is produced; then the fine print. Two to four rings do. For each, write \`versions/<n>.md\`: the last text rewritten with the new detail in its place, closer to the source's own words; then change \`model.json\` to match, with small edits. What stands stays: a step keeps its id, or opens into a phase of that name with steps inside; ends and roles stay, new ones join. Run \`node kit/grown.mjs <n>\` until the version is kept: each finding is one line, \`[id] what is wrong\`: fix its cause, all of them before you run it again; put one you judge wrong in the model's \`departures\` with \`finding: "<id>"\` and why.

The last version's text says everything the source says: go through the source sentence by sentence and see that each is in the model as a step, a route, an end or a note. Its goals and acceptance are those of the full process. What the source leaves open and a route depends on goes in \`questions\` (at most 8), built on their \`default\`.

Work quickly, from these files only.`;

const PLOTS = `${how("You write it as a play with several storylines: each aspect of the process has a story of its own, and the scenes bring them together.")}

**The storylines.** Write \`plots.json\`: \`{ roles, plots, scenes, start, ends }\`.
- \`roles\`: the main ones, each \`{ id, kind, goal, behaviour }\` (what they want, decide and by what rule, and never do).
- \`plots\`: two to five, each one aspect that has a life of its own: a thing handled, an approval, a piece of knowledge that grows, a promise to someone, a clock that runs. \`{ id, about, starts, moves: [{ event, from, to, by }], rests }\`: the states are facts, \`from\` may be a list, \`by\` is the role that makes the move, \`rests\` the states it may be left in when the process ends. Write each alone, from its first state to its last, with its own refusals and repeats, without looking at the others.

**The scenes.** Then align them in \`scenes\`: \`{ id, on, says, outcomes: [{ event, says, moves, then }] }\`: the roles on stage together (\`on\`), and each way the scene can end: the fact that holds, the \`moves\` it makes (\`"<plot>.<event>"\`, often of several plots at once), and the scene or end that follows. A role that hides more work gets its secondary roles in the model, inside the scene. \`ends\`: \`[{ event, description }]\`.

Run \`node kit/plots.mjs\` until it prints \`plots: ok\`: it plays every order of the scenes. Cover every sentence of the source with a move, a scene or an end.

**The model.** Then write \`model.json\`: a scene is a step, or a phase where several steps make it; its outcomes are the events; a plot about a thing is an entity with its states, entered where the scenes move it; a plot's data are cells; a rule that joins two plots is a decision. Whatever the source leaves open and a route depends on goes in \`questions\` (at most 8), built on their \`default\`.

${CHECK}

Work quickly, from these files only.`;

/** Every block starts closed, as one step held to its contract; it is opened only where one step cannot do it. */
const ZOOM = `${how("You write it coarse first: each big block is one step held to its contract, and is opened only where one step cannot keep that contract.")}

${CONTRACTS}

**Closed or open.** Decide for each block and write it in \`zoom.json\`: \`[{ block, open, why, openWhen? }]\`. A block is **open** (a phase or a process with steps of its own) only when something outside one agent's or one person's head happens inside it:
- a person decides, or somebody else takes over;
- it waits, or a deadline runs;
- it repeats under a limit the source sets, or once for each item of a list;
- it changes something outside that cannot be taken back, so a check must stand before it;
- its parts must be told apart later: one can fail, be redone or be reported by itself.
Otherwise it is **closed**: one agent step, or one step of code or of a person. The size of its text is no reason to open it: what the source says of how the work is done goes, all of it, in the step's \`brief\`, and what must be true afterwards in its \`acceptance\`, with a \`check\` by code wherever code can tell. \`openWhen\` says which of its criteria, failing again and again, would show that one step is too little, and into what parts it would then fall.

An open block is written the same way: its parts are closed steps unless one of the reasons holds inside them too.

**The model.** Then write \`model.json\`. ${CHECK}

Work quickly, from these files only.`;

const put = (t: string, a: string, b: string) => {
  if (!t.includes(a)) throw new Error(`the prompt no longer says: ${a}`);
  return t.replace(a, () => b);
};
/** Storylines aligned in scenes, where each scene is also a block with a contract, opened layer by layer. */
const SCENES = [
  ["ends }`.\n", "ends, given, data }`.\n"],
  [
    "`ends`: `[{ event, description }]`.",
    '`ends`: `[{ event, description }]`.\n\n**The contracts.** Each scene is also a block the others see only from outside. `given` names the parameters, `data` the data that passes between scenes. Give each scene its `goal`, its `acceptance` (`[{ says }]`, the facts that hold when it is done) and its `needs` (data or parameters; `"x?"` when a route may come without it), and each outcome what it `gives`. Nothing about how a scene does it.',
  ],
  ["Run `node kit/plots.mjs` until", "Run `node kit/plots.mjs contracts` until"],
  [
    "it plays every order of the scenes.",
    "it plays every order of the scenes, and follows what each route has given.",
  ],
  [
    "**The model.** Then write `model.json`: a scene is a step, or a phase where several steps make it;",
    "**The inside of each scene.** Then write `model.json`, scene by scene, holding each to its contract and treating the others as black boxes: a scene is a step, or a phase with the scene's goal and acceptance where several steps make it; one that needs more than about seven steps is split first into inner scenes with contracts of their own (nested phases);",
  ],
].reduce((t, [a, b]) => put(t, a, b), PLOTS);

/** The same, and code holds the model to its scenes: none lost, none merged, a big one split inside. */
const HELD = put(
  put(
    SCENES,
    "one that needs more than about seven steps is split first into inner scenes with contracts of their own (nested phases);",
    "every step plays in a scene, under the scene's own id; one that needs more than seven parts is split into scenes inside, nested phases with a goal and acceptance of their own;",
  ),
  "Work quickly, from these files only.",
  "Then run `node kit/held.mjs`, which holds the model to its scenes (each there under its id, left only where its outcomes lead, reading of the others only what it needs), and fix the model, or the scenes where they were wrong, until `node kit/plots.mjs contracts`, `node kit/held.mjs` and `node kit/check.mjs` are all ok.\n\nWork quickly, from these files only.",
);

const FIRST = `${READ}

${CONTRACTS}

Stop there: the insides are written next, block by block. Work quickly, from these files only.`;

const cut = (t: string, from: string, to: string) => {
  const [i, j] = [t.indexOf(from), t.indexOf(to)];
  if (i < 0 || j < i) throw new Error(`the prompt no longer says: ${from} … ${to}`);
  return t.slice(i, j).trim();
};
const STORYLINES = cut(PLOTS, "**The storylines.**", "**The scenes.**");
const ALIGN = `${cut(PLOTS, "**The scenes.**", "**The model.**")}

**Each scene is a block.** ${CONTRACTS}

The blocks of the main process are the scenes: the same ids, each outcome an exit of the same event leading to the same place; make a scene small enough that seven steps or fewer play it. A process of its own (one for each item of a list) has blocks of its own, which are no scenes. Run \`node kit/plots.mjs blocks\` and \`node kit/seams.mjs contracts\` until both are ok.

Stop there: the insides are written next, scene by scene.`;
/** Storylines and scenes in one session, the scenes' insides side by side. */
const STAGED = `${how("You write it as a play with several storylines: each aspect of the process has a story of its own, and the scenes bring them together.")}

${STORYLINES}

${ALIGN} Work quickly, from these files only.`;
/** Only who plays and which storylines there are: each is then written by a session of its own. */
const PLAYBILL = `${how("You write it as a play with several storylines: each aspect of the process has a story of its own, and the scenes bring them together.")}

**The playbill.** Write \`plots.json\` with only \`{ roles, plots }\`: \`roles\` are the main ones, each \`{ id, kind, goal, behaviour }\` (what they want, decide and by what rule, and never do); \`plots\` are two to six storylines, each \`{ id, about, src }\`: one aspect that has a life of its own (a thing handled, an approval, a piece of knowledge that grows, a promise to someone, a clock that runs), what it covers and what it leaves to which other, and the sentences of the source it answers for. Every sentence that says what is done belongs to one of them. Stop there: each storyline is written next, by itself. Work quickly, from these files only.`;
const storyline = (id: string) =>
  `**The storyline \`${id}\`**, and no other. Write \`plots/${id}.json\`: \`{ id, about, starts, moves: [{ event, from, to, by, says }], rests, data, rules }\`: the states are facts, from its first to its last, with its own refusals, repeats, limits and silences; \`from\` may be a list, \`by\` is the role that makes the move, \`says\` when it is made and what holds then; \`rests\` the states it may be left in when the process ends; \`data\`: \`[{ name, says }]\`, what it keeps; \`rules\`: sentences for whoever writes its steps, nothing the source does not say. Run \`node kit/plots.mjs plot ${id}\` until it prints \`plots: ok\`. Edit no other file.`;
const DIRECT = `The storylines were written, each by itself, in \`plots/\`. Read them and put them in \`plots.json\` (\`{ roles, plots, scenes, start, ends }\`, each plot \`{ id, about, starts, moves, rests }\`), changing one only where two of them contradict each other or name the same thing twice.

${ALIGN}`;

/** Scenes first: who is on stage when, and how the scenes follow one another. */
const SCENARIO = `${how("You write it scene by scene, as a play is staged: first which scenes there are and who is on stage, then each scene by itself, then the storylines are stitched through them.")}

**The scenario.** Two files, both short:
- \`plots.json\`: \`{ roles, plots, scenes, start, ends }\`. \`roles\`: the main ones, each \`{ id, kind, goal, behaviour }\` (what they want, decide and by what rule, and never do). \`scenes\`: three to eight, each \`{ id, on, says, src, outcomes: [{ event, says, then }] }\`: the roles on stage together at one time, what they are there for, the sentences of the source it answers for (each sentence that says what is done belongs to one scene), and each way it can end: a fact, and the scene or end that follows. Seven steps or fewer play a scene. \`plots\`: only the names that run through several scenes: \`{ id, about, starts, rests }\`, a thing handled, an approval, a promise, a clock, with its first state and those it may be left in when the process ends; the moves come from the scenes. \`ends\`: \`[{ event, description }]\`.
- \`contracts.json\`: \`{ title, roles, questions, assumptions, outOfScope, processes }\` as in the model. The main process comes first, with \`name\`, \`description\`, \`outcome\`, \`goal\`, \`acceptance\`, \`parameters\`, \`entities\`, \`ends\`, \`exports\`, \`cancel\`, \`src\` and no \`steps\`, \`phases\` or \`blocks\`: its blocks are the scenes; \`cells\` names those an end hands back. What the source leaves open and a route depends on goes in \`questions\` (at most 8), with the \`default\` you build on. Something done once for each item of a list is a process of its own, whole but for its insides: \`cells\` (those that pass between its blocks) and \`blocks\`: \`[{ id, description, outcome, goal, acceptance, src, needs, exits: [{ event, description, to, gives }] }]\`.

Stop there: each scene is written next, by itself. Work quickly, from these files only.`;
const scene = (id: string) =>
  `**The scene \`${id}\`**, and no other. The others are black boxes: you know who is on stage in them and how they end. Write \`scenes/${id}.json\`: \`{ block, outcomes, cells, roles?, plots? }\`.
- \`outcomes\`: every way this scene can end, refusals, limits and silences included: \`[{ event, says, then, moves, gives }]\`. Keep the events and \`then\` the scenario gave; add one it forgot, leading to a scene or end there is. \`moves\`: what happened here to each storyline: \`[{ plot, event, from, to, by }]\`: the state it was in when the scene met it, the one it is left in, and the role that did it. \`gives\`: the cells written by then that others need.
- \`block\`: \`{ description, outcome, goal, acceptance, src, needs, starts? }\`: its contract; \`needs\` the cells and parameters it must be given (\`"notes?"\` when some way in has none); \`acceptance\`: \`[{ says, by }]\`, \`by\` being this scene's id; \`starts\` the processes it starts.
- \`cells\`: what it gives, declared as in the model. \`plots\`: a storyline it found that the scenario does not name: \`{ id, about, starts, rests }\`.
Say nothing of how its steps work: that comes after. Edit no other file.`;
const STITCH = (notes: string[]) =>
  `The scenes were written, each by itself, and joined by code into \`plots.json\` and \`contracts.json\`: each storyline now has its pieces from all the scenes that move it. **Stitch them:** run \`node kit/plots.mjs blocks\` and \`node kit/seams.mjs contracts\`, and change the two files until both are ok. A storyline that a scene finds in a state no scene before has left it in, a cell one scene needs and none gives, one thing under two names: settle which scene is right by the source, and change the other. Rewrite nothing that already meets; make small edits.${notes.length ? `\n\nSeen while joining:\n${notes.map((n) => `- ${n}`).join("\n")}` : ""}\n\nStop there: the insides are written next, scene by scene.`;

const inside = (
  id: string,
  scene?: Json,
) => `**The next layer: the inside of the block \`${id}\`**, and of no other. The other blocks are black boxes: rely on nothing of them but their contracts. Write one file:

- \`blocks/${id}.json\` when about seven steps or fewer do it: \`{ steps, phases?, cells?, loops?, stops?, roles?, assumptions? }\`, in the model's own shape. The first step is where the block starts. A step's \`next\` names a step or phase of this block, or \`"exit:<event>"\` for an exit of its contract; every exit is taken. \`cells\` declares only what the block keeps to itself: those of the contract exist already. Prefix no ids; make them specific enough to be unique in the process. A step that starts another process relies on that process's contract. Then run \`node kit/seams.mjs block ${id}\` until it prints \`seams: ok\`.
- else \`blocks/${id}.split.json\`: \`{ cells?, blocks }\`: two to five inner blocks with contracts as before, the first being where it starts; an inner exit's \`to\` is an inner block's id, or the event of one of ${id}'s own exits. Then run \`node kit/seams.mjs split ${id}\` until it prints \`seams: ok\`, and stop: others write their insides.

Hold to the guide's rules for every step you write (goals, acceptance, outcomes, examples, fakes, rule cases). ${scene ? `\n\nIt is a scene of \`plots.json\`, with ${scene.on.join(", ")} on stage: its steps make the storylines' moves each outcome names${existsSync(scene.dir) ? ", by the rules in `plots/`" : ""}.` : ""} Edit no other file.`;

const last = `The blocks were written, each against its contract, and merged into \`model.json\`. Run \`node kit/check.mjs\` and fix \`model.json\` until it prints \`model: ok\`: each finding is one line, \`[id] what is wrong\`: fix its cause, not the wording that triggered it, and put one you judge wrong in the model's \`departures\` with \`finding: "<id>"\` and why. Fix all it prints before you run it again. Read of the model only the parts you need.`;

export async function layered(
  dir: string,
  files: Record<string, string>,
  options: {
    way:
      | "one"
      | "fork"
      | "roles"
      | "grow"
      | "plots"
      | "scenes"
      | "staged"
      | "stitch"
      | "stage"
      | "zoom"
      | "held" /** What another guide changes in the prompt. */;
    say?: (t: string) => string;
    model: string;
    effort: string;
  },
): Promise<Used & { calls: Json[] }> {
  for (const d of ["blocks", "versions"]) mkdirSync(join(dir, d), { recursive: true });
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), t);
  }
  const say = options.say ?? ((t: string) => t);
  const calls: Json[] = [];
  const ask = (what: string, prompt: string, from?: { id: string; fork: boolean }) =>
    new Promise<string>((done, fail) => {
      const id = from && !from.fork ? from.id : randomUUID();
      const t = Date.now();
      const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
      // biome-ignore format: one flag and its value a line reads no better
      const c = spawn("claude", ["-p", "--model", options.model, "--effort", options.effort, "--tools", "Read,Write,Edit,Bash", "--allowedTools", "Read,Write,Edit,Bash", "--permission-mode", "dontAsk", "--strict-mcp-config", "--output-format", "json",
        ...(!from ? ["--session-id", id] : from.fork ? ["--resume", from.id, "--fork-session", "--session-id", id] : ["--resume", id])], { cwd: dir, env });
      let said = "";
      c.stdout.on("data", (b) => {
        said += b;
      });
      c.on("close", () => {
        try {
          const r = [JSON.parse(said)].flat().find((x: Json) => x.type === "result");
          // the counts are the call's own; the price is the conversation's so far
          calls.push({
            what,
            id,
            from: from?.id,
            sec: Math.round((Date.now() - t) / 1000),
            total: r.total_cost_usd,
            usage: r.usage,
            turns: r.num_turns,
          });
          writeFileSync(join(dir, "calls.json"), JSON.stringify(calls, null, 1));
          if (r.is_error) throw new Error(String(r.result).slice(0, 200));
          done(id);
        } catch (e) {
          fail(new Error(`${what}: ${(e as Error).message} ${said.slice(-200)}`));
        }
      });
      c.stdin.end(prompt);
    });
  const json = (p: string) => JSON.parse(readFileSync(join(dir, p), "utf8"));

  const STAGE = ["stage", "staged", "stitch"].includes(options.way);
  if (options.way !== "fork" && !STAGE)
    await ask(
      "all",
      say(
        {
          one: ONE,
          roles: ROLES,
          grow: GROW,
          plots: PLOTS,
          scenes: SCENES,
          zoom: ZOOM,
          held: HELD,
        }[options.way],
      ),
    );
  else {
    let first = await ask(
      "contracts",
      say(
        options.way === "stage"
          ? PLAYBILL
          : options.way === "stitch"
            ? SCENARIO
            : STAGE
              ? STAGED
              : FIRST,
      ),
    );
    // forks at a time
    let busy = 0;
    const waiting: (() => void)[] = [];
    const slot = async <T>(f: () => Promise<T>) => {
      if (busy >= Number(process.env.FORKS ?? 2)) await new Promise<void>((r) => waiting.push(r));
      busy++;
      try {
        return await f();
      } finally {
        busy--;
        waiting.shift()?.();
      }
    };
    if (options.way === "stage") {
      mkdirSync(join(dir, "plots"), { recursive: true });
      const bill = first;
      await Promise.all(
        json("plots.json").plots.map((p: Json) =>
          slot(() => ask(`plot ${p.id}`, storyline(p.id), { id: bill, fork: true })),
        ),
      );
      first = await ask("scenes", DIRECT, { id: bill, fork: false });
    }
    if (options.way === "stitch") {
      mkdirSync(join(dir, "scenes"), { recursive: true });
      const bill = json("plots.json");
      const from = first;
      await Promise.all(
        bill.scenes.map((s: Json) =>
          slot(() => ask(`scene ${s.id}`, scene(s.id), { id: from, fork: true })),
        ),
      );
      const parts = Object.fromEntries(
        bill.scenes
          .filter((s: Json) => existsSync(join(dir, `scenes/${s.id}.json`)))
          .map((s: Json) => [s.id, json(`scenes/${s.id}.json`)]),
      );
      const s = stitched(bill, json("contracts.json"), parts);
      for (const [f, x] of Object.entries({ plots: s.plots, contracts: s.contracts }))
        writeFileSync(join(dir, `${f}.json`), `${JSON.stringify(x, null, 1)}\n`);
      writeFileSync(join(dir, "stitch-notes.txt"), s.notes.join("\n"));
      first = await ask("stitch", STITCH(s.notes), { id: from, fork: false });
    }
    const contracts = json("contracts.json");
    const scenes = new Map<string, Json>(
      STAGE ? json("plots.json").scenes.map((s: Json) => [s.id, s]) : [],
    );
    const write = async (id: string, from: string): Promise<void> => {
      const mine = await slot(() => {
        const s = scenes.get(id);
        return ask(id, inside(id, s && { ...s, dir: join(dir, "plots") }), {
          id: from,
          fork: true,
        });
      });
      if (
        !existsSync(join(dir, `blocks/${id}.split.json`)) ||
        existsSync(join(dir, `blocks/${id}.json`))
      )
        return;
      await Promise.all(json(`blocks/${id}.split.json`).blocks.map((b: Json) => write(b.id, mine)));
    };
    await Promise.all(
      contracts.processes.flatMap((p: Json) => p.blocks.map((b: Json) => write(b.id, first))),
    );
    writeFileSync(
      join(dir, "model.json"),
      `${JSON.stringify(
        merged(contracts, (p) => (existsSync(join(dir, p)) ? json(p) : undefined)),
        null,
        1,
      )}\n`,
    );
    await ask("join", last, { id: first, fork: false });
  }
  // a conversation's price holds that of the one it was forked from or resumes
  const own = (c: Json, i: number) => {
    const before = calls
      .slice(0, i)
      .filter((x) => x.id === c.from)
      .at(-1);
    return before && c.total >= before.total ? c.total - before.total : c.total;
  };
  const sum = (f: (c: Json, i: number) => number) => calls.reduce((n, c, i) => n + f(c, i), 0);
  return {
    calls,
    cost: sum(own),
    out: sum((c) => c.usage.output_tokens),
    read: sum((c) => c.usage.cache_read_input_tokens),
    written: sum((c) => c.usage.cache_creation_input_tokens),
  };
}

/** The model the contracts and the blocks' insides make: a block of several steps is a phase, of one step that step. */
export function merged(contracts: Json, file: (p: string) => Json | undefined): Json {
  const roles = new Map<string, Json>(contracts.roles.map((r: Json) => [r.id, r]));
  const more: Json[] = [];
  // a criterion says a block proves it: the step that takes the block's exit does
  const proofs = new Map<string, Map<string, string>>();
  const processes = contracts.processes.map((p: Json) => {
    const { blocks, start, ...rest } = p;
    const cells = [...(p.cells ?? [])];
    const steps: Json[] = [];
    const phases: Json[] = [];
    const loops: Json[] = [];
    const stops: Json[] = [];
    // where a block is entered: the block itself, or its only step
    const entry = new Map<string, string>();
    /** Puts the block's inside in; `out` tells where each of its exits leads. Returns the id that stands for it. */
    const put = (b: Json, out: (event: string) => string): string => {
      const split = file(`blocks/${b.id}.split.json`);
      const f = file(`blocks/${b.id}.json`);
      const phase = {
        id: b.id,
        description: b.description,
        outcome: b.outcome,
        goal: b.goal,
        acceptance: b.acceptance,
        src: b.src,
      };
      if (!f && split) {
        cells.push(...(split.cells ?? []));
        const inner = new Set(split.blocks.map((x: Json) => x.id));
        const ids = split.blocks.map((x: Json) =>
          put(x, (event) => {
            const to = x.exits.find((e: Json) => e.event === event)?.to ?? event;
            return inner.has(to) ? to : out(to);
          }),
        );
        phases.push({ ...phase, steps: ids });
        entry.set(b.id, b.id);
        const mine = new Map<string, string>();
        for (const x of split.blocks)
          for (const e of x.exits) {
            const by = proofs.get(x.id)?.get(e.event);
            if (by && !inner.has(e.to)) mine.set(e.to, by);
          }
        proofs.set(b.id, mine);
        return b.id;
      }
      if (!f) throw new Error(`the block ${b.id} was not written`);
      cells.push(...(f.cells ?? []));
      for (const r of f.roles ?? []) if (!roles.has(r.id)) roles.set(r.id, r);
      more.push(...(f.assumptions ?? []));
      const mine = new Map<string, string>();
      for (const x of f.steps)
        for (const [event, at] of Object.entries<string>(x.next ?? {}))
          if (at.startsWith("exit:") && !mine.has(at.slice(5)))
            mine.set(at.slice(5), `${x.id}.${event}`);
      proofs.set(b.id, mine);
      const to = (x: string) => (x.startsWith("exit:") ? out(x.slice(5)) : x);
      for (const s of f.steps)
        steps.push({
          ...s,
          next: Object.fromEntries(
            Object.entries<string>(s.next ?? {}).map(([e, x]) => [e, to(x)]),
          ),
        });
      loops.push(...(f.loops ?? []));
      stops.push(
        ...(f.stops ?? []).map((r: Json) => ({
          ...r,
          steps: r.steps ?? f.steps.filter((s: Json) => s.kind === "agent").map((s: Json) => s.id),
          next: to(r.next),
        })),
      );
      const nested = new Set((f.phases ?? []).flatMap((x: Json) => x.steps));
      const top = [
        ...f.steps.map((s: Json) => s.id),
        ...(f.phases ?? []).map((x: Json) => x.id),
      ].filter((x) => !nested.has(x));
      phases.push(...(f.phases ?? []));
      if (f.steps.length === 1) {
        const s = steps.at(-1);
        s.goal ??= b.goal;
        s.acceptance ??= b.acceptance;
        entry.set(b.id, s.id);
        return s.id;
      }
      // the phase is entered at its first member: the one that holds the block's first step
      const holds = (id: string): boolean =>
        id === f.steps[0].id ||
        (f.phases ?? []).some((x: Json) => x.id === id && x.steps.some(holds));
      phases.push({ ...phase, steps: [...top.filter(holds), ...top.filter((x) => !holds(x))] });
      entry.set(b.id, b.id);
      return b.id;
    };
    for (const b of blocks)
      put(b, (event) => b.exits.find((e: Json) => e.event === event)?.to ?? event);
    const real = (x: string) => entry.get(x) ?? x;
    for (const s of steps)
      s.next = Object.fromEntries(Object.entries<string>(s.next).map(([e, x]) => [e, real(x)]));
    for (const r of stops) r.next = real(r.next);
    for (const ph of phases) ph.steps = ph.steps.map(real);
    const named = new Set<string>();
    return {
      ...rest,
      cells: cells.filter((c) => !named.has(c.name) && named.add(c.name)),
      start: real(start ?? blocks[0].id),
      steps,
      ...(phases.length ? { phases } : {}),
      ...(loops.length ? { loops } : {}),
      ...(stops.length ? { stops } : {}),
    };
  });
  const proven = (at: Json) => {
    for (const c of at.acceptance ?? []) {
      const [, before = "", name, , event] = /^(\w+\/)?(\w+)(\.(\w+))?$/.exec(c.by) ?? [];
      const exits = proofs.get(name);
      if (!exits?.size || processes.some((p: Json) => p.steps.some((x: Json) => x.id === name)))
        continue;
      const by = (event && exits.get(event)) || [...exits.values()][0];
      c.by = before + (event ? by : by.split(".")[0]);
    }
  };
  for (const p of processes) for (const at of [p, ...(p.phases ?? []), ...p.steps]) proven(at);
  return {
    ...contracts,
    assumptions: [...(contracts.assumptions ?? []), ...more],
    roles: [...roles.values()],
    processes,
  };
}
