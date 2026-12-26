# Evaluation: A3 / s5-report-generation (skill v22, alternative A)

The evaluator reran everything on copies under `/tmp/claude-0/s/950942491383/scratchpad/eval/A3/eval/s5-report-generation/`. It used the frozen scripts `…/scripts` (skill-v22) with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. The copies are `a` and `b` (full `check.sh`, one after the other) and `c` (`check.sh c claude real-redo`, detached; log `…/c-check.txt`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict`: `valid: ReportSection, TechReport`, with no warnings. `cli build --home` printed both hashes. In `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | All expected paths pass in both reruns (`a-check.txt`, `b-check.txt`). Details below. One generated path fails (not an expected path; see the note). |
| C3 | 3 | Every stage, decision, person and parallel group is in the chart. Nothing is invented beyond assumptions marked as such. |
| C4 | 3 | The right primitives throughout; the hierarchy and agent settings fit. Details below. |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable, and each event description names one fact. |
| C6 | 3 | Tables only, with no trigger or handler code. Spawn keys are fixed per visit, and loops with no person in them are bounded. |
| C7 | 3 | Runs `a` and `b` gave the same result lines, the same child counts per path and the same files. |
| C8 | 3 | 2 direct validate runs, 9 to 10 `check.sh` runs, about 10 minutes, no dead end. |
| C9 | pass | `PASS real-redo (approved)`, 10 claude calls. |

**C2 details.**
- Happy path: `smoke`, `gen-approved-1` and `as-is` → `approved`.
- Outline sent back once: `redo` → `approved`.
- A section that needs two fix rounds (the scripted reviewer rejects first): `as-is`. It takes two rounds and is accepted as is, and its `files` check pins the appendix note `### Keeping data fresh\n\n- The second bullet point`. One round of fixes is in `smoke` and in `redo`'s section s1.
- Final changes to one section: `redo`. `children: {ReportSection: 3}`, and the jobs are `section-s1-v1`, `section-s2-v1` and `section-s2-v2`, so s1 is not spawned again.
- Cancel at the outline: `gen-abandoned-3`. Cancel at the final approval: `gen-abandoned-1`. Brief declined (assumed): `gen-abandoned-2`.
- `incomplete` (assumed): `gen-incomplete-2`, `-3`, `-4` and `redo-lost` (`missing: ["s2"]`).
- `checkFailed`, `failed` and `childFailed` are proved only by the layers: `proof: … TechReport 6/6 ends`, `unproved … Outline:checkFailed, Sections:childFailed …`.
- Every loop in the expectations is run by a path.
- Note: `NOT ENDED gen-incomplete-1 (… form report … is open and the path has no answer left for it)`, in both reruns. This generated path cannot pass (finding 1). The session contested it in RESULT.md. testing.md:21 says "Never leave a failing path", but the script rewrites the file on every run.

**C3 details.**
- MAPPING.md covers every source sentence.
- The brief is a form, with ≤ `maxQuestions` (8) enforced through a re-ask.
- The outline is an agent state with an approval loop. Comments are required, kept in `outlineComments` and passed back as `reason`.
- Sections run in parallel, one child each. Inside each child a Write ↔ Review loop is bounded by `maxFixRounds`, and the notes are kept in `notes/<id>.md`.
- JoinSections works in outline order. Introduce writes the introduction and conclusion, and Assemble adds the appendix only when notes remain.
- The final approval takes named sections, and only those are spawned again (`skipIf`). Its ends are `approved` and `abandoned`.
- `incomplete` and an `abandoned` end for a declined brief are marked "(assumed)", with reasons in RESULT.md, so they are not counted as inventions.

**C4 details.**
- Requester steps are `asks`; decisions are table rules; the sections are spawned `ReportSection` children. Each agent state has a prompt and a stand-in (`scripted/index.ts` plays `standins.json`).
- Tools: Write and Introduce have `Write`. Review and Outline have read only, which is right, since they return variables.
- Children hand results to the parent through exported shared data (`sections/*.md`, `notes/*.md`).
- Hierarchy: the root is flat, with eight states and no composite. MAPPING.md gives the reason ("a composite over JoinSections, Introduce and Assemble would read most of the record from outside"). This is acceptable. The child process is the real region, with its own description and outcome, and the `exports` its Publish leaf writes.
- Context: agents get their context from their ancestors. The rerun's `agent.Write.1.json` (root.3, the redone s2) has a "Where this state sits" section, quoted:
  > - Started by its state TechReport › Sections — Have every section written at the same time, each by its own writer and checked by a reviewer; on a later visit, only the sections the requester sent back. … variable `redo` = ["s2"] …
  > - Process ReportSection — … variable `outlineComments` = ["Name the costs of a cache too, and keep every section under 120 words."] …
- Agent tier and effort (each inherited from its process root):

| Agent state | Tier | Effort | Fits its work |
| --- | --- | --- | --- |
| Outline | normal | medium | yes; a light design step |
| Introduce | normal | medium | yes; writing |
| Write | normal | medium | yes; writing |
| Review | normal | medium | yes; judging against rules (its points, the audience) |

  None has a vendor `agent.model`, none is `big`, and none is missing.
- Path checks:
  - `AMBIGUOUS smoke`: its checks also pass on as-is, gen-approved-1, gen-approved-2 and redo. The smoke path is generated and only a route, so its check tells nothing.
  - The gen-* `vars` checks (`questions: ["x"]`) are weak.
  - The hand paths pin what makes them distinct: `as-is` the appendix text, `redo` visits, `children: 3`, `"!Appendix"` and the changed text, and `redo-lost` `missing`.
  - The abandoned paths do not check `status`; only their routes tell them apart.

**C5 details.**
- Descriptions are imperatives, such as "Propose the report's outline…" and "Check the section against its bullet points…".
- Outcomes are checkable, such as "report.md holds the title, the introduction, every section in outline order…".
- Each event description names one fact; `introduced` was reworded after `--mapping`.
- The root outcome is produced by its states (MAPPING "Goals"). `check.sh --mapping` reports `MAPPING.md: ok` (logs/10).

**C6 details.**
- `fixRounds` goes up by one on the `fixesListed` transition, which is deterministic per step, and the loop is capped by `maxFixRounds`.
- The agents' self-checks are capped by `rounds.max` 3 → `checkFailed`.
- The only import is the copied `lib/standins.ts`.

**C7 details.** The paths printed the same `PASS`/`NOT ENDED` lines in `a` and `b` (diff empty). For each path, the instance count and the md5 of the shared data and of each instance's `data/` files were the same in both copies.

**C8 details.** From LOG.md and logs/metrics.json:
- Validate: 2 direct runs (logs/01, 03).
- `check.sh`: 9 to 10 runs (3 `--mapping`, 1 `--static`, 1 dry, 3 full, 1 real).
- Time: 579 s of wall time, $3.62.
- No dead end. The one unresolved item, gen-incomplete-1, comes from the scripts.

**C9 details.**
- `c-check.txt`: `PASS real-redo (approved)`, with claude making 10 calls (Outline ×2, Introduce ×2, Write ×3, Review ×3).
- `report.md` meets the outcomes:
  - The revised outline names the costs of a cache, as the comment asked.
  - Every section is under 120 words.
  - The redone s2 has the asked example (`max-age=60`).
  - The introduction and conclusion are in line with the redone s2.
- `notes/*.md` are empty, so the report has no appendix.
- `inspect --history`: every Review visit 1 ends `accepted`. As in the session's own real run, no real agent took the fix loop or the as-is bound (finding 3).

## Findings

1. **skill (high)**: The shared generator rewrites `paths/gen-*.json` on every full check (`scripts/shared/smoke.mjs:1034`). These files never carry `"generated"`, so `check.sh:90` and testing.md's take-over rule do not apply to them. Using the hand path `redo.json` as a sample, it built `gen-incomplete-1`, which can never pass, because stand-in rows are chosen by path name and attempt.
   - The session's log: "FRICTION: … it cannot make a section pass first and fail when redone: the path can never pass. The skill says to delete it; every full check writes it again".
   - Fix: replay a generated path before writing it and drop those that do not end as expected, or drop walks that need different agent outcomes on visits no row can tell apart. Respect a take-over (skip a gen-* file without `"generated"` and mark every gen-* file `"generated": true`). Document `CHECK_GEN=0` in testing.md.
2. **skill (medium)**: `scripts/shared/cases.mjs` ignores a case's `"outputs"`, although testing.md:36 says they may go there. It also fills lists of objects with strings, which gives a false `RULE GAP`/`SET FAILS` on `TechReport/Sections` ("No such key: id", 840 cases) in both reruns.
   - Fix: read `"outputs"` (or change testing.md to say `"vars"` only), and build list items from the declared schema.
3. **skill (medium)**: The real-agent path cannot force the Write ↔ Review loop, so the fix rounds, the as-is bound and the appendix run only on stand-ins. agents.md also has no shape for a verdict with an event sent by the bound.
   - The session's log: "FRICTION: … a writer that covers its points cannot be made to fail by input alone"; "a reviewer's verdict of two values with a third event sent by the bound (`acceptedAsIs`) does not fit an `event` enum".
   - Fix in agents.md: add the reviewer shape (a verdict enum; accepted / fixesListed / acceptedAsIs rules; the writer resets the verdict). Either give a sanctioned way to force a real loop (a real path whose `changes` conflict with the points, or a strict-review parameter), or say that a loop shown only by stand-ins must be named in RESULT.md.
4. **skill (low)**: A full check silently rewrites `scripted/standins.json`, putting gen-* rows ahead of the session's own (FRICTION line 17), and the version labels disagree (SKILL.md v22, check.sh comments v20/v21).
   - Fix: document this in testing.md, or keep the generated rows in a separate file.
5. **skill (low)**: children.md 5's `missing` expression names the skipped sections on a redo visit (FRICTION line 10).
   - Fix: give the expression restricted to the items spawned on this visit.
