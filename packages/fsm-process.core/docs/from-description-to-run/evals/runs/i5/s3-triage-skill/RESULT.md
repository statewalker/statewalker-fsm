# RESULT: s3-triage-skill → process `Triage`

Library: `processes/Triage` (one process; composites `Survey`, `Item`, `Override`, `Apply`; 20 leaves; 8 agent states:
`Interpret`, `Query`, `Assess`, `Verify`, `Questions`, `PlanOverride`, `Draft`, `Publish`). Mapping and goals: `MAPPING.md`.

## Scripted run (`check.sh .`, logs/check/summary.txt)

```
PASS       answer-declined (cancelled)
PASS       attention-done (shown)
PASS       attention-pick-brief (readyForAgent)
PASS       bug-insufficient (needsInfo)
PASS       conflict-role-only (needsTriage)
PASS       direction-declined (cancelled)
PASS       disclaimer-loop (readyForAgent)
PASS       grill-enough-notes (needsInfo)
PASS       grill-loop (readyForAgent)
PASS       no-mapping (noMapping)
PASS       not-triage (failed)
PASS       override-brief (readyForAgent)
PASS       override-declined (cancelled)
PASS       override-no-brief (readyForAgent)
PASS       pick-declined (cancelled)
PASS       pr-human (readyForHuman)
PASS       ready-list (shown)
PASS       reconsider-declined (cancelled)
PASS       request-declined (cancelled)
PASS       resume-progress (needsTriage)
PASS       wontfix-bug (wontfix)
PASS       wontfix-enhancement (wontfix)
PASS       wontfix-implemented (wontfix)
```

23/23 PASS, no AMBIGUOUS, no VACUOUS. Coverage: every end (`shown`, `readyForAgent`, `readyForHuman`, `needsInfo`,
`wontfix` ×3 reasons, `needsTriage` ×2, `noMapping`, `cancelled`, `failed`), both loops (grill: `grill-loop` repeats the
same answer "not sure" twice, then shapes; `grill-enough-notes` exits by "enough"; disclaimer: `disclaimer-loop`
drafts twice), and one decline per form (`request`, `pick`, `direction`, `reconsider`, `answers`, `confirm`).
The `confirmBrief` form is declined nowhere: its decline maps to the same `cancelled` as `confirm`
(`override-declined`), and it is answered on `override-brief` / `override-no-brief`.

## Real agent (`check.sh . claude real-grill-notes`, logs/check/summary-claude.txt)

```
PASS       real-grill-notes (needsInfo)
```

Path: "Let's look at #43" (one-sentence "Dark mode for reports"), maintainer directs enhancement / needs-info with
grilling, answers round 1 (on-screen only, follow the OS setting), then "enough". Agents: Interpret, Assess, Questions ×2,
Draft, Publish. What the files show (copies in `logs/real-agent-output/`):
- `context.md` has the four sections, lists every place searched (glossary, README, ADR 0001, each `src/` file,
  a repo-wide grep) and finds no prior rejection: matches the `Assess` outcome.
- `recommendation.md` starts `Category: enhancement` / `State: needs-info` / `Already implemented: no`, with
  reasoning and a codebase summary.
- `Questions` round 1 asked about scope; round 2 did not re-ask it and noticed that the codebase has no report view at all.
  It updated `GLOSSARY.md` (Report view, PDF export) and added `docs/adr/0002-report-colours-follow-os.md` in the
  fake repo (`repo.diff`): "updating GLOSSARY.md/ADRs inline" done for real.
- `comment.md` starts with the disclaimer, follows the Needs-info template exactly, puts the grilling decisions under
  "established so far" and asks four specific questions of @sam.
- The fake tracker's `issues/43.json`: labels `type: enhancement`, `status: needs info` (needs-triage removed), the
  comment appended verbatim, issue left open: matches the `Publish` outcome.
