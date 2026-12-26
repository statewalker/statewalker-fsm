# MAPPING: the triage skill → `Triage`

One root process, `Triage`. The source is an agent skill: its agent is one role (triage agent), "tell / ask the maintainer" are forms.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | (engine) decision on the `labels` parameter; missing: `notice.md`, end `unconfigured` |
| "describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work (router); sets `mode` |
| "Query the issue tracker" (three buckets; "Discovery surfaces only *external* PRs") | `Attention/Collect` | agent work |
| "present three buckets, oldest first … tag each line `[PR]` or `[issue]` … Show counts and a one-line summary per item" | `Attention/Overview` | composed file `overview.md`; counts, order and tags are data |
| "Let the maintainer pick" | `Attention/Pick` | a person's step |
| "What's ready for agents to pick up?" | `AnswerQuestion` | agent work, `answer.md` |
| "Resolve a bare `#42` to an issue or PR"; labels, author, "an explicitly named PR is always triaged regardless of author" | `ReadItem` | agent work; no external filter here |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `ResolveConflict` | a person's step, before both modes |
| "Triage a specific issue" / "Quick state override … Skip grilling" | `Route` | (engine) decision on `mode` |
| "**Gather context.** Read the full issue or PR … Run two checks" | `Evaluate/Gather` | agent work, one state's checklist: item, notes, codebase, redundancy, prior rejection |
| "**Recommend.** Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate/Recommend` | agent work, `recommendation.md` |
| "Wait for direction" | `Evaluate/Direct` | a person's step; shows the recommendation, where the agent looked, resembling rejections, the updated picture |
| "**Verify the claim.** Before any grilling" | `Evaluate/Verify` | agent work, `verification.md` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Evaluate/Decide` | a person's step showing the report; "Grill (if needed)" is decided here |
| "call the Skill tool twice, for "grilling" and "domain-modeling" … updating `GLOSSARY.md`/ADRs inline" | `Evaluate/Grill` | agent work, edits the glossary and ADRs in the checkout |
| "a round of questions at a time" | `Evaluate/AnswerRound` | a person's step |
| "flag transitions that look unusual and ask before proceeding" | `CheckMove`, `ConfirmUnusual` | decision, then a person's step |
| "with the comment depending on *why*"; "Optional comment if there's partial progress" | `Prepare` | (engine) decision: what the move still needs |
| wontfix asked for without its why | `AskWhy` | a person's step (assumed) |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `AskBrief` | a person's step |
| "**Apply the outcome:**" the comment per state | `Compose` | agent work, `comment.md`, `rejection.md` |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Plan`, `ConfirmPlan` | composed file `plan.md`; an approval, quick override only |
| post, "apply the role", "write to `.out-of-scope/`, link to it from a comment, then close" | `Apply` | agent work on the tracker and the checkout |
| the state the item is left in | `Settle` | (engine) decision, one end per state |

