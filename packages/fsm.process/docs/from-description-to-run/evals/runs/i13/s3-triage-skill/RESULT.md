# RESULT: triage skill → process `Triage`

One process, `processes/Triage` (24 leaves in 4 composites: `Attention`, `Session`, `Override`, `Apply`;
9 agent states). Mapping and goals: `MAPPING.md`.

## check.sh (scripted, every path): `logs/check/summary.txt`

```
PASS       asked-labels-none-picked (shown)
PASS       attention-pick (readyForAgent)
PASS       conflict-decline (cancelled)
PASS       draft-check-bound (checkFailed)
PASS       failed-missing-item (failed)
PASS       needs-info (needsInfo)
PASS       override-brief (readyForAgent)
PASS       override-nobrief (readyForAgent)
PASS       override-reject (cancelled)
PASS       pr-grill-human (readyForHuman)
PASS       resume-needs-triage (needsTriage)
PASS       session-unusual-reject (wontfix)
PASS       triage-agent (readyForAgent)
PASS       unconfigured (unconfigured)
PASS       wontfix-bug-redraft (wontfix)
PASS       wontfix-enhancement (wontfix)
PASS       wontfix-implemented (wontfix)
```

17/17 PASS, no AMBIGUOUS.

| Path | End | What it shows |
|---|---|---|
| triage-agent | readyForAgent | the main chain on bug #11, agent brief |
| pr-grill-human | readyForHuman | a collaborator's PR named explicitly (#7), grilling through `ask`, human brief |
| needs-info | needsInfo | verification `insufficient`, maintainer changes direction at Confirm, triage-notes template |
| wontfix-implemented | wontfix | already implemented (#13): comment points to `src/export.js`, no out-of-scope entry |
| wontfix-enhancement | wontfix | rejected enhancement (#12): `out-of-scope.md` + link, op `outOfScope` |
| wontfix-bug-redraft | wontfix | rejected bug (#18); the Draft check sends the work back once (disclaimer missing) |
| resume-needs-triage | needsTriage | prior triage notes + reporter reply (#15): `## Updated picture`; label only |
| conflict-decline | cancelled | two state roles (#16) → AskConflict; Direction declined |
| attention-pick | readyForAgent | the attention list; an unlisted pick (#7) twice, then #11 |
| asked-labels-none-picked | shown | labels missing → asked; "What's ready for agents…" list; nothing picked |
| unconfigured | unconfigured | labels missing, the maintainer declines |
| override-brief | readyForAgent | override of a wontfix item: unusual move approved, brief written |
| override-reject | cancelled | unusual override not confirmed |
| override-nobrief | readyForAgent | usual override, no brief: labels only |
| session-unusual-reject | wontfix | unusual move in a session rejected → Confirm again with the reason |
| draft-check-bound | checkFailed | the Draft check fails three times (#19) |
| failed-missing-item | failed | an item the tracker does not have (#404): Inspect fails |

## Real agent (step 5b): `logs/check/summary-claude-real-triage-agent.txt`

```
PASS       real-triage-agent (readyForAgent)
  agent    agent.Draft.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.Inspect.1.json: claude
  agent    agent.Interpret.1.json: claude
  agent    agent.Post.1.json: claude
  agent    agent.Recommend.1.json: claude
  agent    agent.Verify.1.json: claude
  not run by a real agent here: Grill List
```

Path `real-triage-agent` ("Let's look at #11"), ended `readyForAgent` as expected, first try, ~4 minutes.
Real outputs: Interpret `{mode: triage, issue: "#11"}`; Inspect `{kind: issue, stateRoles: [], categoryRoles: []}`;
Gather `implementedAt: ""`; Recommend `{bug, ready-for-agent}`; Verify `confirmed`; Post `["label","comment"]`.
What the files showed: context.md has all four sections, a long `Looked in:` line (code, tests, glossary, ADR,
PR branches, tracker list) and the off-by-one at `src/export.js:9`; recommendation.md reasons from the reproduction
and notes the interaction with PR #7 and #16; verify.md `Result: confirmed`, reproduced in a scratch clone with the
code path; comment.md starts with the disclaimer and follows AGENT-BRIEF.md's five sections in order, using the
glossary's terms (Row, Report, Export). The fake tracker's log holds one `label` op (add `type: bug`,
`agent-ready`, remove the other role labels) and one `comment` op, no close. The real agent took no loop (the first
draft passed): the Draft send-back loop is tested by the stand-in only (`wontfix-bug-redraft`, `draft-check-bound`).

Not run by a real agent: `List` (reads only), `Grill` (changes the repository: GLOSSARY.md/ADR commit; its
number of question rounds is the agent's choice, so a real path needs open-ended answers) — stand-in only.
Branches the real agent decides (Verify `insufficient`, Recommend's other states, Gather finding an implementation)
run with the stand-in only.

## Runs it took

- validate: 2 direct runs (P1-only after the chart, then `valid:` with no warning), plus one inside each check.sh run.
- check.sh: 4 runs — scripted all paths ×2 (16/17, then 17/17), scripted `real-triage-agent` ×1, claude `real-triage-agent` ×1.

## Outside resources and their fakes

| Resource | Fake |
|---|---|
| Issue tracker (issues + PRs, labels, comments, close) | `fixtures/bin/tracker` (+ `tracker.cjs`), data written by `setup.sh` from `processes/Triage/scripted/tracker.json`; every change appended to `tracker/log.jsonl` |
| Tracker config (PRs in scope, who is external) | `repo/docs/agents/issue-tracker.md` (collaborators bob, carol) |
| Codebase with glossary, ADRs, `.out-of-scope/`, tests, PR branches | `fixtures/repo-src/` → git repo `repo/` by `setup.sh` (branches `pr-7`, `pr-8`); bug #11 reproduces, tests pass on main and pr-7 |
| Label mapping (from /setup-matt-pocock-skills) | start parameter `labels` (object), label strings differ from role names |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | `fixtures/skill/`, short fakes written from what the source says; parameter `skillDocs` |
| Skills "grilling", "domain-modeling" | named in Grill's prompt with how to work without them; `Skill` in its tools |

## Where the source was ambiguous, and what I decided

- **Router**: `request` is a start parameter; an agent (`Interpret`) classifies it into attention / triage /
  override. "What's ready for agents to pick up?" is read as a listing → the attention mode, whose agent adds an
  `## Asked for` section.
- **Label mapping**: one object parameter without default; missing → a form whose message says to run
  `/setup-matt-pocock-skills`; decline → new end `unconfigured`.
- **"Unusual" transition**: leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state (reopening
  done work). Unlabeled counts as needs-triage during a session. The gate sits after Confirm (session) and on the
  override, guarding every route into Apply. Session reject → back to Confirm with the reason; override reject → `cancelled`.
- **"If needed" for grilling**: the maintainer decides, as a boolean on the Confirm form.
- **Verify then direction**: Direction (after Recommend) is provisional; Verify's report goes to a second form
  (Confirm) pre-filled with the first answer.
- **wontfix reason**: folded into the state choice: `wontfix-implemented` / `wontfix-rejected`, bug vs enhancement
  from the category.
- **needs-triage "optional comment if partial progress"**: partial progress = a grilling session ran
  (`progressNote`), else labels only. The `progressNote` branch has no path (listed untested).
- **Override**: keeps the item's category (the override names none); to wontfix it closes without a comment (no
  reason given); to ready-for-agent it asks whether to write a brief (field `writeBrief` on the confirmation form).
- **State role conflict**: checked where the item is first read (`Inspect`), for triage and override alike;
  the maintainer names the state that holds; the Apply step later removes the other state labels.
- **needs-info**: an end (the reporter's reply starts the work anew in a later run).
- **Declines**: Direction, Confirm, AskConflict, ConfirmOverride (decline or "cancel") and ConfirmOverrideMove (reject)
  all go to one new end `cancelled` that posts nothing (no non-success end of the source does nothing outside).
  Tested: Direction decline (conflict-decline), ConfirmOverrideMove reject (override-reject); the others listed here
  untested. Pick decline → `shown`; AskLabels decline → `unconfigured`; ConfirmSessionMove decline = reject.
- **Agent checks**: every agent value check except Draft fails at once (`failed`): one path
  (`failed-missing-item`, Inspect). Untested failing checks: Interpret, List, Gather, Recommend, Verify, Grill, Post
  (Post failing after a partial effect ends `failed` with `posted` naming what was done). Every agent's `timedOut`
  (10m) routes like `failed`: untested.
- **Disclaimer rule**: no honest input breaks it; the stand-in takes the loop for #18 (once) and #19 (to the bound).
