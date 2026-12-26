# Evaluation: s5-report-generation, run B3v (alternative B, the hybrid)

The evaluator worked from a fresh context. Every check was rerun on copies with a frozen copy of the skill's scripts (`/tmp/claude-0/s/447329204693/scratchpad/eval/B3v/s5-report-generation/scripts`). The copies were `…/a` and `…/b`, and `FSM_CLI` pointed at the worktree's `cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` gave `valid: SectionWriting, TechnicalReport` (also with `--strict`). `cli build processes --home <tmp>` built both: `SectionWriting ea952c8a…`, `TechnicalReport 9dcc759f…`. `check.sh --static b` gave `static: ok, 0 warning(s) (2 processes, 15/15 states reached, 8 ends witnessed; 11 table leaves, 3006 cases; 32 reads checked)`. |
| C2 | 3 | `check.sh a` and `check.sh b` each printed 16 × `PASS`, exit 0 (`routes: ok`, `cases: ok`). Every expected path has a passing file. Happy path: `gen-approved-1`. Outline sent back once: `gen-approved-3` and `outline-and-change` (`ApproveOutline:sentBack`, `forms.outline#2` holds the comment). Section needing two fix rounds, with the scripted reviewer rejecting first: `notes-in-appendix` (`root.1/ReviewSection:fix` ×2 then `acceptedAsIs`, visits `WriteSection 3`, `ReviewSection 3`, the note in the appendix). Final change to one section: `outline-and-change` (`children SectionWriting: 3` for 2 sections, `root.3/section.md` holds the change) and `gen-approved-2`. Cancel at the outline: `gen-abandoned-3`. Cancel at final approval: `gen-abandoned-1` and `unusable-answers` (`status withdrawnAtApproval`). Engine ends also pass: `section-unwritten` and `verdict-unusable` (`checkFailed`), `writer-lost` (`childFailed`). Gap: no path takes `ProposeOutline`/`WriteFrame` `checkFailed`/`failed` (check.sh: `unproved … 4 of 24 pair(s)`). RESULT.md says they share the `rounds` rule that two paths do exercise. |
| C3 | 3 | MAPPING.md maps every sentence of the source, and the chart follows MAPPING.md. Brief is a form with ≤ `maxQuestions` = 8 questions. Outline is an agent state plus an approval loop that carries the comments. Sections is a per-section spawn, with Write ↔ Review inside each child bounded to `maxFixRounds` = 2 and then `acceptedAsIs` with notes. Assemble is a code join, an agent intro/conclusion and a code compose with the appendix. Final approval offers approve, change named sections (only those are re-spawned) and cancel. Nothing is invented: a declined brief goes to `abandoned` (the rubric allows this), and the re-ask loops are form validation. |
| C4 | 3 | People: `Brief`, `ApproveOutline`, `FinalApproval` are `asks`. Decisions are table rules with no code. Per-section work is `spawn` `forEach: vars.sections` with key `"section-" + item.id + "-v" + string(state.visit)` and a `skipIf` for unnamed sections (TechnicalReport/process.fsm.json:625-638), so a re-spawn gets new keys (`section-2-v2` in `outline-and-change` jobs). Results reach the parent through `Publish` writes with `shared: true` and `exports.shared` (`sections/*.md`, `notes/*.md`). Agents: each has a prompt and a stand-in; `Write` where a file is the output (`WriteSection`, `WriteFrame`); `ReviewSection` has only `Read`/`read_data`; `ProposeOutline` returns variables. Hierarchy: `Outlining` (cell `outlineComments`, outputs `title`, `sections`) and `Assembling` (outputs `report.md`, written by `Compose`) are real phases, each with a description, an outcome and outputs. `Sections` (a spawn leaf) and `Publish` declare no outputs; the child's `exports` carry them, as chart.md asks. The agent context comes from ancestors (quoted below). |
| C5 | 3 | Descriptions are imperatives ("Ask the requester for the report's brief.", "Agree the report's outline…"). Outcomes are checkable ("title and sections hold the outline the requester approved, one section per question"). Each event names one fact ("The reviewer listed what to fix."). Composite outcomes are produced by their children: `Outlining` by ProposeOutline + ApproveOutline, `Assembling` by Compose. The root outcome "answering every question of the brief" is the softest, but `proposed`'s rule enforces one section per question. |
| C6 | 3 | There is no trigger or handler code; the only TS is the copied stand-in player and `scripted/index.ts`. Rules read declared inputs (static: 32 reads checked). The no-person loops are bounded: `rounds {max 3, onExhausted checkFailed}` on all four agent states, and fix rounds by `fixRounds < constants.maxFixRounds` (SectionWriting/process.fsm.json:291). The counter is an event `set` (`int(vars.fixRounds)+1`), the form tables.md:30 prescribes, and it is fresh per child. Spawn keys are fixed per visit. Optional outputs are guarded with `has()`, after the review's send-back. |
| C7 | 3 | Copies a and b ran every path with identical results: the same `PASS` lines, the same `route:`/`visits:`/`children:`/`rootN:` lines for all 16 paths (0 lines of diff), and the same set and content (md5) of every `.md` in every run home. The raw `.txt` logs differ only in run ids and in which intermediate progress snapshots were polled. |
| C8 | 3 | LOG.md: "validate by hand 1"; 14 check runs; no dead end; turn 1 21:55:06–22:03:00, turn 2 22:04:58–22:06:29. metrics.json: `designTurns 2`, 1 send-back from Verify (`reworkCalls 2`), `wallSec 864`, `costUsd 4.07`, 0 question rounds. Even counting the send-back as one more attempt, this stays within ≤ 3. |
| C9 | pass | `check.sh a claude real-report` gave `PASS real-report (approved)`. Route: `ProposeOutline → ApproveOutline -sentBack-> ProposeOutline → … → FinalApproval -changesAsked-> Sections → … → FinalApproval -approved->`, `children: {"SectionWriting":3}`. The agents used `claude-sonnet-5-6`, tier `normal`, effort `medium`. What the agents wrote matches the outcomes. The revised outline has the bullet asked for ("Losing the encryption key…", report.md `### Losing the encryption key`). Section 1 v2 has the requested `### Monthly test restore checklist` (10 numbered steps). Only section 1 was re-spawned (`section-1-v2`). Intro and conclusion carry no headings, and report.md has title/Introduction/sections/Conclusion. The reviewer accepted every section first time, so the real run never took the fix loop. |

