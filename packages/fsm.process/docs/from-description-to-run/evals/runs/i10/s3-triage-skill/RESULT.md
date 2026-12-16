# RESULT — Triage skill as an FSM process

Library: `processes/Triage` (one process; composites `Attention`, `Assess`, `Override`; 24 leaves;
10 agent states: Interpret, ListAttention, Query, Gather, Recommend, Verify, GrillRound, Plan, Draft, Post).

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       attention-none (shown)
PASS       attention-pick (needsTriage)
PASS       brief-agent (readyForAgent)
PASS       conflict-needs-triage (needsTriage)
PASS       draft-bound (checkFailed)
PASS       gather-failed (failed)
PASS       grill-human (readyForHuman)
PASS       grill-repeat (readyForHuman)
PASS       interpret-bad (failed)
PASS       labels-form (answered)
PASS       needs-info-redraft (needsInfo)
PASS       override-brief (readyForAgent)
PASS       override-decline (cancelled)
PASS       override-plain (readyForHuman)
PASS       override-wontfix (wontfix)
PASS       post-bad (failed)
PASS       query (answered)
PASS       recommend-bad (failed)
PASS       unclear-repeat (shown)
PASS       unconfigured (unconfigured)
PASS       unusual-repeat (needsInfo)
PASS       wontfix-implemented (wontfix)
PASS       wontfix-reject-bug (wontfix)
PASS       wontfix-reject-enhancement (wontfix)
```

24/24 PASS, no AMBIGUOUS line.

## Real agent (step 5b) — `logs/check/summary-claude.txt`

```
PASS       real-reject-enhancement (wontfix)
```

Path `paths/real-reject-enhancement.json`: "Let's look at #3" (an XML importer request that resembles
`.out-of-scope/xml-import.md`), maintainer directs `enhancement` / `wontfix-rejected`, no grilling.
Six real agent states (Interpret, Gather, Recommend, Verify, Draft, Post), about 90 s in all.
End: `wontfix`, route as the stand-in's.

What the files showed, against the outcomes in MAPPING.md:
- `context.md`: all four sections; redundancy lists every place looked (GLOSSARY, README, src/*, test.js,
  ADR, a repo-wide grep) — "Not found"; prior rejection names `.out-of-scope/xml-import.md` and quotes it.
- `recommendation.md`: `enhancement` / `wontfix-rejected` with reasoning, a codebase summary and
  "Already implemented? No" — the same as the stand-in's judgment for #3.
- `verify.md`: for an enhancement the agent checked the request's premise (no importer exists) in a
  temporary clone, ran `npm test`; `confirmed`.
- Tracker fake (`fixtures/tracker/log.jsonl` of the run): one `label` op (adds `kind/enhancement`,
  `triage/wontfix`), one `comment` op whose body starts with the disclaimer and links
  `.out-of-scope/xml-import.md`, one `close` op. No other ops.
- Repository fake: `#3 (2026-11-04)` added to the Requests of the *existing* `.out-of-scope/xml-import.md`
  (per the OUT-OF-SCOPE.md fake: one file per concept), committed.
- The real agent took no loop: the Draft disclaimer check passed first time. The loop is tested only
  by stand-ins (`needs-info-redraft`: fails once; `draft-bound`: reaches the bound).
- Branches run with the stand-in only: every other end (readyForAgent, readyForHuman, needsInfo,
  needsTriage, shown, answered, unconfigured, cancelled, checkFailed, failed), grilling (GrillRound
  never ran with the real agent, so the `Skill` calls for "grilling"/"domain-modeling" are untested
  live), the override composite (Plan), ListAttention and Query.

## Runs it took

- `validate`: 2 direct runs (`logs/01-validate.txt`: only P1; `logs/02-validate.txt`: `valid: Triage`, no
  warnings) + 3 inside check.sh.
- `check.sh`: 2 scripted (first: 24 PASS + 2 AMBIGUOUS; second: 24 PASS, clean) + 1 real
  (one more real attempt was stopped by me after seconds, before any end: a tool time limit, see LOG.md).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| issue tracker (items, labels, comments, close; tracker config: PRs in scope, collaborators) | `tracker` | `fixtures/tracker/tracker.mjs` (CLI: config, list, show, label, comment, close; appends `log.jsonl`), data from `processes/Triage/scripted/tracker.json` copied by `fixtures/setup.sh` |
