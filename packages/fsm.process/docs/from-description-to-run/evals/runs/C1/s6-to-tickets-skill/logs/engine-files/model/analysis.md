# Analysis: to-tickets

Goal: "Break a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it", published to the configured tracker once the user approves the breakdown.

## Cast

| role | what it does | note |
|---|---|---|
| user | Gives the plan, spec, conversation or reference ("If the user passes a reference … as an argument"); is told to run the setup ("tell the user to run `/setup-matt-pocock-skills`"); is told what was and was not published when publishing stops partway (Answers q3); answers the quiz ("Iterate until the user approves the breakdown") | starts the run |
| ticket writer (agent) | Gathers context, explores the codebase, drafts and redrafts the slices, publishes the tickets. The source's "you" throughout; it names no separate actors, so the role is not split. The name is ours (assumed) | |
| issue tracker (outside system) | Holds the source issue when there is one, receives the published issues ("A real issue tracker (GitHub, Linear, …)") | acts only when called; the run waits for nothing from it |
| implementing agents | Pick the tickets up later ("the tickets are agent-grabbable by construction") | out of run; `published` hands the tickets to them |

## Data

| value | content, in the source's words | written by | read by |
|---|---|---|---|
| `conversation` (start parameter, optional) | "whatever is already in the conversation context": the plan, spec or discussion as text | user | GatherContext |
| `reference` (start parameter, optional) | "a spec path, an issue number or URL" | user | GatherContext, PublishIssues |
| `tracker` (start parameter, optional) | The configured tracker: local files, or a real tracker (which one, where), with its "tracker doc" of operations. "should have been provided to you" | user (from the setup) | CheckSetup, ChooseTracker, PublishIssues |
| `triageLabels` (start parameter, optional) | "triage label vocabulary", which maps `ready-for-agent` to the tracker's label | user (from the setup) | CheckSetup, PublishIssues |
| `repository` (start parameter) | "the codebase"; its "domain glossary vocabulary" and "ADRs"; also where `.scratch/` lies | user | ExploreCodebase, DraftSlices, WriteLocalTickets |
| `codebaseNotes` (start parameter, optional) | What an earlier exploration found: "If you have not already explored the codebase" | user | CheckExplored, DraftSlices |
| `labelInstruction` (start parameter, optional) | "unless instructed otherwise": another label, or none | user | PublishIssues |
| context (file) | The source gathered: conversation, plus the reference's "full body and comments"; whether "the source was an existing issue" and, if so, the parent's identifier | GatherContext | ExploreCodebase, DraftSlices, PublishIssues |
| codebase notes (file) | "the current state of the code", glossary terms, ADRs "in the area you're touching", "opportunities to prefactor" | ExploreCodebase (or given at start) | DraftSlices |
| breakdown (file) | Feature slug; an ordered list of tickets, each with number, "Title", "Blocked by", "What it delivers", acceptance criteria, and whether it is a prefactoring, slice, expand, migrate, contract or integrate-and-verify ticket | DraftSlices | QuizUser, WriteLocalTickets, PublishIssues |
| feedback | The user's answers on granularity, blocking edges, and merges or splits; required when changes are asked | QuizUser | DraftSlices (redraft) |
| local ticket files | "one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | WriteLocalTickets | implementing agents (out of run) |
| publication record (file) | Per ticket: its number in the breakdown, its file or "real identifiers" on the tracker, how its edges were set (native or text); or that it is not published yet. Lists every approved ticket, updated after each one | WriteLocalTickets / PublishIssues | TellIncomplete; ends `published` and `failed`; a repeated publishing visit, so it does not publish a ticket twice |

### Required contents

Every breakdown (DraftSlices):
- "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer".
- "A completed slice is demoable or verifiable on its own".
- "Each slice is sized to fit in a single fresh context window".
- "Any prefactoring should be done first": prefactoring tickets come first, following "Make the change easy, then make the easy change."
- Each ticket has its "blocking edges: the other tickets that must complete before it can start"; "A ticket with no blockers can start immediately".
- Titles and descriptions "use the project's domain glossary vocabulary, and respect ADRs".
- "Wide refactors are the exception to vertical slicing": "sequence it as expand–contract". Expand: "add the new form beside the old". Migrate: "in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, keeping CI green batch to batch". Contract: "delete the old form once no caller remains, in a ticket blocked by every migrate batch".
- "When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there."

Local ticket file ("local-ticket-template"): heading "# <NN>: <Ticket title>"; "What to build" ("from the user's perspective, not a layer-by-layer implementation list"); "Blocked by" (numbers/titles, or "None (can start immediately)"); "Status: ready-for-agent"; acceptance criteria as checkboxes.

