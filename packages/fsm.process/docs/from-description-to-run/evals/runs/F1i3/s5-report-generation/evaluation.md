# Evaluation: F1i3 / s5-report-generation

This work folder is an export of **F1**, the fractal HFSM formalizer. No session following the skill made it. There is no `LOG.md`, so C8 is scored from `logs/metrics.json`, `logs/levels.json`, `logs/restarts.json` and `logs/formalize-history.txt`.

I reran everything on copies, using the frozen checker scripts of commit 57d830c4 (`scratchpad/skill-57d/.../scripts`), with `FSM_CLI=packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`. The eval folder is `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i3/s5-report-generation/eval/s5-report-generation/`. Its copies:

- `s`: `check.sh --static --paths`, which regenerates the paths;
- `a` and `b`: `check.sh` on the session's paths;
- `c`: two paths I wrote to probe what the generated paths leave out;
- `d`: the C9 real-agent run.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `check.sh --static --paths s`: `static: ok, 0 warning(s) (2 processes, 15/15 states reached, 6 ends witnessed; 12 table leaves, 4768 cases …; 24 reads checked)`. The session's `logs/validate.txt`: `valid: ReportSection, TechnicalReport`. |
| C2 | 1 | All 10 generated paths pass on `a` and on `b`. They cover 3 of the 5 expected paths. **Not covered:** "a section that needs two fix rounds" (every generated stand-in reviewer rejects once and then accepts: `Review attempt 1 → fix, attempt 2 → accept` in `ReportSection/scripted/standins.gen.json`; summary: `unproved ReportSection: … Review:acceptedAsIs`). Also not covered: "final changes to one section" (`not generated loop Approve:changesAsked … (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)`). Both ends are covered (`ends 2/2`), and so are the cancel at the outline and the cancel at the final approval (gen-abandoned-1..4). 3/5 = 60%, which is ≥ ½ but below ¾. |
| C3 | 2 | Every stage, decision, person and parallel group of the source is in the chart and in `MAPPING.md`, and `MAPPING.md: ok` (`logs/mapping.txt`): brief form, Propose ↔ Review loop with the comment passed back, per-section children, Draft/Review/Revise with the two-round limit and notes kept, Gather/Frame/Assemble with the appendix, final approval with only the named sections redone, ends approved/abandoned. One person is lost: the final-approval form `TechnicalReport/Approve` `asks.review` (process.fsm.json:769–790) has **no `addressee`**, while Brief (l.155) and Review (l.340) name the requester. Anyone can answer the final approval. RESULT.md notes this itself. The other small inventions are acceptable: `defaults.decision: "approve"`, and a declined brief asked again (that one is the root's decision, see the restarts). |
| C4 | 2 | People are `asks`. Decisions are rules. Sections are spawned per item, with keys `"section-" + item.id + "-v" + string(state.visit)` (l.549), which are new on a re-spawn (my run: `section-s1-v1, section-s2-v1, section-s2-v2`). Each agent leaf has a prompt and a stand-in, and Draft and Revise have `Write`. Results reach the parent through `shared` `sections/<id>.md` and `notes/<id>.md`. **Gaps:** (1) The final-approval form takes the section ids as a free comma-separated string, parsed with `split(",").map(t, slug(t))` (l.813). This form is the reason the generator cannot produce `changesAsked`. An array of enum ids would let it. (2) The hand `scripted/standins.json` files are `{}`. The only stand-ins are the generated rows, gated to `gen-*` paths. (3) `Review` and `Revise` do not receive `question`. Tiers are in the next section, the hierarchy below it. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester…", "Spawn one ReportSection child…", "Join the accepted sections…"). Outcomes are checkable ("sections.md holds every section of the outline in order"). Each event description names one fact ("Every section child published its section."; "The check found notes left after two rounds of fixes."). `ProduceReport`'s outcome (report.md assembled and approved, or cancelled) is produced by `Assemble` and `Approve`. MAPPING Goals name every end, and the mapping lint passes. |
| C6 | 3 | There is no TypeScript code: every trigger is a declarative `when` over the leaf's own forms, outputs, vars and children, with one event per rule (the cases layer: `12 table leaves, 4768 cases`, no findings). Spawn keys are fixed per visit. The only loop with no person in it is Draft/Review/Revise, bounded by `fixes < 2` → `acceptedAsIs`, with `rounds.max 3` on each agent leaf. There are no imports. Minor: `fixes` is a counter (`"fixes": "int(vars.fixes) + 1"`, ReportSection l.266). It is an engine-applied `set`, so it replays deterministically, but `state.visit` of `Review` would need no variable. |
| C7 | 3 | `a` and `b` give the same PASS lines. For each path the run instance count (1 or 2) is the same, and every file has the same md5: `shared/notes`, `shared/sections`, `report.md`, `sections.md`, `section.md` (`diff a.files b.files` → identical, 24 files). Only the timestamped visit logs differ. |
| C8 | 2 | `metrics.json`: wall and machine time 984 s, 0 s expert wait, 0 question rounds, 8 agent calls, 1 Check run, `Verify` once with 0 verify rounds. One rework: `Part1/Draft` made 3 calls for 2 parts. `AgreeOutline` proposed `addExit briefDeclined`, the root's Revise rejected it (`restarts.json` round 2: "The source names exactly two places where the requester can cancel"), and the part was refined again with its contract unchanged. That is a dead end of about 33 s plus a 20 s Opus Revise call. Other time costs: one 395 s slot wait, and `Formalize/Report` took 455 s (46% of the wall time). |
| C9 | pass (with a caveat) | I ran `check.sh d claude gen-approved-2` (the outline send-back loop, real agents on Propose ×2, Draft, Review and Frame) with the harness shim on `PATH`. The run printed `run …: ended (approved)` along the expected route `Brief -briefed-> Propose -proposed-> Review -sentBack-> Propose -proposed-> Review -outlineApproved-> ProduceReport > Sections -written-> Gather -gathered-> Frame -framed-> Assemble -assembled-> Approve -approved->`. check.sh nevertheless reports `FAIL gen-approved-2 (vars outline.sections: [{"id":"s1",…}], expected [{"id":"x",…}])`, because the generated path pins `vars` to the stand-in's output. That check is the generator's fault, not the library's. With the brief "x"/"x"/"x", the agents behaved sensibly: Propose returned a schema-valid outline (`id: "s1"`), the reviewer accepted the first draft, and the writer and Frame wrote a report that states the brief is a placeholder and asks for the real subject. `Revise` was not run by a real agent (`not run by a real agent here: Revise`). |

**Total (C1–C8): 19 / 24.**

## Probing what the generated paths leave out

In copy `c` I replaced the paths with two hand paths and wrote hand stand-in rows (outline s1/s2; a reviewer that always asks for a fix on one path; a Draft row keyed on `previous`). Both pass:

- `hand-changes`: route `Approve:changesAsked`, then `Approve:approved`. Visits: Approve 2, Sections 2. `children ReportSection: 3`. The re-spawned key is `section-s2-v2`. `report.md` keeps `Text for Candidates.` and has `Changed text for Expiry: Shorter please`.
- `hand-tworounds`: the reviewer asks for fixes on every round, so the section is accepted as it is after two fix rounds. `report.md` has `Revised text for …` and the appendix `### Candidates - Round 3: add an example.`

So the library itself does the two untested behaviours correctly. F1 just never ran them: C2 stays at 1, because the session's paths do not cover them.

## Expectations

| expectation | met? |
| --- | --- |
| Brief: a form with subject, audience and at most 8 questions | yes. One per line, checked `1..8` in `briefed`. |
| Outline: an agent state and an approval loop, with the reason passed back | yes. `sentBack` sets `comment`, the reason is `forms.review.value.comment`, and `Propose` gets `comment` and the old `outline`. |
| Sections: one child per section, in parallel; Draft ↔ Review bounded to two rounds, then accepted with notes; results returned | yes in the chart (proved by `hand-tworounds`). The generated paths do not prove the bound. |
| Assemble: code that joins sections in outline order, an agent intro and conclusion, an appendix of notes | yes. `Gather` and `Assemble` are code (`write`), `Frame` is the agent. |
| Final approval: approve, changes to named sections (only those re-spawned, with new keys), or cancel | yes in the chart (proved by `hand-changes`). No generated path covers it, and the form has no addressee. |
| Ends: approved, abandoned (at the outline or at the final approval) | yes |
| Paths: happy; outline sent back once; two fix rounds; final change to one section; cancel | 3 of 5 covered (see C2) |

## Tier and effort of each agent state

All five inherit `{tier: normal, effort: medium}` from the root (TechnicalReport l.11–14 and ReportSection's root). None names a vendor model.

| state | tier / effort | fit |
| --- | --- | --- |
| TechnicalReport/Propose | normal / medium (its own, the same) | fits: writing an outline against rules |
| TechnicalReport/Frame | normal / medium (inherited) | fits: writing |
| ReportSection/Draft | normal / medium (inherited) | fits: writing |
| ReportSection/Review | normal / medium (inherited) | fits: judging against points and audience |
| ReportSection/Revise | normal / medium (inherited) | fits: writing |

## Hierarchy

- The composite `ProduceReport` is a real phase: steps 3 to 5 of the source, which form the final-approval loop, sharing `sections.md`, `redo`, `comment`, `introduction` and `conclusion` as cells. It has a description, an outcome and `outputs.files: report.md`, which its leaf `Assemble` writes. The output flows up to the root's `outputs`.
- `AgreeOutline` was flattened because it hid no data (`merge.json`). That is right: Brief, Propose and Review share only root variables.
- `ReportSection` is a proper child process with `exports.shared`. Its context comes from its ancestors without hand-written text. The prompt the run gave (`a/.home/gen-approved-1/runs/*/instances/root.1/jobs/agent.Draft.1.json`) has this "Where this state sits" section:

  > - Part of the process TechnicalReport — Write a technical report that answers a requester's questions on a subject, from an approved outline to an approved report. …
  > - Started by its state TechnicalReport › ProduceReport › Sections — Spawn one ReportSection child for each section still to write: every section at first, later only the sections the requester named. …
  >   - variable `brief` = {"subject":"x","audience":"x","questions":["x"]} — The requester's brief: subject, audience, questions.
  >   - variable `outline` = {…} — The approved outline: the title and the sections in order.
  >   - variable `redo` = null — The ids of the sections to write again.
  > - Process ReportSection — One section of a technical report, drafted by a writer, checked by a reviewer for at most two rounds of fixes, then published. …

  The spawn parameters still copy `title`, `subject` and `audience` out of `brief` and `outline`, which the prompt already shows. This is redundant but harmless.

## The path checks themselves

- No path prints `AMBIGUOUS` (0 in `a-check.out` and `b-check.out`). Even so, all six `gen-approved-*` paths and the two late `gen-abandoned-*` paths carry the same `vars` check (`brief.questions: ["x"]`, `outline.sections: [{id:"x",…}]`). That check tells nothing about which path ran. The distinct part of each path is its `route` and `visits`, which do pin the loop it takes (for example `Propose: 2, Review: 2` in gen-approved-2).
- The pinned `outline.sections` value has `id: "x"`, which violates the chart's own schema (`"pattern": "^s[1-8]$"`, l.272/900). The engine accepted the stand-in output anyway, so no output is validated against its declared schema. With a real agent the same check fails (C9).
- No path has `files` or `children` checks. `paths-needed`: `13 crossings, 3 covered, 10 no path checks`. For example, `NEEDED TechnicalReport: var redo (Approve → Sections)` and `file report.md (Assemble → Approve)`.

## Expert answers and restarts

- `questions.json` is `{ "questions": [] }` and `questionRounds: 0`, so there were no expert answers to honour.
- The one contract restart (`AgreeOutline`: `addExit briefDeclined`) was rejected by the root. The library honours that decision: `Brief --briefDeclined--> Brief` (transitions), with the reason "The outline is proposed from the brief, so the brief is asked again." No exit was added.

## Findings

1. **skill (F1), high.** The change-request loop of the final approval (source step 5) is never run, and F1 passes this over as an advisory.
   - *Evidence:* `not generated loop Approve:changesAsked … no answer its form schema allows takes changesAsked`. `Verify` treats only `not generated end` as a gap (`alternatives/F1-fractal-hfsm/src/lib/f1.ts:320`). `not generated loop` and `branch` lines go to advisories (l.322), so the run ended with `verifyRounds: 0`.
   - *Fix:* in `lib/f1.ts` `staticFindings`, count `not generated loop` and `not generated branch` lines that name a person's form as gaps, so `Verify` sends them back once. In `prompts/part/Draft.md`, add: "a form that picks among items takes an array whose items are an `enum` of their ids (or a `oneOf` built from a variable), never a free string parsed with `split`", so the generator can answer it.
2. **skill (F1), high.** No path runs an agent loop to its bound.
   - *Evidence:* the generated reviewer rejects once and then accepts, so `Review:acceptedAsIs` (the source's "after two rounds of fixes … accepted as it is") is `unproved`. The hand `standins.json` files are `{}`.
   - *Fix:* in `prompts/part/Draft.md`, require each part to write hand stand-in rows and a path per bounded agent loop, run to exhaustion (`paths/<part>-<loop>.json` with `visits`, `children` and `files` checks), as my `hand-tworounds` does. `tools/final-check.sh` already runs every path in the default check.
3. **engine / checker scripts, medium.** Generated paths pin `vars` to the stand-in values, so the checks are vacuous across paths, contradict the chart's schema, and fail every real-agent run.
   - *Evidence:* `gen-approved-2` with `claude` ended `approved` on the expected route, but `FAIL … vars outline.sections … expected [{"id":"x",…}]`. The engine also accepted an agent output that breaks its declared `pattern`.
   - *Fix:* in `smoke.mjs` (the skill's `scripts/`), emit no `vars` checks copied from stand-in outputs, or skip them when the agent is not `scripted`. Generate stand-in values that satisfy the output schema (pattern, enum). In the engine, validate agent `outputs` against their declared schema before rules run.
4. **skill (F1), medium.** A form without an `addressee` passes every check.
   - *Evidence:* `TechnicalReport/Approve` `asks.review` has none, although `roles: ["requester"]` is set.
   - *Fix:* in `prompts/part/Draft.md`, add "every `asks` names its `addressee` (`kinds`, `roles`)". In `lib/merge.ts` (tidy/merge), add a lint that reports a form whose state has `roles` but whose ask has no addressee.
5. **skill (F1), low.** `Formalize/Report` took 455 s of the 984 s wall time to write RESULT.md.
   - *Fix:* in `prompts/fractal/Report.md`, give the Report stage a template filled from `logs/*.json`, and drop it to a smaller tier or effort.
6. **scenario, low.** The expectations do not say how the final-approval form names sections. A free-text list is legitimate but cannot be generated.
   - *Fix:* add to `expectations.md`: "named sections chosen from the outline's ids".

No `FRICTION:` lines exist: F1 writes no `LOG.md`.