| codebase (git, GLOSSARY.md, ADRs, `.out-of-scope/`) | `repo` | `fixtures/repo/`, `git init` + branch `pr-5` (the PR #5 diff) in `setup.sh` |
| label mapping ("should have been provided to you") | `labels` | path params (`role=label` lines) |
| AGENT-BRIEF.md (linked, not given; Draft works from it) | `briefGuide` | `fixtures/docs/AGENT-BRIEF.md`, a short fake written from what the source says (durable briefs) |
| OUT-OF-SCOPE.md (linked, not given; Draft/Post work from it) | `scopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`, a short fake (one file per concept, Decision + Requests) |
| skills "grilling", "domain-modeling" | — | not installed; GrillRound's prompt says how to grill without them |
| `/setup-matt-pocock-skills` | — | named in AskLabels' message only (out of run) |

## Where the source was ambiguous, and what I decided

1. **Request interpretation.** "Interpret the request and act" → agent `Interpret` whose trigger routes by
   `mode` (attention / query / triage / override / unclear). An unclear request asks the maintainer again
   (a person's loop; tested with the same answer twice, `unclear-repeat`).
2. **"What's ready for agents to pick up?"** is an invocation example with no section of its own: made a
   `query` mode (agent `Query`, end `answered`).
3. **Missing label mapping** ("tell the user to run /setup-matt-pocock-skills"): a later step needs it, so
   it is a parameter; missing → a form with the notice that also takes the mapping; its decline ends on a
   new end `unconfigured` (the source's own condition).
4. **Who decides to grill.** "If the request needs fleshing out" names no decider: the maintainer ticks
   `grill` in `Settle` (the form after verification, which also confirms/changes the direction). A round
   loop with no fixed end: the agent ends it by asking nothing more, the maintainer by "enough" or empty
   answers; a declined grilling form counts as "enough".
5. **"Unusual" transitions.** The source gives the usual machine; I count an unlabeled item and a needs-info
   item with a reporter reply as needs-triage (they are being (re)evaluated), and staying put as usual.
   Anything else asks the maintainer (`ConfirmUnusual`; reject sends back to `Settle`). In an override the
   flag is a line of `plan.md`, shown in the confirmation the source already demands.
6. **Verify for an enhancement** (the source only says bug and PR): check the premise the request
   describes. The real agent did exactly that.
7. **needs-triage "optional comment if there's partial progress"**: no comment is posted (left out).
8. **Override comments.** ready-for-agent: brief only if the maintainer says yes (the source's question);
   wontfix: a short polite closing comment (the source requires a comment on every wontfix close but the
   override has no "why"); other states: none.
9. **Reporter replies** are `out of run`: the run ends `needsInfo`; a later run sees the reply (`Gather`'s
   `replied`), which also makes the needs-info → needs-triage return a usual transition.
10. **"Every comment or issue posted"**: nothing in the skill posts a new issue; the disclaimer is checked
    on every comment (bounded: 3 drafts, then `checkFailed`, nothing posted).
11. **wontfix reasons** are part of the state choice (`wontfix-implemented`, `wontfix-rejected`), and a
    rejected item's category picks the bug or enhancement treatment.
12. **The tracker is a fake CLI**, not `gh`: the prompts name `node <tracker>/tracker.mjs`.

## Declines

| Form | Decline goes to | Tested |
| --- | --- | --- |
| AskLabels | `unconfigured` | `unconfigured` |
| PickItem | `shown` (picking none) | `attention-none` |
| ConfirmOverride | `cancelled` | `override-decline` |
| AskRequest, AskConflict, Direction, Settle | `cancelled` (same end, `cancelledAt` tells them apart) | shared with `override-decline`, not run |
| ConfirmOverride choice `cancel` | `cancelled` (`cancelledAt: ConfirmOverride (cancel)`) | not run |
| ConfirmUnusual | `reject` → back to Settle | not run (the `reject` answer is, in `unusual-repeat`) |
| GrillAnswers | `enough` → Outcome | not run (`enough` is, in `grill-repeat`) |

## Untested

- `timedOut` on every agent state (routed like `failed`, to the root end `timedOut`).
- Trigger checks no honest stand-in input breaks: ListAttention (bucket headings), Gather (sections,
  kind, state), Verify (value list), Plan (`Unusual:` line, kind, category). Tested checks: Interpret
  (`interpret-bad`), Recommend (`recommend-bad`), Draft (`needs-info-redraft`, `draft-bound`), Post
  (`post-bad`); a missing item through a throwing stand-in (`gather-failed`).
- Agent failure in ListAttention, Query, Recommend, Verify, GrillRound, Plan, Draft, Post: all lead to the
  same root `failed` as Gather's (tested once).
