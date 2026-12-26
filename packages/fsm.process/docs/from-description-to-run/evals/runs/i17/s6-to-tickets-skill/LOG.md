# LOG: eval i17 s6-to-tickets-skill

- 01:33:10 start; `pnpm install` at repo root → Done in 16.2s (2 WARN about missing bins of vscode app, harmless).
- 01:33:30 read SKILL.md and every reference file (chart, code, testing, people, agents, children, outside, waits, shapes) and the example (Talk, Notes, Programme, paths, fixtures) → the source has a person (quiz), agent work (it is an agent skill), an outside system (tracker, codebase), modes (local/real tracker), per-item publishing.
- 01:35:29 read the source `scenarios/s6-to-tickets-skill/source.md` whole → five steps, two tracker modes, a quiz loop, an expand–contract rule.
- 01:36:40 designed the chart on paper (flat root `ToTickets`: Setup → Gather → Explored → Explore → Draft → Quiz → Mode → PublishLocal | PublishIssues); writing MAPPING.md.
- 01:37:44 wrote MAPPING.md (stages, moved sentences, required contents, ends/loops, outside resources, Cast, Goals).
- 01:38:24 wrote process.json and process.fsm.json (chart); validate #1: `$FSM validate processes` → see logs/01-validate.txt
  - result: only P1 and A3 (step 2 done).
- 01:38:31 step 3: `check.sh --mapping .` → logs/02-check-mapping.txt: MAPPING.md line 80: no path file paths/github-partial.json
  - result: every chart key is in MAPPING.md; only "no path file" lines, because the paths are step 5.
  - FRICTION: step 3's "done when `check.sh --mapping` prints `MAPPING.md: ok`" cannot hold before step 5: the lint refuses every row naming a path not yet written, and testing.md/people.md ask rows to name their paths. Did instead: kept the path names in the rows, accepted the "no path file" lines here, and re-checked the lint after writing the paths.
- 01:38:38 re-read every outcome and event against the transitions (step 3): root outcome covers each end; each event one fact with one sender in the Cast; no change.
- 01:39:29 wrote triggers/to-tickets.ts and handlers/main/to-tickets.ts.
- 01:41:28 wrote scripted/world.json (the fakes' source), fixtures/setup.sh (codebase git repo + tracker state), fixtures/bin/gh + fixtures/.server/gh.mjs (fake GitHub CLI).
- 01:41:28 tried the fake in a copy (.home/try): `gh issue view/create/close`, `gh api … sub_issues / dependencies/blocked_by`, `-R` refused when missing → first try: `-F sub_issue_id=` was read as `--body-file` (my alias bug); fixed, second try all as expected.
- 01:41:28 wrote prompts Gather, Explore, Draft, PublishIssues.
- 01:42:02 wrote scripted/drafts.json and scripted/to-tickets.ts (stand-ins); validate #2 → logs/03-validate.txt: warning A2 ToTickets ToTickets/Gather: agent state "Gather" declares the output "sourceIssue", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared
  - A2 on Gather.sourceIssue and Draft.featureSlug (the triggers assigned the agent's own outputs): renamed the normalised values parentIssue and featureName (agents.md). validate #3 → logs/04-validate.txt: valid: ToTickets
- 01:42:45 wrote 11 path files (local-explore, local-revise, wide-refactor, draft-bound, unconfigured, unsupported, cancelled, missing-reference, github-native, github-text, github-partial).
- 01:42:54 check.sh #1: `check.sh .` → logs/05-check.txt: 11 PASS of 11
- 01:43:42 looked at logs/check/local-revise.txt (route, forms, files as meant); `check.sh --mapping .` → MAPPING.md: ok (now that the paths exist).
- 01:43:42 wrote paths/real-github.json; dry run `check.sh . scripted real-github` → logs/06-check-dry-real-github.txt: FAIL       real-github (files fixtures/.server/log.jsonl: does not contain "\"op\":\"create\"";files fixtures/.server/lo
  - only the three fake-log checks fail (the stand-in does not call the fake), as agents.md expects; those log lines were seen when trying the fake by hand.
- 01:43:57 real run #1: `check.sh . claude real-github` (background) → logs/07-check-claude-real-github.txt
  - result: ended `published` on the expected route; FAIL only on `vars parent: 12, expected "12"` (the real agent submitted the number 12, not the string). 5 issues #13–#17 created with ready-for-agent, sub-issues of #12, native blocked_by chain, no close/edit/comment on #12.
  - FRICTION: my real path checked `vars` of the agent's own output (`parent`, `edges`); agents.md says "no vars of the stand-in's values", which I had missed — the skill states it, but only in the real-agent section, while testing.md presents `vars` without that caveat. Did instead: replaced the `vars` check by `parentIssue` (the trigger's normalised value) and kept `published.md` and the fake log checks.
- 01:45:46 real run #2: `check.sh . claude real-github` (background) → logs/08-check-claude-real-github.txt
  - result: PASS real-github (published): 4 issues #13–#16 with ready-for-agent, sub-issues of #12, native blocked_by edges (#16 blocked by #14 and #15), no close/edit/comment on #12; exploration.md drew the glossary, both ADRs and the issue comment into a prefactoring.
- 01:47:14 check.sh #2 (final, after the MAPPING.md edits): `check.sh .` → logs/09-check.txt: 11 PASS of 11, no AMBIGUOUS, no MAPPING.md line
- 01:48:12 wrote RESULT.md.

## Other friction

- FRICTION: SKILL.md's step 6 asks `RESULT.md` to report `logs/check/summary-claude[-<path>].txt`, but check.sh names it `summary-claude-real-github.txt` only when the path is given; clear enough once read in check.sh, silent in the skill. Did: reported the file check.sh wrote.
- FRICTION: code.md says the code files export "only states", while the natural place for the breakdown rules is a shared helper; silent on whether a non-exported helper may hold several states' checks (agents.md implies it by "one check helper (its counter and bound code)"). Did: one unexported `bounded()` for Gather, Explore and Draft, so their bounds share `draft-bound`.
- FRICTION: the skill is silent on how a person-in-the-loop repeat (people.md: "one path repeating a whole round exactly") meets a writer check that refuses unchanged output after feedback; repeating the same feedback forces the stand-in to change something. Did: the stand-in appends "As asked again: <feedback>" (agents.md's re-visit rule) and `local-revise` pins it.
- FRICTION: A2 fired twice (Gather's `sourceIssue`, Draft's `featureSlug` normalised by their triggers under the same names); agents.md says it, but in a dense line. Did: renamed the normalised values `parentIssue` and `featureName`.

## Totals

- validate attempts: 3 by hand (logs/01, 03, 04; 2 with problems: P1/A3 expected, then A2 warnings), plus the one inside every check.sh run.
- check.sh attempts: 2 full scripted (logs/05, 09: 11/11 PASS both), 1 scripted dry run of real-github (logs/06), 2 real-agent runs (logs/07 FAIL on my vars check, logs/08 PASS), 1 `--mapping` (logs/02).
- wall time: 01:33:10 → 01:48:24 (15 min).
