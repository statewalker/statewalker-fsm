# Analysis: To Tickets

Source: an agent skill, `to-tickets`. Goal: "Break a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it", approved by the user and "published to the configured tracker".

## Cast

| role | what it does | source's words | place |
|---|---|---|---|
| `user` | starts the run with a plan, spec, conversation or reference; is told when setup is missing or publishing stopped part-way; gives another source when the first is unusable; answers the quiz; approves the breakdown | "If the user passes a reference … as an argument"; "Ask the user"; "Iterate until the user approves the breakdown" | starts the run |
| `ticket agent` | gathers the context, explores the codebase, drafts the tickets, publishes them | "fetch it and read its full body and comments"; "explore the codebase"; "Break the work into **tracer bullet** tickets"; "Publish the approved tickets" | in the run; one role, as the source names no separate actors |
| `tracker` | holds the source issue, if any, and receives the published tickets | "the configured tracker"; "**Local files**"; "**A real issue tracker (GitHub, Linear, …)**" | outside system |

Out of run: whoever later implements the tickets (an agent: "the tickets are agent-grabbable by construction"). The end `published` hands them the tickets; the run does not wait for them.

## Data

| value | content | written by | read by |
|---|---|---|---|
| `tracker` (start parameter, may be absent) | which tracker is configured: local files, or a real tracker and where it is. "The issue tracker … should have been provided to you" | user / setup | CheckSetup, ChooseTracker, both publish states |
| `labels` (start parameter, may be absent) | the "triage label vocabulary", mapping `ready-for-agent` to the tracker's label | user / setup | CheckSetup, PublishIssues |
| `context` (start parameter, may be absent) | "whatever is already in the conversation context": the plan, spec or conversation as text | user | GatherContext |
| `reference` (start parameter, may be absent; replaced by AskSource) | "a spec path, an issue number or URL" | user | GatherContext, publish (is the source an existing issue?) |
| `codebase` (start parameter) | the repository's location | user | ExploreCodebase |
| `explored` (start parameter, optional) | the caller's existing notes on the code, for "If you have not already explored the codebase" | user | CheckExplored, DraftTickets |
| `labelInstruction` (start parameter, optional) | another label or none, for "unless instructed otherwise" | user | PublishIssues |
| gathered context (file) | the work to break up, with the reference's "full body and comments"; plus the parent issue's identifier when "the source was an existing issue" | GatherContext | ExploreCodebase, DraftTickets, PublishIssues |
| codebase notes (file) | "the current state of the code"; the "domain glossary vocabulary"; the ADRs "in the area you're touching"; "opportunities to prefactor" | ExploreCodebase, or the caller through `explored` | DraftTickets |
| ticket breakdown (file) | numbered list; per ticket **Title** ("short descriptive name"), **Blocked by** ("which other tickets (if any) must complete first"), **What it delivers** ("the end-to-end behaviour this ticket makes work"), and acceptance criteria (required by both templates) | DraftTickets | QuizUser, both publish states |
| quiz answer | approve or ask for changes; the feedback on "granularity" (too coarse / too fine), "blocking edges", "merged or split further" | user in QuizUser | DraftTickets on a later visit |
| publication record (file) | per ticket: its number, the file path or issue identifier made, its blockers' real identifiers and how the edge was set (native or text); written after each ticket, so a stop part-way leaves it true | PublishLocal / PublishIssues | the publish state's check, TellUnpublished, the user |

### Rules the breakdown must hold (DraftTickets)

- "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer".
- "A completed slice is demoable or verifiable on its own".
- "Each slice is sized to fit in a single fresh context window".
- "Any prefactoring should be done first": prefactor tickets come first and block what relies on them.
- "Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately." Every edge names a ticket of the breakdown, with no cycle ("dependency order (blockers first)" needs one).
- Titles and descriptions "use the project's domain glossary vocabulary, and respect ADRs in the area you're touching".
- "**Wide refactors are the exception to vertical slicing**" ("one mechanical change … whose **blast radius** fans across the whole codebase"): "Don't force it into a tracer bullet; sequence it as **expand–contract**":
  - expand: "add the new form beside the old so nothing breaks";
  - migrate: "in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, keeping CI green batch to batch";
  - contract: "delete the old form once no caller remains, in a ticket blocked by every migrate batch";
  - "When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there."

### Rules a published ticket must hold (both publish states)

- "avoid specific file paths or code snippets: they go stale fast. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts".
- Behaviour is described "from the user's perspective, not a layer-by-layer implementation list".
- Local template: heading "# <NN>: <Ticket title>"; "**What to build:**"; "**Blocked by:** the numbers/titles of the tickets that gate this one, or "None (can start immediately)""; "**Status:** ready-for-agent"; acceptance criteria as "- [ ]" items.
- Issue template: "## Parent" ("if the source was an existing issue, otherwise omit this section"); "## What to build"; "## Acceptance criteria" as "- [ ]" items; "## Blocked by" ("A reference to each blocking ticket, or "None (can start immediately)". Omit this section when blockers were set as native edges").

