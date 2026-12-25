# Patterns: source wording → chart

"(note)" means: record the choice in `RESULT.md`.

## A person fills something in, approves, chooses
A leaf with an `asks` entry, opened by the handler, read by the trigger (`form:<id>`). A form asking to review, approve or act on earlier work shows it (`message`, or `display` files); scripted answers never notice it missing, so a path's `forms` check pins it. Forms are per visit; a send-back reopens it pre-filled (`default: ctx.variables.proposal`).
- approve/reject → `approval`; one of N → `choice`, an event per option; one of N plus text → `questions` with a `decision` enum.
- A field only one answer needs (a won't-fix reason) → folded into the choice (`wontfix-duplicate`) when reasons are few, else a second form.
- Items chosen from a list → comma-separated numbers or names, checked against the list by the trigger, re-asked when one is not on it.
- An answer feeding an earlier step (a file the search missed) → back to that step, the answer in a variable its prompt reads as one more place to look.
- A step optional on what the caller did ("skip it if you already did it") → a boolean start parameter (default `false`) and a data decision: a run remembers nothing.
- Values named together (a label vocabulary) → a parameter per value used, the source's default each; one that may be missing gets none and follows the notice pattern.
- A setup check ("you should have an account by now") → where the source puts it, after the checks that fail without asking anyone; placed nowhere, right before the first step needing it.
- A person acting in an outside system → a form for that role recording the result (`orderNumber`); no agent, no fake.
- A step given to no one ("the item is ordered") → a role named after the act (`purchaser`) (note).
- A later step for whoever answered earlier → address every role they may hold; the earlier trigger assigns `answeredBy` for the message to name (`"Ana (who acknowledged): …"`) (note).
- Something unusual to confirm → a data decision (its reading of "unusual": note), then an approval form on that branch: approve sets `confirmed`, read by the decision next visit; reject sends the work back with the reason (no work: back to the person's choice; no choice form: the non-success end). Paths: one approves, one rejects. The gate guards every route into the unusual step, a trusted direct choice included.
- **"At any time"** ("flag an unusual change at any time") → that decision after every state setting the value (after the last setter of a provisional value), each with a path.

### Declines
When a reject and a decline end alike, each trigger assigns a variable telling them apart (`reviewAnswer: "declined"`, one value for every form). A decline goes, in this order:
- for a form the work can do without ("where is the spec?"): on without it, a variable saying so;
- to the source's end that fits (an approver declining rejects; a responder declining did not act);
- else to the source's non-success end (never one a pattern added), with `status: "withdrawn"`, even if it names an act nobody did; a source time limit ("before the contract starts") gives a later decline one new end;
- of several non-success ends, the one handing the work on (`escalated`); none does, all are outside effects, or there is none: one new `cancelled` end doing nothing outside.

A decline passing through to the root's end is a leaf returning that end's event at once (`Withdrawn` → `rejected`). An engine `failed`/`timedOut` at the root is no decline. Each choice: note.

## Asked until given
"Ask for the file", "the author says why": an unusable answer returns an event back to the same state (`["AskSpec", "unusable", "AskSpec"]`) with a note for the next form (code.md, "Reasons between visits"); outputs a re-ask may leave unchanged are optional. A loop in `MAPPING.md`, as is a field only one choice needs.

## A reply from outside the run
The source names where the work returns ("back to the queue once the customer answers"): a wait, an `asks` for that person with an `after` timer, the answer back there. The reply starts the work anew: an end (`needsInfo`). Name it in `MAPPING.md` (note).

## A notice ("remind the user to do X")
`ctx.show("notice", text)` in the handler of a state waiting for a person or a file; never a state of its own. If a later step needs it ("configure the mail server first"): a start parameter, a data decision (`given`, `missing`), a form asking for it with the notice; its decline an end named after the condition (`unconfigured`) or the source's outcome without it. A value feeding one of several options: a decline goes on without that option.

## A router (modes, sub-commands)
A start parameter `mode` when the caller knows it, else a form plus an agent or data decision, routing to one composite per mode.

## A report for a person who decides
The reporting agent runs first; the form's handler shows it: `ctx.form("direction", { display: { kind: "file", path: "verify.md", label: "What the check found" } })`. A report after the decision: a second form confirming it, the answer as `default`.

## A decision from data
A leaf with no handler, one event per branch, exhaustive; its `route` output optional; an absent variable is a branch (rule 6).

## Sent back, retried
A transition back (`["Review", "reject", "Draft"]`) with `facts: { reason }`, across composite exits too, worded as a fact about the input ("design/nope.md does not exist"): the sender gets it too. 
- **Bound it when the source does**: "retry up to two times" is three attempts (note). Count in a variable (`round: 1` on entry, raised by the looping trigger) or `state:visit` (per instance); route `limit` at the bound. Past it, a form's forbidden choice gets an event back to the form (`facts: { reason: "No rounds left" }`) or to the bounded branch; a path pins that visit.
- **An agent review that gives up** ("after two rounds, accept it") runs after every fix: below the bound `fix`, at it the same `accept` as a clean review, last notes kept. No `limit`.
- **A loop with no person** is always bounded: `tries: n + 1`, reset on entry (`tries: 0`), `checkFailed` on the third failure (`failed` is the engine's). `checkFailed` goes to the source's end for that failure (never a cancel), else out to the root (routed `""` in each composite). A child ends on it like any end; for the parent to see `childFailed`, route it to a leaf returning `failed`. Once the source's goal is met, it, an agent's `failed` and a decline go to the success end with a variable naming the missing part, which the root's outcome allows.
- Only a fact a later step reads or the source makes binding fails a check; a soft rule ("under 400 words") stays in the prompt. A source accepting at the bound ("then it goes out as it stands") gets the success event there, remaining notes in a variable passed on.
- A check on a step with an outside effect (posting) fails at once, the end saying what the system holds (`posted: ["#10", "#11"]`); retrying a flaky job is the agent's own work. Elsewhere send back when the reason says what to fix; fail when no try can help.
- A person's revision feedback goes in a variable the form's trigger assigns, an input of the agent beside the previous draft, and is the revise event's reason; a later check's reason replaces the reason, not the feedback.

## Agent work
A leaf with `prompts/<State>.md`, no handler (except one opening forms beside the agent, such as a withdraw form), a trigger checking the outputs. A rule no trigger can judge ("each ticket a vertical slice") needs more than the prompt: a checkable fact per item (`layers: ["ui", "api", "db"]`) or a checklist field on the reviewer's form.

## Outside systems (a tracker, git, email)
An agent acts with CLI tools on a resource given as a parameter (`repo`), or the process writes what would be sent (`comment.md`); say which in `MAPPING.md`. Check before the effect: the agent drafts, the trigger checks, a later step posts. A capability the source branches on ("the system's own field, otherwise a line in the text") is routed both ways (a parameter or a returned fact), the fake switching each case.

## Per item, at the same time (fan-out / fan-in)
A child per item (`examples/processes/TeamPoll`):
1. The leaf declares `"spawns": ["Section"]` and routes `written` and `childFailed`; the child takes the item as `parameters`; a parent's file goes as a parameter holding its text, or through `ctx.shared`.
2. Its handler spawns per item under a fixed key per round (`section-3`, redone `section-3-r2`). A redone child is new, with no reason: pass reason and previous result as parameters.
3. The child's last leaf, a code state, writes its result with `ctx.shared.write("sections/3.md", text, { version })` (read first; overwrite only with the current version); other values in a JSON beside it.
4. The join watches `job:*` (`{ status: "pending" | "done" | "failed", outcome: { status, event } }` per spawn key, surviving rounds) until this round's keys are `done` (code.md, `Write`). `child:*` keys by instance (`examples/processes/Trip`).
5. A later code state's handler reads `ctx.shared.read(...)` and builds the whole.
6. A child ending without its result while siblings succeed: the parent ends on the source's non-success end naming the missing part (`missing: ["standards"]`) unless the source goes on. On `childFailed` running siblings are cancelled at a timing-dependent moment: never pin a cancelled sibling.

**An order between children** ("the base before the add-ons"): the later step waits on `shared:/<folder>/*`, listed with `d.list("shared:/<folder>")`, until each earlier child wrote `shared/done/<item>.json` (`{ status }`, written on every exit, failure included); the handler passes each child what it waits for (`after`). An earlier child that did not finish sends this one to a person's form (go on or stop). Paths: the wait forced (a slower stand-in, a form), and the failed-earlier case.

**A question inside a child** holds the join. Worker hands back, coordinator asks: the child ends `blocked`, the parent asks after the join and spawns the rest later. Worker asks: the form stays in the child; `MAPPING.md` says the join waits.

**Different steps at once**: a child per kind of work (`spawns: ["Legal", "Budget"]`); an optional branch is a child not spawned, the join expecting the spawned keys from a variable.

## Waits and deadlines
- Fixed: `after: { "15m": "expired" }`.
- Shortened by tests: a parameter (`replyWindowMs`, the source's value as default) read by a clock trigger (code.md, `AwaitReply`); paths pass `"params": { "replyWindowMs": 1000 }`.
- A date: an epoch-milliseconds start parameter against now; paths give `"$NOW+<ms>"`.
- "Cancel at any point" of a phase: every leaf staying active a while (a timer, children, an agent at work, another person's form) also opens a form `withdraw<State>` (one optional reason field), returning `withdrawn` to the phase's cancel end; the canceller's own form takes the decline. One path per kind of leaf.

## Out of scope
A sentence existing only for the source's runtime (chunking for a model's limits, a tool's limits, a step the caller does because its helpers cannot): model the work, mark the row `out of scope` with the reason. Who starts helpers is such a split; who asks a person never is.

## A step two composites share
One state at their parent, each composite leaving into it by one event (`["Assess", "apply", "Apply"]`, `["Override", "apply", "Apply"]`). A shared chain is one composite entered from both, a variable (`kind`) set before it, its exits routed by a data decision after it.

## Per item, one after another
A data decision `Pick` reads the list and `position` (set 0 on entry, raised leaving the last step): `next` or `done`. A path pins the first step's visits to the list's length. Outputs survive into the next item's visit (rule 1), so each names its item (`Reviewed: <sha>`), compared by the trigger.

## A step several processes reuse
Its own process folder, spawned with `parameters`.
