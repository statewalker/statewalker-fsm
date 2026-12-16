# RESULT: the `triage` skill as process `Triage`

Library: `processes/Triage/` (one process, 22 leaves: 8 agent states, 7 forms, 7 decisions or pass-throughs, in two composites `Investigate` and `Override`). Mapping: `MAPPING.md`. Paths: `paths/` (19 scripted, 1 real).

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
validate: ok; build: ok
PASS       agent-ready (posted)
PASS       already-implemented (posted)
PASS       attention-pick (cancelled)
PASS       conflict (posted)
PASS       draft-bound (checkFailed)
PASS       gather-failed (failed)
PASS       human-pr (posted)
PASS       interpret-bound (checkFailed)
PASS       interpret-once (cancelled)
PASS       labels-asked (done)
PASS       needs-info (posted)
PASS       override-brief (posted)
PASS       override-unusual (posted)
PASS       post-refused (failed)
PASS       ready-done (done)
PASS       reject-bug (posted)
PASS       reject-enhancement (posted)
PASS       unconfigured (unconfigured)
PASS       unusual-rejected (cancelled)
```

No `AMBIGUOUS` line. As a test of the checks themselves, I ran `agent-ready` once with a wrong heading and a wrong `vars` value. It failed on both, and I then restored the path file.

| path | what it covers |
| --- | --- |
| agent-ready | bug → ready-for-agent, with verification and grilling (the agent's `ask` answered); brief headings; labels added, no close |
| needs-info | verification `insufficient` → needs-info triage-notes template |
| already-implemented | redundancy found (`src/export.mjs`) → wontfix, no verification (enhancement issue), no `out-of-scope.md`, closed |
| reject-enhancement | maintainer sets wontfix → `.out-of-scope/xml-export.md` written and linked; **Draft check fails once** (link missing) |
| reject-bug | verification `failed`, Confirm changes needs-triage → wontfix: polite explanation, closed |
| draft-bound | **Draft check reaches its bound** (disclaimer missing three times) → `checkFailed`, nothing posted |
| human-pr | the PR variant: external PR verified on its branch → ready-for-human with "Why this needs a human" |
| conflict | two state roles → AskConflict → labels only, both conflicting labels removed |
| override-brief | "Move #49 to ready-for-agent" → Lookup, ConfirmOverride with brief → brief posted, no Gather |
| override-unusual | override of a wontfix item → AskUnusual approve → CheckMove again → labels only |
| unusual-rejected | AskUnusual reject → `cancelled`, nothing posted |
| attention-pick | three buckets (external PR tagged, collaborator PR #52 left out); **Pick asked until given** (the same unusable answer twice); resumed item #53 (prior notes + reporter reply in recommendation.md); Direction declined → `cancelled` |
| ready-done | "What's ready for agents" → one bucket, Pick `done` |
| labels-asked | no mapping → AskLabels with the /setup-matt-pocock-skills notice, **the same incomplete mapping twice**, then a full one; Pick declined → `done` |
| unconfigured | AskLabels declined → `unconfigured` |
| interpret-once | **Interpret check fails once** (a number in words missed) |
| interpret-bound | **Interpret check reaches its bound** → `checkFailed` |
| gather-failed | item not on the tracker → Gather writes nothing → `failed` |
| post-refused | the tracker refuses a comment on a locked item → Post's check fails at once → `failed` |

## Real agent: `logs/check/summary-claude.txt`

```
PASS       real-agent-ready (posted)
  agent    agent.Draft.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.Interpret.1.json: claude
  agent    agent.Post.1.json: claude
  agent    agent.Verify.1.json: claude
  not run by a real agent here: Grill Lookup Show
