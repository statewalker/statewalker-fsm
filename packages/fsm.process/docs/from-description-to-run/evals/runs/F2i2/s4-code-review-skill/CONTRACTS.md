# Contracts

## Level 0 (processes)

| part | source | parameters | ends | shared |
| --- | --- | --- | --- | --- |
| `CodeReview` | the whole skill | `repo`, `tracker`, `fixedPoint`, `specPath` | `reported`, `badRef`, `emptyDiff`, `cancelled`, `failed`, `checkFailed`, `childFailed` | imports `reviews/{standards,spec}.md`, `summaries/{standards,spec}.md` |
| `AxisReview` | "Both axes run as parallel sub-agents so they don't pollute each other's context" | `axis`, `repo`, `diffCommand`, `commits`, `standards`, `specSource`, `specText` | `published`, `notDone` | exports `reviews/*.md`, `summaries/*.md` |

## Level 1 (CodeReview)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `CodeReview/CheckTracker` | "The issue tracker should have been provided to you. If not, tell the user to run…" | `param:tracker` | `var:notice` | `configured`, `unconfigured` | (decision) |
| `CodeReview/PinFixedPoint` | "Pin the fixed point" | `param:fixedPoint`, `param:repo` | `var:diffCommand`, `var:commits`, `var:message` | `captured`, `badRef`, `emptyDiff`, `cancelled`, `failed`, `checkFailed` | user, coordinator |
| `CodeReview/FindSpec` | "Identify the spec source" | `param:repo`, `param:tracker`, `param:specPath`, `var:commits`, `var:notice` | `file:/spec.md`, `var:specSource`, `var:specNote` | `found`, `noSpec`, `failed`, `checkFailed` | user, coordinator |
| `CodeReview/FindStandards` | "Identify the standards sources" | `param:repo` | `var:standards` | `listed`, `failed`, `checkFailed` | coordinator |
| `CodeReview/RunReviews` | "Spawn both sub-agents in parallel" | `file:/spec.md`, `var:commits`, `var:diffCommand`, `var:specSource`, `var:standards` | – (spawns `AxisReview`) | `reviewed`, `childFailed` | standards reviewer, spec reviewer |
| `CodeReview/Aggregate` | "Aggregate" | `var:specSource`, `var:specNote`, `shared:reviews/{standards,spec}.md`, `shared:summaries/{standards,spec}.md` | `file:/review.md` | `reported` | (table) |

`param:` rows are the parts' own reads of start parameters; `$K` lists one only once the part really reads it.

## Level 1 (AxisReview)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `AxisReview/Review` | "Standards sub-agent prompt", "Spec sub-agent prompt" | every parameter | `shared:reviews/*.md`, `shared:summaries/*.md` | `published`, `notDone` | standards reviewer, spec reviewer |

## Level 2 (CodeReview/PinFixedPoint, shares `var:baseRef`)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `PinFixedPoint/ChooseFixedPoint` | "Whatever the user said is the fixed point" | `param:fixedPoint` | `var:baseRef` | `given`, `missing` | (decision) |
| `PinFixedPoint/AskFixedPoint` | "If they didn't specify one, ask for it" | – | `var:baseRef`, `var:message` | `named`, `cancelled` | user |
| `PinFixedPoint/ConfirmDiff` | "Capture the diff command once… confirm the fixed point resolves" | `param:repo`, `var:baseRef` | `var:commits`, `var:diffCommand`, `var:message` | `captured`, `badRef`, `emptyDiff`, `failed`, `checkFailed` | coordinator |

## Level 2 (CodeReview/FindSpec: a group in the root, D5 as a composite; shares `var:specAnswer`, `var:timesAsked`, `var:searchNote`)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `SearchSpec` | "Look for the originating spec, in this order" | `param:repo`, `param:tracker`, `param:specPath`, `var:commits`, `var:specAnswer` | `file:/spec.md`, `var:specSource`, `var:specNote`, `var:searchNote` | `found`, `notFound`, `failed`, `checkFailed` | coordinator |
| `DecideAsk` | (engine) at most two questions | `var:timesAsked`, `var:specAnswer` | `var:specSource`, `var:specNote` | `askUser`, `noSpec` | (decision) |
| `AskSpec` | "ask the user where the spec is" | `var:searchNote`, `var:notice`, `var:specAnswer` | `var:specAnswer`, `var:timesAsked`, `var:specSource`, `var:specNote` | `pointed`, `noSpec` | user |

## Level 2 (AxisReview/Review, shares `file:/report.md`, `var:summaryLine`)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Review/ChooseAxis` | (engine) | `param:axis` | – | `standardsAxis`, `specAxis` | (decision) |
| `Review/ReviewStandards` | "Standards sub-agent prompt" | `param:repo`, `param:diffCommand`, `param:commits`, `param:standards` | `file:/report.md`, `var:summaryLine` | `reviewed`, `failed`, `checkFailed` | standards reviewer |
| `Review/ReviewSpec` | "Spec sub-agent prompt" | `param:repo`, `param:diffCommand`, `param:commits`, `param:specSource`, `param:specText` | `file:/report.md`, `var:summaryLine` | `reviewed`, `failed`, `checkFailed` | spec reviewer |
| `Review/PublishReport` | "aggregate the reports they return" | `param:axis`, `file:/report.md`, `var:summaryLine` | `shared:reviews/*.md`, `shared:summaries/*.md` | `published` | (table) |
| `Review/RecordFailure` | owner's answer 5 | `param:axis` | `shared:reviews/*.md`, `shared:summaries/*.md` | `notDone` | (table) |

## Owner's answers (before the first freeze)

| question | answer | effect |
| --- | --- | --- |
| no tracker given | tell the user, go on without fetching issues | `unconfigured` goes on to `PinFixedPoint`; `notice` |
| no fixed point given when asked | the review ends | `cancelled` end |
| the user's spec cannot be read | ask once more, then go on without, naming the path | `specNote`; bound inside `FindSpec` |
| the user declines the spec question | same as no spec | `noSpec` |
| one reviewer fails | present the other; its heading says it failed; never counted as zero | `AxisReview` ends `notDone`, `RunReviews` loses `checkFailed` |
| bad ref, empty diff | the review ends, telling the user | `badRef`, `emptyDiff` ends, `message` |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
