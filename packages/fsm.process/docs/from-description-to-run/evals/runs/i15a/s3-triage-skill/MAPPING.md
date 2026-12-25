# MAPPING: Triage skill → `IssueTriage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`). One process, `IssueTriage`, in `processes/IssueTriage/`.

## Stages

| # | Source words (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | parameter `request`; `Interpret` | agent work (router: patterns "A router") |
| 2 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` (checklist item) | agent work |
| 3 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | parameters `labelBug`…`labelWontfix`; `Labels` (decision); `AskLabels` (form with the notice) | decision + person's step |
| 4 | Invocation examples ("Show me…", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents to pick up?") | `Mode` (decision on `mode`) | decision (engine) |
| 5 | "Query the issue tracker and present three buckets, oldest first … Show counts and a one-line summary per item." | `Attention/List` | agent work, writes `attention.md` |
| 6 | "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs" | `Attention/List` (checklist) | agent work |
| 7 | "Let the maintainer pick." | `Attention/Pick` | person's step (form `pick`) |
| 8 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Roles` (decision), `AskRoles` (form) | decision + person's step |
| 9 | Step 1 "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase … Run two checks … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`" | `TriageItem/Assess` | agent work (one checklist) |
| 10 | Step 2 "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `TriageItem/Assess` (writes the `## Recommendation` of `assessment.md`) | agent work |
| 11 | Step 2 "Wait for direction." | `TriageItem/Direction` (form `direction`, shows `assessment.md`) | person's step |
| 12 | "flag transitions that look unusual and ask before proceeding" | `TriageItem/Unusual` (decision), `TriageItem/ApproveMove` (approval); in override: the `Confirm` message (see Ambiguities A4) | decision + person's step |
| 13 | Step 3 "Verify the claim … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `TriageItem/NeedVerify` (decision), `TriageItem/Verify` | decision + agent work, writes `verify.md` |
| 14 | "insufficient detail (a strong `needs-info` signal)" | `TriageItem/Reconsider` (form `reconsider`, shows `verify.md`) | person's step |
| 15 | Step 4 "Grill (if needed) … call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time … updating `GLOSSARY.md`/ADRs inline" | `TriageItem/NeedGrill` (decision on `needsGrilling`), `TriageItem/Grill` (agent with `ask`, `Skill`) | decision + agent work |
| 16 | Step 5 "Apply the outcome" (brief / human brief / triage notes / wontfix comment variants / needs-triage optional comment) | `Outcome/Compose` (decision), `Outcome/Draft` (writes `comment.md`, `.out-of-scope/*.md`) | decision + agent work |
| 17 | "post …", "close the issue", "apply the role" | `Outcome/Post` (agent with the tracker CLI), `Outcome/Applied` | agent work (outside system) |
| 18 | "Quick state override … trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling. If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/Confirm` (form `confirm`, with `brief`), then `Outcome` | person's step |
| 19 | "Resuming a previous session: If prior triage notes exist … read them, check whether the reporter has answered … present an updated picture before continuing. Don't re-ask resolved questions." | `TriageItem/Assess` (`## Prior triage notes` section), shown by `Direction` | agent work |

## Sentences moved or left out

| Source | Where / why |
| --- | --- |
| "Every comment or issue posted … **must** start with this disclaimer" | `Draft` prompt + `Draft` trigger checks line 1 of `comment.md`; `Post` posts only that file. |
| "a PR is an issue with attached code … same roles, same states" | variable `kind` (`issue`/`pr`) set by `Interpret` (or `Pick`); `Assess`, `Verify`, `Draft` read it. |
| "For a PR, the same states read against the attached code: `ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge." | `Draft` prompt (wording of the brief for a PR). |
| "Every triaged issue should carry exactly one category role and one state role." | `Post` replaces the item's category and state labels; its trigger checks `finalLabels` hold exactly one of each, the chosen ones. |
| "These are canonical role names. The actual label strings … may differ." | `labels` variable (canonical → tracker string) used by `Roles`, `List`, `Post`. |
| "State transitions: an unlabeled issue normally goes to `needs-triage` first; … `needs-info` returns to `needs-triage` once the reporter replies." | Context for the `Unusual` decision (A3) and for `Assess`'s recommendation; no state of its own: the source's machine is the tracker's data, not this run's chart. |
| "The maintainer can override at any time" | the override mode (row 18); within a triage, the `Direction` form lets the maintainer choose any state. |
| Reference docs `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | linked documents I lack; `Draft` works from them: parameters `agentBriefGuide`, `outOfScopeGuide` with short fakes in `fixtures/docs/` (RESULT.md). |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Assess` prompt; the fake repo has `GLOSSARY.md` and `docs/adr/`. |
| "A confirmed verification makes a much stronger agent brief." | `Draft` reads `verify.md` (optional input). |
| "Capture everything resolved during grilling under "established so far" … Questions must be specific and actionable, not "please provide more info"." | `Draft` prompt; trigger rejects the literal "please provide more info". |
| "Discovery surfaces only external PRs … This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `List` prompt (filter); `Interpret` does not filter. |
| `disable-model-invocation: true` (front matter) | out of scope: a runtime setting of the source's agent host. |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | notice (`ctx.show`) + `AskLabels` message (patterns "A notice"). |
| "Optional comment if there's partial progress." (needs-triage) | `Draft` may write no `comment.md` for `needs-triage`; `draftSummary` says so. |