**Total: 24 / 24.**

### Expectations

| Expectation | Met | Where |
| --- | --- | --- |
| Brief form (subject, audience, questions ≤ 8) | yes | `Brief` asks `brief`; `briefed` counts non-blank lines `<= constants.maxQuestions`; `unusable-answers` shows nine questions being re-asked |
| Outline agent + approval loop, reason passed back | yes | `ApproveOutline -sentBack-> ProposeOutline`, `outlineComments` an input of ProposeOutline; C9's second outline follows the comment |
| Fan-out, one child per section, in parallel; Draft↔Review bounded to 2 fix rounds, then accepted with notes; results returned, notes kept | yes | `Sections` spawn; job files for root.1 and root.2 interleave in the real run; `acceptedAsIs`; `notes/<id>.md` in shared data |
| Assemble: code join in order + agent intro/conclusion, appendix of notes | yes | `JoinSections` (code), `WriteFrame` (agent), `Compose` (code, appendix only when notes remain) |
| Final approval: approve / change named sections (only those re-spawned, new keys) / cancel | yes | `skipIf`, key `-v<visit>`; `outline-and-change` `children 3` |
| Ends approved, abandoned (outline or final) | yes | plus `abandoned` at the brief and the engine ends |
| Paths: happy, outline once, two fix rounds, final change to one section, cancel | yes | listed under C2 |

### Agent states: tier and effort

