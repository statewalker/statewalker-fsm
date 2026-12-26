# MAPPING: triage skill → `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md`, an agent skill. One process, `processes/Triage`, no children (one item per run, one step at a time).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | decision on the `labels` parameter: `configured`, `unconfigured` |
| "describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work (classify, small): `attention`, `query`, `triage`, `override`, `unmatched` |
| "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `Survey` / `Search` | agent work (small), its table checking each item's bucket (`found`) |
| "Show counts and a one-line summary per item"; "tag each line `[PR]` or `[issue]`" | `Survey` / `Overview` | a composed file, `overview.md` (`write`): `pickable`, `listed` |
| "Let the maintainer pick" | `Survey` / `Pick` | a person's form: `picked`, `listed` |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; the roles it carries | `ReadItem` | agent work (small): `read`, `unmatched` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `CheckRoles` (`conflict`, `move`, `evaluate`), `ResolveConflict` (`resolved`, `withdrawn`) | a decision before both kinds of work, a person's form |
| "1. Gather context … redundancy … prior rejection" and "2. Recommend … category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate` / `Assess` | agent work: one state's checklist (`assessed`) |
| "Wait for direction" | `Evaluate` / `Direct` | a person's form: `verify`, `apply`, `reassess`, `withdrawn` |
| "3. Verify the claim … confirmed (with code path), failed, or insufficient detail" | `Evaluate` / `Verify` | agent work (`reported`) |
| "Report what happened"; "4. Grill (if needed)" | `Evaluate` / `Decide` | a person's form showing the report: `grill`, `apply`, `withdrawn` (owner answer `afterVerify`) |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Evaluate` / `Grill` (`asked`, `settled`), `Answer` (`answered`, `stopped`) | agent work and a person's form, a loop |
| "flag transitions that look unusual and ask before proceeding" | `Gate` (`unusual`), `ConfirmUnusual` (`confirmed`, `changed`, `withdrawn`) | a decision before the effect, a person's form |
| "Confirm what you're about to do (role changes, comment, close), then act"; "ask whether they want to write an agent brief" | `ConfirmMove` (`agreed`, `withdrawn`) | a person's form, before `Gate` |
| "5. Apply the outcome": which outcome needs a comment | `Gate` (`comment`, `plain`) | a decision |
| "post an agent brief comment"; "same structure … but note why it can't be delegated"; "post triage notes"; the three `wontfix` comments; "Optional comment if there's partial progress" | `Draft` | agent work, checked before anything is posted (`drafted`) |
| the posting, the roles, "write to `.out-of-scope/`, link to it from a comment, then close" | `Apply` | agent work in the tracker and the checkout (small): `applied` |
| (engine) the state the item is left in: `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected` | `Route` | a decision serving "Apply the outcome": the caller's next act differs |

`Survey` and `Evaluate` are composites; the other states stay flat at the root: `validate --strict` refused (D5) a composite of `ReadItem`, `CheckRoles`, `ResolveConflict` and one of `Gate` to `Route`, which share too little.

## Rules of the source, and what carries them

| source | where |
| --- | --- |
| "Every comment … **must** start with this disclaimer" | constant `disclaimer`; `Draft`'s rule tests that comment.md starts with it; `Apply` posts comment.md as it is |
| "exactly one category role and one state role" | `Apply`'s rule: the labels read back hold `category`'s and `target`'s and no other role's |
| "The actual label strings … may differ" | parameter `labels`; agents translate, the chart holds canonical roles |
| "a few deltas marked 'for a PR'" | `itemKind`; the prompts of `Assess` (the diff), `Verify` (checks it out, runs its tests), `Draft` |
| "The maintainer can override at any time" | every form of `Evaluate` where the maintainer decides (`Direct`, `Decide`) offers any state with `apply`; a new request `override`s |
| "an unlabeled issue normally goes to `needs-triage` first … `needs-info` returns to `needs-triage` once the reporter replies" | `Gate`: usual from `unlabeled` and `needs-triage`; from `needs-info` once the reporter replied, to `needs-triage` or by a full triage; every other change is `unusual`. Setters of `target` before `Gate`: `CheckRoles`, `Direct`, `Decide`, `ConfirmUnusual`; all lead to `Gate` |
| "Discovery surfaces only *external* PRs … an explicitly named PR is always triaged" | the prompt of `Search` (discovery only); `ReadItem` has no such filter |
| "`needs-info` with reporter activity since the last triage notes" | the prompt of `Search`; `replied` of `ReadItem` |
| "report where you looked" | `Assess` returns `searched`, its rule wants at least one place; section `## Redundancy` |
| "If found, it's an already-implemented `wontfix` (step 5)" | `Assess`'s rule (`implementedAt` needs `wontfix`); `Direct` proposes `apply` |
| "Parse any prior triage notes"; "present an updated picture before continuing. Don't re-ask resolved questions" | `Assess`, section `## Established so far`, shown by `Direct`; the prompts of `Assess` and `Grill` |
| "using the project's domain glossary, respecting ADRs" | the prompts of `Assess` and `Grill` |
| "insufficient detail (a strong `needs-info` signal)" | `Decide`'s default state |
| "A confirmed verification makes a much stronger agent brief" | verification.md is an input of `Draft` |
| "do **not** write to `.out-of-scope/`" for an already implemented one | `Draft`'s rule: `knowledgePath` is empty except for a rejected enhancement |
| "Capture everything resolved during grilling under 'established so far'"; "Questions must be specific and actionable" | grilling.md, an input of `Draft`; the prompt of `Draft` |
| "call the Skill tool twice, for 'grilling' and 'domain-modeling'" | the prompt of `Grill` names both, with what to do without them |

