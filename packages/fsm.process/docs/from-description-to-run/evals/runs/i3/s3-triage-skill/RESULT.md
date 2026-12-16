# RESULT: Triage skill → `Triage` process

Library: `processes/Triage` (one process; 5 root stages + 4 composites, 26 leaves: 9 agent states, 8 forms, 9 data/code decisions and pass-throughs).
Mapping and goals: `MAPPING.md`. Paths: `paths/*.json` (25). Fixtures: `fixtures/` (fake tracker, fake repo).

## check.sh output (scripted stand-ins, `logs/04-check.txt`)

```
validate: ok; build: ok
PASS       attention-pick-triage (applied)
PASS       cancel-request (cancelled)
PASS       conflict-resolve (applied)
PASS       conflict-stop (stopped)
PASS       disclaimer-fails (failed)
PASS       disclaimer-once (applied)
PASS       grill-cancel (cancelled)
PASS       grill-shaped (applied)
PASS       grill-unchanged-enough (applied)
PASS       item-missing (failed)
PASS       list-ready (listed)
PASS       needs-info (applied)
PASS       not-configured (notConfigured)
PASS       override-brief (applied)
PASS       override-no-brief (applied)
PASS       override-rejected (stopped)
PASS       override-wontfix (applied)
PASS       pr-human (applied)
PASS       resume-replied (applied)
PASS       triage-stop (stopped)
PASS       unclear-then-attention (shown)
PASS       unclear-twice-unchanged (cancelled)
PASS       wontfix-implemented (applied)
PASS       wontfix-reject-bug (applied)
PASS       wontfix-reject-enhancement (applied)
```

25/25 PASS. Every root end is covered (`notConfigured`, `cancelled`, `shown`, `listed`, `stopped`, `applied`, `failed`), and so is every outcome kind of `Apply` (brief, humanBrief, notes, implemented, rejectBug, rejectEnhancement, role only). Every loop has a path, plus a path that repeats it with unchanged data: L1 `unclear-twice-unchanged`, L2 in `attention-pick-triage` (`unusable` confirmed in the history), L3 `grill-shaped` / `grill-unchanged-enough` / `grill-cancel`, L4 `disclaimer-once` / `disclaimer-fails`. The kinds per path are in `logs/06-inspect-outcomes.txt`.

**Real agent** (`check.sh <copy> claude`, `logs/07-check-claude.txt`, `logs/claude/disclaimer-once.txt`, `logs/08-inspect-claude.txt`): `disclaimer-once` → **PASS (applied)** in 1 min 41 s. Claude played Interpret, Gather, Verify, Compose and Publish on a throwaway copy of the fixtures (under `.home/claude-work`, so the real tracker writes did not touch `fixtures/`). It labelled #7 `type: bug` + `agent-ready` and posted an agent brief that starts with the disclaimer. The real agent added the disclaimer on its first attempt even though the reporter asked for "no AI boilerplate", so the Check loop did not run. The stand-in, which drops the disclaimer once for that request, is stricter than the real agent. The loop is still exercised offline.

## Attempts

- `validate`: 3 direct runs (step 2: only P1, as expected; step 4: one P2; then valid), plus the one inside each check.sh run.
- `check.sh`: 2 runs (1 scripted over all 25 paths: all PASS the first time; 1 with `claude` on one path: PASS).

## Outside resources

| Resource | How a run gets it | In the tests |
| --- | --- | --- |
| Issue tracker (items, comments, labels, tracker config: PRs in scope, collaborators) | start parameter `tracker`, read and written by the agent states with `Bash`/`Read`/`Write` | `fixtures/tracker.json` (absolute path in `params`). Stand-ins see it through `scripted/fixture.json` (regenerate with `node fixtures/gen-fixture.mjs`) |
| Codebase (GLOSSARY.md, ADRs, `.out-of-scope/`) | start parameter `repo` | `fixtures/repo/` |
| Label mapping (role → label) | start parameter `labels` (JSON text); missing → end `notConfigured` with the `/setup-matt-pocock-skills` hint | the 7 roles mapped to different strings (`type: bug`, `agent-ready`, …) |
| "grilling" / "domain-modeling" skills | named in `prompts/Grill.md`; the agent's `Skill` tool | stand-in plays the rounds |
| Posting, labelling, closing, writing `.out-of-scope/` | agent state `Apply/Publish`; the comment is also kept as `comment.md`, the entry as `out-of-scope.md` | stand-in returns `published` |

## Ambiguities and what I decided

1. **Declined forms.** The source never says what declining means. Every declined form ends the run as `cancelled`, without changing the tracker.
2. **"Wait for direction"** after the recommendation. I modelled it as a form: proceed with a category and state (an empty field takes the recommendation), or stop (end `stopped`). Choosing wontfix skips verification and grilling. The source orders "verify before grilling" but does not say whether a wontfix is verified first.
3. **"Report what happened"** after verification. The report goes to the maintainer in a `Decide` form: go on, move to needs-info ("insufficient detail is a strong needs-info signal"), or stop. The process never moves an item to needs-info on its own.
4. **"If the request needs fleshing out"**: Gather's agent judges it (`needsGrilling`). Grilling runs only for ready-for-agent and ready-for-human: the other states get no brief, so the source's purpose of grilling does not apply to them.
5. **Grilling ends** when the agent finds the request shaped, or when the maintainer says it is enough. The loop is person-driven, so it is unbounded.
6. **needs-triage "Optional comment if there's partial progress"**: no comment (role only).
7. **Override without context**: a wontfix override has no Gather, so it cannot tell "already implemented" apart. It is treated as rejected (bug or enhancement by category).
8. **"Flag transitions that look unusual and ask before proceeding"**: in the override, Plan flags them and the Confirm form shows them. In triage, the Recommend form is the maintainer's chance to object. No separate stop was added.
9. **Resuming a previous session** is part of Gather: prior notes and whether the reporter answered go into `context.md`, which the Recommend form shows. There is no separate mode.
10. **The disclaimer rule** applies to comments posted by Publish. The check is a code state (Check) with at most three attempts, then `failed`. The source gives no bound.
11. **"Unlabeled → needs-triage first"** and the per-mode examples are read as guidance for the agents' recommendations, not as extra states.
12. **The `.out-of-scope` entry for a rejected enhancement**: Compose writes it as `out-of-scope.md` and Publish writes it into the repo. "Already implemented" writes none.