## Outside

| resource | what the process does with it | source's words |
|---|---|---|
| the reference (spec file, issue or URL) | reads it, body and comments | "fetch it and read its full body and comments" |
| the codebase, its glossary and ADRs | reads only; no code is changed | "understand the current state of the code" |
| local files | writes one file per ticket | "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first)"; files already there are never overwritten (owner, q4) |
| a real issue tracker (GitHub, Linear, …) | creates one issue per ticket, sets the edges, the label and the sub-issue link | "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" |
| the parent issue | read, and linked to from its sub-issues; its state and content are never touched | "Do NOT close or modify any parent issue" |
| `/setup-matt-pocock-skills` | named to the user, never run by the process | "tell the user to run `/setup-matt-pocock-skills`" |

## States

| state | kind | role | source's words | events → target |
|---|---|---|---|---|
| CheckSetup (initial) | decision on `tracker` and `labels` | (decision) | "The issue tracker and triage label vocabulary should have been provided to you. If not, …" | `setupPresent` (both given) → GatherContext; `setupAbsent` (either missing) → TellSetup |
| TellSetup | code: a message to the user | ticket agent → user | "tell the user to run `/setup-matt-pocock-skills`" | `told` → end `setupMissing` |
| GatherContext | agent work | ticket agent | "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments." | `gathered` → CheckExplored; `sourceUnusable` (the reference cannot be read, or neither context nor reference holds work to break up) → AskSource; engine `failed` / `timedOut` → end `failed` / `timedOut` |
| AskSource | person's step (owner, q1) | user | serves "If the user passes a reference … fetch it"; tells what went wrong and asks for another reference or the text itself | `sourceGiven` (another reference or pasted text) → GatherContext; `declined` → end `cancelled` |
| CheckExplored | decision on `explored` | (decision) | "Explore the codebase (optional)"; "If you have not already explored the codebase, do so" | `alreadyExplored` → DraftTickets; `notExplored` → ExploreCodebase |
| ExploreCodebase | agent work | ticket agent | "understand the current state of the code"; "domain glossary vocabulary"; "respect ADRs"; "Look for opportunities to prefactor the code" | `explored` → DraftTickets; engine `failed` / `timedOut` → end `failed` / `timedOut` |
| DraftTickets | agent work; a later visit revises the breakdown on the user's feedback | ticket agent | "Break the work into **tracer bullet** tickets"; "Give each ticket its **blocking edges**"; the wide-refactor rules | `drafted` → QuizUser; engine `failed` / `timedOut` → end `failed` / `timedOut` |
| QuizUser | person's step (approval) | user | "Present the proposed breakdown as a numbered list"; the three questions; "Iterate until the user approves the breakdown" | `approved` → ChooseTracker; `changesRequested` (with feedback text) → DraftTickets; `declined` → end `cancelled` |
| ChooseTracker | decision on `tracker` | (decision) | "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `localFiles` → PublishLocal; `issueTracker` → PublishIssues |
| PublishLocal | agent work | ticket agent | "write one file per ticket"; "one ticket per file, never a single combined file" | `ticketsPublished` → end `published`; `publishingStopped` (a ticket could not be published; the rest are left) → TellUnpublished; engine `failed` / `timedOut` → TellUnpublished |
| PublishIssues | agent work, one issue after another, blockers first | ticket agent | "publish one issue per ticket in dependency order"; "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues"; "make each ticket its sub-issue"; "Apply the `ready-for-agent` triage label unless instructed otherwise" | `ticketsPublished` → end `published`; `publishingStopped` (a ticket could not be published; the rest are left) → TellUnpublished; engine `failed` / `timedOut` → TellUnpublished |
| TellUnpublished | code: a message to the user | ticket agent → user | (owner, q3) "tell the user which were published (with their identifiers) and which were not" | `told` → end `failed` |

Notes for the design:

- `ticketsPublished` holds only when the publication record has one entry per approved ticket, each with its file or issue identifier, and every blocker precedes the tickets it blocks.
- GatherContext never passes on a source that could not be read: "Never draft tickets from a source that could not be read" (owner, q1).
- PublishLocal never overwrites: when `.scratch/<feature-slug>/issues/` already holds files, it takes a new feature slug (for example with a `-2` suffix) and numbers from `01` there (owner, q4).
- A publish state that stops deletes nothing and is not retried automatically (owner, q3). TellUnpublished compares the publication record with the approved breakdown; with no record, no ticket is confirmed as published, and the message says so.
- Publishing is one ordered pass, not parallel work per ticket: a ticket's edges need the identifiers of blockers published before it.
- QuizUser shows title, blocked by and what it delivers for every ticket, and asks the three questions: "Does the granularity feel right? (too coarse / too fine)"; "Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?"; "Should any tickets be merged or split further?". Asking for changes requires feedback text.