Tracker issue ("issue-template"): "## Parent" ("if the source was an existing issue, otherwise omit this section"); "## What to build"; "## Acceptance criteria" as checkboxes; "## Blocked by" ("A reference to each blocking ticket, or "None (can start immediately)". Omit this section when blockers were set as native edges").

Both forms: "avoid specific file paths or code snippets: they go stale fast". Exception: a prototype's snippet that "encodes a decision more precisely than prose can (state machine, reducer, schema, type shape)": "inline it and note briefly that it came from a prototype. Trim to the decision-rich parts".

## Outside

| resource | what the process does with it |
|---|---|
| Codebase (repository) | Read only, "to understand the current state of the code", with its domain glossary and ADRs. No code is changed |
| The reference: a spec file, an issue, or a URL | "fetch it and read its full body and comments". Never changed |
| Local files, `.scratch/<feature-slug>/issues/` | When the tracker is local: one file per ticket is written, "never a single combined file" |
| Real issue tracker (GitHub, Linear, …) | One issue created per ticket, "in dependency order (blockers first)"; blocking edges set natively "where it has one; otherwise" as text; sub-issue link when the source was an issue; `ready-for-agent` label. "Do NOT close or modify any parent issue" |

## States

| state | kind | role | the source's words | events → where |
|---|---|---|---|---|
| CheckSetup | decision (code) on `tracker` and `triageLabels` | (decision) | "The issue tracker and triage label vocabulary should have been provided to you. If not, …" | `configured` (both given) → GatherContext; `notConfigured` (either missing) → TellSetup |
| TellSetup | person's step (a notice) | user | "tell the user to run `/setup-matt-pocock-skills`" | `told` → end `setupNeeded`; declining or closing the notice → the same end |
| GatherContext | agent work | ticket writer | "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments." | `gathered` → CheckExplored; `sourceUnavailable` (neither conversation nor reference given, or the reference cannot be read) → end `sourceUnavailable`, the reason recorded (Answers q2). An unreadable reference takes this route even when a conversation is given; with no reference, the conversation is enough |
| CheckExplored | decision (code) on `codebaseNotes` | (decision) | "Explore the codebase (optional)"; "If you have not already explored the codebase, do so" | `alreadyExplored` (notes given) → DraftSlices; `notExplored` → ExploreCodebase |
| ExploreCodebase | agent work | ticket writer | "understand the current state of the code"; "Look for opportunities to prefactor the code to make the implementation easier" | `explored` → DraftSlices |
| DraftSlices | agent work; revisited with the feedback | ticket writer | "Break the work into **tracer bullet** tickets"; "Give each ticket its **blocking edges**" | `drafted` → QuizUser |
| QuizUser | person's step (approval form) | user | "Present the proposed breakdown as a numbered list" with Title, Blocked by, What it delivers; ask "Does the granularity feel right? (too coarse / too fine)", "Are the blocking edges correct …?", "Should any tickets be merged or split further?" | `approved` → ChooseTracker; `changesAsked` (feedback required) → DraftSlices; `declined`, at any round → end `cancelled` (Answers q1) |
| ChooseTracker | decision (code) on the kind of `tracker` | (decision) | "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `localFiles` → WriteLocalTickets; `realTracker` → PublishIssues |
| WriteLocalTickets | agent work, one file per ticket | ticket writer | "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first)" | `published` (every approved ticket is out) → end `published`; `publishingStopped` (some ticket could not be published) → TellIncomplete |
| PublishIssues | agent work, tickets one after another (not parallel) | ticket writer | "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | `published` (every approved ticket is out) → end `published`; `publishingStopped` (some ticket could not be published) → TellIncomplete |
| TellIncomplete | person's step (a notice) | user | none in the source; the owner's answer: "the user is told which were published and which were not" (Answers q3) | `told` → end `failed`; declining or closing the notice → the same end |

GatherContext, ExploreCodebase and DraftSlices also route `failed` and `timedOut` to the engine ends below. WriteLocalTickets and PublishIssues route both to TellIncomplete, so the user is told there too. The person's steps and decisions route neither.

## Ends

