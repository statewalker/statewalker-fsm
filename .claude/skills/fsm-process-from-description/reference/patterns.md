# Patterns: source wording → chart

Each pattern is the chart shape plus the code it needs; code.md has the code's form.

## A person fills something in, approves, chooses
A leaf with an `asks` entry; its handler opens the form (`ctx.form(id)`); its trigger reads `form:<id>` and assigns the answer. Forms are per visit, so a re-visited state asks again.
- approve / reject → `approval`, events `approve`, `reject`;
- one of N → `choice`, one event per option;
- one of N plus text (send back with a question) → `questions` with a `decision` enum (chart.md);
- cancel → the declined form is an event; when a reject and a decline end alike, each trigger assigns a variable telling them apart (`reviewAnswer: "declined"`). Every form can be declined. When the source names its ends, a decline goes to the one that fits (an approver who declines rejects; a responder who declines is the one who did not act); a decline that fits no end the source names (a requester withdrawing) goes to the source's end that is not a success (never an end another pattern added for another condition), with a variable saying so (`status: "withdrawn"`); a source with no such end (every end it names is a success) gets one new `cancelled` end; with several, the one that hands the work on (`escalated`), else one new `cancelled` end. A decline that only passes through to the root's end is a leaf whose trigger returns the end's event at once (`Withdrawn` → `rejected`, with `status: "withdrawn"`). An engine's `failed`/`timedOut` at the root is not a decline: it may end the run on an event the source does not name. Record each choice in `RESULT.md`.
- a field only one answer needs (a reason when closing as won't-fix) → fold it into the choice (`wontfix-duplicate`, `wontfix-out-of-scope`) when the reasons are few, else a second form that answer leads to; a step to confirm before going on when something looks unusual → a data decision with the reading of "unusual" recorded in `RESULT.md`, then an approval form only on that branch, whose approve sets a `confirmed` variable the decision reads on its next visit and whose reject sends the work back with the reason; one path approves, one rejects.
- a person who acts in an outside system and reports back (orders the item, merges by hand) → a form addressed to that role that records the result (`orderNumber`); no agent, no fake.

- A request sent back to be edited reopens the form pre-filled with the previous answer (`ctx.form("abstract", { default: ctx.variables.proposal })`).
- A step the source gives to no one ("the item is ordered"): a role named after the act (`purchaser`), listed in `RESULT.md`.
- A form for the person who acted earlier ("the engineer who acknowledged"): addressees are roles only, so address every role that person may hold and name them in the message (`"Ana (who acknowledged): …"`); list it in `RESULT.md`.

## A reply from someone outside the run ("goes back to the queue once the customer answers")
Either an `asks` for that person with an `after` timer for no reply, or an end the run stops at (`needsInfo`), the reply starting the next run. Name the choice in `MAPPING.md` and `RESULT.md`.

## A notice that does not stop the work ("remind the user to do X")
A handler line `ctx.show("notice", text)`: shown while the visit lasts, so put it on a state that waits for a person (or write the notice as an output file); never an end or a wait of its own. When a later step needs what the notice is about ("the mail server should be configured; otherwise ask the user to set it up first"), it is not a notice: the value is a start parameter, and when it is missing a form asks for it with the notice in its message; its decline is an end named after the source's own condition (`unconfigured`), or the outcome the source gives for going without it ("without a mailbox, leave the reminder out"). When the value feeds only one of several options (one of four places to look something up), a decline goes on without that option: an end belongs to a value every later step needs. Draw it as a data decision on the parameter (`given`, `missing`) before the form.

## Asked until given (a loop the source does not call one)
"Ask for the spec", "the engineer says why": a person's step repeats until the answer is usable or the person declines. The trigger returns an event back to the same state for an unusable answer (`["AskSpec", "unusable", "AskSpec"]`, with `assign: { note: "Name the spec file" }`, cleared on its other events, shown in the next form's message: code.md, last bullet) and the declined form as the way out. Count it as a loop in `MAPPING.md` (it is one: a form field only one choice needs, checked by the trigger, is asked until given), and test it with one path that gives the same unusable answer twice, then a usable one: it covers both the bad answer and the repeat.

