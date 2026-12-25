# Patterns: source wording → chart

Headings name kinds of sentence; a name in brackets is its shape in `example/processes/`.

## A person fills in, approves, chooses (`Talk/Propose`, `Chair`, `Committee`)
A leaf with `asks`: the handler opens the form, the trigger reads `form:<id>` and assigns the answer. A form to judge or act on earlier work shows it (`message` or `display`): scripted answers never notice it missing, so a path's `forms` check pins it. A re-visited state asks again, pre-filled when sent back.
- approve/reject → `approval`; one of N → `choice`, an event per option; one of N plus text → `questions` with a `decision` enum.
- A field only one answer needs (a won't-fix reason) → folded into the choice when few (`wontfix-duplicate`), else a second form.
- Items chosen from a list → a text field of numbers or names, checked against the list, re-asked when one is not on it.
- An answer feeding an earlier step (a file the search missed) → back to that step, in a variable its prompt reads.
- A step optional on what the caller did before → a boolean parameter (default `false`) and a data decision: a run remembers nothing.
- Values named together (a vocabulary) → a parameter per value used, with the source's default; one that may be missing has none ("A notice").
- A setup check ("you should have an account by now") → where the source puts it, after the checks needing nobody; placed nowhere, right before the first step needing it.
- A person acting in an outside system and reporting back → a form recording the result; no agent, no fake.
- A step given to no one ("the item is ordered") → a role named after the act (`purchaser`).
- A later step for whoever answered earlier → address every role that person may hold, the earlier trigger assigning `answeredBy` for the message to name.
- Something unusual to confirm → a data decision, then an approval on that branch only: approve sets `confirmed`, read on the decision's next visit; reject sends the work back with the reason (no work: back to the choice; no choice form: the non-success end); a path each. A direct choice the source trusts and asks to flag takes the flag: the gate guards every route into the unusual step.
- A rule "at any time" → a data decision after every state setting the value it judges (after the last setter of a provisional value), each with a path.

Readings of the source you choose here (who `purchaser` is, what "unusual" means) go in `RESULT.md`.

## Declines (`Talk/Propose`, `Chair`, `Confirm`, `Schedule`)
A decline is an event; one variable, one value for every form's decline (`status`), tells it from a reject that ends alike. It goes:
- for a form the work can do without: on without it, the variable saying so;
- to the source's end that fits (an approver's decline rejects);
- else to the source's non-success end (never one another pattern added), even one naming an act nobody did; a source limiting it in time ("before it starts") gives a later decline a new end;
- with several non-success ends, to the one handing the work on (`escalated`); with none handing it on, all outside effects, or none at all: to one new `cancelled` end doing nothing outside.

A decline passing straight to a root end is a leaf returning that end's event. A root `failed`/`timedOut` is no decline. Each choice in `RESULT.md`.

## Asked until given (`Talk/Propose` `unusable`)
"Ask for the file", "the author says why": repeat until usable or declined, through an event back to the same state with a note; outputs a re-ask leaves unchanged are optional. A loop in `MAPPING.md`, as is a field only one choice needs.

## A reply from outside the run ("back to the queue once the customer answers")
Back to a named state: a wait (an `asks` for them plus a timer). Starting anew: an end (`needsInfo`). The choice in `MAPPING.md` and `RESULT.md`.

## A notice ("remind the user to do X")
`ctx.show("notice", text)` in the handler of a state waiting for a person or file, never a state of its own. When a later step needs what it is about ("configure the mail server first"), the value is a parameter: a data decision (`given`, `missing`), then a form asking for it with the notice; its decline is an end named after the condition (`unconfigured`), or the source's outcome without it, or, when the value feeds one of several options, on without that option.

## A router
Several kinds of work for one request: a parameter `mode` when the caller knows it, else a form plus an agent or data decision, routing to one composite per mode.

## A report for a person who decides (`Talk/Confirm`'s `display`)
The reporting agent runs before the form showing it. A report after the decision: a second form confirming or changing it, the earlier answer as `default`.

## A decision from data (`Talk/Length`)
No handler, an event per branch, exhaustive (M6), output optional; an absent variable is a branch too.

