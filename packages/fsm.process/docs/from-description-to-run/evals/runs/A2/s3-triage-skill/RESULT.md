# RESULT: triage

One process, `processes/Triage`: 20 table leaves, 9 of them agent states, no code. It validates strictly, builds, passes 23 scripted paths and 2 paths with the real agent.

## Checks (`logs/check/summary.txt`, last scripted run)

- `validate: ok; build: ok`; `routes: ok (Triage 82 pairs, 38 covering routes)`; mapping lint: ok.
- `cases: 4 finding(s)`, `dataflow: 9 finding(s)`, `proof: Triage 8/15 ends`: contested below.
- 23 of 23 paths PASS. One `AMBIGUOUS` line: `gen-listed-1` checks less than `gen-listed-2` and `listing`, which cover its loop.
- 29 of 82 (state, event) pairs are in no trace, each on a covering route: the ones the check lists are `failed`, `revise` and `checkFailed` of agent states (its list is cut after twelve).
- Validate runs: 1 alone (step 2), plus one inside each check. Check runs: 1 `--static`, 2 full, 1 dry run of the real paths, 1 with the real agent, 1 `--mapping`.
- Diagram: `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `readyForAgent` | paths `smoke` (evaluated), `override` (role alone, no brief) |
| `readyForHuman` | path `human` |
| `needsInfo` | paths `info`, `conflict`, `real-info` |
| `needsTriage` | path `override-back` |
| `closedImplemented` | path `implemented`, without verification |
| `closedRejected` | paths `rejected` (enhancement, kept in `.out-of-scope/`), `unusual` (bug), `real-rejected` |
| `listed` | path `listing` |
| `notApplied` | path `refused` (the tracker refuses the comment) |
| `unconfigured`, `unmatched`, `notFound`, `unreachable`, `cancelled`, `checkFailed` | generated paths |
| `failed` | `proof.md` only: the engine sends it when an agent fails; every agent state routes it out |
| recommendation sent back | path `human` |
| grilling before verification refused, then rounds | path `smoke`; stopped by the maintainer in `info` |
| another outcome for an unusual move | path `unusual` |
| comment sent back for its missing disclaimer | path `info` |

## Real agent

`check.sh <work> claude real-rejected real-info` (`logs/check/summary-claude-real-rejected.txt`): both PASS, and together they run all nine agent states.

- **`real-rejected`, `closedRejected`.** The listing left out the collaborator's pull request #48 and #47, tagged #46 as a pull request, and was oldest first. The agent found `.out-of-scope/plugins.md` and recommended the rejection. It added #43 to that file, posted one comment starting with the disclaimer and linking the file, set `type: feature` and `wontfix`, and closed #43.
- **`real-info`, `needsInfo`.** It read the earlier notes and did not ask the version again. The verification ran the tests and several searches and found the detail insufficient. One grilling round settled 13 points, because the answers told it to take its own proposals. It updated `GLOSSARY.md` and wrote `docs/adr/0002-search-matches-literal-text.md`. The posted notes hold all 13 points and two specific questions, and #45 stayed open.
- No agent was sent back by a check. Differences from the stand-ins: real dossiers are longer, and the skills "grilling" and "domain-modeling" were absent, so it followed the prompt.
- **Found and fixed:** `Interpret` returned the whole request as `said`, which would count as the maintainer's note and cause a comment on a plain move to `needs-triage`. The prompt now forbids it. The scripted check was run again after this fix; the real agent was not.
- **Not run with the real agent:** the override branch, a pull request, a refusal by the tracker, an agent brief.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the checkout | `repo` | `fixtures/repos/notes`, with a real bug (#42), a sort already there (#44) and a rejected concept (#43) |
| the tracker | `tracker`, `trackerConfig` | `fixtures/bin/gh`: issues, pull requests, labels; #50 refuses comments, #47 has conflicting roles, #48 is a collaborator's |
| the label mapping | `labels` | labels that differ from the canonical names, in the paths |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `briefGuide`, `outOfScopeGuide` | short texts written from what the source says; the real ones were not given |

## Owner answers (`logs/owner-1.json`)

- override-unusual: flagged and asked, and the flag may be part of the confirmation. `ConfirmOverride` shows it: one question.
- already-implemented: the maintainer directs it; verifying and grilling are skipped by default. `Direct` proposes `apply`.
- needs-info-end: the run ends at `needsInfo`; a later run resumes from the notes.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "flag transitions that look unusual" | usual: out of `needs-triage` to any state; from no role or an answered `needs-info` to `needs-triage`, or further once evaluated; unusual: everything else | the transitions the source lists |
| "an unlabeled issue normally goes to `needs-triage` first" | the label is not set while the item is evaluated | the run itself is the evaluation |
| "Wait for direction" | one form, asked again after each piece of work, also offering "recommend again from my note" | the maintainer directs every step |
| "Grill (if needed)" | the verification proposes it, the maintainer decides | nothing says who judges the need |
| "For a bug … For a PR …" | an enhancement is verified by confirming the behaviour is missing | the source gives no check for one |
| "Optional comment if there's partial progress" | always after an evaluation; for an override only with a note | an evaluation is progress |
| "ask whether they want to write an agent brief" | asked for `ready-for-human` too | "same structure as an agent brief" |
| "exactly one category role" | an override also asks for the category | the item may have none |
| nothing on refusals | `unmatched`, `unreachable`, `notFound`, `cancelled`, `notApplied` | ends that change nothing, or say what was changed |
| nothing on limits | an agent's output is checked at most 3 times (2 for `Interpret`, `ReadItem`, `Apply`) | a loop without a person is bounded |

The later-step role: every form is for the maintainer, the only person in the run. Roles named by their act: "triage agent" (assumed).

## Departures and narrowing

- Whether a question is "specific and actionable", or was already resolved, no table can judge: it is asked in the prompts of `Gather`, `Grill` and `Compose`. The table checks only that the questions exist and are in the comment.
- `GLOSSARY.md`, the ADRs and `.out-of-scope/` are written in the checkout, not as outputs of the run. The rule sees the agent's record of them, not the files. They are not committed: the source does not ask it.
- The tracker's commands come from its config; only GitHub's `gh` has been tried.

## Contested findings

- **FLOW UNSET (9), all through `Interpret:itemNamed` → … → `RouteItem:overriding`.** No run takes this route: `itemNamed` sets `mode` to `triage`, and `RouteItem` sends `overriding` only for `override`, which only `moveAsked` sets, with `outcome`. `category` is set by `Direct` or `ConfirmOverride` on every real route. Setting blanks in `Interpret` would silence the lines and hide a real gap.
- **SET FAILS (4).** Three need an agent output that is absent (`said`, `stateRoles`), which the engine refuses first because they are required. The fourth needs an override without `outcome`, which `moveAsked` always sets.
- **Proof 8/15.** The seven unproved ends break at that same impossible step, and the walker judges stand-in rows without the variables their rules read. Each of the seven is reached by a passing scripted run.
- **Path files.** `smoke.json` was taken over (the generated one ended at `unreachable`), and ten more paths were written, since the generators could not pass `Gather` or `RouteItem`.