| end | what must hold |
|---|---|
| `published` | The user approved this breakdown. Every approved ticket, and no other, is published exactly once: one file or one issue each, blockers first, with its blocking edges, required contents and `ready-for-agent` status (local) or label (tracker, unless instructed otherwise). On a tracker, when the source was an issue, each ticket is its sub-issue and the parent is neither closed nor modified. The publication record names each ticket's file or identifier |
| `setupNeeded` | The tracker or label vocabulary was not provided; the user was told to run `/setup-matt-pocock-skills`; nothing drafted or published |
| `sourceUnavailable` | There was nothing to break down, or the reference could not be read; the reason is recorded; nothing drafted or published. The user can rerun with a corrected reference, or with none to work from the conversation alone (Answers q2) |
| `cancelled` | The user declined the breakdown at the quiz; nothing published; the last breakdown is kept for reference (Answers q1) |
| `failed` | Either GatherContext, ExploreCodebase or DraftSlices failed (engine; nothing published), or publishing stopped partway, for whatever reason (`publishingStopped`, or a publishing state's `failed` or `timedOut`): tickets already published stay, none is closed or deleted, the publication record lists published and unpublished ones, and the user was told both (Answers q3) |
| `timedOut` (engine) | GatherContext, ExploreCodebase or DraftSlices ran out of time; nothing published |

No `childFailed`: the model has no child processes.

## Loops

| loop | bound |
|---|---|
| QuizUser `changesAsked` → DraftSlices → QuizUser | "Iterate until the user approves the breakdown": no limit on rounds; the user ends it, by approving or by declining at any round (Answers q1). Each redraft reads the previous breakdown and the latest feedback, and each quiz shows the new breakdown |

## Waits

None. The source gives no deadline, timer or outside reply. QuizUser waits for the user without limit. Agent time limits are the engine's, not the source's.

## Gaps

Nothing is open: G1 to G4 were asked as q1 to q4 and are settled in `## Answers`.

Settled from the source:

- **G5: sub-issue against untouched parent.** "make each ticket its sub-issue" and "Do NOT close or modify any parent issue" meet when the source was an issue. The more specific wins: the sub-issue link is made; the parent's title, body, labels and state are not changed and it is not closed.
- **G6: "Blocked by" on a tracker.** The template has the section, and says to "Omit this section when blockers were set as native edges". So: native edges and no section, or no native relationship and the section. Never both.
- **G7: label override.** "unless instructed otherwise" belongs to the real tracker only; the local template fixes "**Status:** ready-for-agent". The instruction is a start parameter, `labelInstruction`.
- **G8: "optional" exploration.** The heading says "(optional)", the text "If you have not already explored the codebase, do so". The text is more specific: exploration is skipped only when notes from an earlier one are given.
- **G9: vertical slices against wide refactors.** "Wide refactors are the exception to vertical slicing": expand–contract tickets need not be vertical. Batches that cannot stay green alone all block the integrate-and-verify ticket. The source leaves contract's place in that variant implicit; "keep the sequence" means contract is still blocked by every migrate batch.
- **G10: setup partly provided.** "The issue tracker and triage label vocabulary should have been provided … If not": either one missing counts as not provided, for local files too, since the sentence makes no exception.
- **G11: usable edges (implied).** "in dependency order (blockers first)" is possible only when every blocker is a ticket of the breakdown and no ticket blocks itself through others. DraftSlices' result is checked for this before the quiz; a draft breaking it is not `drafted`.
- **G12: the quiz shows less than is published.** It shows title, blockers and what the ticket delivers; acceptance criteria are drafted but not among the items the source lists. Keep to the three.

Out of scope:

- "disable-model-invocation: true" and the front matter's `name`: they exist only for the source's own runtime.
- Running `/setup-matt-pocock-skills` itself: another skill, which the user runs after `setupNeeded`; a new run then starts.
- "A ticket with no blockers can start immediately" as an act: starting tickets follows the end; within the run it only gives the "None (can start immediately)" text.
- "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.": guidance on the order for whoever implements the tickets, outside this run (Answers q4).

## Answers

- **q1** (owner): dropping the breakdown, at any round, ends the run `cancelled`; nothing is published and the last breakdown is kept for reference; rounds have no limit. Decides QuizUser `declined`, the quiz loop and end `cancelled`. The owner notes that publishing needing approval is the source's text, while letting the user drop it is common practice.
- **q2** (owner, accepting the recommendation; an assumption, the source is silent): an unreadable reference, even beside a conversation, or neither given, ends the run `sourceUnavailable`, naming the reason, with nothing drafted or published. With no reference, the conversation is enough. Decides GatherContext `sourceUnavailable` and that end.
- **q3** (owner, accepting the recommendation and adding the notice; an assumption, the source is silent): publishing that stops partway ends the run `failed`; published tickets stay, none is closed or deleted, and the user is told which were published and which were not. "In dependency order (blockers first)" makes this safe: a published ticket never depends on a missing one. Decides `publishingStopped`, TellIncomplete, the publication record and end `failed`.
- **q4** (owner): the run ends once the tickets are published; "Work the frontier" is for whoever implements them, outside this run. Decides end `published` and that no state implements tickets.
