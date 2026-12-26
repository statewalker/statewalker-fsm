# Model of "To Tickets"

The process breaks "a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it", gets the user's approval, and publishes them to the configured tracker.

Items marked `(q1)` to `(q5)` rest on the owner's answers, listed in `## Answers`.

## Cast

| Role | What it does | Source |
| --- | --- | --- |
| user | **Starts the run**. Gives the conversation, an optional reference and any label instruction; answers the quiz; is told to run the setup | "If the user passes a reference"; "Quiz the user"; "Iterate until the user approves the breakdown"; "tell the user to run `/setup-matt-pocock-skills`" |
| agent | One agent, whole run: reads the source material, explores the codebase, drafts and redrafts the tickets, publishes to a real tracker | "fetch it and read its full body and comments"; "explore the codebase"; "Break the work into **tracer bullet** tickets"; "Publish the approved tickets" |
| issue tracker (outside service) | Holds the reference issue; receives one issue per ticket, labels, blocking links and sub-issue links | "A real issue tracker (GitHub, Linear, …)" |
| ticket implementer (**out of run**) | Picks up published tickets after the `published` end | "the tickets are agent-grabbable by construction" |

No reviewer is named besides the user, so the agent is not split into explorer, drafter and publisher. The setup skill is not a role in the run: it runs before it.

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| `tracker` (start, optional) | Kind (`local` or a real tracker such as GitHub, Linear), its location, and its operations ("tracker doc's operation") | the setup, given at start: "The issue tracker and triage label vocabulary should have been provided to you" | CheckSetup, ChooseTracker, publishing |
| `labelVocabulary` (start, optional) | The triage labels, among them `ready-for-agent` | same sentence | CheckSetup, PublishToTracker |
| `conversation` (start, optional) | "whatever is already in the conversation context" | user | GatherContext |
| `reference` (start, optional) | "a spec path, an issue number or URL" | user, at start or in AskForSource | GatherContext |
| `labelInstruction` (start, optional) | Another label, or none: "unless instructed otherwise" | user | PublishToTracker |
| `codebase` (start, optional) | Where the code is | user | ExploreCodebase |
| `codebaseNotes` (start, optional; else produced) | Current state of the code, "the project's domain glossary vocabulary", "ADRs in the area you're touching", "opportunities to prefactor" | user at start if already explored, else ExploreCodebase | CheckExplored, DraftTickets |
| gathered context | The plan or spec to break down, with the reference's "full body and comments"; whether the source is an existing issue, and which (`parentIssue`); any prototype snippet that "encodes a decision" | GatherContext | ExploreCodebase, DraftTickets, publishing |
| breakdown (ticket list) | Feature slug and, per ticket: number, slug, **title**, **blocked by**, **what it delivers** / "What to build", **acceptance criteria**; in dependency order | DraftTickets | QuizUser, ChooseTracker, publishing |
| quiz answer | Decision, plus comments on granularity, blocking edges, merges and splits | user in QuizUser | DraftTickets on a send-back |
| published tickets | Per ticket: the file path, or the issue identifier/URL, in publishing order; at a stop, also the ticket refused with the tracker's reason, and those not attempted | PublishLocalFiles or PublishToTracker | the ends, the user |

## Outside

| System or resource | What the process does with it |
| --- | --- |
| Reference (spec file, issue or URL) | Read only: "fetch it and read its full body and comments" |
| Codebase, its glossary and ADRs | Read only: "understand the current state of the code" |
| Local folder `.scratch/<feature-slug>/issues/` | Write "one file per ticket", `<NN>-<slug>.md`, "numbered from `01` in dependency order (blockers first)", "never a single combined file" |
| Real issue tracker | Create "one issue per ticket in dependency order (blockers first)", set blocking edges, link as sub-issue, apply the label. "Do NOT close or modify any parent issue" |
| `/setup-matt-pocock-skills` | Never called by the run; the user is told to run it |

## States