## Required contents (list items → carriers)

| Item | Carrier → writer |
| --- | --- |
| Three buckets, oldest first, counts, one-line summary per item, `[PR]`/`[issue]` tags | `attention.md` (headings `## Unlabeled (n)`, `## needs-triage (n)`, `## needs-info with reporter activity (n)`), `candidates` → `List` |
| Gather: body, comments, labels, author, dates, diff (PR), prior notes, codebase, redundancy (where looked), prior rejection | `assessment.md` sections `## Item`, `## Prior triage notes`, `## Codebase`, `## Redundancy`, `## Prior rejection` → `Assess` |
| Recommendation: category, state, reasoning, whether already implemented | `assessment.md` `## Recommendation`; `recommendedCategory`, `recommendedState`, `implementedAt` → `Assess` |
| Verification: confirmed (with code path) / failed / insufficient | `verify.md`, `verification`, `codePath` → `Verify` |
| Grilling decisions, glossary, ADRs | `grilling.md` (`## Resolved`), `GLOSSARY.md`, `docs/adr/*.md` → `Grill` |
| Agent brief | `comment.md` with `## Agent Brief` (structure from `agentBriefGuide`) → `Draft` |
| Human brief + why not delegated | `comment.md` with `## Agent Brief` and `**Why not delegated:**` → `Draft` |
| Triage notes template | `comment.md` with `## Triage Notes`, `**What we've established so far:**`, `**What we still need from you (@reporter):**` → `Draft` |
| Wontfix: already implemented (point to where; no `.out-of-scope/`), rejected bug (polite explanation), rejected enhancement (write `.out-of-scope/`, link to it) | `comment.md`, `wontfixKind`, `.out-of-scope/<slug>.md`, `outOfScopePath` → `Draft`; close → `Post` |
| Disclaimer line | line 1 of `comment.md` → `Draft` |
| Role changes, comment, close | `posted`, `finalLabels` → `Post` (tracker log in the fake) |

## Done-when checks

| Done when | Checking trigger |
| --- | --- |
| Request interpreted: a known mode, an item that exists for triage/override | `Interpret` (`interpreted` / `unclear`) |
| Label mapping complete (7 strings) | `Labels`, `AskLabels` |
| Buckets listed with matching counts and tags | `List` |
| Pick names a listed item, or none | `Pick` (re-asks `notListed`) |
| At most one state role | `Roles` |
| Assessment has every section, a valid recommendation | `Assess` (send-back, bounded) |
| Verification: one of three values; confirmed names a code path | `Verify` |
| Grilling wrote `## Resolved` | `Grill` |
| Comment per state (see contents) | `Draft` (send-back, bounded) |
| Exactly one category and one state label, the chosen ones; comment posted when drafted; closed when wontfix | `Post` (`posted` / `postFailed`) |

## Otherwise / if not

| Source | Route |
| --- | --- |
| "If not [mapping provided], tell the user to run …" | `Labels:missing` → `AskLabels`; decline → `unconfigured` end |
| "If state roles conflict, flag it and ask" | `Roles:conflict` → `AskRoles`; decline → `cancelled` |
| redundancy "If found, it's an already-implemented `wontfix`" | `Assess` recommends `wontfix` with `implementedAt`; `Draft` writes the already-implemented comment |
| "Grill (if needed)" | `NeedGrill:noGrill` skips |
| verification fails / insufficient | `insufficient` → `Reconsider`; `failed` reported in `verify.md` and the brief, no route of its own (A6) |
| "flag transitions that look unusual and ask before proceeding" | `Unusual:unusual` → `ApproveMove`; reject → `Direction` with reason |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `Confirm.brief`; no → `Compose:noDraft` |
| An uninterpretable request, or an item the tracker lacks (implied) | `Interpret:unclear` → `unclear` end (the source names none; ambiguity A2) |

## Ends

| End | Source requires | Routes in |
| --- | --- | --- |
| `applied` | the item carries the chosen category and state labels (exactly one each), the comment the state requires (with disclaimer), closed when `wontfix` | `Outcome/Applied` from triage and override |
| `shown` | three buckets shown with counts; nothing changed on the tracker | `Pick:nonePicked` (none or decline) |
| `cancelled` | nothing changed on the tracker | decline of `AskRoles`, `Direction`, `Confirm`; `stop` on `Confirm` (an `ApproveMove` decline reads as its reject: back to `Direction`) |
| `unconfigured` | the user was told to run `/setup-matt-pocock-skills`; nothing changed | `AskLabels` decline |
| `unclear` | nothing changed; `why` says what was not understood | `Interpret:unclear` |
| `checkFailed` | a draft or assessment failed its check three times; nothing posted | `Assess`, `Draft` |
| `postFailed` | `posted` says what the tracker holds | `Post` |
| `failed` / `timedOut` (engine) | run failure | every agent state |

