# LOG — eval i8 s3-triage-skill

Start: 10:10:32

- 10:10:32 — pnpm install at repo root
  - cmd: `pnpm install`
  - result: Done in 4.5s; WARN missing bins for apps (dist not built), harmless
- 10:10:40 — read SKILL.md, the source (scenarios/s3-triage-skill/source.md)
  - cmd: `cat .claude/skills/fsm-process-from-description/SKILL.md; cat …/source.md`
  - result: skill = 6 steps; source = Triage agent skill (roles, show-attention, triage one item, override, needs-info, resume)
- 10:10:45 — created work folder with .gitignore (.home/) and logs/
  - cmd: `mkdir -p $W/logs; printf '.home/\n' > $W/.gitignore`
  - result: ok
- 10:11:00 — read reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example/
  - cmd: `cat reference/*.md scripts/check.sh example/...`
  - result: read all four references, check.sh and the Talk example
- 10:13:16 — read examples/processes/Triage and Summarize (agent ask, send-back) and the agent-ask answer id (agent-ask-1)
  - cmd: `cat examples/processes/Triage/*`
  - result: ask answers are keyed agent-ask-<n> on the agent's state
- FRICTION: SKILL.md points to `examples/processes/Triage` (chart.md, agent `ask`) — a toy classifier that shares the name with this source; nothing tells whether to reuse it. Did instead: used it only for the `ask` mechanics and wrote a new `Triage` process in the work folder.
- 10:14:34 — step 1: wrote MAPPING.md (29 stage rows, ends, loops, people, outside resources, Goals)
  - cmd: `Write MAPPING.md`
  - result: done
- FRICTION: patterns.md says a declined form goes to "the source's end that is not a success … never an end a pattern added". The triage source names no failure end; its ends are the five state roles. Did instead: Direction/AskConflict declines go to `needs-triage` (the maintainer still has to evaluate), and a cancelled/declined override goes to a new end `unchanged` (nothing applied), listed in RESULT.md.
- FRICTION: the source's "examples" of invocation include "What's ready for agents to pick up?", which no section describes. Did instead: a fourth mode `ready` with its own agent state `ListReady` (end `listed`).
- FRICTION: SKILL step 1 says a linked document we do not have is "a start parameter when a step works from it" — AGENT-BRIEF.md / OUT-OF-SCOPE.md are not given, so the fake had to be invented. Did instead: parameters `briefGuide`, `outOfScopeGuide`, fakes written for the eval in fixtures/guides/ (headings chosen by me).
- 10:16:35 — step 2: wrote process.json + process.fsm.json (root, Attention, TriageItem, Override composites); validate
  - cmd: `node packages/fsm.process/scripts/cli.mjs validate processes > logs/01-validate.txt`
  - result: only P1 errors (23 leaves without trigger) — step 2 done; Goals already in MAPPING.md (step 3)
- 10:19:09 — step 4: wrote triggers/triage.ts, handlers/main/triage.ts, scripted/triage.ts + scripted/tracker.json (fake source), 10 prompts
  - cmd: `Write …`
  - result: done
- 10:19:09 — validate after code
  - cmd: `cli.mjs validate processes > logs/02-validate.txt`
  - result: valid: Triage (no warnings) on first try
- 10:19:15 — wrote fixtures (guides/, repo-src/, setup.sh building tracker/ from scripted/tracker.json and repo/ as git); ran setup.sh + the fake's tests on a fresh copy
  - cmd: `cp -r fixtures $T; cd $T && WORK=$W sh setup.sh; cd repo && node --test`
  - result: 14 items written, git commit made, tests pass 2/0
- 10:20:12 — step 5: wrote 21 path files (generator kept in scratchpad)
  - cmd: `node genpaths.mjs paths`
  - result: 21 paths
- 10:21:14 — check.sh run 1
  - cmd: `CHECK_LIMIT=90 check.sh . > logs/03-check.txt`
  - result: 19/21 PASS; listed + labels-asked FAIL: ready.md has (3) — #48 also carries ready-for-agent (conflict item); path expectation wrong, not the process
- 10:22:23 — check.sh run 2 (after fixing the ready count in listed/labels-asked)
  - cmd: `CHECK_LIMIT=90 check.sh . > logs/04-check.txt`
  - result: 21/21 PASS, no AMBIGUOUS
- 10:22:29 — step 5b: wrote paths/real-bug-agent.json (#41 through Interpret, Gather, Recommend, Verify, Draft, Post with checks on files and on the fake tracker); started the real-agent run
  - cmd: `check.sh . claude real-bug-agent > logs/05-run-claude.txt`
  - result: started (background)
- FRICTION: testing.md: "When the real agent changes a fake …, the stand-in makes the same change through a file the run's fixtures copy holds" — a stand-in gets no path to the fixtures copy and "cannot read files outside the run". Did instead: scripted `Post` writes `post.md` + `applied`; only the real path checks `fixtures/tracker/items/41.json` (RESULT.md says so).
- FRICTION: patterns.md "router": "a start parameter `mode` when the caller knows it, else a person's form plus an agent". The skill is invoked with words, so the words are the start parameter; no form. Did instead: `request` parameter → agent `Interpret` → data decision `Route`.
- FRICTION: the source calls other skills ("grilling", "domain-modeling") that do not exist in this repo or the fakes; the skill says to name them in the prompt with `Skill` in tools but says nothing about the real run without them. Did instead: Grill's prompt says to follow their intent when not installed; the real path avoids Grill.
- FRICTION: code.md says P2 reads "every string literal a trigger returns" as an event; assign values (`mode: "triage"`, `target: "needs-triage"`) were not flagged. Unclear which literals count; kept most in constants anyway.
- FRICTION: the Draft loop's exhaustion (`failed` after 3 tries) leads to the same root `failed` end as tracker-missing, so by testing.md ("one path per place they lead to") it has no path of its own; the loop's bound is untested.
- 10:26:50 — check.sh with the real agent (claude 2.1.348) on real-bug-agent
  - cmd: `check.sh . claude real-bug-agent > logs/05-run-claude.txt`
  - result: PASS (readyForAgent) in ~5 min; read context/recommendation/verify/comment/post.md and the fake tracker: label set, comment posted with disclaimer, repo main unchanged
- 10:27:24 — step 6: wrote RESULT.md
  - cmd: `Write RESULT.md`
  - result: done
- 10:27:24 — copied the path generator to logs/genpaths.mjs (paths/*.json are its output)
- FRICTION: real Interpret wrote `item` as a number (41) though the prompt says a digit string; the trigger tolerated it through String(). Nothing in the skill says to normalise agent values in triggers.

## Totals

- validate attempts: 2 standalone (01: P1 only, 02: valid) + 1 inside each check.sh run (3)
- check.sh attempts: 3 (scripted 19/21, scripted 21/21, real agent 1/1)
- paths: 21/21 PASS scripted, no AMBIGUOUS; real-bug-agent PASS
- wall time: 10:10:32 → 10:27:24 (≈17 min)
