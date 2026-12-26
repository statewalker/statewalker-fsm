# MAPPING: the code-review skill

Processes: `CodeReview` (the root), `AxisReview` (one child per axis).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/CheckTracker` | a decision on the parameter `trackerDoc`; missing: `notice.md` composed, end `unconfigured` |
| "Whatever the user said is the fixed point" | `CodeReview/FixedPoint/CheckPoint` | a decision on the parameter `fixedPoint` |
| "If they didn't specify one, ask for it" | `CodeReview/FixedPoint/AskPoint` | a person's form |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`" | `CodeReview/FixedPoint/CheckPoint`, `CodeReview/FixedPoint/AskPoint` | the rule setting `point` sets `diffCommand` with it; every later state reads that one |
| "Also note the list of commits via `git log <fixed-point>..HEAD --oneline`"; "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `CodeReview/FixedPoint/Pin` | agent work (git) |
| "Look for the originating spec, in this order": issue references "fetched via the workflow in the tracker doc", "A path the user passed", "A spec file under `docs/`, `specs/`, or `.scratch/`" | `CodeReview/Sources/FindSpec` | agent work (git, the tracker), the places in order recorded in `tried` |
| "If nothing is found, ask the user where the spec is" | `CodeReview/Sources/AskSpec` | a person's form; `specLocated` back to `FindSpec` |
| "Search the repo for every file that documents how code should be written" | `CodeReview/Sources/FindStandards` | agent work |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `CodeReview/Review` | a parallel group: one `AxisReview` child per axis, joined |
| (engine) serves "Both axes run as parallel sub-agents" | `AxisReview/PickAxis` | a decision: a leaf spawns one process, so the axis is a parameter |
| "Standards sub-agent prompt should include" | `AxisReview/ReviewStandards` | agent work, a fresh context |
| "Spec sub-agent prompt should include" | `AxisReview/ReviewSpec` | agent work, a fresh context |
| (engine) serves "aggregate the reports they return" | `AxisReview/Publish` | a composed file: the report handed to the parent |
| "Present the two reports under `## Standards` and `## Spec` headings"; "End with a one-line summary" | `CodeReview/Report` | a composed file, `review.md` |
| (engine) phases sharing data | `CodeReview/FixedPoint`, `CodeReview/Sources` | composites |

## Sentences moved, left out

