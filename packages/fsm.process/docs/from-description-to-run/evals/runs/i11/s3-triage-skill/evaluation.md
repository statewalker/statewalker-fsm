# Evaluation: s3-triage-skill, iteration 11

I reran everything with a frozen copy of the skill's scripts (`/tmp/claude-0/s/095379950585/scratchpad/eval-i11/s3-triage-skill/scripts`), on two fresh copies of the work folder (`…/a`, `…/b`), with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: Triage`, no warnings. `check.sh` → `validate: ok; build: ok`. |
| C2 | 3 | `check.sh a`: 19/19 PASS, no `AMBIGUOUS` line. Every expected outcome has a path: ready-for-agent (`agent-ready`, `override-brief`), ready-for-human (`human-pr`, a PR), wontfix (`already-implemented`, `reject-bug`, `reject-enhancement`), needs-info (`needs-info`). Every loop has a path: AskLabels (`labels-asked`), Pick (`attention-pick`), the unusual-move loop (`override-unusual`), Interpret's loop once and at its bound (`interpret-once`, `interpret-bound`), and Draft's loop once and at its bound (`reject-enhancement`, `draft-bound`). |
| C3 | 2 | MAPPING.md's 50 rows cover the source closely: the PR delta, the disclaimer, conflicting roles, the label mapping, buckets, the redundancy and prior-rejection checks, verify, grill, every wontfix reason, override with brief, and resuming. One point off: the reporter's reply loop ("needs-info returns to needs-triage once the reporter replies"), which the expectations name, is not in the chart. needs-info ends the run at `posted`, and the reply is left to a next run (MAPPING.md People table, RESULT.md:107). Minor choices are recorded rather than invented: the optional needs-triage comment is dropped (RESULT.md:102), and an override to wontfix closes with no comment (RESULT.md:103). |
| C4 | 3 | The maintainer is 7 forms (`handlers/main/triage.ts`). Decisions are triggers (HasLabels, Conflict, NeedsVerify, NeedsGrill, CheckMove, Plan). There are 8 agent states with prompts, scripted stand-ins (`scripted/triage.ts`) and `Write` where they write files. Grill has `ask` and `Skill`. Outside systems are a fake tracker CLI with `log.jsonl`. The source has no per-item parallel work, so having no children is right. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Gaps: the shared `failed` text "An output breaks its format, or the tracker refused a change" names two facts and also sits on read-only Show and Lookup; `cancelled` on AskUnusual and ConfirmOverride reads "refused or declined"; the HasLabels and NeedsGrill outcomes are "X is given or not". |
| C6 | 3 | Each trigger reads only its `watch` keys (checked against `triggers/triage.ts`, e.g. Plan watches all 9 keys it reads). Each returns one event. Handlers only call `ctx.form`. The only counters are the documented `tries` bounds (patterns.md:42), reset by Plan and HasLabels. The only import is `@statewalker/fsm.process/triggers`. |
| C7 | 3 | Runs `a` and `b` agree on every path: same end, identical traces once the home path is normalised, the same instance count (1) and job count per path, identical `instances/root/data` files and identical tracker `log.jsonl`. |
| C8 | 2 | LOG.md: 3 validate attempts, 1 full check, 19 min. There was one dead end: about 10 minutes and 11 scratch validate runs to bisect a validator crash (LOG.md:19-22). |
| C9 | pass | `check.sh a claude real-agent-ready` → `PASS real-agent-ready (posted)`. Real agents ran Interpret, Gather, Verify, Draft and Post. `comment.md` starts with the disclaimer and has the 5 brief headings; `verify.md` says `Result: confirmed`. `log.jsonl` shows one label op (type: bug, status: ready for agent) and one comment, with no close. The repo is clean on `main`. Not run by a real agent: Grill, Lookup, Show, and the agent loops. |

Total C1–C8: **21 / 24**.

## Expectations

- Roles as ends or decisions: they are decisions. `Plan` derives `action` (brief, humanBrief, needsInfo, alreadyImplemented, rejectBug, rejectEnhancement, labelOnly), and each path pins it in `vars`. The labels are not copied as states. Met.
- Agent work for categorise, verify and brief (Gather, Verify, Draft) and the maintainer's decisions as forms: met. The reporter's answers loop: not modelled (see C3).
- The outside tracker and the disclaimer: the tracker is a fake CLI with a change log; the disclaimer is checked as the first line of `comment.md` by Draft's trigger; the gap is in RESULT.md's fakes table. Met.
- PR branch: `itemKind` plus the `human-pr` path. Met.
- Ends: all four outcomes are reached (under the `posted` end, with `action` checked). Met.

## Path checks

Each path pins what makes it distinct, usually `action` in `vars` plus file markers (`!close`, `!out-of-scope.md`, `remove status: wontfix`, `!#52`). No vacuous check found. The checks on `posted.md` test what the Post stand-in writes. On the real path, `log.jsonl` is checked instead, which is the stronger check.

## Findings

See `evaluation.json` for each fix. In order of weight:

1. **skill, high.** patterns.md does not say when a reply from outside the run must be a wait (asks plus timer) instead of an end. Result: the needs-info loop was dropped (FRICTION LOG.md:14).
2. **skill, medium.** testing.md does not document answering an agent's `ask` (`agent-ask-<n>`) (FRICTION LOG.md:28).
3. **skill, medium.** SKILL.md step 5 contradicts testing.md on fail-at-once paths, and patterns.md "confirm when unusual" has no rule for a reject when there is nothing to send back (FRICTION LOG.md:29, LOG.md:13).
4. **skill, low.** chart.md should require a `failed` text specific to its state, and decision outcomes that are not tautologies.
5. **engine, medium.** The validator crashes on a `null` `inputs.variables` entry without naming the state (FRICTION LOG.md:21).
6. **scenario, low.** The end list in expectations.md reads as requiring separate ends.