- Where the real agent went another way than the stand-in: nowhere in the route. Its content is richer (the stand-in
  asks two canned questions per round, the real agent asked four and changed them between rounds). The disclaimer loop
  is never taken by the real agent (it always writes the disclaimer); only the stand-in takes it, on `disclaimer-loop`
  (issue #7, whose reporter asks for "no AI boilerplate").

Untested: `timedOut` of `Questions` (→ `Answer`) and `Draft` (→ `CheckDraft`); the `failed` routes of `Query`,
`Assess`, `Verify`, `Questions`, `PlanOverride`, `Draft`, `Publish` and the 3rd-draft `failed` of `CheckDraft` all lead to the
root `failed` end, tested once through `Interpret` (`not-triage`). `Verify:notReproduced` (→ `Reconsider`, same as
`insufficient`) has no path of its own.

## Runs it took

- `validate`: 2 (1: only P1 as expected after the chart; 2: `valid: Triage`, no warnings).
- `check.sh`: 4 (scripted 22/23 with one wrong path expectation, scripted 23/23, real agent 1/1, scripted 23/23 again after pinning the loop states' visits on every path).
- `inspect`: 1.

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| Issue tracker + config (label mapping, `prsInScope`, collaborators) | `tracker` | `fixtures/tracker/` built by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` (10 items: #7, #42–#50) |
| Tracker with no label mapping | `tracker` | `fixtures/tracker-unmapped/` (same items, `labels` removed) |
| The codebase (glossary, ADRs, `.out-of-scope/`, code, tests) | `repo` | `fixtures/repo/` (git-initialised by `setup.sh`) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked by the source, not given) | `agentBriefDoc`, `outOfScopeDoc` (optional) | not given; the `Draft` prompt carries a fallback structure |
| Skills "grilling", "domain-modeling" | named in the `Questions` prompt | the stand-in |
| `/setup-matt-pocock-skills` | told to the user in `notice.md` | — |

## Where the source was ambiguous, and what I decided

1. **Interpreting the request.** "Interpret the request and act" → a form for the request text plus an agent
   classifier (`attention`, `ready`, `triage`, `override`); a request that is none of these fails the run.
2. **"What's ready for agents to pick up?"** has no section of its own; it is treated as a survey with one bucket
   (ready-for-agent), followed by the same pick.
3. **"Let the maintainer pick"**: the picked item goes into the full triage of that item (`Survey` → `Item`).
4. **Missing label mapping** is checked first (`Interpret`), not when labels are applied, so nothing is done before the
   user is told to run `/setup-matt-pocock-skills`; the run ends `noMapping`.
5. **Role conflict** ("flag it and ask the maintainer before doing anything else"): `Assess` only reads, then the
   direction form leads with the conflict and the maintainer's chosen state resolves it. No separate form.
6. **Unusual transitions** ("flag … and ask before proceeding"): flagged by `Assess`, shown first in the same direction form.
7. **Gather + Recommend** are one agent state (`Assess`); "Wait for direction" is the form `Direct`.
8. **Verify** runs for bugs and PRs only, and not when the maintainer chose wontfix. A failed or insufficient
   verification is reported to the maintainer (`Reconsider`), who keeps or changes the state ("a strong needs-info
   signal" is shown, not applied automatically).
9. **"Grill (if needed)"**: the maintainer decides, with a `grill` box in the direction form (default off). Grilling is a
   loop of agent rounds and maintainer answers that the maintainer can end with "enough".
10. **Quick override** does not write needs-info notes or a human brief (it applies the role only), except that
    ready-for-agent asks whether to write an agent brief (as the source says), and wontfix closes with a comment chosen
    as in triage (implemented / rejected bug / rejected enhancement).
11. **needs-triage "optional comment if there's partial progress"**: a progress comment is written exactly when the
    maintainer wrote notes in the direction form; otherwise only the role changes.
12. **The disclaimer rule** is checked in code before posting; a comment without it goes back to `Draft` with the reason,
    at most 3 drafts, then `failed`.
13. **"Every comment or issue posted"**: the process never opens new issues, so only comments are checked; the
    `.out-of-scope/` entry is a repo file, not a tracker post, so it is not required to carry the disclaimer.
14. **Declined forms** all end `cancelled` (the source names no end for a maintainer who walks away).
15. **Rejected enhancement resembling a prior rejection**: the entry reuses the existing `.out-of-scope/` file and adds
    the request to it (OUT-OF-SCOPE.md was not available).
16. Frontmatter `disable-model-invocation: true` is out of scope (the skill's own runtime).
