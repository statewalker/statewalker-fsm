# Evaluation: A2 / s5-report-generation (alternative A, skill v21)

Evaluator reran everything on copies under `/tmp/claude-0/s/950942491383/scratchpad/eval/A2/eval/s5-report-generation/` (`a/`, `b/`), with the frozen scripts `…/scripts` (skill v21) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. `.home/` and `logs/check/` were removed from the copies before the runs.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate b/processes` and `validate --strict` → `valid: Report, ReportSection` (rc 0); `check.sh` → `validate: ok; build: ok` on both copies. |
| C2 | 3 | `check.sh a` and `check.sh b`: `PASS` for all 11 paths (abandoned-final, abandoned-outline, child-failed, gen-abandoned-1/2, gen-incomplete-1/2, incomplete, loops, smoke), `EXIT 0`. Every expected path is run (see below). |
| C3 | 2 | Every stage, decision, person and parallel group of the source is in the chart and `MAPPING.md`. One invention: the end `incomplete` (`Report/process.fsm.json:45`), which the source does not name and which `children.md:17` says should be `childFailed` when the source has no non-success end for it. `abandoned` at the brief is a declined form to a named end (not an invention). `Collect` is an engine-driven helper state with its reason in MAPPING. |
| C4 | 3 | Forms (`Brief`, `ApproveOutline` approval, `Approve`) are `asks`; agent states have prompts, stand-ins and tools (`Write` on `Draft`, `Introduce`); fan-out is one `ReportSection` per section with key `"section-" + number + "-v" + state.visit` (`Report/process.fsm.json:231`), `skipIf` for redo (`:245`); results flow up through `shared` exports (`ReportSection/process.json` exports) and `Collect`/`Assemble` `write`s. See hierarchy and tiers below. |
| C5 | 3 | Descriptions are imperatives, outcomes checkable (`ReportSection/process.fsm.json:71`), each event description names one fact ("The join found every section accepted."); the root outcome is produced by `Assemble` + `Approve`, `ReportSection`'s by `Publish`. |
| C6 | 2 | Tables only; no imports; loops without a person are bounded (`rounds.max 3` on every agent leaf, `maxFixRounds` on the fix loop); spawn keys fixed per visit. Two faults: (1) `fixRounds` is an undeclared variable incremented in a `set` (`ReportSection/process.fsm.json:102`), not a cell nor a visit count; (2) the join's failure rule `children.exists(c, c.status == "done" && c.end != "published")` (`Report/process.fsm.json:256`) fires on the first failed child and cancels siblings mid-work, so what they wrote to `shared` depends on timing (C7). |
| C7 | 2 | The `check.sh` outputs of `a` and `b` are identical except timings; same ends, same child counts (`inspect`: loops 4 children, incomplete 3, child-failed 3). But final files differ on `incomplete`: `a/.home/incomplete/.../shared/sections/` holds `1.md` only, `b/…` holds `1.md` and `3.md` (and `notes/3.json`): in `b`, `root.3` reached `Publish` (`Draft 3, Review 3, Publish 1`) before it was cancelled; in `a` it was cancelled at `Draft 3, Review 2`. |
| C8 | 3 | `LOG.md`: 2 validate attempts (one the step-2 run), 6 `check.sh` runs, 8 min 26 s wall, no dead end; `logs/metrics.json`: 517 s, $3.45 (session $2.98, real agents $0.47), 98 turns. |
| C9 | pass | `check.sh a claude real-changes` (detached, ~3 min): `PASS real-changes (approved)`, 16 agent calls (Outline ×2, Draft/Review on 4 children, Introduce ×2). |

Total C1–C8: **21 / 24**.

## C2: ends and loops

| expected | run by |
| --- | --- |
| happy path (`approved`) | `smoke` (one section), `loops` and `real-changes` (three sections) |
| outline sent back once | `loops`, `gen-incomplete-1`, `real-changes` |
| a section needing two fix rounds, accepted with notes | `loops`: section 3 drafts 3 times; `report.md` holds `Still to write: the second point (draft 3)` and an appendix `- The second bullet point is not covered.`; `shared/notes/3.json` = `["The second bullet point is not covered."]` |
| final changes to one section, only it re-spawned | `loops` (`children: { ReportSection: 4 }`, the changed text only in section 2), `real-changes` (4 children, `root.4` has `id 2`) |
| cancel at outline / final approval | `abandoned-outline`, `gen-abandoned-2` / `abandoned-final` |
| extra ends (assumed) | `incomplete`, `gen-incomplete-1/2`, `child-failed`, `gen-abandoned-1` (brief) |

Only proved by the layers, not run by any path: `checkFailed` and `failed` of `Report` (proof.md: engine-sent), and the send-backs `Outline:revise`, `Introduce:revise`, `Review:revise`, `ApproveOutline:reask` (check.sh: `unproved Report: 7 of 24 pair(s) no path's trace takes…`; `ReportSection: 3 of 11`).

