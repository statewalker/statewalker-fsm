# LOG — eval i15c s3-triage-skill

Times from `date +%H:%M:%S`; those marked `~` were typed by hand in the entry and corrected afterwards to the nearest real time (minute precision).

- 23:29:06 START. `pnpm install` at repo root → Done in 12.1s (2 bin warnings for vscode app, harmless).
- 23:29:28 Read skill `.claude/skill-variants/c/SKILL.md` and source.md. Created work folder, `.gitignore` (`.home/`), `logs/`.
- 23:34:47 Step 1: wrote MAPPING.md (stages, moved sentences, contents, done-when, ends, loops, Cast, resources, Goals draft).
- ~23:34 FRICTION: SKILL.md says 'children are sibling folders' and points at Programme+Notes, but the source triages one item per run; nothing says when NOT to use children. Decided: one root process, no children (Pick chooses one item).
- ~23:34 FRICTION: source example 'What's ready for agents to pick up?' fits none of the source's own sections (attention buckets do not include ready-for-agent). Skill silent on example requests that have no section. Decided: Interpret reads it as unknown → Restate form; listed in RESULT.md.
- ~23:36 Step 2: wrote processes/Triage/process.json + process.fsm.json (root + Attention, Review, Override, Apply; 27 leaves, 7 agent states).
- ~23:36 validate #1: `$FSM validate processes` → only P1 and A3 (as step 2 expects). logs/01-validate.txt
- 23:36:18 Step 3: reread outcomes/events; renamed Direction's event `directed`→`aimed` (clashed in meaning with sibling Directed's `directed`); pass-through events say "pass-through" not "handler". Goals in MAPPING.md checked: every fact has a state, every state serves a fact.
- 23:36:18 FRICTION: chart.md says keys are "never repeated among siblings", yet example Talk repeats event `decline` in sibling Chair/Committee: unclear whether the rule covers events. Took it as states only, but avoided repeating an event name with a different fact among siblings.
- 23:39:12 Wrote fixtures: bin/tracker (+tracker-empty, tracker.cjs), setup.sh (tracker store from scripted/tracker.json, git repo with main/pr-30/pr-31), docs/AGENT-BRIEF.md, docs/OUT-OF-SCOPE.md. Tried by hand in scratchpad copy: `sh setup.sh; npm test` on main and pr-30 → ok; tracker config/list/label/comment(locked → exit 1) → as designed.
- ~23:40 Step 4: added `failed` to the events of Survey, Gather, Verify, Grill, Post (their triggers return it). Wrote triggers/triage.ts, handlers/main/triage.ts, 7 prompts, scripted/triage.ts; moved GLOSSARY.md and .out-of-scope/themes.md into scripted/tracker.json `repoFiles` (setup.sh writes them) so the stand-ins read the fake's source.
- ~23:41 validate #2 → 1 warning P11 (Confirm handler reads `plan` undeclared). logs/02-validate.txt
- 23:41:21 validate #3 after adding `plan` to Confirm's inputs → valid: Triage. logs/03-validate.txt
- ~23:41 FRICTION: code.md says "Every event it returns, engine events included, is declared by its leaf", chart.md says "a trigger returning one declares it too". Contradictory-looking; declared `failed` explicitly on each leaf whose trigger returns it.
- ~23:41 FRICTION: skill silent on whether a stand-in may use node:fs to read a fake (repo files). Avoided it: put the files the stand-ins need into scripted/tracker.json and had setup.sh write them.
- 23:42:27 Step 5: wrote 16 paths (every end, every loop twice / to its bound, declines, failed). Plan: a review whose conflict the maintainer resolved judges the transition from the resolved state.
- ~23:43 check.sh #1: `CHECK_LIMIT=90 scripts/check.sh <work>` → 10 PASS / 6 FAIL. logs/04-check.txt. Causes: (a) my files checks wrote "!\n## X" meaning an anchored heading, but "!" negates; (b) Pick's trigger read var:items outside its watch (code error).
- ~23:43 FRICTION: testing.md says 'anchor a heading on its line ("!\n# Why", also matching the first line; "!# Why" matches ## Why)': reads as if "!\n" anchors; it actually negates (trace.mjs header: "!text": not containing it). Fixed my paths to "\n## X".
- 23:43:29 Fixed: removed "!" from anchored-heading checks; Pick watches var:items.
- 23:44:24 check.sh #2 (all paths) → 16/16 PASS, no AMBIGUOUS. logs/05-check.txt (summary in logs/check/summary.txt).
- 23:44:43 check.sh #3 dry-run `check.sh <work> scripted real-rejected-enhancement` → FAIL only on the fake's log checks (expected: stand-ins do not touch the fake); tried those strings on a hand-made comment/close in a scratch copy → they match. logs/06-check-dryrun.txt
- 23:44:43 check.sh #4 started: `check.sh <work> claude real-rejected-enhancement` (background).
- 23:47:26 check.sh #4 ended: `check.sh <work> claude real-rejected-enhancement` → PASS (applied); the real claude CLI ran Interpret, Gather, Verify, Draft, Post; Grill and Survey not run by a real agent. logs/07-check-claude.txt, logs/check/summary-claude-real-rejected-enhancement.txt
- 23:47:54 Read the agent's files: recommendation.md (all five sections, matched .out-of-scope/themes.md, looked in src/, test/, branches), verification.md (Result: not-applicable), comment.md (disclaimer first, polite, links .out-of-scope/themes.md), outOfScopeEntry slug `themes` (added #21 to the existing entry, as OUT-OF-SCOPE.md says), fake log: label, comment, close on #21. It also ran `tracker view 3` (the entry's earlier request; absent in the fake). Wrote RESULT.md.
- ~23:47 FRICTION: SKILL.md step 5b says the real CLI limit is 600 s + 300 s per agent state; the run took ~3 minutes, so no issue — but the skill gives no hint how long to wait or that `check.sh` with a real agent should be backgrounded.
- ~23:48 FRICTION: SKILL.md never says how many paths are "enough" for a source this big (16 here); testing.md's rules multiply (every end, loop twice, bound, decline places, failed places). Took one path per rule, merging rules where one path serves two.
- 23:48:09 Wrote RESULT.md (real run, counts, resources, ambiguities). END.

## Totals

- validate attempts: 3 standalone (01, 02, 03), plus one inside each check.sh run (4).
- check.sh attempts: 4 (full scripted ×2: 10/16 then 16/16 PASS; dry-run of the real path ×1; real claude ×1: PASS).
- Wall time: 23:29:06 → 23:48:09 (about 19 minutes).