| State | Kind | Role | Source's words | Events and where they lead |
| --- | --- | --- | --- | --- |
| CheckSetup (first) | decision | (engine) | "The issue tracker and triage label vocabulary should have been provided to you. If not, …" Reads `tracker` and `labelVocabulary`; both must be given | `provided` → GatherContext; `notProvided` → TellToRunSetup |
| TellToRunSetup | code (a message to the user, no answer needed) | process → user | "tell the user to run `/setup-matt-pocock-skills`" | `told` → end `setupNeeded` (q5) |
| GatherContext | agent work | agent | "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments" | `gathered` → CheckExplored; `sourceUnusable` (nothing given, or the reference cannot be read) → AskForSource (q1) |
| AskForSource | person's step | user | Not named by the source (the owner's practice); serves "Work from whatever is already in the conversation context" (q1). Shows why the source is unusable; asks for a reference or the text | `sourceGiven` → GatherContext; `declined` → end `cancelled` |
| CheckExplored | decision | (engine) | "Explore the codebase (optional)"; "If you have not already explored the codebase, do so". Reads `codebaseNotes` and `codebase` | `notExplored` (no notes, a codebase given) → ExploreCodebase; `alreadyExplored` (notes given, or no codebase to explore) → DraftTickets |
| ExploreCodebase | agent work | agent | "understand the current state of the code"; "domain glossary vocabulary"; "respect ADRs"; "Look for opportunities to prefactor the code" | `explored` → DraftTickets |
| DraftTickets | agent work; a later visit redrafts from the user's comments | agent | "Break the work into **tracer bullet** tickets"; "Give each ticket its **blocking edges**" | `drafted` → QuizUser |
| QuizUser | person's step | user | "Present the proposed breakdown as a numbered list"; "Iterate until the user approves the breakdown" | `approved` → ChooseTracker; `sentBack` (with comments) → DraftTickets; `declined` → end `cancelled` (q2) |
| ChooseTracker | decision | (engine) | "**How** depends on the tracker `/setup-matt-pocock-skills` configured". Reads the tracker's kind | `localFiles` → PublishLocalFiles; `realTracker` → PublishToTracker |
| PublishLocalFiles | code, per item in order | process | "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `published` → end `published` |
| PublishToTracker | agent work (outside action), per item, **sequential** | agent, with the issue tracker | "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | `published` → end `published`; `ticketRefused` → end `publishIncomplete` (q3) |

### What each working state must carry

**DraftTickets**
- "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer".
- "A completed slice is demoable or verifiable on its own".
- "Each slice is sized to fit in a single fresh context window".
- "Any prefactoring should be done first": prefactoring tickets come before, and block, the tickets they ease.
- Blocking edges are "the other tickets that must complete before it can start"; "A ticket with no blockers can start immediately".
- Wide refactors are "the exception to vertical slicing": "sequence it as **expand–contract**".
  - Expand: "add the new form beside the old so nothing breaks".
  - Migrate: "in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand".
  - Contract: "delete the old form once no caller remains, in a ticket blocked by every migrate batch".
  - "When even the batches can't stay green alone", they "share an integration branch that all block a final integrate-and-verify ticket; green is promised only there".
- Titles and descriptions "use the project's domain glossary vocabulary, and respect ADRs".
- What to build is "from the user's perspective, not a layer-by-layer implementation list".
- "avoid specific file paths or code snippets". Exception: a prototype snippet that "encodes a decision more precisely than prose can", inlined, trimmed "to the decision-rich parts", noting "that it came from a prototype".
- Checkable: at least one ticket; each has a title, a delivery and at least one acceptance criterion; every blocker exists in the list and comes earlier (so there is no cycle).

**QuizUser**
- Shows a numbered list with, per ticket, "**Title**", "**Blocked by**", "**What it delivers**".
- Asks "Does the granularity feel right? (too coarse / too fine)"; "Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?"; "Should any tickets be merged or split further?"

**PublishLocalFiles** (local template)
- `# <NN>: <Ticket title>`; "**What to build:**"; "**Blocked by:**" with "the numbers/titles of the tickets that gate this one, or "None (can start immediately)""; "**Status:** ready-for-agent"; a checkbox per acceptance criterion.

**PublishToTracker** (issue template)
- Sections: "## Parent" ("if the source was an existing issue, otherwise omit this section"), "## What to build", "## Acceptance criteria", "## Blocked by" ("Omit this section when blockers were set as native edges").
- "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues".
- "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)".
- "Apply the `ready-for-agent` triage label unless instructed otherwise".
- "Do NOT close or modify any parent issue".

## Ends