## C3: expectations

- Brief form, ≤ 8 questions: `Brief` `briefed` checks `size(...) <= params.maxQuestions` (`Report/process.fsm.json:94`), else re-ask. ✓
- Outline agent + approval loop with reason passed back: `sentBack` sets `comment` and `reason` (`:196-198`), `Outline` reads `comment`, `title`, `sections`. ✓
- Fan-out, Draft ↔ Review bounded to two fix rounds, accepted with notes: `acceptedAsIs` when `fixRounds >= maxFixRounds` (`ReportSection:94`). ✓
- Assemble: `Collect` joins in outline order (`sortBy("number")`), `Introduce` writes intro and conclusion, `Assemble` adds the appendix of notes. ✓
- Final approval: approve / changes to named sections with new spawn keys (`-v<visit>`) and `skipIf` / cancel. ✓
- Ends approved, abandoned (outline and final). ✓ Plus the invented `incomplete`.

## C4: hierarchy, context, tiers

- Hierarchy: the root is flat (8 leaves), `ReportSection` is a child process, not a composite. No composite phase; the source's step 4 (`Collect`, `Introduce`, `Assemble`) could have been one composite "Assemble", but a flat root with 8 leaves is readable. The root declares `outputs` (`report.md`, `status`, `missing`) that its leaves write; `ReportSection` declares `exports` for `sections/*.md`, `notes/*.json`, which its `Publish` writes.
- Context: agent prompts carry the ancestors' descriptions and inputs, not hand-written text. From `b/.home/loops/runs/<run>/instances/root.3/jobs/agent.Review.1.json`:

  > Where this state sits
  >
  > - Part of the process Report — Write a technical report that answers a requester's questions for its audience, from an outline the requester approved. Expected outcome: report.md, approved by the requester; …
  > - Started by its state Report › Sections — Have every section of the outline written and reviewed at the same time, each by its own writer; … 
  >   - variable `sections` = [{"number":1,…}] — The outline's sections, each written by its own writer.
  >   - variable `redo` = [] — …
  > - Process ReportSection — Write one section of the report, from its bullet points to an accepted text. …
  >   - variable `heading` = "Restore tests and their cost" — The section's heading.
  >   - variable `points` = [...] — The bullet points the section must cover.

