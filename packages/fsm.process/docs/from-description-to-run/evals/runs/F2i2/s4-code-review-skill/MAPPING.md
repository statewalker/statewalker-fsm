# MAPPING: code-review

Source: `evals/scenarios/s4-code-review-skill/source.md` (an agent skill). Root process `CodeReview`, child process `AxisReview` (one instance per review axis).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/CheckTracker` | a decision on the start parameter `tracker`; the notice is the output `notice` |
| "Whatever the user said is the fixed point" | `PinFixedPoint/ChooseFixedPoint` | a decision on the start parameter `fixedPoint` |
| "If they didn't specify one, ask for it" | `PinFixedPoint/AskFixedPoint` | a person's step, asked until not blank |
| "Capture the diff command once", "note the list of commits", "confirm the fixed point resolves and the diff is non-empty" | `PinFixedPoint/ConfirmDiff` | agent work (git), checked, bounded; the rule composes `diffCommand` |
| "Look for the originating spec, in this order: issue references, a path the user passed, a spec file under `docs/`, `specs/`, or `.scratch/`" | `CodeReview/SearchSpec` | agent work, an ordered search: `tried` lists the places in order |
| (engine) the user is asked at most twice (owner's answer 3) | `CodeReview/DecideAsk` | a decision |
| "If nothing is found, ask the user where the spec is" | `CodeReview/AskSpec` | a person's step, its answer searched by `SearchSpec` |
| "Search the repo for every file that documents how code should be written" | `CodeReview/FindStandards` | agent work, checked, bounded |
| "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return" | `CodeReview/RunReviews`, child `AxisReview` | one child per axis at the same time, a join |
| (engine) the child's axis picks its reviewer | `AxisReview/Review/ChooseAxis` | a decision |
| "Standards sub-agent prompt" | `AxisReview/Review/ReviewStandards` | agent work, checked, bounded |
| "Spec sub-agent prompt" | `AxisReview/Review/ReviewSpec` | agent work, checked, bounded |
| (engine) "aggregate the reports they return" | `AxisReview/Review/PublishReport` | the report and its summary into the shared data |
| (engine) a failed review is shown as failed (owner's answer 5) | `AxisReview/Review/RecordFailure` | the same files, saying so |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim", "End with a one-line summary" | `CodeReview/Aggregate` | a composed file, `review.md` |

## Sentences carried elsewhere

| source | where |
| --- | --- |
| "Start every sub-agent with a fresh context window"; "so they don't pollute each other's context" | one `AxisReview` instance per axis; a child gets the other axis's parameters empty, and its agent declares only its own axis's inputs |
| "When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | `namedFiles` of `FindStandards`, compared with `standards` by its rule |
| the smell baseline, "pasted in full" | `prompts/ReviewStandards.md`, whole |
| "The repo overrides" | `prompts/ReviewStandards.md`; listed untested |
| "Always a judgement call" | the rule of `ReviewStandards`: a smell marked hard is sent back; path `smell-sent-back` |
| "skip anything tooling already enforces" | `prompts/ReviewStandards.md`; listed untested |
| "The full diff command and commit list", "The list of standards-source files", "The path or fetched contents of the spec" | parameters `diffCommand`, `commits`, `standards`, `specSource`, `specText` of `AxisReview` |
| "Quote the spec line for each finding" | `specLine`, found in `specText` by the rule of `ReviewSpec` |
| "Under 400 words" | the prompts (a soft rule, not checked) |
| "Do not merge or rerank findings", "Don't pick a single winner across axes" | `Aggregate` pastes the two reports and gives one worst issue per axis |
| "Why two axes" | the root's description; the reason, no step |
| "Use when the user wants to review a branch, a PR…" | out of scope: when the skill's host starts it |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker given | `unconfigured`: `notice` tells the user, the review goes on without fetching issues (owner's answer 1); given: `configured`; path `asked-twice`, its `forms` |
| the user names no fixed point | `missing` to `AskFixedPoint`; named at the start: `given` |
| a blank fixed point | `reask` back to `AskFixedPoint` (loop, unbounded: the user may decline); path `asked-twice` |
| the user declines to name one | `cancelled` end, `message`; path `no-fixed-point`, its `vars` |
| "A bad ref or empty diff should fail here" | `badRef`, `emptyDiff` ends, `message`; paths `bad-ref`, `empty-diff` |
| nothing found | `notFound` to `DecideAsk`, `askUser` to `AskSpec`; the answer: `pointed` back to `SearchSpec` (loop, at most two questions); path `user-points-to-spec` |
| the user's place cannot be read twice | `noSpec` (`DecideAsk`), `specNote` naming the place; path `asked-twice` |
| "If they say there isn't one" (an empty answer), or the user declines | `noSpec` (`AskSpec`); path `spec-declined` |
| "If the spec is missing, skip the Spec sub-agent and note this in the final report" | `RunReviews` spawns the standards child alone; `Aggregate` writes `specNote` under `## Spec`; path `spec-declined`, its `children` |
| an agent's output fails its check | `revise` back to the same state, `checkFailed` on the third (loops, bounded): root end for `ConfirmDiff`, `SearchSpec`, `FindStandards`; `RecordFailure` in the child; paths `capture-bound`, `standards-bound` |
| an agent fails | `failed`: root end, or `RecordFailure` (`notDone`) in the child; paths `repo-missing`, `spec-reviewer-fails` |
| a child crashes | `childFailed` end |
| success | `reported`, also when a review failed: its heading and summary say so |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the repository (git) | `repo` | `fixtures/setup.sh` builds `repos/shop` |
| the issue tracker | `tracker`, the "tracker doc" | `repos/shop/docs/issue-tracker.md`: issues are files of the repository |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskFixedPoint`, `AskSpec` | `named`, `cancelled`, `pointed`, `noSpec` (`AskSpec`) |
| coordinator | `ConfirmDiff`, `SearchSpec`, `FindStandards` | – |
| standards reviewer | `ReviewStandards` | – |
| spec reviewer | `ReviewSpec` | – |
| (check) | `ConfirmDiff`, `SearchSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `captured`, `badRef`, `emptyDiff`, `found`, `notFound`, `listed`, `reviewed` (`ReviewStandards`, `ReviewSpec`), `revise`, `checkFailed` |
| (decision) | `CheckTracker`, `ChooseFixedPoint`, `DecideAsk`, `ChooseAxis` | `configured`, `unconfigured`, `given`, `missing`, `askUser`, `noSpec` (`DecideAsk`), `standardsAxis`, `specAxis` |
| (join) | `RunReviews` | `reviewed` (`RunReviews`) |
| (handler) | `Aggregate`, `PublishReport`, `RecordFailure` | `reported`, `published`, `notDone` |