| State | Tier | Effort | Source | Fit |
| --- | --- | --- | --- | --- |
| `TechnicalReport/Outlining/ProposeOutline` | normal | medium | root | fits: structuring an outline against rules |
| `TechnicalReport/Assembling/WriteFrame` | normal | medium | root | fits: writing |
| `SectionWriting/WriteSection` | normal | medium | SectionWriting root | fits: writing |
| `SectionWriting/ReviewSection` | normal | medium | SectionWriting root | fits: judging against points and audience |

No state has a vendor `agent.model`; the real run resolved every state to `claude-sonnet-5-6 normal medium`.

### "Where this state sits" (`a/.home/outline-and-change/runs/…/instances/root.3/jobs/agent.WriteSection.1.json`)

> - Part of the process TechnicalReport — Write a technical report on a subject a requester gives: agree an outline, write every section at once with a writer and a reviewer each, assemble the report and have the requester approve it. Expected outcome: When the requester approved it, report.md is the approved report, answering every question of the brief; when the requester cancelled, status says at which form.
> - Started by its state TechnicalReport › Sections — Have every section of the outline written at the same time, each by its own writer and checked by a reviewer; after the final approval, only the sections the requester asked to change. Expected outcome: Every section of the outline has its accepted text in the run's shared data, sections/<id>.md, with the reviewer's remaining notes beside it in notes/<id>.md.
>   - variable `sections` = [{"id":"1","heading":"Cost",…},{"id":"2","heading":"Customers",…}] — The outline's sections, in order: { id, heading, question, points }.
>   - variable `changes` = [{"id":"2","change":"Name the target reply time."}] — The changes the requester asked for at the final approval: …
> - Process SectionWriting — Write one section of the report: a writer drafts it and a reviewer checks it against its bullet points and the audience, until it is accepted. Expected outcome: …

The writer sees the whole outline and its place in the report from its ancestors, with no hand-written context.

### Path checks

- check.sh printed no `AMBIGUOUS` line: every path's checks fail on every other path with the same end.
- The `gen-*` paths' `vars` checks (`questions: ["x"]`, `sections: [{id "1", heading "x"…}]`) are the same in every generated path. On their own they tell nothing; the `route` and `visits` checks are what make each distinct.
- `real-report`'s `"shared/sections/1.md": ""` and `"shared/sections/2.md": ""` only check that the files exist. The path does not check that the requested change landed: it checks no word of the checklist in section 1. Its only content check is `"encryption"` in report.md.
- `paths-needed` still prints `NEEDED TechnicalReport: var changes (FinalApproval → Sections)`, but `outline-and-change` does pin its effect (children 3, `root.3/section.md` holding the change).

## Expert answers

There were none. The design session asked no question (`questionRounds 0`, no `logs/shell/r<n>-form.md`), so no answer needs honouring. Every open point is decided in RESULT.md's "Decisions where the source is open", and the chart follows each decision (for example, three reviews, the outline order being the assistant's, and the appendix only when notes remain).

## Findings

1. **skill, high.** The worked example in `reference/tables.md` (`Draft`: `proposal.md` and `amount` left required while its `drafted` rule checks them) leads to agent outputs that fail the call instead of being sent back (`revise`) when an agent forgets them. This was the only defect the hybrid's reviewer found, and it cost a full send-back. FRICTION (LOG.md:35): "tables.md does not say that an output its rule checks should be optional so that `rounds` can send it back; Proposal, its example, has them required. Nor does it say that an agent state whose only outputs are optional files needs an output variable too, or it fails instead of being sent back." **Fix:**
   - In `reference/tables.md`, mark the example's checked outputs `"required": false`, guard them with `has()`/`"proposal.md" in files` in the rule, and add a rule line: "an output its own rule checks is `required: false`; a state whose outputs are only files also returns `event`".
   - Make `scripts/dataflow.mjs` (or `static.mjs`) warn on a required agent output that a `rounds` rule reads.
