# RESULT — s3-triage-skill (skill variant c)

Process library: `processes/Triage` (one root process; composites `Attention`, `Review`, `Override`, `Apply`; 27 leaves, 7 agent states: Interpret, Survey, Gather, Verify, Grill, Draft, Post).

## Scripted paths (`logs/check/summary.txt`)

```
PASS       attention-empty (empty)
PASS       attention-grill-agent (applied)
PASS       attention-unpicked (unpicked)
PASS       bug-needs-info (applied)
PASS       conflict-needs-triage (applied)
PASS       direction-declined (cancelled)
PASS       draft-bound (checkFailed)
PASS       interpret-bound (checkFailed)
PASS       override-brief (applied)
PASS       override-unusual-rejected (notApproved)
PASS       post-locked (failed)
PASS       pr-ready-human (applied)
PASS       restate-rejected-bug (applied)
PASS       unconfigured (unconfigured)
PASS       wontfix-implemented (applied)
PASS       wontfix-rejected-enhancement (applied)
```

16/16 PASS, no AMBIGUOUS.

## Real agent (`logs/check/summary-claude-real-rejected-enhancement.txt`)

```
PASS       real-rejected-enhancement (applied)
  agent    agent.Draft.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.Interpret.1.json: claude
  agent    agent.Post.1.json: claude
  agent    agent.Verify.1.json: claude
  not run by a real agent here: Grill Survey
```

Path `paths/real-rejected-enhancement.json` ("Let's look at #21", the maintainer answers wontfix-rejected / enhancement), with the real `claude` CLI: ended `applied` by the expected route (Interpret → Gather → Direction → Verify → Settle → Draft → Record → Post), no loop taken (no send-back, no revise). It passes through Post, the only agent state changing the outside system; the fake's log shows `label` (add `wontfix`, `type: feature`; remove the other state labels), `comment` (body starting with the disclaimer) and `close` on #21.

