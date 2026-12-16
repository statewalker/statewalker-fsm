# Evaluation: i12 / s6-to-tickets-skill

Evaluator reran everything on two copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i12/s6-to-tickets-skill/{a,b}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

**Total 22 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: ToTickets`, no warnings. |
| C2 | 3 | 14/14 PASS on both copies (draft-bound checkFailed, draft-wrong-once, explore-bound checkFailed, explore-wrong-once, gather-missing failed, github-issue, local-approve, publish-locked checkFailed, quiz-decline cancelled, quiz-unclear, revise-same-twice, revise-split-check, tracker-ask, tracker-decline unconfigured). Every expected end and loop is covered: published (both branches), declined at the quiz, cycle sent back and bounded (draft-bound), agent failing (gather-missing), the person's revise loop, the Draft and Explore check loops. No AMBIGUOUS line. |
| C3 | 3 | MAPPING.md covers every sentence of the source (stages 1-8, moved sentences, templates field by field, otherwise, ends); the chart matches MAPPING.md (9 leaves, process.fsm.json). Moves are reasoned: the setup check after Quiz (RESULT.md "When to check the tracker"), "frontier" read as publishing order, `cancelled`/`unconfigured` ends for declines (allowed). Nothing invented beyond checkable outcomes (Explore sections, ticket `kind`). |
| C4 | 2 | Person = `asks` (Quiz `breakdown`, AskTracker `tracker`); data decisions = triggers (NeedExplore, CheckTracker); agent work = prompts with stand-ins and tools (Bash for tracker/repo, Write for files); computed paths written by the WriteLocal handler; a plain publish loop in dependency order, reasoned in MAPPING.md. Gaps: Gather is told to fetch a URL "with the tools you have" (prompts/Gather.md) with no web tool in `agent.tools`; the WriteLocal handler reads `ticketList`, not declared in its inputs (process.fsm.json WriteLocal `inputs`: featureSlug, readyLabel). |
| C5 | 3 | Descriptions imperative ("Break the work into…", "Publish one issue per ticket…"); outcomes are file/variable facts the triggers check (context.md `## Reference`, exploration.md three sections, `published` maps every ticket); each event names one fact. Root is flat; its outcome is the union of WriteLocal/PublishIssues outcomes. Decision outcomes ("alreadyExplored is true or false") are weak but harmless. |
| C6 | 3 | triggers/to-tickets.ts: each trigger reads only its `watch` keys, returns one event; tries counters reset on success/revise and bounded at 3 (`MAX_TRIES`); WriteLocal writes fixed paths; only `@statewalker/fsm.process/triggers` imported. Cycle check: `b >= i + 1` → "number the tickets blockers first, with no cycle". |
| C7 | 3 | Copies a and b: same 14 ends; ended/children/vars lines of all path logs identical after replacing run ids (md5 `eed6913f…` both); 312 instance and world files (context.md, exploration.md, breakdown.md, `.scratch/...`, tracker state) identical content after normalizing ids and paths. Only timestamps and progress-line interleaving differ. |
| C8 | 2 | LOG.md: 13 min 20 s; 2 direct validates + 3 inside check.sh (5 by the session's own count); 3 check.sh runs, the first 13/14 (stand-in read `request` only), fixed once. No dead end. Counting the in-check validates puts it at ≤ 6. |
| C9 | pass | `check.sh a claude real-github-revise`: `PASS real-github-revise (published)`, every agent state claude (Gather, Explore, Draft ×2, PublishIssues), 1 m 52 s. Files: context.md holds `## Reference` with issue #7's body and both comments; breakdown.md has 4 tickets, the revision added "Document the CSV export for finance" blocked by 1, 2, 3; tracker log.jsonl: 4 `create` in dependency order (#8–#11), each `parent: 7`, label `ready-for-agent`, native `blockedBy` [], [8], [8,9], [8,9,10]; issue #7 still open with `needs-triage`, only `view` on it. |

## Expectations

- Sequence gather → explore (optional) → draft → quiz → publish: met (transitions; github-issue skips Explore with `alreadyExplored`).
- Quiz is a person's loop; feedback reaches the next draft; decline publishes nothing: met (revise-split-check pins the split files 03/04; quiz-decline pins `!CheckTracker`, `!WriteLocal`; real run's revision).
- Drafting is agent work with title, blocked by, delivers, criteria and expand–contract: met (Draft outputs; draft-wrong-once pins `04-drop-customer-id.md` blocked by 02, 03).
- Publishing branch: local files `.scratch/<slug>/issues/<NN>-<slug>.md` numbered in dependency order (local-approve pins the template lines); real tracker by an agent with Bash: met.
- Dependency order: met, reasoned in MAPPING.md (plain loop).
- Cycle caught: met (draft-bound: Draft invalid ×2 then checkFailed, `!Quiz`).
- Parent never changed: met (prompt; real path checks no close/edit/label/comment on #7, confirmed in rerun).
- Ends: published, cancelled, checkFailed (cycle), failed (agent): met.
- Outside resources as start inputs, tools listed: met (`repo`, `trackerCli`, `tracker`, `reference`), except no web tool for a URL reference.

## Path checks

Each path pins what makes it distinct (routes with `!` exclusions, visits, specific ticket files and blockers, `posted`). Weak spots: `quiz-decline` and `tracker-decline` pin `vars.status` equal to their end (adds nothing beyond `expect`, but each end is unique, so not vacuous); `draft-bound` does not pin the `failure` reason, so it would also pass for a non-cycle numbering error; `publish-locked` does not pin that the tracker's log has one create only. Untested and listed in RESULT.md: Gather with a readable spec path or a URL, timeouts.

## Findings

1. **skill, high** — `reference/code.md` "Stand-in" (l.109, l.126) does not say declared input *files* are inputs to read with `call.files.read`; caused the one failing check (logs/03-check.txt). FRICTION: "it does not say that a declared input *file* (here `context.md` …) must be read the same way". Fix: add input files to the l.109 sentence plus one example line.
2. **skill, medium** — `reference/testing.md` l.59 "one small script on `PATH`" cannot be done (check.sh keeps the caller's PATH, agents start in an empty folder). FRICTION: "nothing in the skill says how to put a script on the agent's PATH". Fix: document the start-parameter pattern (`$FIXTURES/<tool>/<tool>.mjs`, run with `node`), or have check.sh prepend a fixtures `bin/`.
3. **skill, medium** — `reference/patterns.md` l.11 moves an up-front setup check to right before its first use; here the user reviews the whole breakdown before learning no tracker is set. FRICTION: "The skill is silent on whether a setup check the source puts first should stay first." Fix: keep it first when the source puts it first explicitly; record the choice.
4. **skill, low** — agent tools for a URL reference: chart.md should say a web resource needs WebFetch (or a faked fetch parameter).
5. **skill, low** — SKILL.md l.60 names `summary-claude.txt`; check.sh writes `summary-claude-<path>.txt`.
6. **engine, medium** — validate does not warn when a handler reads an undeclared variable (WriteLocal reads `ticketList`). Extend P9 to handlers.
7. **scenario, low** — criteria.md C8 should say whether check.sh's internal validates count as attempts.