```

Path `paths/real-agent-ready.json`: "Let's look at #41". It runs Interpret, Gather, Verify, Draft and Post on the real `claude` CLI, against the fake tracker and repository, and ends `posted`. What the files showed:

- `recommendation.md`: bug / ready-for-agent. It names the code path (`src/dates.mjs`, `toISOString` is UTC), cites ADR 0001 and the glossary, lists every place it looked (including a search for `toISOString`, `getUTC` and `dayLabel`), finds no prior rejection (it read `dark-mode.md`, which does not apply), and has no prior notes. `implementedAt` was empty. All of this is correct.
- `verify.md`: `Result: confirmed`. It ran the reporter's command under `TZ=Europe/Berlin` (2026-03-04) and under `TZ=UTC` (2026-03-05), and names the code path. Afterwards the repository was clean and on `main`.
- `comment.md`: starts with the disclaimer and has the five AGENT-BRIEF.md sections in order, with an acceptance checklist and an out-of-scope list. It does not use line numbers in the brief itself (the guide asks it not to), but `verify.md` does.
- The tracker's `log.jsonl` has exactly one `label` operation (add `type: bug` and `status: ready for agent`) and one `comment` whose body starts with the disclaimer. There is no close and no refusal.

Where the real agent did something other than the stand-in: **Gather reproduced the bug itself** before Verify ran. The source puts reproduction in step 3, so this duplicates work but breaks no rule. The real agents took no loop: Interpret and Draft passed their checks on the first try. The loops were tested only with the stand-ins (interpret-once, interpret-bound, reject-enhancement, draft-bound).

Not run by a real agent: Grill (it would need the maintainer's answers to free-form questions; the Skill tool and its edits to GLOSSARY/ADRs were not tested), Lookup and Show (both read-only). The `.out-of-scope/` write and the close in Post ran only with the stand-in.

## Runs it took

- `validate`: 3 runs (`logs/01-03`). The first had only P1 errors (no triggers yet). The second crashed on a `null` in the chart that my generator produced. The third was `valid` with no warnings. On top of these, 11 `validate` runs on scratch copies to bisect the crash.
- `check.sh`: 1 full scripted run (`logs/04-check.txt`, 19/19 PASS), 1 single-path run as a test of the checks (FAIL as intended, path restored), and 1 real-agent run (`logs/05-real.txt`, PASS).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| issue tracker with its config (PRs in scope, collaborators) | `fixtures/tracker/tracker.mjs` (`config`, `list`, `show [--repo]`, `label`, `comment`, `close`; every change is appended to `log.jsonl`). `setup.sh` writes the items from `processes/Triage/scripted/tracker.json`, the same JSON the stand-ins import. Locked items are listed in `$FIXTURES/.server/locked.json`, which the prompts never name. |
| the codebase (glossary, ADRs, `.out-of-scope/`, tests) | `fixtures/repo/`, built as a git repository by `setup.sh`, with branch `pr-47` (the external PR's fix and test). Its tests pass on `main` and on `pr-47`, and the reported bug reproduces on `main`. |
| `AGENT-BRIEF.md` (linked, not given) | `fixtures/docs/AGENT-BRIEF.md`, written from the source: five `##` sections, plus `## Why this needs a human` for ready-for-human |
| `OUT-OF-SCOPE.md` (linked, not given) | `fixtures/docs/OUT-OF-SCOPE.md`: one file `.out-of-scope/<slug>.md` per concept, with its headings, linked from the closing comment |
| the label mapping ("should have been provided to you") | start parameter `labels`. When it is missing, the AskLabels form asks for it |
| the skills `grilling` and `domain-modeling` | named in Grill's prompt, which also says what to do when they are not installed. `Skill` is in its tools. Not exercised by a real agent |
| `/setup-matt-pocock-skills` | out of scope; named in AskLabels' message |

## Where the source was ambiguous, and what I decided

1. **Override vs. "flag unusual transitions".** "Trust them" (quick override) and "the maintainer can override at any time; flag transitions that look unusual and ask" pull in opposite directions. I apply the unusual check to overrides too.
2. **What counts as "unusual".** Moving an item that already carries `ready-for-agent`, `ready-for-human` or `wontfix` to a different state, i.e. reopening a decided item. Moves out of unlabeled, `needs-triage` or `needs-info` count as usual, including straight to an outcome.
3. **Rejecting an unusual move** ends the run as `cancelled` (`status: cancelled:AskUnusual`). It does not send the work back: an override has nothing to send back to.
4. **Who decides to grill.** "If the request needs fleshing out" is decided by the maintainer, through the `grill` field of Direction and Confirm.
5. **Verification is skipped for an enhancement issue.** The source names reproduction for a bug and a diff check for a PR, and nothing for an enhancement.
6. **The verification report** goes to a second form, Confirm, pre-filled with the earlier direction (patterns.md, "a report that comes after the person decided").
7. **needs-triage posts no comment.** "Optional comment if there's partial progress" is left out; only the labels are applied.
8. **Override posts no comment except a brief.** An override to `wontfix` closes the item with no comment, because without Gather the run does not know *why* it is wontfix. For ready-for-human and needs-info, an override changes labels only. The brief question is folded into ConfirmOverride (a `brief` field that matters only for ready-for-agent).
9. **"Every comment or issue posted"**: the skill never opens a new issue, so the disclaimer rule applies to comments. The `.out-of-scope/` file is not a comment and carries no disclaimer.
10. **A conflict of state roles** is detected after Gather, the first step that reads the labels. The maintainer picks the state that holds; Plan then removes every other state label.
11. **Interpret's failure.** A request Interpret cannot read three times ends `checkFailed`. No form asks the maintainer to rephrase, because the source names no such step.
12. **The reporter is out of the run.** `needs-info` ends at `posted`. "Returns to needs-triage once the reporter replies" is the next run: Gather reads the prior notes, and the attention-pick path shows #53 resumed.
13. **Every decline of a maintainer form** goes to `cancelled`, except AskLabels, whose decline is the source's own condition, `unconfigured`, and Pick, whose decline means `done`.
14. **"What's ready for agents to pick up?"** lists open items labelled ready-for-agent; the source gives no more detail.

## Declines and routes not on a path

These all go the same way as a tested one:

- Declines of AskConflict, Confirm and ConfirmOverride, and ConfirmOverride's `cancel`: same end as the tested Direction decline (`cancelled`). Each sets `status: cancelled:<State>`.
- AskUnusual decline: same as its tested reject.

## Untested checks

- Fail-at-once format checks on Show, Gather, Verify and Lookup (a value outside its list sends `failed`). No honest input breaks them with the stand-ins. Their route to the root's `failed` is the one gather-failed and post-refused take.
- Grill's check (`grill.md` exists).
- Every agent state's `timedOut` (30m), routed where `failed` goes.
- The real agent's `ask` round in Grill.
- The disclaimer rule is one no honest input breaks: only the stand-in breaks it (draft-bound), and the real Draft wrote it first time.