## Loops

| Loop | Bound |
| --- | --- |
| `Pick` → `notListed` → `Pick` (asked until given) | person-driven |
| `ApproveMove` reject → `Direction` → `Unusual` → `ApproveMove` | person-driven |
| `ApproveMove` approve → `Unusual` (re-read with `confirmed`) | once |
| `Reconsider` (one question, no loop) | — |
| `Assess` check fails → `Assess` | `tries`, `checkFailed` on the 3rd failure |
| `Draft` check fails → `Draft` | `tries`, `checkFailed` on the 3rd failure |
| `Grill` rounds of questions | inside the agent (`ask`), the agent decides when done |

## Cast

| Role | Kind | Sends |
| --- | --- | --- |
| `maintainer` | person | `mapped`, `picked`, `nonePicked`, `notListed`(answer off the list), `resolved`, `directed`, `approved`, `moveRejected`, `toNeedsInfo`, `kept`, `confirmedOverride`, every `cancelled`, `unconfigured`; answers `Grill`'s questions (agent-ask) |
| `triager` | agent (the skill's own agent) | `interpreted`, `unclear` (Interpret), `listed` (List), `assessed` (Assess), `verified`/`insufficient` (Verify), `grilled` (Grill), `drafted` (Draft), `posted` (Post) via its outputs passing the checks |
| `checks` | data decisions | `given`/`missing`, `attention`/`item`, `single`/`conflict`, `triage`/`override`, `usual`/`unusual`, `verify`/`noVerify`, `grill`/`noGrill`, `draft`/`noDraft`, `checkFailed`, `postFailed` |
| `reporter` | out of run | the reporter's reply to `needs-info` notes happens after the run's end (`applied` with `needs-info`) |
| `tracker` | outside system | its CLI records labels, comments, closes |

Participants: `Pick`, `AskLabels`, `AskRoles`, `Direction`, `ApproveMove`, `Reconsider`, `Confirm`: maintainer. `Grill`: triager + maintainer (only the agent's outputs end the state). Others: triager or checks.

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| Issue tracker (+ its config: PRs in scope, who is external) | `tracker` (folder) + `tracker` CLI on PATH | `fixtures/tracker/` (written by `fixtures/setup.sh` from `scripted/tracker.json`), `fixtures/bin/tracker`, log `fixtures/tracker/log.jsonl` |
| The codebase (glossary, ADRs, `.out-of-scope/`) | `repo` | `fixtures/repo/` |
| Label mapping | `labelBug` … `labelWontfix` | path params (`type: bug`, `status: needs-triage`, …) |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/AGENT-BRIEF.md`, `fixtures/docs/OUT-OF-SCOPE.md` |
| Skills "grilling", "domain-modeling" | named in `Grill`'s prompt, `Skill` tool; without them the agent grills by itself | none |

## Goals

Root outcome facts → producer:
- "`attention.md` lists the three buckets with counts (attention mode)" → `Attention/List`.
- "the item's category and state labels are exactly one each, the chosen ones" → `Outcome/Post` (chosen by `Direction`/`Reconsider`/`Confirm`).
- "`comment.md`, posted, carries the comment the state requires and starts with the disclaimer" → `Outcome/Draft` (written), `Outcome/Post` (posted).
- "closed when `wontfix`" → `Outcome/Post`.
- "`.out-of-scope/` entry for a rejected enhancement" → `Outcome/Draft`, copied by `Post`.
- "nothing changed on the tracker on `shown`, `cancelled`, `unconfigured`, `unclear`, `checkFailed`" → no `Post` on those routes.
- "`posted` names what the tracker holds on `postFailed`" → `Outcome/Post`.

Actions the source assigns → state, role:
- interpret the request → `Interpret`, triager; resolve `#42` → `Interpret`, triager.
- tell the user to run setup → `AskLabels` notice, triager (shown to maintainer).
- query and present buckets → `List`, triager; pick → `Pick`, maintainer.
- flag conflicting roles and ask → `Roles`/`AskRoles`, checks/maintainer.
- gather, two checks, recommend → `Assess`, triager; direction → `Direction`, maintainer.
- flag unusual transitions and ask → `Unusual`/`ApproveMove` (`Confirm` in override), checks/maintainer.
- verify → `Verify`, triager; grill (+ glossary/ADRs) → `Grill`, triager with maintainer.
- write brief/notes/comments, `.out-of-scope/` → `Draft`, triager; post, label, close → `Post`, triager.
- confirm an override, ask about the brief → `Confirm`, maintainer.
