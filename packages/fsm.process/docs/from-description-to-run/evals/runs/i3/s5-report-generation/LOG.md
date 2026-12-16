# LOG — eval i3 s5-report-generation

Start: 22:58:38

| time | action | command | result |
| --- | --- | --- | --- |
| 22:58:38 | Install deps | `pnpm install` (repo root) | Done in 3.4s; 2 WARN (bin links of apps to unbuilt fsm-process.core dist) |
| 22:58:50 | Read skill + reference/{chart,code,patterns,testing}.md + scripts/check.sh | `cat` | read |
| 22:59:10 | Read source | `cat evals/scenarios/s5-report-generation/source.md` | 5 steps, ends approved / abandoned |
| 22:59:30 | Read examples Summarize, TeamPoll, Ballot | `cat` | idioms for agent loop, fan-out |
| 22:59:51 | Created work folder, .gitignore (.home/), LOG.md | mkdir | ok |
| 23:00:25 | Wrote MAPPING.md (stages, ends, loops, goals) and process.json for Report, Section | Write | ok |
| 23:01:14 | Wrote Report/process.fsm.json and Section/process.fsm.json | Write | ok |
| 23:01:14 | Validate #1 (chart only) | `$FSM validate processes` → logs/01-validate.txt | 12 errors, all P1 (no trigger yet): step 2 done |
| 23:01:14 | Goals section written in MAPPING.md (step 3) | Write | every fact has a child |

FRICTION: the skill says to route `failed` "wherever the source, or common sense, says", but does not say what an unrouted `failed` inside a child does (does the child end on `failed`, and does the parent then get `childFailed`?). Validate did not flag the unrouted `failed` of Section/Draft and Section/Review. I left them unrouted, expecting the child to fail and the parent to get `childFailed`, and test it with a path.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:01:49 | Looked up the stand-in call's files API in the engine | `grep RunFiles src/agents/port.ts` | files.read(path) is an AsyncIterable<Uint8Array> |

FRICTION: code.md's stand-in `Call` type only shows `files.write`; a reviewer stand-in must read the draft it reviews (an input file). The skill does not say how. Read `src/agents/port.ts` (RunFiles): `call.files.read("/draft.md")` yields Uint8Array chunks. Used that.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:03:23 | Wrote triggers, handlers, prompts (Propose, Frame, Draft, Review), stand-ins for Report and Section | Write | ok |
| 23:03:23 | Validate #2 (with code) | `$FSM validate processes` → logs/02-validate.txt | `valid: Report, Section`, no warnings: step 4 done |
| 23:03:23 | Wrote 14 answers files in paths/ (every end, every loop, loops repeated with unchanged data, failed, childFailed) | node script | 14 files |
| 23:03:26 | check.sh #1 | `scripts/check.sh <work>` → logs/03-check.txt | 12 PASS, 2 FAIL (route): 02-brief-unusable, 11-final-unusable |
| 23:04:14 | Inspected the two route failures | `$FSM inspect <run> --home .home/<path> --history` → logs/04-inspect-02.txt, logs/05-inspect-11.txt | both loops ran (`unusable`, visits Brief:2 / Final:2); route.mjs records only states entered that were not already active, so a self-loop never shows |
| 23:04:14 | Checked child events and report.md of 07, 08, 14 | grep instance logs | 07: drafted fix drafted accept; 08: fix fix limit, notes in appendix; 14: Draft failed, sibling cancelled, root childFailed |

FRICTION: testing.md says to give a `route` for paths that end on the same event, and patterns.md models "asked until given" as a self-transition (`["AskSpec", "unusable", "AskSpec"]`), but route.mjs filters out states present in both `from` and `to`, so a self-loop's re-entry is never listed and a route naming the state twice can never pass. Removed the duplicate state from the routes of 02 and 11 and kept the loop evidence from `inspect --history` (logs/04, logs/05) instead.