## Ends

| end | what holds |
|---|---|
| `published` | The user approved the breakdown; every approved ticket is published in the configured tracker, one file or one issue each, in dependency order with its blocking edges; on a real tracker each has the `ready-for-agent` label (unless instructed otherwise) and is a sub-issue when the source was an issue; no parent issue was closed or modified. |
| `setupMissing` | The tracker or the label vocabulary was not provided; the user was told "to run `/setup-matt-pocock-skills`"; nothing was read or published. |
| `cancelled` | The user declined the quiz or the request for a usable source; nothing was published. The source names no such end; it exists because every form can be declined. |
| `failed` (engine) | An agent state failed; or publishing stopped part-way, by its own report, a failure or a timeout: the tickets already published are kept, nothing was deleted or retried, and the user was told which were published (with their identifiers) and which were not (owner, q3). |
| `timedOut` (engine) | GatherContext, ExploreCodebase or DraftTickets ran out of its time; nothing was published. (A publish state's timeout goes through TellUnpublished to `failed`.) |

`childFailed` is not needed: no stage requires a child process.

## Loops

| loop | bound |
|---|---|
| QuizUser → DraftTickets → QuizUser: "Iterate until the user approves the breakdown" | no count; the user ends it with `approved` or `declined` |
| GatherContext → AskSource → GatherContext: another source asked for until usable (owner, q1: "until there is usable material") | no count; the user ends it with a usable source or `declined` |

## Waits

None: the source names no deadline, timer or outside reply. The run waits for the user in QuizUser and AskSource with no time limit. Any agent time limit is the engine's.

## Gaps

Settled here, not asked:

1. **"Do NOT close or modify any parent issue" against "make each ticket its sub-issue".** The link shows on the parent. The sub-issue sentence is the more specific: the link is made; the parent's title, body, labels, comments and state stay untouched.
2. **Every slice vertical against wide refactors.** The source settles it: "Wide refactors are the exception to vertical slicing". The expand–contract rules win for such work only.
3. **"Blocked by" on a real tracker.** The template's section stands beside the native relationship. The source settles it: "Omit this section when blockers were set as native edges"; otherwise the section lists the blocking issues.
4. **"optional" against "do so" (exploring).** The more specific sentence wins: exploring is skipped only when already done (`explored` given), and is otherwise carried out.
5. **Only one of tracker and label vocabulary given.** "The issue tracker and triage label vocabulary should have been provided … If not" covers both: either missing leads to `setupMissing`. This holds for local files too, as the sentence makes no exception.
6. **After being told to run the setup.** The source names no return. The run ends, and the user starts a new one after the setup.
7. **The user declines the quiz.** The source knows only approval. Declining ends the run `cancelled` with nothing published.
8. **Acceptance criteria are not in the quiz list** but both templates require them. They are drafted with the breakdown, so publishing adds nothing the draft did not hold; the quiz need show only the three named fields.
9. **`<feature-slug>` and `<slug>`** are undefined. The feature slug is a short kebab-case name of the work, the ticket slug one of its title; the publishing agent makes both.
10. **"If the source was an existing issue"** applies when `reference` is an issue on the configured tracker; GatherContext records its identifier. A spec file or other URL has no parent. For local files the template has no parent section, so none is written.
11. **"unless instructed otherwise" (label)** is the optional `labelInstruction`. The sentence stands under the real tracker; a local file always carries "**Status:** ready-for-agent", as its template fixes it.

Out of scope:

- "disable-model-invocation: true" and the frontmatter `name`: settings of the source's own runtime. The frontmatter `description` restates the goal.
- "Make the change easy, then make the easy change.": a maxim explaining the prefactoring; it adds no stage, and belongs in the exploring and drafting prompts.
- The implementing of expand, migrate and contract tickets, and "keeping CI green": content of the tickets, not steps of this run.
- "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.": the order in which the published tickets are picked up afterwards; nothing in the process describes implementing one (owner, q2).

## Answers

- `q1` (owner): when the source is unusable, tell the user what went wrong and ask for another reference or the text itself, until there is usable material; a decline stops the run with nothing published; never draft from a source that could not be read. The owner calls this practice, not text. Decides GatherContext `sourceUnusable` → AskSource, its loop, and `declined` → `cancelled`.
- `q2` (owner): no, the process ends once the approved tickets are published; "Work the frontier" is the order they are picked up in afterwards. Decides the end `published`, and that no implementing stage exists.
- `q3` (owner, an assumption, as the text is silent): stop, report the run as failed, keep the tickets already published, tell the user which were published (with their identifiers) and which were not; delete nothing, no automatic retry. Decides `publishingStopped`, TellUnpublished and the end `failed`.
- `q4` (owner, an assumption, as the text is silent): never overwrite existing ticket files; use a new feature slug (for example with a `-2` suffix) and number from `01` there. Decides PublishLocal's rule.