`Evaluate` groups states sharing files and variables; `Attention` shares `items` and `overview.md`. The ten states from `CheckMove` to `Settle` were first a composite, which `validate --strict` refused (D5: 6 cells shared, 19 crossing): they stay flat at the root.

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Every comment or issue posted … **must** start with this disclaimer" | `Compose`'s rule (`startsWith`); `Apply` posts the file verbatim |
| "a PR is an issue with attached code … a few deltas" | `kind`, read by `Gather`, `Verify`, `Grill`, `Compose`, `Apply` (their prompts carry the deltas) |
| "If this repo treats external pull requests as a request surface"; "the tracker config defines who counts as external" | parameters `prsInScope`, `externalRule` |
| "The actual label strings … may differ" | parameter `labels`, used by `Collect`, `AnswerQuestion`, `ReadItem`, `Plan`, `Apply` |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply`'s rule, on the labels read back |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `needsInfo` ends the run (the reply starts the work anew: bucket 3 finds it); `CheckMove` counts a replied `needs-info` item as `needs-triage` |
| "The maintainer can override at any time" | every state is a choice in `Direct`, `Decide` and `ConfirmUnusual`, and the `override` mode |
| "Don't re-ask resolved questions", "present an updated picture before continuing" | `established`, `openQuestions` from `Gather`; shown by `Direct`; read by `Grill` |
| "Capture everything resolved during grilling under "established so far"" | `resolved`, appended by `Grill`'s rules, each point checked in the comment by `Compose` |
| "Questions must be specific and actionable" | `Compose`'s prompt (no table can judge it) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameters `briefGuide`, `outOfScopeGuide`, with short fakes |
| "Move issues on the project issue tracker" | narrowed to GitHub through `gh` (`RESULT.md`) |
| `disable-model-invocation: true` | out of scope: the source's own runtime |
| "`ready-for-agent`: … an AFK agent" picks it up; "a human to merge" | out of scope: after the end |

## Contents lists

| item | carried by |
| --- | --- |
| body, comments, labels, author, dates, diff | `Gather`'s prompt → `gathered.md` `## Item` |
| domain glossary, ADRs, codebase summary | `Gather`'s prompt → `gathered.md` `## Codebase` → `Recommend` |
| "report where you looked" | `searched` → `Direct`'s form |
| category and state with reasoning, already implemented or not | `recommendation.md`, `recommendedCategory`, `recommendedState` |
| confirmed (with code path) | `codePath`, required by `Verify`'s rule → `Decide`, `Compose` |
| needs-info template | `Compose`'s prompt and rule |
| why it can't be delegated | `whyHuman`, checked in `comment.md` |
| role changes, comment, close | `plan.md` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no label mapping | `unconfigured` |
| the request matches no triage work; the number exists nowhere | `unmatched` (assumed) |
| nothing in the three buckets | `nothingWaiting` |
| the maintainer picks nothing | `listed` |
| a question about the tracker | `answered` |
| redundancy found | `Recommend`'s rule: `wontfix`; `Direct` proposes `wontfix-implemented` |
| ready-for-agent / ready-for-human / needs-info / needs-triage | `readyForAgent` / `readyForHuman` / `needsInfo` / `needsTriage` |
| wontfix, already implemented: no `.out-of-scope/` file | `closedImplemented` |
| wontfix, rejected: bug explained, enhancement also in `.out-of-scope/` | `closedRejected` |
| the maintainer declines a form that decides | `cancelled`, nothing done on the tracker; `status` says which |
| `AnswerRound` declined | `grillingStopped`, on to `Decide` with what is settled |
| `AskBrief` declined | no brief |
| an agent's output stays unusable | `revise`, then `checkFailed` |
| the tracker does not hold what the plan says | `revise` (re-read only), then `incomplete` |
| an agent cannot work | `failed` |
| loop: a round of questions | `Grill` `roundReady` → `AnswerRound` `roundAnswered` → `Grill`; no bound (the maintainer ends it) |
| loop: more grilling | `Decide` `grillingDue` → `Grill` `shaped` → `Decide` |
| loop: another state for an unusual move | `ConfirmUnusual` `changed` → `CheckMove` |
| loop: the comment changed on a quick override | `ConfirmPlan` `sentBack` → `Compose` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "If found, it's an already-implemented `wontfix` (step 5)" / "Recommend … Wait for direction" | found forces the recommendation `wontfix`; the maintainer still directs (case `Recommend`) |
| "trust them and apply the role directly" / "flag transitions that look unusual and ask before proceeding" | an unusual override is flagged first, then applied as told (cases `CheckMove`) |
| "an unlabeled issue normally goes to `needs-triage` first" / triage applies the outcome in one session | an evaluated unlabeled item counts as `needs-triage`; an unlabeled item moved by quick override is flagged (cases `CheckMove`) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the tracker | `repo`, `labels` | `fixtures/bin/gh` |
| the codebase, `.out-of-scope/`, `GLOSSARY.md`, ADRs | `repoDir` | `fixtures/repos/cart` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/` |
| the grilling and domain-modeling skills | `skillsDir` | none: `Grill`'s prompt says how to work without them |

`.out-of-scope/<concept>.md` is drafted as `rejection.md`, checked, then written into the checkout by `Apply` (check before the effect).

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `Pick`, `ResolveConflict`, `Direct`, `Decide`, `AnswerRound`, `ConfirmUnusual`, `AskWhy`, `AskBrief`, `ConfirmPlan` | `picked`, `listed`, `resolved`, `verificationDue`, `decided`, `cancelled`, `grillingDue`, `roundAnswered`, `grillingStopped`, `confirmed`, `changed`, `explained`, `briefSettled`, `sentBack` |
| triage agent | `Interpret`, `ReadItem`, `Grill` | `attention`, `asked`, `named`, `override`, `unmatched`, `roundReady`, `shaped` |
| (check) | `Setup`, `Interpret`, `Collect`, `AnswerQuestion`, `ReadItem`, `Gather`, `Recommend`, `Verify`, `Grill`, `Compose`, `Apply` | `configured`, `unconfigured`, `collected`, `answered`, `read`, `conflicting`, `gathered`, `recommended`, `verified`, `composed`, `applied`, `revise`, `checkFailed`, `incomplete` |
| (decision) | `Overview`, `Route`, `CheckMove`, `Prepare`, `Plan`, `Settle` | `shown`, `nothingWaiting`, `evaluationDue`, `stateGiven`, `usual`, `unusual`, `whyMissing`, `briefOpen`, `silent`, `commentDue`, `confirmationDue`, `cleared`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected` |
| reporter | out of run (`needsInfo`) | |
| AFK agent | out of run (`readyForAgent`) | |
| human implementer | out of run (`readyForHuman`) | |

## Goals

- `Triage`, "exactly one category role and one state role" and "the comment posted under the disclaimer" (`readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`): `Evaluate` or `Interpret` (the decision), `CheckMove`, `ConfirmUnusual` (the move is meant), `Prepare`, `AskWhy`, `AskBrief`, `Compose` (the comment), `Plan`, `ConfirmPlan` (confirmed), `Apply` (done), `Settle` (the end); "closed when the state is wontfix" (`closedImplemented`, `closedRejected`): `Apply`.
- `Triage`, "the list is written" (`listed`, `nothingWaiting`): `Attention`; (`answered`): `AnswerQuestion`.
- `Triage`, "nothing changed on the tracker" (`unconfigured`: `Setup`; `unmatched`: `Interpret`, `ReadItem`; `cancelled`: the form declined; `checkFailed`: the agent state's check); "status says what is incomplete": (`incomplete`): `Apply`, whose record says what the tracker holds; `failed`: an agent that could not work.
- `Attention`, "overview.md lists the three buckets": `Collect` (the items), `Overview` (the file); "number is its number" when picked: `Pick`.
- `Evaluate`, "what was gathered, verified and resolved is kept": `Gather`, `Verify`, `Grill`, `AnswerRound`; the recommendation: `Recommend`; "outcome, category, why": `Direct`, `Decide`.
- Actions the source assigns: comments posted, labels set, item closed, `.out-of-scope/` written: `Apply` (triage agent); `GLOSSARY.md` and ADRs updated: `Grill` (triage agent).