What the files showed, against the outcomes:
- `recommendation.md`: all five sections; `Already implemented: no` with every place it looked (src/, test/, a repository-wide search, the PR branches); matched `.out-of-scope/themes.md` and reasoned that #21 is broader than its earlier request #3. Prior triage notes: none (true).
- `verification.md`: `Result: not-applicable`, with what it ran (`tracker view`, clone, grep).
- `comment.md`: disclaimer first, polite, links `.out-of-scope/themes.md`, invites a new argument.
- `outOfScopeEntry`: slug `themes` — it added #21 to the existing entry, as the OUT-OF-SCOPE.md fake asks, rather than a new file; `Record` wrote `.out-of-scope/themes.md` with both requests.
- Differences from the stand-in: richer text; it also ran `tracker view 3` (the entry's earlier request, not in the fake: it said so in recommendation.md). Nothing of the fake's mechanics leaked into what the maintainer is shown.
- Untested with a real agent: Survey, Grill (and its `ask` rounds), the Interpret/Draft revise loops (they guard rules no honest input breaks), the locked-item failure of Post.

## Counts

- `validate`: 3 standalone runs (`logs/01..03-validate.txt`: P1/A3 only → one P11 warning → valid), plus the validate inside each `check.sh` run.
- `check.sh`: 4 runs — 2 full scripted runs (10/16 PASS, then 16/16 PASS), 1 scripted dry-run of the real path, 1 real-agent run (PASS).
- Wall time: 23:29:06 → 23:48:09.

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| Issue tracker (issues, PRs, labels, comments, close, config: PRs in scope, collaborators) | `tracker` (command, default `tracker`) | `fixtures/bin/tracker` → `tracker.cjs` over `tracker/tracker.json`, every call in `host/log.jsonl`; `tracker-empty` is the variant with no items. Locked items refuse comments (the switch: `locked: true`, visible to the agent in `view`). Source of truth: `processes/Triage/scripted/tracker.json`. |
| Codebase (GLOSSARY.md, ADRs, `.out-of-scope/`, PR branches, `npm test`) | `repo` | `fixtures/repo`, built by `setup.sh` (git, fixed dates; `main`, `pr-30` fixing pagination with a test, `pr-31` a collaborator's WIP) |
| Label mapping ("should have been provided to you") | `labels` | path params (non-canonical strings: `type: bug`, `agent ready`, …), or asked by `AskLabels` |
| AGENT-BRIEF.md | `briefGuide` | `fixtures/docs/AGENT-BRIEF.md`, written from the source's words ("durable agent briefs"); sections Summary, Context, Acceptance criteria, Out of scope (my assumption) |
| OUT-OF-SCOPE.md | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`: one file per concept, `<slug>.md`, add to an existing entry, link by path (my assumption) |
| The request typed after `/triage` | `request` | path params |

## Ambiguities of the source and what I decided

- **Router.** The four example requests are read by an agent (`Interpret`) into `attention`, `item`, `override` or `unknown`; `unknown` asks the maintainer to restate (`Restate`, asked until given). "What's ready for agents to pick up?" matches no section of the source (the attention buckets exclude `ready-for-agent`), so it is `unknown` here.
- **Label mapping missing** ("tell the user to run /setup-matt-pocock-skills"): a notice plus a form asking for the seven label strings; its decline ends `unconfigured`. Placed first, before the first step reading labels.
- **Order of a single triage.** Gather (context + redundancy + prior rejection + prior notes, one agent checklist) → conflict flag → Direction (the maintainer's "direction" after the recommendation) → Verify → Settle (a second form: confirm or change the state after the verification, and whether to grill: the source says verification "insufficient" is a needs-info signal, but it comes after the direction) → Grill when asked → Apply.
- **"Grill (if needed)"**: the maintainer decides, in `Settle` (`grill` boolean, default false). Grill is one agent turn asking rounds through `ask`; ADR changes are listed in `grill.md` (`## ADR changes`), the glossary is an output file `GLOSSARY.md` (a file of the user's project, at the same path). No ADR files are written.
- **Conflicting state roles** ("flag it and ask the maintainer before doing anything else"): asked right after Gather, which is where the labels are first read for a picked item; for an override, the conflict is flagged in `plan.md`, which the maintainer always confirms.
- **Unusual transitions.** Usual: from unlabeled or `needs-triage` to any state, `needs-info` → `needs-info`/`needs-triage`, any state to itself. Everything else is unusual and asks for approval (`Apply/Confirm`), on the review and override routes alike. Reject or decline → `notApproved` (nothing on the tracker). The pattern would send a review back to its choice; I end instead, since the maintainer can rerun.
- **Quick override.** "Confirm what you're about to do (role changes, comment, close)" → `Confirm` always asked for an override, showing `plan.md`. An override writes no comment except the optional brief for ready-for-agent; an override to `wontfix` closes without a comment; an override to `needs-info` posts no notes (no questions are known). The category role is kept as it is.
- **`needs-triage` "Optional comment if there's partial progress"**: no comment (left out).
- **Wontfix kinds** folded into the state choice (`wontfix-implemented`, `wontfix-rejected`; rejected + category gives the bug/enhancement comment).
- **Rejected enhancement**: the agent returns the entry (`outOfScopeEntry`), a code state (`Record`) writes `.out-of-scope/<slug>.md` in the run's files (the user's project path). No commit to the repository.
- **`needs-info` reply** ("returns to needs-triage once the reporter replies"): the reporter is out of run; the run ends `applied` with the notes posted; their reply makes the item show in the attention bucket of a later run (Survey's bucket 3), whose triage starts anew.
- **"Every triaged issue should carry exactly one category role and one state role"**: `Plan` adds the target's labels and removes every other state label and the other category label; `Post`'s check verifies it. When the category is unknown (an override on an item without one), the category is left untouched.
- **PRs.** Same chart; `kind` drives the prompts (diff in Gather, checkout + tests in Verify, "next step on the diff"/"ready to merge" in Draft). Discovery excludes collaborators' PRs (tracker config); a named PR is always triaged.
- **Senders assumed**: the triager agent sends its checks' events; the `tracker` role is a participant of Survey/Gather/Post only. Grill's questions are addressed to the maintainer (`ask`).
- **Checks failing at once.** Survey, Gather, Verify and Grill malformed outputs end `failed` at once (no revise loop): only Interpret and Draft have bounded revise loops (3 tries → `checkFailed`).

## Declines and failures not given their own path

- Declines all lead to `cancelled` (Restate, Resolve, Direction, Settle) — one path (`direction-declined`); `AskLabels` → `unconfigured` (path), `Pick` → `unpicked` (path), `Confirm` → `notApproved` (path, by reject), `AskBrief` decline → goes on without a brief (untested).
- `failed` paths: `post-locked` (the tracker refuses the comment on a locked item; `posted` shows labels applied, no comment). Not tested: Gather/Verify/Grill/Survey failing (no honest input breaks their format; the stand-ins throw only when an item cannot be read), and every agent `timedOut`.
- Wrong-once agent checks: Draft (`bug-needs-info`, the disclaimer left out once — a rule no honest input breaks, the stand-in takes the loop keyed on #7 in `draftSlips`; untested with the real agent); bounds: `interpret-bound` (stand-in returns a malformed reading for an item the tracker lacks), `draft-bound` (#50). Untested wrong-once: Survey, Gather, Verify, Grill, Post format checks.
