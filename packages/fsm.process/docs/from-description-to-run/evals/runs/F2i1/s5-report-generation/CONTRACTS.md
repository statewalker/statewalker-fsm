# Contracts

As frozen in `contracts.json` (last round). Engine outcomes (`failed`, `childFailed`, `checkFailed`) are in the outcomes because their owner routes them.

## Level 0 (processes)

| part | source | parameters | ends | exports | imports |
| --- | --- | --- | --- | --- | --- |
| `Report` | "A requester asks for a technical report on a subject"; "The report ends approved, or abandoned" | `maxQuestions` | `approved`, `abandoned`, `checkFailed`, `failed`, `childFailed` | – | `sections/*.md`, `notes/*.md` |
| `Section` | "Every section is written at the same time, each by its own writer" | `number`, `question`, `heading`, `bullets`, `previous`, `change`, `fixRounds` | `accepted`, `checkFailed`, `failed` | `sections/*.md`, `notes/*.md` | – |

## Level 1 (Report)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Report/Brief` | "The requester gives the subject, the audience, and up to eight questions the report must answer" | – | `var:brief` | `briefed` | requester |
| `Report/Outline` | "The assistant proposes an outline… until it is approved" | `var:brief`, `var:outline` | `var:outline` | `outlined`, `abandoned`, `checkFailed`, `failed` | assistant, requester |
| `Report/Sections` | "Every section is written at the same time"; "only those sections go through step 3 again" | `var:brief`, `var:outline`, `var:redo`, `var:changes`, `shared:sections/*.md` | – | `written`, `checkFailed`, `childFailed`; spawns `Section` | writer, reviewer |
| `Report/Assemble` | "the sections are joined in outline order under the title…" | `var:brief`, `var:outline`, `shared:sections/*.md`, `shared:notes/*.md`, `file:/report.md` | `file:/report.md` | `assembled`, `checkFailed`, `failed` | assistant |
| `Report/FinalApproval` | "The requester approves the report or asks for changes to named sections" | `file:/report.md`, `var:outline` | `var:redo`, `var:changes` | `approved`, `changesAsked`, `abandoned` | requester |

## Level 1 (Section)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Section/WriteSection` | "first drafted, then checked by a reviewer… accepted as it is, with the reviewer's remaining notes kept beside it" | – (parameters) | `shared:sections/*.md`, `shared:notes/*.md` | `accepted`, `checkFailed`, `failed` | writer, reviewer |

## Level 2 (Report/Outline)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Report/Outline/Propose` | "The assistant proposes an outline"; "the assistant revises it" | `var:brief`, `var:comments`, `var:outline` | `var:outline` | `proposed`, `checkFailed`, `failed` | assistant |
| `Report/Outline/ApproveOutline` | "The requester approves the outline or sends it back with comments" | `var:outline` | `var:comments` | `outlined`, `sentBack`, `abandoned` | requester |

## Level 2 (Report/Assemble)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Report/Assemble/JoinSections` | "joined in outline order under the title" | `var:outline`, `shared:sections/*.md`, `file:/body.md` | `file:/body.md` | `joined` | – |
| `Report/Assemble/Introduce` | "an introduction and a conclusion written by the assistant" | `var:brief`, `file:/body.md` | `var:introduction`, `var:conclusion` | `introduced`, `checkFailed`, `failed` | assistant |
| `Report/Assemble/Compose` | "Remaining reviewer notes are listed in an appendix" | `var:outline`, `var:introduction`, `var:conclusion`, `shared:sections/*.md`, `shared:notes/*.md`, `file:/report.md` | `file:/report.md` | `assembled` | – |

## Level 2 (Section/WriteSection)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Section/WriteSection/Draft` | "first drafted"; "the writer revises" | `var:question`, `var:heading`, `var:bullets`, `var:change`, `var:notes`, `file:/section.md` (and its own parameter `previous`) | `file:/section.md` | `drafted`, `checkFailed`, `failed` | writer |
| `Section/WriteSection/Review` | "checked by a reviewer against its bullet points and the audience" | `var:question`, `var:heading`, `var:bullets`, `var:change`, `file:/section.md` | `var:notes` | `passed`, `fix`, `checkFailed`, `failed` | reviewer |
| `Section/WriteSection/Rounds` | "After two rounds of fixes" | – | – | `fixAgain`, `acceptedAsIs` | – |
| `Section/WriteSection/Publish` | "accepted as it is, with the reviewer's remaining notes kept beside it" | `file:/section.md`, `var:notes` | `shared:sections/*.md`, `shared:notes/*.md` | `accepted` | – |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Report/Outline`, `Report/Assemble`, `Section/WriteSection` | + outcomes `checkFailed`, `failed` | "The assistant proposes", "written by the assistant", "by its own writer": agent work can fail or keep failing its check | `Report` (root) and `Section`, level 1 |
| 1 | `Section`, `Report/Sections` | + ends `checkFailed`, `failed`; + outcomes `checkFailed`, `childFailed` | the same, crossing the spawn | `Report` (root), level 1 |
| 1 | `Report` | + ends `checkFailed`, `failed`, `childFailed` | the same | `Report` (root), level 0 |
| 1 | `Report/Outline` | + read `var:outline` (its own cell, read by `ApproveOutline`) | "The requester approves the outline" | `Report` (root), level 1 |
| 1 | `Report/Assemble` | + read `file:/report.md` (its own file, read by `Compose`'s rule) | none: how `$K` counts a self-read | `Report` (root), level 1 |
| 2 | `Report/Outline/Propose` | + read `var:outline` | "the assistant revises it": the reviser needs the outline sent back | `Report/Outline`, level 2 |
