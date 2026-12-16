# LOG: eval i12 s7-followup-skill

Start: 13:08:19

Entries: `- time · action · command · result`.

- 13:08:19 · pnpm install at the root · `pnpm install` · done in 4s; 2 WARN (bin links of apps to fsm.process dist missing)
- 13:08:30 · read the skill SKILL.md · `cat .claude/skills/fsm-process-from-description/SKILL.md` · 6 steps, 6 engine rules
- 13:08:40 · read the source · `cat .../s7-followup-skill/source.md` · the followup skill: collect, prepare, lanes, gate, release, hand off
- 13:08:50 · read reference chart.md, patterns.md, code.md, testing.md, check.sh, example/ · `cat reference/*.md` · ok
- 13:09:20 · read examples Summarize, TeamPoll · `cat examples/processes/{Summarize,TeamPoll}/...` · agent + fan-out shapes
- 13:10:00 · grep engine for shared-folder watches (cross-lane release order) · `grep shared: src/definitions/data-keys.ts` · `shared:/<folder>/*` listing exists, `d.list("shared:/released")`
- 13:11:00 · check.sh on a scratch copy of example/ · `check.sh $SP/ex` · PASS 2/2 in 6s
- 13:11:53 · step 1: write MAPPING.md · Write · started

FRICTION: the source starts every lane at once yet orders repositories "so lower layers merge and release first". The skill has no pattern for an order between parallel children. code.md documents folder watches only for `file:/<folder>/*`; the engine (data-keys.ts) also accepts `shared:/<folder>/*`, which I used: a lane waits before its release until the lanes of lower layers wrote `shared/released/<slug>.json`.
FRICTION: the source has the coordinator run the gate "because lanes have no Agent tool". patterns.md "Out of scope" says only who starts helpers is such a split, so the gate (review, judge, re-verify) is drawn inside the Lane child; the coordinator/lane message passing is not modelled. Clear enough, but it took a re-read to decide.
- 13:13:55 · step 1 done: MAPPING.md (stages, required contents, done-whens, otherwise, ends, loops, people, Goals) · `Write MAPPING.md` · written
- 13:16:37 · step 2: charts Followup + Lane; validate #1 · `fsm validate processes > logs/01-validate.txt` · only P1 (21 leaves without trigger): step 2 done
- 13:16:37 · step 3: Goals section already in MAPPING.md (root, Lane, Gate facts → children) · `-` · every fact has a child
- 13:18:08 · step 4: triggers + handlers for Followup and Lane; validate #2 · `fsm validate processes > logs/02-validate.txt` · valid: Followup, Lane (no warnings)
- 13:20:04 · step 4: prompts (11), stand-ins + world.json; validate #3 · `fsm validate processes > logs/03-validate.txt` · valid: Followup, Lane
- 13:20:18 · check.sh first path (happy) · `CHECK_LIMIT=90 check.sh . happy > logs/04-check-happy.txt` · PASS happy (resolved); stand-in warning: Land reads undeclared input kind
- 13:20:59 · inspect happy history: root.2 AwaitLower→lowerReleased after root.1 Report · `fsm inspect <run> --history` · ordering holds (in scripted runs the lower lane had already written its marker)
- 13:20:59 · step 5: write 18 path files · `paths/*.json` · written
- 13:21:51 · check.sh all paths #2 · `CHECK_LIMIT=90 check.sh . > logs/05-check.txt` · 15 PASS, 3 FAIL: judge-unjudged-once, lane-failed, refix-hold
- 13:23:04 · check.sh all paths #3 (after Refix input issue, Judge line check, lane-failed instance order) · `CHECK_LIMIT=90 check.sh . > logs/06-check.txt` · 17 PASS, 1 FAIL refix-hold: declared outputs did not change: handback (rule 1)
- 13:24:11 · check.sh all paths #4 (Refix handback optional) · `CHECK_LIMIT=90 check.sh . > logs/07-check.txt` · 18/18 PASS, no AMBIGUOUS
FRICTION: rule 1 (a required output must change on a first visit) makes an agent that honestly reports 'nothing could be pushed, here is the old head' fail with a code error (check.sh: 'failed on a code error (outputs)'), not with an agent failed event. The skill states the rule but not this consequence for a 'report unchanged' output; I made Refix's handback required: false so the trigger can route hold.
- 13:25:51 · fake: bin/fake.mjs (tracker, host, npm), docs, briefs, setup.sh; tried in .home/_try · `cp fixtures .home/_try && sh setup.sh && bin/host ci|pr|version-pr|publish && bin/npm view` · first try: CI red (node --test test/ treats the dir as a file) → script 'node --test'; then the whole chain works, npm serves 1.2.1
- 13:27:04 · check.sh all paths #5 with fixtures/setup.sh · `CHECK_LIMIT=120 check.sh . > logs/08-check.txt` · 18/18 PASS in 63s
- 13:27:10 · step 5b: real agent path real-redirect started (background) · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/09-check-real-redirect.txt` · running
- 13:34:01 · real path real-redirect run #1 finished · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/09-check-real-redirect.txt` · ended resolved, route ok; FAIL on files: host log op is 'version-pr acme/core' (my fake joins cmd+repo), agent did call version-pr and publish; ~7 min, re-verify loop taken
- 13:34:11 · real path run #2 started (after fixing the fake's host log op) · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/10-check-real-redirect.txt` · running
FRICTION: code.md says `validate` warns (P9) when a stand-in reads an input its state does not declare. It did not (logs/03-validate.txt: valid, no warnings) although the Fix and Land stand-ins read `kind`. The warning appeared only at run time in the agent-progress text of logs/check/happy.txt, and not at all for Refix reading `issue`, which was absent: that stand-in silently took the wrong branch and refix-hold FAILed (logs/06-check.txt). I declared `issue` on Refix (the real agent needs it too) and keyed `kind` only where declared.
FRICTION: in a per-item loop (Pick → Fix → … → Pick) rule 1 lets the previous item's outputs (handback, review.md, verdict.md, landed) satisfy the next item's visit. The skill says so for revisits in general but has no word for per-item loops; I made every output carry the item it is about (handback.ticket, `Reviewed: <sha>`, `Verdict for <sha>`, landed.ticket) and every trigger compare it with the current item.
FRICTION: the real path's `files` checks on the fake's log failed on my own fake's spelling of `op` ("version-pr acme/core"). testing.md says to try every check the fake offers in a fresh copy, but not to try the real path's own `files` strings against that copy; one real run (~7 min) was spent on it. I fixed the fake's log and reran.
- 13:41:16 · real path run #2 finished · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/10-check-real-redirect.txt` · PASS real-redirect (resolved), ~6.5 min
- 13:41:37 · read real run #2 files against the outcomes · `cat report.md, jobs/agent.Judge.*.json` · report: 'Gate findings fixed before merging: None' although Refix fixed 2 critical findings: Judge trigger overwrote pendingFixes each pass
- 13:42:50 · validate #4 + check.sh all #6 after the Judge pendingFixes fix · `fsm validate > logs/11-validate.txt; check.sh . > logs/12-check.txt` · valid; 18/18 PASS
- 13:42:50 · real path run #3 started (Judge trigger changed) · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/13-check-real-redirect.txt` · running
- 13:48:58 · real path run #3 finished · `CHECK_LIMIT=3600 check.sh . claude real-redirect > logs/13-check-real-redirect.txt` · PASS real-redirect (resolved)
- 13:49:20 · step 6: RESULT.md written (summary, real run, effort, fakes, ambiguities, untested) · `Write RESULT.md` · done

## Totals

- validate attempts: 4 explicit (logs/01, 02, 03, 11-validate.txt; the first only P1 by design), plus the validate each check.sh run starts with.
- check.sh attempts: 9 — scripted 6 (logs/04 one path, 05, 06, 07, 08, 12 all paths: 15 → 17 → 18 → 18 → 18 PASS of 18), real agent 3 (logs/09 FAIL on my fake's log spelling though the run ended resolved, 10 PASS, 13 PASS).
- Final: 18/18 scripted paths PASS, no AMBIGUOUS; real-redirect PASS (resolved).
- Wall time: 13:08:19 → 13:49:20 (41 min).