Required contents of the triage notes ("What we've established so far", "What we still need from you (@reporter)"): the prompt of `Draft` quotes the template, its rule tests the heading with both bold lines.

Two sentences for one case: "an unlabeled issue normally goes to `needs-triage` first … flag transitions that look unusual" and "If the maintainer says 'move #42 to ready-for-agent', trust them and apply the role directly". The more specific wins (owner answer `unusual`): a direct move of an unlabeled item is not flagged, only confirmed (`Gate`, `ConfirmMove`; case "a direct move of an unlabeled item is not unusual").

## Moved, narrowed, out of scope

| source | what |
| --- | --- |
| [AGENT-BRIEF.md], [OUT-OF-SCOPE.md], the issue-tracker config | not given: read from the folder the `docs` parameter names |
| the project issue tracker | narrowed to GitHub through `gh -R <repo>` |
| "anything", "describes what they want in natural language" | narrowed to one item per run and the four kinds of the examples; the rest ends on `unmatched` |
| "`ready-for-agent` means … an agent should take the next step", "ready for a human to merge" | out of scope: what follows the end |
| "`needs-info` returns to `needs-triage` once the reporter replies" | not a wait: the reply starts the work anew, in a new run (`needsInfo` is an end) |
| "`disable-model-invocation`", "The maintainer invokes `/triage`" | out of scope: the source's own runtime; the words become the `request` parameter |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no complete label mapping | `unconfigured` end, `status` naming `/setup-matt-pocock-skills` |
| a request that is no triage work, a number the tracker does not have | `unmatched` end |
| nothing to pick, or nothing picked | `listed` end |
| the maintainer declines `ResolveConflict`, `Direct`, `Decide`, `ConfirmUnusual` or `ConfirmMove` | `withdrawn` end (assumed), nothing changed on the tracker |
| the maintainer declines `Answer` | `stopped`: on to `Decide` with what is established |
| an agent's output fails its check | `revise`, then `checkFailed` end |
| an agent fails | `failed` end |
| loop: `reassess` | `Direct` → `Assess`, the comment as reason; through a person |
| loop: a grilling round | `Grill` → `Answer` → `Grill`; through a person, who may stop it |
| loop: grilling again | `Decide` → `Grill` → `Decide`; through a person |
| loop: another state chosen | `ConfirmUnusual` → `Gate`; through a person |

Outside resources: the tracker (`repo`, by `gh`), the checkout (`folder`), the documents (`docs`). Changed by `Apply` (tracker, `.out-of-scope/`) and `Grill` (`GLOSSARY.md`, ADRs).

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `Pick`, `ResolveConflict`, `Direct`, `Decide`, `Answer`, `ConfirmUnusual`, `ConfirmMove` | `picked`, `listed` (`Pick`), `resolved`, `withdrawn`, `verify`, `apply`, `reassess`, `grill`, `answered`, `stopped`, `confirmed`, `changed`, `agreed` |
| triage agent | `Interpret`, `Search`, `ReadItem`, `Assess`, `Verify`, `Grill`, `Draft`, `Apply` | `attention`, `query`, `triage`, `override`, `unmatched` |
| reporter (out of run: `needsInfo`) | | |
| (check) | `Interpret`, `Search`, `ReadItem`, `Assess`, `Verify`, `Grill`, `Draft`, `Apply` | `found`, `read`, `assessed`, `reported`, `asked`, `settled`, `drafted`, `applied`, `revise`, `checkFailed` |
| (decision) | `Setup`, `Overview`, `CheckRoles`, `Gate`, `Route` | `configured`, `unconfigured`, `pickable`, `listed` (`Overview`), `conflict`, `move`, `evaluate`, `unusual`, `comment`, `plain`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected` |

## Goals

- "status says how the maintainer's request ended": `Setup` at `unconfigured`; `Interpret`, `ReadItem` at `unmatched`; `Survey` at `listed`; the maintainer's forms at `withdrawn`; `Route` at `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected`. The engine's ends set none: `checkFailed` (an output never passed its check), `failed` (an agent could not work).
- "when it asked what is there, overview.md lists it": `Survey` (`Search`, `Overview`), at `listed`.
- "when an item was to be moved, applied.md records that item carrying exactly one category role and the one state role the maintainer chose": `ReadItem`, `CheckRoles` (what it carries), `Evaluate` or `ConfirmMove` (the choice), `Gate`, `ConfirmUnusual` (the unusual change confirmed), `Apply` (the record), `Route`; at `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected`.
- "with its comment posted when that state needs one": `Gate` (`comment`), `Draft`, `Apply`; at the same six ends.
- `Survey`'s outcome: the items (`Search`), counts and order (`Overview`), the item picked (`Pick`).
- `Evaluate`'s outcome: assessment.md (`Assess`), verification.md (`Verify`), grilling.md (`Grill`, `Answer`), the maintainer's choice (`Direct`, `Decide`).

Actions the source assigns: disclaimer comment, roles, closing, `.out-of-scope/` entry: `Apply` (triage agent), the text by `Draft`; glossary and ADR updates: `Grill` (triage agent); directing and overriding: the maintainer in `Direct`, `Decide`, `ConfirmUnusual`, `ConfirmMove`.
