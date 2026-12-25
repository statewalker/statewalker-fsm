# RESULT — `triage` skill as the FSM process `Triage`

## Runs

`logs/check/summary.txt` (scripted, every path): **23/23 PASS**, no AMBIGUOUS.

```
PASS apply-rejected (failed)            PASS needs-info-bug (applied)
PASS attention-decline (listed)         PASS override-brief (applied)
PASS attention-pick-grill-agent (applied) PASS override-no-brief-rejected (cancelled)
PASS conflict-decline (cancelled)       PASS override-unusual-approve (applied)
PASS conflict-ready-for-agent (applied) PASS override-unusual-reject (cancelled)
PASS draft-check-failed (checkFailed)   PASS pr-ready-for-human (applied)
PASS draft-fix-once (applied)           PASS ready (listed)
PASS interpret-asks (listed)            PASS resume-rejected-enhancement (applied)
PASS interpret-check-failed (checkFailed) PASS unconfigured (unconfigured)
PASS item-missing (failed)              PASS unusual-reject-twice (applied)
PASS labels-given-later (listed)        PASS wontfix-implemented (applied)
                                        PASS wontfix-rejected-bug (applied)
```

`logs/check/summary-claude-real-pr-ready-for-human.txt` (real agent, Claude CLI): **PASS real-pr-ready-for-human (applied)**; agent states run by `claude`: Interpret, ReadItem, Investigate, Verify, Draft, Apply. Not run by a real agent: Grill, ListReady, Survey.

Counts: `validate` run by hand 3 times (+1 inside each check.sh); `check.sh` 4 times (2 scripted full, 1 scripted dry run of the real path, 1 real).

## Real agent (step 5b)

Path `paths/real-pr-ready-for-human.json`: "Let's look at #5", an external PR with `prsInScope` true; the maintainer directs and confirms `bug` / `ready-for-human`.
- End `applied`, route Interpret → ReadItem → Investigate → Direction → Verify → Decide → Draft → Apply, as the stand-in.
- Verify copied the repo to `scratch/repo`, ran `test.sh` before (fails, `[2,3,4]`) and after applying the diff (`ok`): `confirmed`, `codePath` `src/paginate.js (pageOf)`.
- The fake tracker's log shows one comment (starting with the disclaimer, a full agent brief with `### Why not delegated`), one label edit (`+human-ready +type:bug −triage`), no close.
- Differences from the stand-in: the real agent's brief is far richer (a before/after table, acceptance criteria as concrete `pageOf` calls) and noticed that the PR description misstates the symptom (the repeated card is the previous page's last, and page 0 is empty). No loop was taken (none is forced by honest input on this path). Nothing of the fake's mechanics (`.server/`, `log.jsonl`) leaked into what the maintainer is shown.

## Outside resources and fakes

| Resource | Fake |
| --- | --- |
| issue tracker (parameter `tracker`) | `fixtures/tracker/` written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`; CLI `fixtures/bin/tracker` (list, view, config, edit, comment, close) logging every call to `tracker/log.jsonl`; switch `.server/reject-label` (item #13) makes a label edit fail |
| repository (parameter `repo`) | `fixtures/repo/` (GLOSSARY.md, ADRs, `.out-of-scope/custom-themes.md`, `src/`, `test.sh` failing on `main` by design: the bug PR #5 fixes), git-initialised by `setup.sh` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | start parameters `agentBriefDoc`, `outOfScopeDoc`; short fakes in `fixtures/docs/` stating the headings and file shape the checks use |
| Skills "grilling", "domain-modeling" | none; the Grill prompt says how to work without them |
| The label mapping (`/setup-matt-pocock-skills`) | start parameter `labels`, no default |
| "issue-tracker config" (PRs in scope) | start parameter `prsInScope` (default false); who is external: the fake's `config.internalAssociations` |

## Ambiguities and decisions

- **Modes**: `request` start parameter interpreted by the `Interpret` agent (it may `ask` the maintainer once per try); "What's ready for agents to pick up?" became its own mode `ready` (`ListReady`), though the source only lists it as an example.
- **"Unusual" transition**: read as leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state, unless the maintainer already confirmed that target. Applied to both a triage's choice and an override (rule "at any time": both setters of `targetState` go through `Unusual`).
- **Rejecting an unusual transition**: back to `Decide` with the reason in a triage; in an override (no choice form) to `cancelled` (`status: "rejected"`).
- **Two maintainer forms in a triage**: `Direction` (after the recommendation: "wait for direction") and `Decide` (after the verification, confirming or changing the outcome and saying whether to grill), per people.md "a report written after the form goes to a second form". The wontfix reason is folded into the outcome choice (`wontfix-implemented`, `wontfix-rejected`); rejected bug vs enhancement follows the category.
- **"If the request needs fleshing out"**: the maintainer decides in `Decide.grill`; its default is `Verify`'s `grillAdvised`.
- **Verification of an enhancement issue** (source silent): check the described current behaviour against the code.
- **A named PR when PRs are not in scope** (source silent): triaged anyway.
- **needs-info and the reporter's reply**: the reply starts the work anew (bucket 3 of "Show what needs attention"), so `needs-info` ends the run at `applied` (waits.md); the reporter is `out of run`.
- **Override's category**: kept from the item; an uncategorised item keeps none (Apply's check then asks only for the state role) — untested.
- **Override confirmation** ("Confirm what you're about to do") is `ConfirmActions`, showing `actions.md`; a triage applies after `Decide` without a further confirmation.
- **Declines**: `AskLabels` → `unconfigured` (the source's condition); `Pick` → `listed` (the list was shown); `AskBrief` → on without a brief; `ResolveConflict`, `Direction`, `Decide`, `ConfirmUnusual`, `ConfirmActions` → `cancelled` (`status: "withdrawn"`; nothing outside done). Path `conflict-decline` covers the cancelled declines; `Direction`, `Decide`, `ConfirmUnusual` declines are untested (same end).
- **Bounds** (source gives none): `Interpret` and `Draft` checks: 3 tries, then `checkFailed`.
- **Assumed senders**: none beyond the Cast (agent outputs checked by triggers; forms by the maintainer).

## Untested

- Shape checks of Survey, ListReady, ReadItem, Investigate, Verify, Grill that end on `failed`: no honest input breaks them (listed, not pathed). `failed` is pathed once through `item-missing` (ReadItem) and once after the effect (`apply-rejected`).
- `timedOut`: no state has a timeout.
- Grill's repository edits (GLOSSARY.md/ADRs) and Survey/ListReady were not run by the real agent.