2. **skill, medium.** `check.sh --static` exits (scripts/check.sh, the `--static` branch near line 66) before the line that creates an empty `scripted/standins.gen.json` (line 97). A new library whose `lib/standins.ts` imports that file therefore fails P6 on its first static check. FRICTION (LOG.md:23): "`check.sh --static` does not create it as the full run does, and fails on P6. I wrote an empty `{}` by hand." **Fix:** move the `{}` creation (lines 95-97) above the `--mapping`/`--static`/layer branches in `scripts/check.sh`.
3. **skill, medium.** `reference/testing.md` documents `cases.json` only for forms (`expect` is "the event, `"wait"` or `"reask"`"). It gives no agent-leaf case. FRICTION (LOG.md:25): "an agent's outputs go under `vars` and … a sent-back agent is `revise`, not `wait`. Found from the check's output." (It took 10 wrongly shaped cases, LOG.md 22:00:22.) **Fix:** add an agent-leaf example to testing.md: `{ "Draft": [{ "name": "…", "vars": {…outputs…}, "files": {…}, "expect": "revise" }] }`, and list `revise` among the `expect` values.
4. **skill, low.** `reference/tables.md` does not say that numbers in `constants` are doubles. FRICTION (LOG.md:27): "numbers in `constants` are doubles, so list arithmetic with them needs `int()`". **Fix:** one sentence in tables.md under Expressions, with the `int(n)` idiom.
5. **engine, low.** CEL has no `range(n)` or indexed map, so the session had to add constant arrays (`sectionNumbers` [1..8] to number sections, `outsideCode` [0,2,…,38] to skip code fences, which only covers the first 20 stretches; RESULT.md "Departures"). **Fix:** add a `range(n)` (or `enumerate`) function to the table expression library, and list it in tables.md.
6. **skill, low.** `--paths` cannot invent a structured free-text answer (`2: <change>`), so the `changesAsked` loop was generated only once a hand path existed. FRICTION (LOG.md:31): "the matching entries in `cases.json` are not used as samples for it." **Fix:** have the generator in `scripts/static.mjs` take form values from `processes/cases.json` as samples, as testing.md line 14 already does for `_params`.
7. **skill, low.** In the trial path, an empty-string file check (`"shared/sections/1.md": ""`) is only an existence check and pins nothing. The trial also did not check that the requested change landed. **Fix:** in `reference/testing.md`, say that `""` checks only existence and that a real path should check a word the requested change forces (here "checklist"). Have `scripts/trace.mjs ambiguous` report an empty-string check as `VACUOUS`.
8. **scenario.** No finding. "After two rounds of fixes" could mean two or three reviews; the session chose three reviews (draft, review, fix, review, fix, review) and documented it, which matches the expectation "bounded to two fix rounds".

## Hybrid (B): changes that would have raised the score or cut the cost

The score is already 24/24. These changes would have removed the one send-back, or made the trial worth more:

1. **Code check.** Make the Check stage (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` and the skill's `scripts/dataflow.mjs`) refuse a required agent output that its own `rounds` rule checks. That is the Verify rubric's C6 rule, which today only the LLM reviewer applies. It would have caught the round-1 finding with no Verify call and no Design resume, saving about 3.5 minutes and $0.93 (Design resume $0.62 plus the second Verify $0.31).
2. **Design prompt, step 5b** (`alternatives/B-hybrid/processes/Hybrid/prompts/Design.md` line 14). Ask the real path to check content the person's answers force: a word of the requested change in `shared/sections/<id>.md`, and the comment's subject in the second outline. Forbid empty-string file checks. Here `real-report` would pass with a section that ignored the change.
3. **Shell, Intake/Check.** Before the Design session starts, have Intake (`alternatives/B-hybrid/processes/Hybrid/prompts/Intake.md`) or the shell's Check seed `scripted/standins.gen.json` as `{}` and give a `cases.json` agent-leaf sample. That removes the two first-turn frictions (P6 and wrongly shaped cases), until the skill's `check.sh` and `testing.md` are fixed.

## Note on the evaluator's own runs

While the C9 run was going in copy a, the evaluator ran `check.sh --static b` once at the same time, against the task's rule of one `check.sh` at a time. That run crashed in `static.mjs:131`. Run again alone, it printed `static: ok, 0 warning(s)`. The C9 result is unaffected (it passed), and the crash was not counted against the session.