## Goals

- `CodeReview`'s outcome "review.md holds the Standards and the Spec reports under their own headings" (`reported`): `RunReviews` (each report), `Aggregate` (the file); "a one-line summary per axis" (`reported`): `ReviewStandards`, `ReviewSpec` (`summaryLine`), `Aggregate`; "no fixed point" (`cancelled`): `AskFixedPoint`; "a bad ref" (`badRef`), "an empty diff" (`emptyDiff`): `ConfirmDiff`; "notice tells the user to run its setup" (every end): `CheckTracker`; an agent that could not work (`failed`), gave no usable output (`checkFailed`), a crashed review (`childFailed`): the rows above.
- `PinFixedPoint`'s outcome "diffCommand and commits are set": `ConfirmDiff`, for the `baseRef` of `ChooseFixedPoint` or `AskFixedPoint`; "message says why": `AskFixedPoint`, `ConfirmDiff`.
- `FindSpec` (a group: `SearchSpec`, `DecideAsk`, `AskSpec`): "spec.md holds the spec's text": `SearchSpec`; "specNote says there is no spec": `DecideAsk`, `AskSpec`.
- `AxisReview`'s and `Review`'s outcome "the axis's report and summary": `ChooseAxis` (the reviewer), `ReviewStandards` or `ReviewSpec`, `PublishReport`; "or that the review failed": `RecordFailure`.
