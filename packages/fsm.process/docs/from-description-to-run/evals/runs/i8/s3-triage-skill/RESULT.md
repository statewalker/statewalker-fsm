# RESULT — Triage skill → `Triage` process

Library: `processes/Triage` (one process; composites `Attention`, `TriageItem`, `Override`; shared root states `Draft`, `Post`). 10 agent states, 7 forms, 7 data decisions. Mapping and goals: `MAPPING.md`.

## Scripted run (`check.sh .`, `logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       attention-pick (readyForAgent)
PASS       attention-shown (shown)
PASS       bug-agent (readyForAgent)
PASS       conflict-declined (needsTriage)
PASS       conflict-resolved (needsTriage)
PASS       draft-retry (readyForAgent)
PASS       enh-grill (readyForAgent)
PASS       labels-asked (listed)
PASS       listed (listed)
PASS       needs-info (needsInfo)
PASS       not-configured (notConfigured)
PASS       override-brief (readyForAgent)
PASS       override-cancel (unchanged)
PASS       override-nobrief (readyForAgent)
PASS       override-wontfix (wontfix)
PASS       pr-human (readyForHuman)
PASS       resume (readyForAgent)
PASS       tracker-missing (failed)
PASS       wontfix-implemented (wontfix)
PASS       wontfix-rejected-bug (wontfix)
PASS       wontfix-rejected-enh (wontfix)
```

21/21 PASS, no `AMBIGUOUS`.

| Path | What it covers |
| --- | --- |
| attention-pick | show the buckets; the person-driven loop `Pick → unusable` taken twice with exactly the same answer (`#99`), then `#41` triaged to ready-for-agent |
| attention-shown | Pick declined → end `shown` |
| listed / labels-asked | "What's ready for agents" (`ListReady`); labels given vs. missing and asked |
| not-configured | labels missing, the form (with the `/setup-matt-pocock-skills` notice) declined |
| bug-agent | bug, verified (confirmed), agent brief |
| enh-grill | enhancement, no verify, grilled through `ask` (one round), brief |
| pr-human | external PR, diff verified, ready-for-human (`## Why a human`) |
| needs-info | verification insufficient, Triage Notes template |
| wontfix-implemented / -rejected-bug / -rejected-enh | the three wontfix whys; no `out-of-scope.md` for implemented; `.out-of-scope/realtime-collaboration.md` updated and linked for the rejected enhancement |
| conflict-resolved / conflict-declined | two state roles on #48: asked; answered → recommend → needs-triage (no comment); declined → needs-triage, `status: declined` |
| resume | prior triage notes with a reporter reply → `## Updated picture` |
| draft-retry | the disclaimer check sends the draft back once (`Draft` visited twice) |
| override-brief / -nobrief / -wontfix / -cancel | quick override: brief asked yes/no, unusual transition flagged in the confirm form (unlabeled → ready-for-agent, needs-info → wontfix), close comment with the maintainer's note, cancel → `unchanged` |
| tracker-missing | an agent with no tracker writes nothing → `failed` |

## Real agent (`check.sh . claude real-bug-agent`, `logs/check/summary-claude.txt`)

```
validate: ok; build: ok
PASS       real-bug-agent (readyForAgent)
```

Path `paths/real-bug-agent.json`: "Let's look at #41" (a bug with reproduction steps) through `Interpret`, `Gather`, `Recommend`, `Verify`, `Draft`, `Post`, all six with Claude Code (2.1.348), about 5 minutes. Read against the outcomes:

- `context.md`: all five sections; redundancy says where it looked (grep for "discount", synonyms, tests, other tracker items); prior rejection names the one `.out-of-scope` file and says it does not match.
- `recommendation.md`: bug / ready-for-agent with reasoning and a codebase summary saying "Already implemented? No."
- `verify.md`: reproduced with a scratch script outside the repository (`invoiceTotal = 20`, expected 18), names the code path `src/invoice.js` `invoiceTotal`; `main` left clean (checked: `git status` empty, one commit).
- `comment.md`: starts with the disclaimer; follows the fake AGENT-BRIEF.md (Summary, Current/Desired behaviour, Acceptance criteria, Key files).
- Fake tracker `items/41.json` after the run: labels `type: bug`, `triage: ready-for-agent`, the comment posted verbatim, item still open.
- Differences from the stand-in: `Interpret` wrote `item` as the number `41`, not the string `"41"` the prompt asked for (the trigger accepts both through `String()`); the real agent took no loop (the draft passed the first time), so the Draft loop is tested only by the stand-in (`draft-retry`).