FRICTION: the unrouted `failed` inside the Section child (see above) does fail the child and the parent gets `childFailed`, as expected — but only a run showed it; neither the skill nor validate says so.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:04:14 | Fixed routes of 02 and 11; stand-in Propose: strip interrogative + auxiliary from headings (cosmetic) | node / sed | ok |
| 23:04:14 | check.sh #2 | `scripts/check.sh <work>` → logs/06-check.txt | 14/14 PASS: step 5 done |
| 23:04:49 | Prepared a one-path folder for the real-agent run: agent/processes → ../processes (symlink), agent/paths/08-section-limit.json | mkdir, ln, cp | ok |

FRICTION: testing.md says to run `check.sh <work> claude` "on one path", but check.sh runs every file in `<work>/paths/` and has no path filter. Made a sub work folder `agent/` (processes symlinked, one path copied) and ran check.sh on it.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:04:49 | Real-agent run #1 (check.sh run #3), path 08-section-limit | `check.sh agent claude` → logs/07-check-claude.txt | NOT ENDED after check.sh's 300 s wait |
| 23:10:10 | Inspected it | `$FSM inspect <run> --home agent/.home/08-section-limit --history` → logs/08-inspect-claude.txt | outline OK; section 2 (real writer + reviewer): drafted fix drafted fix drafted accept published; section 1 writer refused ("unpublished internal" data → my prompt's fail rule) and called submit_outputs with no outputs: no `failed` event, Draft's trigger never fires, run hangs |

FRICTION: an agent that gives up by submitting no outputs is not turned into `failed` when every output is `"required": false` — which rule 1 forces on every state inside a loop. The state then waits forever (here: Section/Draft). The skill says "a failed agent sends `failed`" but not that an agent that *declines* with empty outputs does not. Workaround: made the Draft prompt say precisely when to fail (only a bullet marked confidential) and that unpublished data is a TODO line, not a failure. A real fix would be a leaf `timeout` or an engine check, which I did not add.

FRICTION: check.sh waits at most 300 s per path (600 × 0.5 s); a real-agent path with ~10 agent calls (two sections × up to three draft/review rounds, outline, frame) is close to that limit, and NOT ENDED does not tell a hang from slowness. Only `inspect` did.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:10:28 | Rewrote Section/prompts/Draft.md failure rule (only 'confidential' fails; unpublished → TODO line) | python edit | ok |
| 23:10:34 | Removed agent/logs before the rerun — by mistake this also deleted check.sh's own log of real-agent run #1 (agent/logs/check/08-section-limit.txt); the run's full history is kept in logs/08-inspect-claude.txt | rm -rf | noted |
| 23:10:55 | check.sh #4 (scripted, after prompt change) | `check.sh <work>` → logs/09-check.txt | 14/14 PASS |
| 23:10:58 | Real-agent run #2 (check.sh run #5), path 08-section-limit | `check.sh agent claude` → logs/10-check-claude.txt | (see next entry) |
| 23:13:49 | Real-agent run #2 result | logs/10-check-claude.txt | PASS (approved) |
| 23:14:08 | Inspected run #2 | `$FSM inspect … --history` → logs/11-inspect-claude.txt | section 1: fix, fix, limit (5 notes in the appendix); section 2: fix, accept; report.md 2,735 words |
| 23:14:08 | Wrote RESULT.md (step 6) | Write | ok |

## Totals

- validate attempts: 2 direct (`logs/01-validate.txt`: P1 only; `logs/02-validate.txt`: valid) — check.sh also re-validated on each of its 5 runs, all ok.
- check.sh attempts: 5 — 3 scripted (#1 12/14, route FAIL on self-loops; #2 14/14; #4 14/14 after the prompt change) and 2 with the real `claude` agent on one path (#3 NOT ENDED, #5 PASS).
- inspect: 4 (logs/04, 05, 08, 11).
- Wall time: 22:58:38 → 23:14:08 (15 min).
