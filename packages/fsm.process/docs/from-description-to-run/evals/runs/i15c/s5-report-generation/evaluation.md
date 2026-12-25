# Evaluation: i15c / s5-report-generation (skill variant c)

I reran everything with a frozen copy of the variant's scripts (`/tmp/claude-0/s/095379950585/scratchpad/eval-i15c/s5-report-generation/scripts`) on two fresh copies of the work folder, `a` and `b`, run one after the other.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` printed `valid: Report, Section` with no warnings. On both copies `check.sh` printed `validate: ok; build: ok`. |
| C2 | 3 | All 8 scripted paths PASS on `a` and on `b`: approved-plain, brief-reask-outline-cancel, checks-wrong-once, final-cancel (abandoned), frame-bound and outline-bound (checkFailed), section-fails (childFailed), section-rounds-changes. Every expected path is covered (details below). No `AMBIGUOUS`. |
| C3 | 3 | Every stage, decision, person and parallel group in the source is in MAPPING.md and in the chart. Brief → Outline (agent) ⇄ OutlineReview (approval, comment passed back as `feedback`) → Sections (spawns `Section` per section) → Draft ⇄ Review (bounded at two fix rounds) → Publish (shared) → Collect / Frame / Assemble → FinalReview (approve / changes / decline). Cancels at the outline and at the final approval end `abandoned`. The Brief decline also goes to `abandoned`; this is marked `(assumed)` and allowed by the rubric. Nothing is invented. The MAPPING/chart naming drift is scored under C5. |
| C4 | 3 | People are forms (`Brief` questions, `OutlineReview` approval, `FinalReview` questions). Data decisions are triggers. Sections are spawned children, all at once, joined on `job:*` for this round's keys (report.ts:70-73). Outline, Frame, Draft and Review are agent states with prompts and stand-ins; agents that write files have `Write`. The child result reaches the parent through shared `sections/<n>.md` and `.notes.md` (section.ts handler; Collect, report.ts:159-172). The source has no waits. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable. Three gaps: (1) Section `Review.accepted` is "The reviewer accepted the draft, or two rounds of fixes were done." (Section/process.fsm.json:62): two facts and two senders. (2) `GaveUp.failed` says "The section's work failed its checks three times." (:77), which is domain wording on an engine event. (3) MAPPING.md's Cast table names `reportApproved`, a state `Approved` and Review `revise` (MAPPING.md:104-107); the chart has none of them (FinalReview `approved` → end, Review `invalid`). The goals bullets do map each outcome fact to a child (MAPPING.md:116-119). |
| C6 | 3 | Every trigger reads only its `watch` keys. For example, Outline watches file, brief, tries, lastOutline and feedback, and reads exactly those (report.ts:46). Each returns one event. Spawn keys are fixed per round (`section-${n}-r${ctx.visit}`, report.ts:146), so a re-spawn gets new keys (`section-2-r2`, `section-2-r3`). Handlers set values and never increment. Shared writes go through `put` with the version (section.ts handler). Loops with no person are bounded: outline check 3, frame check 3, draft/verdict bounces 3, review fixes 2. Only `@statewalker/fsm.process/triggers` is imported. |
| C7 | 3 | `a` and `b` agree on every path's end, `route:`, `visits:` and child routes. The file counts per home are equal (e.g. section-rounds-changes 143/143, checks-wrong-once 123/123). `report.md` is byte-identical for approved-plain and section-rounds-changes. The only diffs are run ids and the order of interleaved agent-progress snapshots. |
| C8 | 3 | LOG.md: 3 direct validate runs, of which #1 is the step-2 chart run that only reports P1/A3, so 2 count. 7 `check.sh` runs, all PASS. No dead end. About 11 minutes (23:29:10 → 23:40:56). |
| C9 | pass | `check.sh a claude real-approved` → `PASS real-approved (approved)` in 57 s, with all 6 agent jobs run by claude (Outline, 2 Draft, 2 Review, Frame). In the files the agents wrote: `outline.md` has a `#` title and two `##` sections of 3 bullets each. The drafts use only `###` subheadings. `report.md` holds the title, Introduction, both sections in order, Conclusion, and the appendix with both reviewers' minor notes. The path took no loop: both reviewers accepted on the first review. The process ended as expected. |

**Total: 23 / 24.**

## Expectations