## Counts

- `validate` runs: 2 standalone (`logs/01-validate.txt`: only P1, `logs/02-validate.txt`: valid, no warnings), plus the one inside each `check.sh`.
- `check.sh` runs: 3 (2 scripted: 19/21 then 21/21; 1 real agent: 1/1).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| Issue tracker + its config | `tracker` | `fixtures/tracker/` written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` (14 items: issues, external and collaborator PRs, a conflicted item, a needs-info item with a reply) |
| Codebase (glossary, ADRs, `.out-of-scope/`) | `repo` | `fixtures/repo-src/` → `repo/` made a git repository by `setup.sh`; its `node --test` passes on `main` |
| Label mapping | `labels` | given in path params; missing in `labels-asked`, `not-configured` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked by the source, not given) | `briefGuide`, `outOfScopeGuide` | `fixtures/guides/`, written for the eval |
| "grilling", "domain-modeling" skills | named in `prompts/Grill.md` | none: the stand-in plays them; not run with the real agent |

The scripted `Post` cannot change the fake (stand-ins do not reach the fixtures copy): scripted paths check `post.md` and `applied`; only the real path checks the tracker.

## Where the source was ambiguous, and what I decided

- **Invocation**: natural language → start parameter `request`, agent `Interpret` → `Route` (four modes). "What's ready for agents to pick up?" became a fourth mode `ready` (`ListReady`), as no section describes it.
- **"Unlabeled"** bucket = no *state* role (an item with only a category role counts; #51).
- **"needs-info returns to needs-triage once the reporter replies"**: out of run. The run stops at `needsInfo`; the reply starts a new run, whose `Gather` reads the prior notes (`resume` path).
- **Who decides grilling** ("if the request needs fleshing out"): the agent recommends (`needsGrilling`), the maintainer's direction form decides (`grill`).
- **Verify scope**: only for a bug or a PR heading to ready-for-agent, ready-for-human or needs-info; an enhancement issue and wontfix/needs-triage skip it. An `insufficient` verification is reported (in `verify.md`, used by Draft), not used to override the maintainer's chosen state.
- **Declined forms**: Direction and AskConflict declined → needs-triage applied, `status: "declined"` (tested on AskConflict; Direction's decline goes the same way, untested). AskBrief declined and Confirm declined → `unchanged` (a new end: the source names no non-success end; nothing is applied); Confirm cancel is tested. Pick declined → `shown`; AskLabels declined → `notConfigured`.
- **Unusual transitions**: checked only on overrides (the maintainer's own direction in a triage is not flagged); the allowed moves are the source's "State transitions" sentence; the flag is in the confirm form's message ("ask before proceeding").
- **Override wontfix**: the why is the maintainer's; Draft writes a short close comment with their note.
- **needs-triage**: "Optional comment if there's partial progress" → no comment.
- **Rejected enhancement**: when an `.out-of-scope` entry for the concept exists, it is updated (my OUT-OF-SCOPE.md fake says so).
- **Post's comment author/date** (`mara`, today) is my choice; the tracker fake has no API.

## Untested or listed only

- `Draft`'s loop bound (`failed` after 3 drafts): leads to the same root `failed` as `tracker-missing`.
- Direction declined, AskBrief declined: go the same way as the tested AskConflict decline and Confirm cancel.
- `failed` of Interpret, Buckets, ListReady, Recommend, Verify, Grill, ReadItem, Post: same root end as `tracker-missing`.
- No leaf has a `timeout`, so there is no `timedOut` route.
