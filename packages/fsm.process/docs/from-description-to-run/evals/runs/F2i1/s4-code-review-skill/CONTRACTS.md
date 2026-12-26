# Contracts

Reads and writes as `contract.mjs show` prints them. In brackets: a parameter only that part reads, which the tool counts as local to it and does not print.

## Processes

| process | parameters | ends | shared |
| --- | --- | --- | --- |
| `CodeReview` | `repo`, `since`, `specPath`, `trackerDoc` | `reported`, `unresolved`, `emptyDiff`, `noFixedPoint`, `childFailed`, `checkFailed`, `failed` | imports `reviews/{standards,spec}.md`, `summaries/{standards,spec}.txt` |
| `AxisReview` | `axis`, `repo`, `diffCommand`, `commits`, `standards`, `specSource`, `spec` | `published`, `notDone` | exports `reviews/*.md`, `summaries/*.txt` |

## Level 1 (CodeReview)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `CodeReview/Tracker` | "The issue tracker should have been provided to you. If not, tell the user to run…" (owner 1: go on) | `var:trackerDoc` | `file:/notice.md` | `configured`, `missing` | assistant |
| `CodeReview/FixedPoint` | "Pin the fixed point" | `var:repo` (`since`) | `var:diffCommand`, `var:commits` | `pinned`, `unresolved`, `emptyDiff`, `noFixedPoint`, `checkFailed`, `failed` | user, assistant |
| `CodeReview/Spec` (group `FindSpec`, `AskSpec`) | "Identify the spec source" | `var:repo`, `var:commits`, `var:trackerDoc` (`specPath`); its own `file:/spec.md`, `var:tried`, `var:specAnswer` | `file:/spec.md`, `var:specSource`, `var:specNote`; its own `var:tried`, `var:specAnswer` | `specFound`, `noSpec`, `checkFailed`, `failed` | user, assistant |
| `CodeReview/Standards` | "Identify the standards sources" | `var:repo` | `var:standards` | `listed`, `checkFailed`, `failed` | assistant |
| `CodeReview/Reviews` | "Spawn both sub-agents in parallel" | `var:repo`, `var:diffCommand`, `var:commits`, `var:standards`, `var:specSource`, `file:/spec.md` | – | `reviewed`, `childFailed`; spawns `AxisReview` | assistant |
| `CodeReview/Aggregate` | "Aggregate" | `var:specSource`, `var:specNote`, `file:/notice.md`, the four shared files | (`report.md`, its own) | `reported` | assistant |

Members of the group `CodeReview/Spec`, at the same level in the chart:

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `CodeReview/FindSpec` | "Look for the originating spec, in this order" | `var:repo`, `var:commits`, `var:trackerDoc`, `var:specAnswer`, `file:/spec.md` (`specPath`) | `file:/spec.md`, `var:tried`, `var:specSource`, `var:specNote` | `specFound`, `notFound`, `checkFailed`, `failed` | assistant |
| `CodeReview/AskSpec` | "ask the user where the spec is" | `var:tried` | `var:specAnswer`, `var:specSource` | `specGiven`, `noSpec` | user |

## Level 1 (AxisReview)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `AxisReview/Review` | "Standards sub-agent …", "Spec sub-agent …" (owner 3: a failed review is said, not dropped) | (the seven parameters) | `shared:reviews/*.md`, `shared:summaries/*.txt` | `published`, `notDone` | reviewer |

## Level 2 (CodeReview/FixedPoint)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `…/Given` | "Whatever the user said is the fixed point" | (`since`) | `var:fixedPoint` | `given`, `notGiven` | assistant |
| `…/AskFixedPoint` | "If they didn't specify one, ask for it" | – | `var:fixedPoint` | `named`, `noFixedPoint` | user |
| `…/Pin` | "confirm the fixed point resolves … and the diff is non-empty" | `var:fixedPoint`, `var:repo` | `var:commits`, `var:diffCommand` | `pinned`, `unresolved`, `emptyDiff`, `checkFailed`, `failed` | assistant |

## Level 2 (AxisReview/Review)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `…/Axis` | (engine) | `var:axis` | – | `standardsAxis`, `specAxis` | – |
| `…/ReviewStandards` | "Standards sub-agent prompt" | `var:repo`, `var:diffCommand`, `var:commits` (`standards`) | `var:findings`, `var:worst` | `reviewed`, `checkFailed`, `failed` | reviewer |
| `…/ReviewSpec` | "Spec sub-agent prompt" | `var:repo`, `var:diffCommand`, `var:commits` (`spec`, `specSource`) | `var:findings`, `var:worst` | `reviewed`, `checkFailed`, `failed` | reviewer |
| `…/Publish` | "aggregate the reports they return" | `var:axis`, `var:findings`, `var:worst` | `shared:reviews/*.md`, `shared:summaries/*.txt` | `published` | – |
| `…/NotDone` | (engine), owner 3 | `var:axis` | `shared:reviews/*.md`, `shared:summaries/*.txt` | `notDone` | – |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `CodeReview/FixedPoint` | + outcomes `checkFailed`, `failed` | its `Pin` is agent work, checked and bounded | `CodeReview`, level 1 (its ends change too) |
| 1 | `CodeReview/Spec` | + outcomes `checkFailed`, `failed` | the same cause (`FindSpec`), taken in the same round | `CodeReview`, level 1 |
| 1 | `CodeReview/Standards` | + outcomes `checkFailed`, `failed` | the same cause, taken in the same round | `CodeReview`, level 1 |
| 1 | `CodeReview/Spec` | + reads `file:/spec.md`, `var:tried`, `var:specAnswer`; + writes `var:tried`, `var:specAnswer` | the group was inlined (D5), so its inner cells are the root's; no sibling reads them | `CodeReview`, level 1 |

One restart. Before the first freeze, the owner's answers changed the rough contracts (not restarts): `Tracker` `unconfigured` became `missing` and goes on, `FixedPoint` got `noFixedPoint`, `Spec` got `specNote`, `AxisReview` got `notDone`.