- **Brief form, ≤ 8 questions:** met. The form at Report/process.fsm.json:51-66 has subject, audience and questions (one per line). The trigger re-asks for 0 or more than 8 questions (report.ts:39); brief-reask pins the `you gave 9` note on forms #2 and #3.
- **Outline agent and approval loop, reason passed back:** met. A reject comment becomes `feedback` plus `facts.reason` (report.ts:65-66), and the trigger refuses an unchanged outline after comments (report.ts:51). In checks-wrong-once the stand-in leaves the outline unchanged once and is bounced.
- **Fan-out, Draft ↔ Review bounded at two fixes, notes kept, results returned:** met. In section-rounds-changes, `root.1: Draft→Review -fix→ Draft→Review -fix→ Draft→Review -accepted→ Publish`, and its notes ("Give a figure for each cost.") land in `shared/sections/1.notes.md` and in the appendix.
- **Assemble in outline order, intro/conclusion by agent, appendix:** met. Collect, Frame and Assemble; the headings are pinned in approved-plain.
- **Final approval, named sections only re-spawned with new keys, cancel:** met. `children: {"Section": 4}` with `redo: [2]`, keys `section-2-r2` and `section-2-r3`. Section names that are not in the outline are re-asked ("Not a section of the outline: Budget."). final-cancel covers the decline.
- **Ends approved / abandoned (at outline and at final approval):** both covered, plus the engine-like ends checkFailed and childFailed.
- **Paths:** the happy path (approved-plain). Outline sent back once (checks-wrong-once; twice in brief-reask). Two fix rounds (section-rounds-changes, root.1). Final changes to one section (section-rounds-changes). Cancel (brief-reask at the outline, final-cancel).

## The path checks

Each path pins what makes it distinct: inner-state routes, per-child visits, child counts, and file texts that depend on the path's own data. check.sh printed no `AMBIGUOUS`. Some checks are vacuous:

- `vars.status: "abandoned"` in both abandoned paths and `vars.decision: "approve"` in section-rounds-changes pass on every path with the same end.
- `forms.final` in approved-plain is only distinct because each path uses a different subject.

The real path checks only the shape of the output (`\n# `, `\n## `, `\n- `, the report's fixed headings), which is acceptable for an agent run. Untested, as RESULT.md admits: the Brief decline, and the agent `failed`/`timedOut` routes. section-fails covers `childFailed`.

## Cast

MAPPING.md has a `Cast` section (MAPPING.md:87-108). It names every role the source names: requester, assistant, writer and reviewer. It gives each state's participants and an event→sender table.

The chart names roles only, never people. Each form's `addressee.roles` is `requester`, which is right: the requester's answer ends Brief, OutlineReview and FinalReview. Event descriptions name their sender ("The requester…", "The check found…", "The join found…", "The handler wrote…"). The engine `failed`/`timedOut` of Outline, Frame, Draft and Review carry no description.

Weak points:

- `Sections` lists `writer, reviewer` as its roles, although no one in those roles acts in the spawning leaf.
- `Review.accepted` has two senders.
- `GaveUp`'s `failed` uses domain wording.
- The Cast event table uses names the chart does not have (C5).

The cast rules cost the session no visible effort. The LOG has no FRICTION line about them, and MAPPING took about a minute. That this cost nothing also means nothing made the session reconcile the Cast table with the chart.

## Findings

1. **skill (medium):** the Cast rule "what two roles can send is two events" contradicts patterns.md's bounded review ("the same accept as a clean review"). The result is `Review.accepted` with two senders. The full skill has the same conflict (SKILL.md:41 vs patterns.md:50), so the shortening did not introduce it. Fix: give the bound its own check-sent event, or state the exception in SKILL.md step 1.
2. **skill (medium):** the Cast and Stages tables of MAPPING.md drifted from the chart (`reportApproved`, a state `Approved`, Review `revise`). SKILL.md step 3 checks senders but not names. Fix: in .claude/skill-variants/c/SKILL.md step 3, require the Cast table to list exactly the chart's states and events, re-synced after renames.
3. **skill (low):** the anchor example in testing.md is confusing. Session FRICTION (LOG.md:18): "testing.md says anchor a heading on its line ("!\n# Why" …), but in trace.mjs a leading `!` means *absence*". The full skill has the same example. Separately, the variant dropped the full skill's "an empty note every same-end path holds tells nothing apart" (full testing.md:33), and the session then wrote vacuous `vars.status` and `vars.decision` checks. Fix: correct the anchor example in both, and restore that sentence in the variant's testing.md:11.
4. **skill (low):** SKILL.md rule 5 says `failed`/`timedOut` take no domain wording, but it does not say what a leaf turning a check bound into `failed` should say. Fix: "describe it as the engine fact; the reason goes in `facts.reason`."
5. **scenario (low):** the expectations do not say whether an accepting reviewer's minor notes are "remaining notes". Session FRICTION at 23:38:10 (LOG.md:26).