- Tiers and effort (all inherited from the process root `agent: { tier: "normal", effort: "medium" }`, `Report:6`, `ReportSection:6`; the real run's job shows `"tier":"normal","effort":"medium"`, model `claude-sonnet-5-6`):

  | agent state | tier / effort | fit |
  | --- | --- | --- |
  | `Report/Outline` | normal / medium (inherited) | ok: planning an outline against rules |
  | `Report/Introduce` | normal / medium (inherited) | ok: writing |
  | `ReportSection/Draft` | normal / medium (inherited) | ok: writing |
  | `ReportSection/Review` | normal / medium (inherited) | ok: judging against two rules |

  No vendor `agent.model`; no state without a tier.

- Path checks: `loops` pins visits, children, files and vars; `abandoned-outline` pins `!Sections` and `status`; `incomplete` pins `missing`. Vacuous or weak: `smoke` checks only its route (`AMBIGUOUS smoke: its checks also pass on loops`); `child-failed`, `gen-*` check only routes; `gen-abandoned-2` duplicates `abandoned-outline`. The smoke answer `questions` is the field's description with `${string(params.maxQuestions)}` unexpanded (`paths/smoke.json`).

## C9: the real run

`a/.home/real-changes/runs/1a95c770-…`: `Report` completed with `approved`, 4 children all `published` (`root.4` = section 2 redone). Outline visited twice; the revised outline has a "Schedule and retention" section with a retention table (`report.md:35,54`). Sections 2 and 3 each had one fix round; the reviewer's notes were substantive (section 2: "…never says how often to take [base backups], so add a proposed frequency…"; section 3: move the network block after code and dependencies are installed). After the change request only section 2 changed: `report.md:80` "Mara, the on-call developer, checks the backup log every morning." No appendix (all notes `[]`). The comment's "about 200 words per section" was not honoured (report.md 1838 words): `comment` reaches only `Outline`, as the session itself noted.

## Findings

1. **skill, high** — `reference/children.md:8` gives the join's failure rule as `children.exists(c, c.end != "published")` with no wait for the siblings. The parent leaves on the first failed child and cancels the others mid-work, so the shared files they leave depend on timing (C7: `incomplete` left `sections/3.md` in one rerun and not the other). Fix: in `children.md` (lines 8 and 17) and the Newsletter example, write the failure rule as `children.all(c, c.status == "done") && children.exists(c, c.end != "published")`, or say outright that an early exit cancels siblings and leaves partial shared writes; and have `check.sh` compare the `shared/` files of two runs of each path.
2. **skill (scripts), high** — the shared generator cannot pass a fan-out join or an agent list that must match an earlier answer, so 10 of 14 targets are not generated (`not generated end approved (Report/Sections: no child end makes its join take written)`, though `proof.md` shows `ReportSection` reaching `published`), and the session had to hand-write 6 paths against SKILL.md:61 "Write no path files from scratch". Session: "FRICTION: the generator gives up where an agent's list must match an earlier answer … and later at `Sections` ('no child end makes its join take written'), although `ReportSection` ends `published`." Layer 2 also types `vars.sections` as `["x"]` despite `Outline`'s declared schema, giving a false `RULE GAP` / `SET FAILS` and proof.md's "no route to it walks with the data" for `approved`: "FRICTION: layer 2 types `vars.sections` as a list of strings…". Fix: in `scripts/shared/` (generator) and `scripts/cases.mjs`, build children for a join from the child process's proved ends, type variables from the writer's declared `schema`, and take an agent's outputs from its stand-in rows when a rule compares them with earlier answers; until then, say in `testing.md` step 8 that hand-written paths are expected past a fan-out join.
3. **skill, medium** — `testing.md` does not say that `check.sh` rewrites `scripted/standins.json` (path-gated rows put ahead of the author's), and says case outputs go in `"outputs"` while the shared generator reads only `"vars"`. Session: "FRICTION: testing.md does not say that the path generator **writes into `scripted/standins.json`** …" and "FRICTION: testing.md says an agent's outputs in a case go in `"outputs"` (or `"vars"`); the shared generator bundled with the skill reads only `"vars"`". Fix: state both in `reference/testing.md` (lines 14 and 36), or make the generator read `"outputs"` and keep its rows in a separate file.
4. **skill, medium** — the fix-round bound uses an undeclared counter incremented in a `set` (`fixRounds`, `ReportSection/process.fsm.json:102`); the validator says nothing. Fix: in `reference/tables.md`, show bounding a loop between two agent leaves by a visit count (or a declared cell set from it), and say counters must be declared cells; engine: `validate --strict` should warn on a `set` to a variable no `cells`/`outputs` declares.
5. **skill, low** — the invented end `incomplete`: `children.md:17` says to use `childFailed` when the source names no non-success end, yet the session read it otherwise ("FRICTION: the skill does not say what to do when a child ends without its result and the source names no end for it, beyond `childFailed`"). Fix: make `children.md:17` an explicit rule ("no named end: route the join's failure event to `childFailed`'s end; add no new end").
6. **engine, low** — the generated smoke path fills a text field with its description, `${string(params.maxQuestions)}` unexpanded (`paths/smoke.json`); and `smoke` has only a route, so it is flagged `AMBIGUOUS`. Fix: in `scripts/smoke.mjs`, expand `${}` in descriptions (or use a fixed sample) and add a `visits` or `!State` check to generated smoke paths.
7. **skill, low** — an agent cannot see the run's shared data, so the session added `Collect` to copy sections into an instance file ("FRICTION: the engine cannot show an agent the run's shared data, and the skill does not say so"). Fix: say it in `reference/agents.md` with the `write`-into-instance-file pattern.
