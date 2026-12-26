# Evaluation: s5-report-generation, run B2 (hybrid)

Evaluator reruns used a frozen copy of the skill's scripts (`scratchpad/eval/B2/s5-report-generation/scripts`) with `FSM_CLI=<wt>/packages/fsm.process/scripts/cli.mjs`. I ran `check.sh` on two copies of the work folder (`a`, `b`), one after the other. For C9 I ran it with `claude` on a third copy (`c`) that has one added path.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `cli validate processes` and `cli validate --strict processes` both print `valid: Report, Section`, with no warnings. |
| C2 | 3 | `check.sh a`: all 11 paths `PASS` (9 `gen-*`, `outline-comments-twice`, `redo-one-with-notes`). Every expected path is covered (table below). The exit code is 1 only because of the `AMBIGUOUS` lines; no path fails. |
| C3 | 3 | Every source stage is in `MAPPING.md` (lines 7–23) and in the chart. Nothing is invented: declining the brief goes to `abandoned` (the source's only non-success end, marked assumed at MAPPING.md:54), and `reask`, `revise` and `checkFailed` are guards and engine ends. "After two rounds of fixes the section is accepted as it is" becomes a third review that keeps the notes, which is a stated reading (MAPPING.md:62, RESULT.md:21). |
| C4 | 2 | The primitives are right: people are `asks` (Brief, ApproveOutline, ApproveReport); every decision is a table; sections are spawned children with keys `"section-" + item.id + "-v" + string(state.visit)`. The rerun shows `section-expiry-v1`, `section-expiry-v2`, `section-risks-v1` and `section-monitoring-v1`, with only `expiry` re-spawned (`skipIf`). Results reach the parent through shared `sections/*.md` and `notes/*.md` (Section `exports`). Write has `Write`, Review and Frame have `Read`. Gaps: (1) Write's `section.md` is a required output, so its own check (`trim(files["section.md"]) != ""` → `revise`) cannot fire on a first visit, and the real run fails instead (C9). (2) Publish declares no `outputs`, and Section's root declares none either: the shared files it writes are declared only as process `exports`. (3) Four generated paths are `AMBIGUOUS`, and the generated paths do not cover Section's own loop. |
| C5 | 3 | Descriptions are imperatives ("Give the subject…", "Propose the report's outline…", "Have every section written and reviewed at the same time…"). Outcomes are checkable ("report.md holds the title, an introduction, every section in outline order and a conclusion…"). Each event names one fact ("The requester sent the outline back with comments."). Assembly's outcome comes from Join (body.md), Frame (intro and conclusion) and Assemble (report.md). Section's outcome comes from Publish. |
| C6 | 3 | Tables only: there is no trigger code, and `scripted/index.ts` imports only `../lib/standins.ts`. Spawn keys are fixed per visit. The loops without a person are bounded: Write↔Review by `maxFixRounds: 2` and `acceptedAsIs`, and each agent check by `rounds: { max: 3, onExhausted: "checkFailed" }`. `fixRounds` is incremented in a rule's `set`, which the skill's own counter pattern uses. |
| C7 | 3 | `check.sh a` and `check.sh b` printed the same PASS and AMBIGUOUS lines. Each path's instance count is the same on both (for example `redo-one-with-notes` has 5 instances, `gen-approved-2` has 3). `diff -rq` of each run folder (excluding .git, jobs and json) found no difference on all 11 paths. |
| C8 | 3 | LOG.md:21: 'validate by hand 1; check runs 8'. The log shows no dead end. `metrics.json`: `reworkCalls: 0`, `questionRounds: 0`, `wallSec: 449`. |
| C9 | fail | See below. |

Total 23/24.

## Expectations

| expectation | met | where |
| --- | --- | --- |
| Brief form (subject, audience, questions ≤ 8) | yes | `Brief.asks.brief`; `briefed` requires 1..`maxQuestions` (8) non-empty lines; cases.json "nine questions" → `reask` |
| Outline agent + approval loop, reason passed back | yes | `ApproveOutline:outlineSentBack` → `Outline`, `reason: "The requester's comments: …"`, `comments` an input of Outline; paths gen-approved-3, outline-comments-twice (`visits Outline: 3`) |
| Sections: one child per section, in parallel; Draft↔Review bounded to two fix rounds, then accepted with notes | yes | `Sections.spawn forEach vars.sections`; `Review` `fixRequested` while `fixRounds < maxFixRounds`, then `acceptedAsIs`; redo-one-with-notes: `root.2/Review: fixRequested, fixRequested, acceptedAsIs`, `shared/notes/risks.md: "- Give a figure"` |
| Results returned to the parent, notes kept | yes | `Publish` writes shared `sections/<id>.md`, `notes/<id>.md` |
| Assemble: join in outline order + agent intro/conclusion + appendix | yes | `Join` (code, body.md in `vars.sections` order), `Frame` (agent), `Assemble` (code, "## Appendix: remaining reviewer notes"); the rerun report.md shows it |
| Final approval: approve / changes to named sections (only those re-spawned, new keys) / cancel | yes | `changesRequested` sets `redo`; `skipIf` spawns only redo ids; key `-v<visit>` → `section-expiry-v2`; children 4 in redo-one-with-notes |
| Ends approved, abandoned (outline or final approval) | yes | gen-abandoned-3 (outline), gen-abandoned-1 (final), gen-abandoned-2 (brief, assumed) |
| Paths: happy; outline sent back once; section with two fix rounds; final changes to one section; cancel | yes | gen-approved-1; gen-approved-3; redo-one-with-notes (root.2); redo-one-with-notes / gen-approved-2; gen-abandoned-1/2/3 |

## Hierarchy, tiers, prompt context (C4)

- Hierarchy: `Report` (root: description, outcome, `outputs.files report.md`), then `Assembly` (one purpose: build report.md; it has a description, an outcome and `outputs report.md`, which its leaf `Assemble` writes, so the output flows up). Next comes `Section` (process root with description and outcome; its results leave through `exports.shared`, but no fsm-level `outputs` are declared and `Publish` declares none). The other composites are real phases.
- Agent states, all inheriting tier and effort, none with a vendor `model`:
  - `Report/Outline`: normal / medium (from root). It designs an outline against rules, which fits.
  - `Report/Assembly/Frame`: normal / medium (from root). It writes text, which fits.
  - `Section/Write`: normal / medium (from Section root). It writes text, which fits.
  - `Section/Review`: normal / medium (from Section root). It judges against bullet points and the audience, which fits.
- Context: the prompts get ancestors' descriptions and inputs from the engine, not from hand-written text. The "Where this state sits" section of `agent.Write.1.json` in root.4 of `redo-one-with-notes` (rerun copy `a`):

  > - Part of the process Report — Write a technical report on a subject: a brief, an approved outline, sections written at the same time, and a report the requester approves. Expected outcome: When approved, report.md answers every question of the brief in the approved outline's order; when abandoned, the requester cancelled.
  > - Started by its state Report › Sections — Have every section written and reviewed at the same time, each by its own writer; after a request for changes, only the sections it names. Expected outcome: The run's shared data holds the accepted text of every section, sections/<id>.md, and the reviewer's remaining notes on it, notes/<id>.md (empty when none remain).
  >   - variable `sections` = [{"id":"expiry","heading":"Expiry",…}, …]
  >   - variable `redo` = ["expiry"] — The ids of the sections the requester sends back; empty when none is.
  > - Process Section — Write one section of the report and have it reviewed, with a bounded number of rounds of fixes. …

- Path checks: the session's trial paths pin what makes them distinct. `redo-one-with-notes` pins `children.Section: 4`, the `visits` of each child's Review, `vars.redo: ["expiry"]`, and the report and notes text. `outline-comments-twice` pins `visits Outline: 3` and `forms outline#2`. The generated paths pin only a gap-tolerant route, and check.sh says so:
  - `AMBIGUOUS gen-approved-1: its checks also pass on gen-approved-2, gen-approved-3, gen-approved-4, gen-approved-5, gen-approved-6, outline-comments-twice, redo-one-with-notes`. The same holds for gen-approved-2, 3 and 6.
  - `NEEDED` lines remain for subject, audience, questions, comments, changes and previous.
  - All generated paths use "x" briefs with one section, and none covers Section's fix loop.

## C9: real agent

There is no `paths/real-*.json`. I added `paths/real-happy.json` to copy `c` only: the brief of redo-one-with-notes (three questions on the page cache), approve the outline, approve the report, expect `approved`, `children.Section: 3`. Then I ran `check.sh c claude real-happy` in the background:

```
FAIL       real-happy (expected approved, got childFailed)
  agent    agent.Write.1.json: claude: the agent left outputs missing: section.md
  agent    agent.Write.1.json: claude: the agent left outputs missing: section.md
  agent    agent.Outline.1.json: claude
  not run by a real agent here: Frame Review
route: Report > Brief -briefed-> Outline -proposed-> ApproveOutline -outlineApproved-> Sections -childFailed-> (end)
root.2: Section > Write -failed-> (end)
```

- **What worked.** The real Outline agent produced a good outline with three sections, ids `cache-expiry`, `stale-risks` and `cache-monitoring`, each with three specific points. It passed its check.
- **What failed.** Each Write agent (claude-sonnet-5-6, normal/medium) answered within about 1.6 s with a single tool call, `StructuredOutput {"event":"written"}` (51 output tokens). It never wrote `section.md` (jobs/agent.Write.1.json: `events: [{type: tool, name: StructuredOutput, input: {event: written}}]`, `error: "the agent left outputs missing: section.md"`).
- **What I could rule out.** I fed the same prompt by hand to `claude -p` with the same flags (`--tools Read,Write --permission-mode dontAsk --json-schema …`), without the engine's MCP server, and it wrote section.md (2830 bytes). So the Write tool and the prompt text are not enough to explain the failure. It is the agent's slip in the engine's call context.
- **Why the run died of it.** The library turns that slip into a hard failure. `section.md` is a required output, so the engine fails the visit before the `written` rule can send `revise` ("Check: section.md must hold the section's text…"), and the child's `failed` becomes `childFailed` in Report.
- **Result.** It did not end as expected. Frame and Review never ran with a real agent.

## Expert answers

There were no question rounds (`metrics.json questionRounds: 0`, no `logs/shell/r<n>-form.md`, RESULT.md "None asked"). There is no expert answer to honour.

## Findings

See `evaluation.json` for the full list with fixes. The three that matter most:

1. **skill, high.** An agent output that the state's own rule checks should be `"required": false`, so a forgotten write becomes a bounded `revise` rather than `failed` (reference/agents.md:11; add a dataflow.mjs warning). This is the C9 failure.
2. **skill/hybrid, high.** No real agent ran before the hand-off (RESULT.md:13 "not run"; B-hybrid Design.md:14 "Step 5b (the real agent) is not yours"), so the shell's pass and the reviewer's pass missed a library that fails on its first real call.
3. **skill, medium.** The generated paths are vacuous beyond their route (AMBIGUOUS ×4, "x" briefs, no child-process loops). The generator should pin `visits`, generate the loops of spawned children, and use lists of more than one item.

The session's FRICTION lines quoted in the findings: LOG.md:16 (A2 counters), LOG.md:17 (`in ["declined","expired"]`), LOG.md:18 (`acceptedAsIs` in the agent's enum).

## Top three changes to the hybrid

1. **Run one real-agent path in the shell's Check stage** (`alternatives/B-hybrid/bin/players.mjs`, Check). For example `check.sh <target> claude smoke` on `paths/smoke.json` from `fixtures/smoke-params.json`, detached and polled, with a failure sent back to Design as a hard refusal. Also drop or soften `processes/Hybrid/prompts/Design.md:14`. This alone would have caught the C9 failure.
2. **Add a Verify rubric line on agent outputs** (`processes/Hybrid/prompts/Verify.md`, C4/C6 bullets): "an agent's output that its own rule checks for presence (with a `revise`) is `required: false`; otherwise the engine fails the visit first". Send it back as a rubric defect.
3. **Make the generated paths count** (`bin/players.mjs` and the skill's `--paths` generator). Keep AMBIGUOUS and NEEDED lines as advice that Design must answer: pin `visits` or `children` on each generated path. The Design prompt (`Design.md` step 2) should also ask for one trial path per loop inside a spawned child, since the generator covers only the root ("9 generated for Report").