## Sent back, retried (`Chair` → `Propose`; `Blurb` `revise`)
A transition back with `facts: { reason }`, which crosses composite exits and reaches the sender too: word it as a fact about the input ("design/nope.md does not exist"). States in the loop keep outputs required.
- **Bound it when the source does**: "retry up to two times" is three attempts. Count in a variable set on entry and raised by the loop, or `state:visit` (each child its own), and route `limit`. A form keeps its schema: past the limit its trigger sends the forbidden choice back to the form (`reason: "No rounds left"`) or to the bounded branch; a path pins that visit.
- **An agent review the source lets give up** ("after two rounds, accept it") runs after every fix: below the bound `fix`, at it the same `accept` as a clean review, the last notes kept; no `limit`.
- **A loop with no person is always bounded** (`Blurb`: `tries` reset on entry, `checkFailed` on the third failure). `checkFailed` goes to the end the source gives that failure (never one meaning something else, such as a cancel), else to `""` up to the root; in a child it is an ordinary end (for `childFailed`, route it to a leaf returning `failed`). After the goal is met (the parcel delivered), it, `failed` and a decline go to the success end with a variable naming the part not done, which the root's outcome allows.
- Only a fact a later step reads or the source makes binding fails a check; a soft rule ("under 400 words") stays in the prompt. A source accepting at the bound ("then it goes out as it stands") sends the success event there, the remaining notes passed on.
- A check after an outside effect (posting) fails at once (retrying a flaky job is the agent's work), and the end says what the outside system holds (`posted: ["#10"]`). Elsewhere a check sends back when the reason says what to fix, and fails when nothing can.
- A person's revision feedback is a variable the form assigns, an input of the agent with the previous draft, and the revise reason; a later check's reason replaces the reason, not the feedback.

## Agent work (`Talk/Blurb`, `Notes/Summarise`)
A leaf with a prompt, no handler (except one opening forms beside it), tools per rule 3, a trigger checking its outputs. A rule no trigger can judge ("each ticket a vertical slice") is carried by a fact returned per item (`layers: ["ui", "api", "db"]`) or a checklist field on the reviewer's form.

## Outside systems (a tracker, git, email)
An agent acts with CLI tools on a resource given as a parameter, or the process writes what would be sent as an output file (choice in `MAPPING.md`). Draft, check, then post, so a send-back posts nothing twice. A capability the source branches on ("its own field, otherwise a line in the text") is routed both ways (a parameter or a returned fact), the fake switchable per case.

## Per item, at the same time (`Programme` + `Notes`)
One parent leaf spawns a child per item (fixed key per item and round), routes `childFailed` and joins on `job:*` (by spawn key, across rounds; `Trip` joins on `child:*`). The child takes the item as `parameters` (a parent's file as text, or via `ctx.shared`), its last leaf writes the result to `ctx.shared` (other values in a JSON file beside it), a later parent code state reads them. A redone child is a new instance without a reason: pass reason and previous result as parameters.
- A child ending without its result while siblings succeed: the parent ends on the non-success end naming the missing part (`missing: ["standards"]`) unless the source goes on. Running siblings are cancelled at a timing-dependent moment: never pin them.
- An order between children ("the base before the add-ons"): the later step watches `shared:/<folder>/*`, lists it with `d.list("shared:/<folder>")` and waits for the earlier children's status files (`done/<item>.json`, `{ status }`, written on every exit; the handler passes each child what it waits for). An earlier child that did not finish sends it to a person's form (go on or stop). Paths: one forcing the wait, one the failed-earlier case.
- A question inside a child holds the join. When the coordinator asks, the child ends `blocked` with the question and the parent asks after the join, spawning the rest later; when the worker asks, the form stays in the child and `MAPPING.md` says the join waits.

Different steps at once: a child process per kind (`spawns: ["Legal", "Budget"]`); an optional one is a child not spawned, the join expecting only the keys in a variable.

## A wait or a deadline (`Talk/Confirm`)
Fixed: `after: { "15m": "expired" }`. Shortened by tests: a parameter (the source's value as default) read by a clock trigger. A date: a parameter in epoch ms, paths giving `"$NOW+<ms>"`. "Cancel at any point" of a phase: every leaf active a while (a timer, children, an agent, another person's form) opens its own form (`withdraw<State>`, one optional reason) returning `withdrawn` to the phase's cancel end; the canceller's own form takes the decline; a path per kind of leaf.

## Out of scope
A sentence only the source's runtime needs (input split for a model's limits, a step the caller does because its helpers cannot): model the work, mark the row `out of scope` with the reason. Who starts helpers is such a split; who asks a person never is.

## Shared and repeated steps
- A step two composites share: one state at their parent, entered from each by one event. A shared chain ("checked the same way"): one composite entered from both, a variable (`kind`) set before it routing its exits after.
- Per item one after another ("in order"): a data decision `Pick` on the list and `position` (`next`, `done`; 0 on entry, raised leaving the last step); a path pins the first step's visits to the list's length. Outputs survive into the next item (rule 1): each names its item (`Reviewed: <sha>`), compared by the trigger.
- A step several processes reuse: its own process, spawned with `parameters`.