| End | What must hold |
| --- | --- |
| `published` | The user approved the breakdown; every approved ticket is published exactly once, blockers first: one file each (local) or one issue each, with blocking edges, label and, when the source was an issue, the sub-issue link (real tracker). The parent issue is neither closed nor modified. The user gets the list of published tickets. No ticket is implemented by the run (q4) |
| `setupNeeded` | The tracker or the label vocabulary was missing; the user has been told to run `/setup-matt-pocock-skills` and starts again after the setup; checked first, so nothing drafted or published (q5) |
| `cancelled` | The user declined the quiz, at any round (q2), or AskForSource (q1); nothing published |
| `publishIncomplete` | The tracker refused a ticket; publishing stopped there, with no automatic retry; the issues already created stay; the user gets the list of created tickets (with their identifiers), the refused one (with the tracker's reason) and those not attempted (q3) |
| `failed`, `timedOut` (engine) | An agent state (GatherContext, ExploreCodebase, DraftTickets, PublishToTracker) failed or ran out of time. `childFailed` only if the Designer publishes each ticket through a child process |

## Loops

| Loop | Bound |
| --- | --- |
| QuizUser `sentBack` → DraftTickets → QuizUser | No count: "Iterate until the user approves the breakdown". The user ends it, by approving or declining at any round (q2) |
| AskForSource `sourceGiven` → GatherContext → AskForSource while unusable (q1) | No count: the user ends it, by giving a usable source or declining |
| Over the tickets, when publishing | One pass over the approved list, in dependency order; not parallel |

## Waits

The source names no deadline, timer or outside reply. The two person's steps (QuizUser, AskForSource) wait without limit. Any time limit on agent work is an engine setting, not a rule of the source.

## Gaps

No point is left open: the five put to the owner are settled in `## Answers`.

### Settled by reading the source

- **Exploring is "(optional)" and also "If you have not already explored the codebase, do so".** The second, more specific sentence wins: exploring is skipped only when notes are already given. With no codebase there is nothing to explore, so it is skipped too.
- **Either setup item missing.** "The issue tracker and triage label vocabulary should have been provided" names both, so either one missing counts as not provided, also for local files.
- **Every ticket a vertical slice, or not.** "Wide refactors are the exception to vertical slicing": the exception wins for them.
- **"keeping CI green batch to batch" or "green is promised only there".** The latter applies only "When even the batches can't stay green alone".
- **Native links or "Blocked by" text on a real tracker.** The description says "native blocking links on a real tracker"; step 5 is more specific: native "where it has one; otherwise" the text. The section is omitted when edges are native.
- **"make each ticket its sub-issue" and "Do NOT close or modify any parent issue".** The sub-issue link is explicitly asked for, so it is made; the parent's title, body, labels and state stay untouched.
- **Label override.** "unless instructed otherwise" is written for real trackers only. The local template fixes "**Status:** ready-for-agent", so local files always carry it.
- **Acceptance criteria.** Both templates need them, but the quiz list does not show them. They are written in DraftTickets; the quiz must show the three named fields and may show the criteria as well.
- **"numbers/titles" in local "Blocked by".** Either is allowed; reading: write both (`01: Title`).
- **Feature slug.** Not said who picks it; the agent does, in DraftTickets.
- **Conversation context.** A run has no chat of its own, so the conversation is a start parameter.
- **"GitHub, Linear, …" is an open list.** The tracker is a parameter; which real trackers are supported is a narrowing for the Designer to name.

### Out of scope

- Front matter `name` and `disable-model-invocation: true`: only for the source's own runtime (how the skill is listed and invoked).
- "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.": guidance for whoever picks the published tickets up later; implementing them is outside this process (q4).
- ""Make the change easy, then make the easy change."": a maxim, no separate step; it goes with looking for prefactoring.
- Running `/setup-matt-pocock-skills` itself: another skill, run by the user before the process.

## Answers

- **q1** (owner): with nothing to break down, or a reference that cannot be read, ask the user for a readable reference or the text itself, repeating until they give one or decline; declining ends the run `cancelled` with nothing published. Tickets are never invented. Practice, not text. Decides GatherContext `sourceUnusable`, AskForSource and its loop.
- **q2** (owner): the user can stop at any round, which ends the run `cancelled` with nothing published; no limit on rounds. Stopping is practice, not text. Decides QuizUser `declined` and the bound of the quiz loop.
- **q3** (owner, accepting the recommendation as an assumption; the text does not cover it): stop at the refused ticket, keep the issues already created, and end `publishIncomplete`, listing the created (with identifiers), refused (with the tracker's reason) and not attempted tickets; no automatic retry. Decides PublishToTracker `ticketRefused`.
- **q4** (owner): the run ends once the tickets are published; the frontier sentence is guidance for whoever picks them up later. Decides the `published` end; no implementing state.
- **q5** (owner, as an assumption; the text mentions no waiting): end the run after telling the user, who starts it again once the setup is done; checked at the start, before any drafting. Decides CheckSetup as the first state and TellToRunSetup `told` → `setupNeeded`.
