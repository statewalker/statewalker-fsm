# Contracts

## Processes

| process | parameters | ends | exports |
| --- | --- | --- | --- |
| `TechnicalReport` | – | `approved`, `abandoned`, `failed`, `childFailed`, `checkFailed` | – (outputs `file:/report.md`, `var:missing`) |
| `ReportSection` | `id`, `heading`, `points`, `audience`, `changes`, `previous` | `written`, `failed`, `checkFailed` | `sections/*.md`, `notes/*.md` |

## Level 1 (TechnicalReport)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `TechnicalReport/Brief` | "The requester gives the subject, the audience, and up to eight questions" | – | `var:brief` | `briefed`, `abandoned` | requester |
| `TechnicalReport/Outline` | "The assistant proposes an outline… The requester approves the outline or sends it back with comments" | `var:brief` | `var:outline` | `outlineApproved`, `abandoned`, `checkFailed`, `failed` | assistant, requester |
| `TechnicalReport/Sections` | "Every section is written at the same time, each by its own writer"; "only those sections go through step 3 again" | `var:brief`, `var:outline`, `var:redo`, `var:changes`, `shared:sections/*.md` | `var:missing` | `written`, `checkFailed`, `childFailed` (spawns `ReportSection`) | writer, reviewer |
| `TechnicalReport/Assemble` | "the sections are joined in outline order under the title, with an introduction and a conclusion… an appendix" | `var:brief`, `var:outline`, `shared:sections/*.md`, `shared:notes/*.md` | `file:/report.md` | `assembled`, `checkFailed`, `failed` | assistant |
| `TechnicalReport/FinalApproval` | "The requester approves the report or asks for changes to named sections" | `file:/report.md`, `var:outline` | `var:redo`, `var:changes` | `approved`, `changesAsked`, `abandoned` | requester |

## Level 1 (ReportSection)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `ReportSection/Write` | "A section is first drafted, then checked by a reviewer…; After two rounds of fixes the section is accepted as it is" | `param:heading`, `param:points`, `param:audience`, `param:changes`, `param:previous` | `shared:sections/*.md`, `shared:notes/*.md` | `written`, `checkFailed`, `failed` | writer, reviewer |

## Level 2 (TechnicalReport/Outline, TechnicalReport/Assemble)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `TechnicalReport/Outline/ProposeOutline` | "The assistant proposes an outline…; the assistant revises it until it is approved" | `var:brief`, `var:outlineComment` | `var:outline` | `proposed`, `checkFailed`, `failed` | assistant |
| `TechnicalReport/Outline/ApproveOutline` | "The requester approves the outline or sends it back with comments" | `var:outline` | `var:outlineComment` | `outlineApproved`, `sentBack`, `abandoned` | requester |
| `TechnicalReport/Assemble/JoinSections` | "the sections are joined in outline order" | `var:outline`, `shared:sections/*.md` | `file:/body.md` | `joined` | – |
| `TechnicalReport/Assemble/Introduce` | "with an introduction and a conclusion written by the assistant" | `var:brief`, `var:outline`, `file:/body.md` | `var:introduction`, `var:conclusion` | `introduced`, `checkFailed`, `failed` | assistant |
| `TechnicalReport/Assemble/Compose` | "under the title… Remaining reviewer notes are listed in an appendix" | `var:outline`, `file:/body.md`, `var:introduction`, `var:conclusion`, `shared:notes/*.md` | `file:/report.md` | `assembled` | – |

## Level 2 (ReportSection/Write)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `ReportSection/Write/Draft` | "A section is first drafted… the writer revises" | `param:heading`, `param:points`, `param:audience`, `param:changes`, `param:previous`, `var:notes` | `file:/section.md` | `drafted`, `checkFailed`, `failed` | writer |
| `ReportSection/Write/Review` | "checked by a reviewer… either accepts it or lists what to fix" | the same parameters but `previous`, `file:/section.md` | `var:notes`, `var:remaining` | `accepted`, `fix`, `checkFailed`, `failed` | reviewer |
| `ReportSection/Write/Rounds` | "After two rounds of fixes the section is accepted as it is" | `var:notes` | `var:remaining` | `again`, `acceptedAsIs` | – |
| `ReportSection/Write/Publish` | "with the reviewer's remaining notes kept beside it" | `file:/section.md`, `var:remaining` (and the parameter `id`, which `$K` does not list: it is read only in a path) | `shared:sections/*.md`, `shared:notes/*.md` | `written` | – |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