## One request, several kinds of work (a router)
A source that starts by interpreting a request ("read the request and act", modes, sub-commands): a start parameter `mode` when the caller knows it, else a person's form plus an agent (or data) decision that classifies it; then the classifying trigger, or a data decision after it, routes to one composite state per mode.

## A report for a person who decides ("report what you found to the maintainer")
The agent that writes the report runs before the person's form, and the form's handler shows it: `ctx.form("direction", { display: { kind: "file", path: "verify.md", label: "What the check found" } })`. A report that comes after the person decided goes to a second form that confirms or changes the choice, the earlier answer as its `default`.

## A decision made from data (length > 30 minutes, severity, intent)
A leaf with no handler whose trigger reads the variables and returns one event per branch, the branches exhaustive (M6). Its output (`route`) is `"required": false`: the same data gives the same route again on a later visit. A variable being absent (a parameter not given) is a branch like any other: the trigger is evaluated as the state is entered (rule 6).

## Sent back, retried (a loop)
A transition back: `["Review", "reject", "Draft"]`. The rejecting trigger returns `facts: { reason }`; the engine gives it to the next visit (`ctx.previousReason`, and an agent's prompt under "How the previous visit ended").
- A state inside the loop keeps its outputs required (rule 1: a later visit only needs them present); a form is per visit, and an agent's trigger runs once the agent has finished this visit's work (rule 6).
- The reason reaches the next visit of every state visited before the step (a state entered for the first time gets none), and survives an event that leaves a composite (`Selection/Chair` sending back to `Propose`). It also reaches the next visit of the state that sent it, an agent's prompt included: word it as a fact about the input ("design/nope.md does not exist"), not as the agent's fault.
- Who reads the reason: an agent's prompt shows it under "## How the previous visit ended"; a form shows `ctx.previousReason` only when a send-back returns to it (code.md, last bullet).
- Bound the loop when the source does (a bound on repeats, "retry up to two times", counts the repeats: three attempts in all; record the reading in `RESULT.md`): count rounds in a variable the trigger entering the loop sets (`round: 1`) and the looping trigger raises (`round: n + 1`), or read `state:visit`, which counts the visits of this instance only (each spawned child counts its own), a person's loop as an agent's, and route `limit` when it is reached (except an agent's review that the source lets give up, "after two fix rounds, accept it as is": the review runs after every fix, the last revision included; its trigger returns `fix` below the bound and, at it, the same `accept` as a clean review, the last notes kept in a variable: no `limit` event; a path pins the visit counts); a form keeps its schema on every visit, so past the limit the trigger answers the forbidden choice with an event back to the same form (`facts: { reason: "No rounds left" }`) or routes it to the bounded branch, and a path pins that extra visit.
- A loop with no person in it (a check on an agent's output sending the work back: "every comment must start with the disclaimer") is always bounded: it counts its own attempts in a variable (`tries: n + 1`) that the step entering the loop resets (`tries: 0`), so a person's earlier round does not use them up, and sends `checkFailed` (its own name: `failed` is the engine's agent failure, and a later state tells the two apart) on the third failed check, routed to the end the source gives for that failure, else to the root's `failed` (not to an end the source gives another meaning, such as a requester's cancel); after the source's goal is met (the parcel delivered), it goes to the success end with a variable saying what is missing. Only a fact a later step reads or the source makes binding may fail a check; a soft rule with no consequence in the source ("under 400 words") stays in the prompt, or is accepted at the bound with the last version. A check on a step with an outside effect (posting) fails at once, never sends back; elsewhere a check sends back when the reason tells the agent what to fix, and fails at once when another try cannot help (an input is missing). Test the loop with a path whose check fails once and one that reaches the bound, even when it ends like another path. Only a loop a person drives may stay unbounded.
- Test a loop a person drives, an asked-until-given one included, with a path that gives exactly the same answer twice.
- A person's feedback that drives a revision ("split ticket 3") is kept in a variable the form's trigger assigns and declared, with the previous draft, as an input of the agent state, and the revise event carries it as its reason too, so no older check reason reaches the next draft: a later send-back from a check replaces the reason, not the feedback. Test it with a path that revises and then fails the check once.

## Agent work (write, analyse, classify, summarise)
A leaf with `prompts/<State>.md`, no handler, and `agent.tools` listing `read_data` plus every CLI tool the work needs: `Write` for file outputs, `Read` for file inputs, `Bash` for commands (git) on a resource given as a parameter. Its trigger checks the outputs. Route `failed` where the source says what happens when the work cannot be done.

## Outside systems (an issue tracker, git, email)
The process cannot call them from code. Either an agent state does it with its CLI tools on a resource named by a parameter (`repo`), or the process writes what would be sent as an output file (`comment.md`) for a person or a later system. Record the choice in `MAPPING.md`. Check before the effect: the agent drafts (`comment.md`), the trigger checks the draft, and a later step posts it, so a send-back never leaves a second post behind.

## The same steps once per item, at the same time (fan-out / fan-in)
A child process per item, spawned by one parent leaf:

1. Chart: the parent leaf declares `"spawns": ["Section"]`, events `written` and `childFailed` routing; the child's `process.json` declares the item as `parameters` (`{ slot, topic }`); a parent's file the child needs goes as a parameter holding its text, or through `ctx.shared`.
2. Handler: one `ctx.spawn(key, { process, parameters })` per item, under a fixed key per item and round: `section-3`, then `section-3-r2` when it is redone. A redone child is a new instance and gets no send-back reason: pass the reason and the previous result as parameters (`changes`, `previous`).
3. Child: its last leaf is a code state that copies its result to the run's shared data, `ctx.shared.write("sections/3.md", text, { version })` (read first: an existing file is overwritten only with its current version); values the parent needs beside the text (a count, the worst finding) go in a JSON file next to it (`sections/3.json`).
4. Join: the parent's trigger watches `job:*`; each job is keyed by its spawn key, `{ status: "pending" | "done" | "failed", outcome: { status, event } }`; the join waits until this round's keys are all `done` (code.md, `Write`). A failed child sends `childFailed` to the parent leaf before the join sees it: route `childFailed` in the chart. (`examples/processes/Trip` joins on `child:*`, by instance; `job:*` is keyed by your spawn keys, which survive rounds.)
5. A later code state (a handler, not a trigger) reads `ctx.shared.read("sections/3.md")` and builds the whole.

`examples/processes/TeamPoll` is the same shape with forms instead of agents.

A person's question inside a child holds the parent's join until it is answered. Follow the source: when the source has the item's worker hand back and the coordinator ask, the child ends with an event naming the question (`blocked`, the question in its result) and the parent asks after the join, spawning the rest in a later round; when the worker asks, the form stays in the child and `MAPPING.md` says the join waits for it.

## Different steps at the same time
The same as fan-out, one child process per kind of work (`spawns: ["Legal", "Budget"]`, keys `legal`, `budget`). An optional branch is a child not spawned (the join expects only the keys spawned, held in a variable).

## A wait or a deadline
- A fixed wait: `after: { "15m": "expired" }` on the waiting state; the event goes through its transitions like any other.
- A wait the tests must shorten: a parameter (`replyWindowMs`) read by a clock trigger with the source's value as fallback in code (code.md, `AwaitReply`); test paths pass `"params": { "replyWindowMs": 1000 }`.
- A leaf `timeout` sends `timedOut` when its work runs too long.

## Out of scope
A sentence the source has only because of its own runtime: batches to fit a context window, a step done by the caller "because workers cannot start helpers". Model the work, not the split: mark the row `out of scope` with its reason.

## A step two composites share
One state at their parent, each composite leaving into it through one event (`["Assess", "apply", "Apply"]`, `["Override", "apply", "Apply"]`): a key never repeats at another depth. A shared chain of steps (review, judge, fix: "check it the same way as the others") is one composite entered from both places, a variable (`kind: "issue" | "release"`) set before it, and its leaving events routed by that variable through a data decision after it.

## The same steps once per item, one after another ("work the issues in order")
A data decision `Pick` reads the list and a `position` variable: `next` into the steps, `done` past the end. The trigger leaving the last step raises `position`; the trigger entering the loop sets it to 0. A path pins the visits of the first step to the list's length.

## A step reused by several processes
Its own process folder, spawned where needed, with `parameters`.