| source | where, why |
| --- | --- |
| "so they don't pollute each other's context"; "Start every sub-agent with a fresh context window" | one child instance per axis; `standards` and `spec` are inputs of the reviewing leaf only, and each child gets the other axis's material empty |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents" | `FixedPoint` comes before `Sources` and `Review` |
| "On top of whatever the repo documents, the Standards axis always carries the smell baseline"; the twelve smells | `prompts/ReviewStandards.md`, in full; their names also in `AxisReview`'s constant `smells`, which its rule reads |
| "The repo overrides"; "Always a judgement call"; "skip anything tooling already enforces" | `prompts/ReviewStandards.md`; a smell marked hard is sent back (`ReviewStandards`'s rule) |
| "Under 400 words" (both briefs) | the prompts: a soft rule, not checked |
| "Do not merge or rerank findings"; "Don't pick a single winner across axes" | `Report` only joins the two texts and one summary per axis |
| "verbatim or lightly cleaned" | verbatim (a `write`) |
| "Why two axes" | the root's description: a rationale, no work of its own |
| "Use when the user wants to review a branch, a PR …" | out of scope: when the source's runtime picks the skill |
| "in the foreground" | the join in `Review` waits for both |

## Required contents

| item | carried by |
| --- | --- |
| Standards prompt: the full diff command, the commit list | parameters `diffCommand`, `commits` |
| Standards prompt: the list of standards-source files | parameter `standards` |
| Standards prompt: the smell baseline "pasted in full" | `prompts/ReviewStandards.md` |
| Standards prompt: the brief | `prompts/ReviewStandards.md` |
| Spec prompt: the diff command, the commit list | parameters `diffCommand`, `commits` |
| Spec prompt: "The path or fetched contents of the spec" | parameters `spec` (contents), `specRef` |
| Spec prompt: the brief | `prompts/ReviewSpec.md` |
| `review.md`: both headings, the summary with the "total findings per axis, and the worst issue within each axis" | `Report`'s write, from each child's `axes/<axis>.md` and `axes/<axis>-summary.txt` |

## Checks ("must", "confirm", "each")

| source | rule |
| --- | --- |
| "confirm the fixed point resolves … and the diff is non-empty" | `Pin` `pinned`: `commit` a 40-character SHA, `changedFiles` and `commits` not empty |
| "in this order" | `FindSpec` `specFound`: the search stops at the first place found (one entry of `tried` found, which gives `specRef`); a passed path tried before a file |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | `FindStandards` `standardsListed`: every path of `mustList` is in `standards` |
| "cite the standard (file + the rule)" | `ReviewStandards`: each violation's `standard` is a listed file, its `rule` not empty |
| "any baseline smell you spot: name it and quote the hunk"; "baseline smells are always judgement calls" | `ReviewStandards`: a baseline name, a hunk, `hard` false |
| "Quote the spec line for each finding" | `ReviewSpec`: `specLine` found in the spec and in the report; for scope creep, which no line asks for, the closest line, else the words "not in the spec" |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no issue tracker | `unconfigured` end; `notice.md` says what to run |
| "A bad ref … should fail here" | `unpinned` end, `status` badRef |
| "… or empty diff should fail here" | `unpinned` end, `status` emptyDiff |
| the user declines to name a fixed point | `unpinned` end, `status` notNamed (the caller's next act is the same: name another point) |
| "If they say there isn't one, the Spec sub-agent will skip and report "no spec available"" against "If the spec is missing, skip the Spec sub-agent and note this in the final report" | two sentences on one case, one route: `noSpec`; no Spec child starts (the second, about the spawn itself), and `Report` writes "no spec available" under `## Spec` (the first's words); case `AskSpec` "no spec" in `cases.json`, path `own-nospec` |
| the user declines to say where the spec is | `noSpec`: the review does without it |
| loop: the user names a place (`specLocated`) | `FindSpec` looks there only; nothing there: `AskSpec` again, naming it; the user ends it with "none" |
| an agent's output is malformed (`revise`) | two calls for `Pin`, `FindSpec`, `FindStandards`, three for the reviewers, then `checkFailed` |
| an axis's review never passes its check | the child ends `checkFailed`, the other axis finishes, the root ends `incomplete`, `missing` naming the axis |
| an agent fails | `failed`; in a child, `childFailed` |
| success | `reported` |

## Outside resources

| resource | in the chart | fake |
| --- | --- | --- |
| the git repository | parameter `repo`, read by `Pin`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec`; never written | `fixtures/setup.sh` builds `repos/shop` |
| the issue tracker and its document | parameter `trackerDoc`, read by `FindSpec` | `docs/agents/issue-tracker.md` in the fake repository, the issues in `repos/tracker/` |
| `/setup-matt-pocock-skills` | named to the user in `notice.md`, never run | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskPoint`, `AskSpec` | `pointNamed`, `unpinned` (`AskPoint`), `specLocated`, `noSpec` |
| assistant | `Pin`, `FindSpec`, `FindStandards` | |
| standards reviewer (the "Standards sub-agent") | `ReviewStandards` | |
| spec reviewer (the "Spec sub-agent") | `ReviewSpec` | |
| (check) | `CheckTracker`, `CheckPoint`, `Pin`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `configured`, `unconfigured`, `pointGiven`, `pointMissing`, `pinned`, `unpinned` (`Pin`), `specFound`, `specMissing`, `standardsListed`, `standardsReviewed`, `specReviewed`, `revise`, `checkFailed` |
| (decision) | `PickAxis` | `specAxis`, `standardsAxis` |
| (join) | `Review` | `reviewed`, `incomplete` |
| (handler) | `Publish`, `Report` | `published`, `reported` |

## Goals

- `CodeReview`, "review.md holds the Standards report and the Spec report under their own headings, unmerged, then a one-line summary per axis" (`reported`): `Report`, from `Review`'s children.
- `CodeReview`, "notice.md says what to run" (`unconfigured`): `CheckTracker`.
- `CodeReview`, "status says why" (`unpinned`): `FixedPoint` (`Pin`, `AskPoint`).
- `CodeReview`, "missing names it" (`incomplete`): `Review`.
- `CodeReview`, engine ends, no outcome fact: an agent's output never passed its check (`checkFailed`: `Pin`, `FindSpec`, `FindStandards`); an agent could not work (`failed`: the same three); a reviewer could not work (`childFailed`: `Review`).
- `FixedPoint`, "point", "diffCommand": `CheckPoint`, `AskPoint`; "commits": `Pin`; "status": `AskPoint`, `Pin`.
- `Sources`, "spec", "specRef": `FindSpec`, `AskSpec`; "standards": `FindStandards`.
- `AxisReview`, "The axis's report is in the run's shared data": `ReviewStandards`, `ReviewSpec` write it, `Publish` shares it; `PickAxis` picks the reviewer.
- Actions: ask for the fixed point (`AskPoint`, asked of the user), pin it (`Pin`, assistant), fetch the spec (`FindSpec`, assistant), ask where it is (`AskSpec`, asked of the user), list the standards (`FindStandards`, assistant), review each axis (`ReviewStandards`, standards reviewer; `ReviewSpec`, spec reviewer), present the reports (`Report`).
