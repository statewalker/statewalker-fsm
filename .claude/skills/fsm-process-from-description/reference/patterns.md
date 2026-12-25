# Patterns: source wording → chart

## A person fills something in, approves, chooses
A leaf with an `asks` entry: its handler opens the form (`ctx.form(id)`), its trigger reads `form:<id>` and assigns the answer. A form asking a person to review, approve or act on earlier work shows that work (in its `message`, or the files in `display`): a scripted answer never notices it missing, so one path's `forms` check pins it. Forms are per visit, so a re-visited state asks again; a request sent back to be edited reopens it pre-filled (`default: ctx.variables.proposal`).
- approve / reject → `approval`, events `approve`, `reject`; one of N → `choice`, one event per option; one of N plus text (send back with a question) → `questions` with a `decision` enum (chart.md).
- A field only one answer needs (a reason for won't-fix) → folded into the choice (`wontfix-duplicate`, `wontfix-out-of-scope`) when the reasons are few, else a second form that answer leads to.
- Items chosen from a list ("change the named sections") → a text field of comma-separated numbers or names, split and checked against the list by the trigger, re-asked when one is not on it.
- An answer that feeds an earlier step (a file the search did not find) → the form's event goes back to that step, the answer in a variable its prompt reads as one more place to look.
- A step optional on what the caller did before ("skip it if you already did it") → a boolean start parameter (`alreadyDone`, default `false`) and a data decision on it: a run remembers nothing from earlier runs.
- Values the source names together (a label vocabulary) → one parameter per value a step uses, each with the source's default; a value the source says may be missing gets no default and follows the notice pattern below.
- A setup check before the process ("you should have an account by now") → where the source puts it, after the checks that fail without asking anyone, so nobody works on what it would block; only a check the source places nowhere goes right before the first step that needs the value.
- A person who acts in an outside system and reports back (merges by hand) → a form for that role recording the result (`orderNumber`); no agent, no fake.
- A step the source gives to no one ("the item is ordered") → a role named after the act (`purchaser`), listed in `RESULT.md`.
- A later step for the person who answered earlier ("the reviewer who claimed it") → addressees are roles only: address every role that person may hold, the earlier trigger assigning who answered (the form's `answeredBy`) for the message to name (`"Ana (who acknowledged): …"`); list it in `RESULT.md`.
- Something unusual to confirm → a data decision (its reading of "unusual" in `RESULT.md`), then an approval form on that branch only: approve sets a `confirmed` variable the decision reads on its next visit, reject sends the work back with the reason (with no work to send back, it returns to the person's choice; with no choice form either, the choice having come with the start, it goes to the non-success end). One path approves, one rejects. A person's direct choice the source both trusts and asks to flag ("apply it directly", "flag unusual moves") takes the flag: the gate guards every route into the unusual step.

### Rules "at any time"
A rule the source applies to every move ("flag an unusual state change at any time") is a data decision after every state that sets the value it judges (a provisional value set again before the effect is judged after the last setter), each with a path through it; one place covering only some routes is a gap.

### Declines
Every form can be declined; the declined form is an event. When a reject and a decline end alike, each trigger assigns a variable telling them apart (`reviewAnswer: "declined"`), one value for every form's decline. A decline goes:
- of a form asking for something the work can do without ("where is the spec?"), on without it, with a variable saying so;
- to the source's end that fits (an approver who declines rejects; a responder who declines did not act);
- else to the source's end that is not a success (never an end another pattern added), with a variable saying so (`status: "withdrawn"`), even when that end names an act nobody did ("someone rejects it" takes a person who could not go on); when the source limits it in time ("withdrawn before the contract starts"), a later decline gets one new end;
- with several non-success ends, to the one that hands the work on (`escalated`); with none of them handing it on, every one of them an outside effect (a label written, an issue closed), or no non-success end at all, to one new `cancelled` end that does nothing outside.

A decline that only passes through to the root's end is a leaf whose trigger returns that end's event at once (`Withdrawn` → `rejected`, `status: "withdrawn"`). An engine `failed`/`timedOut` at the root is no decline: it may end the run on an event the source does not name. Record each choice in `RESULT.md`.

## Asked until given (a loop the source does not call one)
"Ask for the file", "the author says why": a person's step repeats until the answer is usable or the person declines. For an unusable answer the trigger returns an event back to the same state (`["AskSpec", "unusable", "AskSpec"]`) with a note for the next form (code.md, "Reasons between visits"); the state's outputs a re-ask may leave unchanged are `"required": false`, since a visit whose required outputs did not change fails. It is a loop in `MAPPING.md`, as is a field only one choice needs, checked by the trigger.

## A reply from someone outside the run ("goes back to the queue once the customer answers")
When the source names the state the work returns to, it is a wait: an `asks` for that person with an `after` timer for no reply, the answer going back to that state. When the reply starts the work anew, it is an end the run stops at (`needsInfo`). Name the choice in `MAPPING.md` and `RESULT.md`.

## A notice that does not stop the work ("remind the user to do X")
A handler line `ctx.show("notice", text)`, shown while the visit lasts, on a state that waits for a person (or an output file), never an end or a wait of its own. When a later step needs what the notice is about ("configure the mail server first"), the value is a start parameter: a data decision on it (`given`, `missing`), then a form asking for it with the notice in its message. Its decline is an end named after the source's condition (`unconfigured`), or the source's outcome without it ("without a mailbox, leave the reminder out"). When the value feeds only one of several options (one of four places to look), a decline goes on without that option: an end belongs to a value every later step needs.

## One request, several kinds of work (a router)
A source that starts by interpreting a request (modes, sub-commands): a start parameter `mode` when the caller knows it, else a person's form plus an agent (or data) decision classifying it; that trigger, or a data decision after it, routes to one composite per mode.

## A report for a person who decides ("report what you found to the maintainer")
The agent writing the report runs before the person's form, whose handler shows it: `ctx.form("direction", { display: { kind: "file", path: "verify.md", label: "What the check found" } })`. A report after the person decided goes to a second form confirming or changing the choice, the earlier answer as `default`.

## A decision made from data (length > 30 minutes, severity, intent)
A leaf with no handler whose trigger returns one event per branch, the branches exhaustive (M6). Its output (`route`) is `"required": false`: the same data gives the same route on a later visit. An absent variable (a parameter not given) is a branch like any other (rule 6).

## Sent back, retried (a loop)
A transition back (`["Review", "reject", "Draft"]`); the rejecting trigger returns `facts: { reason }` for the next visit (code.md, "Reasons between visits"), even across a composite's exit (`Selection/Chair` back to `Propose`). The reason also reaches its sender: word it as a fact about the input ("design/nope.md does not exist"). States inside the loop keep their outputs required (rule 1).
- **Bound the loop when the source does.** "Retry up to two times" counts repeats: three attempts in all (record the reading in `RESULT.md`). Count rounds in a variable the entering trigger sets (`round: 1`) and the looping trigger raises (`round: n + 1`), or read `state:visit` (this instance's visits: each child counts its own), for a person's loop as an agent's, and, except in the agent review below, route `limit` when reached. A form keeps its schema on every visit, so past the limit its trigger answers the forbidden choice with an event back to the same form (`facts: { reason: "No rounds left" }`) or routes it to the bounded branch; a path pins that extra visit.
- **An agent review the source lets give up** ("after two rounds, accept it") runs after every fix, the last included: below the bound its trigger returns `fix`, at it the same `accept` as a clean review, the last notes kept in a variable. No `limit` event; a path pins the visit counts.
- **A loop with no person in it** (a check on an agent's output sending the work back) is always bounded; only a loop a person drives may stay unbounded. It counts attempts in a variable (`tries: n + 1`) the entering step resets (`tries: 0`), so a person's earlier round uses none, and sends `checkFailed` on the third failed check (its own name: `failed` is the engine's agent failure). `checkFailed` goes to the end the source gives for that failure (never an end meaning something else, such as a requester's cancel), else out to the root, which ends on it (route it to `""` in each composite on the way). A child ends on it, read by its parent as any end; to make the parent see `childFailed`, route it to a leaf whose trigger returns `failed`. Once the source's goal is met (the parcel delivered), it, an agent's `failed` and a decline go to the success end with a variable naming the part not done; the root's outcome says that end may lack it.
- Only a fact a later step reads or the source makes binding may fail a check; a soft rule with no consequence ("under 400 words") stays in the prompt, or is accepted at the bound with the last version. When the source itself accepts at the bound ("after two rounds it goes out as it stands"), the bound sends the success event, never `checkFailed`, and the remaining notes go to a variable a later step passes on.
- A check on a step with an outside effect (posting) fails at once (a retry inside the step, re-running a flaky job, is the agent's own work), and the end says what the outside system already holds (`posted: ["#10", "#11"]`), never "nothing was done" after a partial effect. Elsewhere a check sends back when the reason says what to fix, and fails at once when another try cannot help (an input is missing).
- A person's feedback driving a revision ("move the summary to the top") is kept in a variable the form's trigger assigns, declared with the previous draft as inputs of the agent state, and is the revise event's reason too, so no older check reason reaches the next draft; a later check's send-back replaces the reason, not the feedback.

## Agent work (write, analyse, classify, summarise)
A leaf with `prompts/<State>.md`, no handler (except one that only opens forms beside the agent, such as a withdraw form), and `agent.tools` per rule 3 (`Read` for file inputs, `Write` for file outputs, `Bash` for commands such as git on a resource given as a parameter); its trigger checks the outputs. A rule of the source no trigger can judge ("each ticket a vertical slice") is carried by more than the prompt: the agent returns a checkable fact per item (`layers: ["ui", "api", "db"]`), or the rule is a checklist field on the form of the person who reviews the work.

## Outside systems (an issue tracker, git, email)
Code cannot call them. Either an agent state does it with its CLI tools on a resource named by a parameter (`repo`), or the process writes what would be sent as an output file (`comment.md`) for a person or a later system; record the choice in `MAPPING.md`. Check before the effect: the agent drafts, the trigger checks the draft, a later step posts it, so a send-back leaves no second post. A capability the source branches on ("use the system's own field, otherwise a line in the text") is routed both ways (a start parameter, or a fact the agent returns), and the fake has a switch for each case: a branch the fake cannot reach still gets its route.

## The same steps once per item, at the same time (fan-out / fan-in)
A child process per item, spawned by one parent leaf (`examples/processes/TeamPoll` is the same shape with forms instead of agents):

1. Chart: the parent leaf declares `"spawns": ["Section"]` and routes `written` and `childFailed`; the child declares the item as `parameters` (`{ slot, topic }`); a parent's file the child needs goes as a parameter holding its text, or through `ctx.shared`.
2. Handler: one `ctx.spawn(key, { process, parameters })` per item, under a fixed key per item and round (`section-3`, redone as `section-3-r2`). A redone child is a new instance with no send-back reason: pass the reason and previous result as parameters (`changes`, `previous`).
3. Child: its last leaf is a code state copying its result to the shared data, `ctx.shared.write("sections/3.md", text, { version })` (read first: an existing file is overwritten only with its current version); other values the parent needs (a count) go in a JSON file beside it (`sections/3.json`).
4. Join: the parent's trigger watches `job:*`, each job keyed by its spawn key, `{ status: "pending" | "done" | "failed", outcome: { status, event } }`, and waits until this round's keys are all `done` (code.md, `Write`). `examples/processes/Trip` joins on `child:*`, by instance; `job:*` keys survive rounds.
5. A later code state (a handler, not a trigger) reads `ctx.shared.read("sections/3.md")` and builds the whole.
6. A child that ends without its result (`failed`, `checkFailed`) while its siblings succeed: the parent ends on the source's non-success end naming the missing part (a variable `missing: ["standards"]`), unless the source says to go on without it. When the parent leaves on `childFailed`, the engine cancels the siblings still running, at a moment that depends on timing: a path pins the failing child and the parent's route, never the cancelled sibling's.

An order between children ("the base is installed before the add-ons") is a wait inside the child: the step that must come later watches `shared:/<folder>/*` and reads the listing with `d.list("shared:/<folder>")` until the children before it wrote their file there (`shared/done/<item>.json`, holding `{ status }`); each child writes its file on every exit, failure included, and the spawning handler passes each child the items it waits for (`after`). The waiting step reads each status: an earlier child that did not finish its part sends this one to a person's form (go on or stop), never on as if it had. A path forces the wait (the earlier child's stand-in slower, or stopped at a form) and one the failed-earlier case.

A person's question inside a child holds the join until answered. When the source's worker hands back and the coordinator asks, the child ends `blocked` (the question in its result) and the parent asks after the join, spawning the rest in a later round; when the worker asks, the form stays in the child and `MAPPING.md` says the join waits.

## Different steps at the same time
Fan-out with one child process per kind of work (`spawns: ["Legal", "Budget"]`, keys `legal`, `budget`). An optional branch is a child not spawned: the join expects only the keys spawned, held in a variable.

## A wait or a deadline
- A fixed wait: `after: { "15m": "expired" }` on the waiting state.
- A wait the tests must shorten: a parameter (`replyWindowMs`, the source's value as its `default` in process.json, which the engine fills in) read by a clock trigger (code.md, `AwaitReply`); test paths pass `"params": { "replyWindowMs": 1000 }`.
- A deadline the source gives as a date: a start parameter in epoch milliseconds compared with now by a clock trigger; test paths give it as `"$NOW+<ms>"` (check.sh puts in the time the path starts).
- "Cancel at any point" of a phase: every leaf of the phase that stays active a while (a timer, spawned children, an agent at work, another person's form) also opens a small form (`withdraw<State>`, an id of its own so a path names which, one optional reason field), whose answer makes its trigger return `withdrawn`, routed to the phase's cancel end; the canceller's own form there takes the decline. One path per kind of leaf withdrawn: a timer, children, an agent at work, another person's form. Paths: one withdrawal during a timer wait, one while children run (a path answers forms, never actions).

## Out of scope
A sentence the source has only because of its own runtime: input cut into chunks to fit a model's limits, a tool's limits, a step the caller does because its helpers cannot. Model the work, not the split: mark the row `out of scope` with its reason. Only who starts helpers is such a split; who asks a person is never out of scope (a worker that hands a question back to the coordinator: the child ends `blocked`, as fan-out says).

## A step two composites share
One state at their parent, each composite leaving into it through one event (`["Assess", "apply", "Apply"]`, `["Override", "apply", "Apply"]`). A shared chain ("check it the same way as the others") is one composite entered from both places, a variable (`kind: "issue" | "release"`) set before it, its exits routed by that variable through a data decision after it.

## The same steps once per item, one after another ("work the issues in order")
A data decision `Pick` reads the list and a `position` variable: `next` into the steps, `done` past the end. The trigger leaving the last step raises `position`; the trigger entering the loop sets it to 0. A path pins the visits of the first step to the list's length. A step's outputs survive into the next item's visit (SKILL.md, rule 1), so each output names the item it is about (`Reviewed: <sha>`, `result.item`) and the trigger compares it with the current item.

## A step reused by several processes
Its own process folder, spawned where needed, with `parameters`.
