# CONTRACTS

## Level 0 (processes)

| part | source | parameters | ends | exports |
| --- | --- | --- | --- | --- |
| `ToTickets` | the whole skill | `request`, `reference`, `repo`, `explored`, `setup`, `triageLabel`, `nativeBlocking` | `published`, `unconfigured`, `cancelled`, `stopped`, `failed`, `checkFailed`, `childFailed` | – |
| `TicketFile` | "write one file per ticket" | `nn`, `title`, `feature`, `delivers`, `blockedBy`, `criteria`, `snippet`, `status` | `ticketWritten` | `.scratch/*/issues/*-*.md` |

## Level 1 (ToTickets)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `ToTickets/Configured` | "should have been provided to you. If not, tell the user to run…" | – (a rule's `params.setup`) | `var:message` | `configured`, `unconfigured` | (decision) |
| `ToTickets/Gather` | "fetch it and read its full body and comments" | `param:reference`, `param:request`, `param:setup`, `var:sourceAnswer` | `file:/context.md`, `var:problem`, `var:sourceIssue` | `gathered`, `unreadable`, `failed`, `checkFailed` | planner |
| `ToTickets/AskReference` | the owner's answer 3 (a reference that cannot be read) | `var:problem` | `var:message`, `var:sourceAnswer` | `sourceGiven`, `cancelled` | user |
| `ToTickets/ToExplore` | "If you have not already explored the codebase" | – | `file:/codebase.md` | `explore`, `skip` | (decision) |
| `ToTickets/Explore` | "Explore the codebase", "opportunities to prefactor" | `file:/context.md`, `param:repo` | `file:/codebase.md` | `explored`, `failed`, `checkFailed` | planner |
| `ToTickets/Draft` | "Break the work into tracer bullet tickets" | `file:/codebase.md`, `file:/context.md`, `var:feedback` | `var:featureSlug`, `var:tickets` | `drafted`, `failed`, `checkFailed` | planner |
| `ToTickets/Quiz` | "Iterate until the user approves the breakdown" | `var:tickets` | `var:feedback`, `var:message` | `approved`, `changes`, `cancelled` | user |
| `ToTickets/ByTracker` | "How depends on the tracker … configured" | – (a rule's `params.setup`) | – | `local`, `real` | (decision) |
| `ToTickets/WriteFiles` | "write one file per ticket" | `var:featureSlug`, `var:tickets` | – (spawns `TicketFile`) | `filesWritten`, `childFailed` | (join) |
| `ToTickets/PublishIssues` | "publish one issue per ticket in dependency order"; the owner's answer 2 | `param:nativeBlocking`, `param:setup`, `param:triageLabel`, `var:sourceIssue`, `var:tickets` | `var:message`, `var:published` | `issuesPublished`, `stopped` | publisher |
| `ToTickets/Report` | (engine) the branches meet; "Work the frontier" | `var:featureSlug`, `var:published`, `var:tickets` | `var:message` | `published` | (handler) |

Hand-offs the source names: context → exploration and draft; exploration → draft; draft → quiz; the user's answer → draft; approved tickets → files or issues; the existing issue → sub-issues. `scopes --flows` has an edge for each, and besides them only the edges of `Report`'s message and of the owner's answer 3.

## Level 1 (TicketFile)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `TicketFile/WriteTicket` | the local ticket template | – (parameters) | `shared:.scratch/*/issues/*-*.md` | `ticketWritten` | (handler) |

## Level 2 (ToTickets/PublishIssues)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `NextTicket` | "in dependency order (blockers first)" | `var:tickets` | `var:blockers`, `var:current`, `var:published` | `next`, `issuesPublished` | (decision) |
| `ComposeIssue` | the issue template | `var:blockers`, `var:current`, `var:sourceIssue` | `file:/issue.md` | `composed` | (handler) |
| `PublishTicket` | "publish one issue per ticket", "make each ticket its sub-issue", "Apply the `ready-for-agent` triage label" | `file:/issue.md`, `param:nativeBlocking`, `param:setup`, `param:triageLabel`, `var:blockers`, `var:current`, `var:sourceIssue` | `var:published` | `issueCreated`, `refused`, `failed`, `checkFailed` | publisher |
| `StopReport` | the owner's answer 2 | `var:current`, `var:published`, `var:tickets` | `var:message` | `stopped` | (handler) |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `ToTickets/Gather`, `ToTickets/Explore`, `ToTickets/PublishIssues` | reads + `param:request`, `param:reference`, `param:tracker`; + `param:repo`; + `param:tracker`, `param:triageLabel`, `param:nativeBlocking` | "If the user passes a reference … fetch it": an agent sees a start parameter only as a declared input | `ToTickets`, level 1 |
| 2 | `ToTickets` (and the reads of `Gather`, `PublishIssues`, `PublishIssues/PublishTicket`) | parameters `trackerKind`, `tracker`, `triageLabels` → one optional object `setup` | "The issue tracker and triage label vocabulary should have been provided to you. If not…": one thing, given or missing as a whole (shapes.md, "Values named together") | the root, level 0 |
