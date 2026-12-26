# Contracts

## Level 0

`Incident`: parameters `alert`, `maxRediagnoses`; ends `resolved`, `falseAlarm`, `escalated`.

## Level 1 (Incident)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Incident/Page` | "Page the on-call engineer… page the backup engineer instead… escalated to the engineering manager" | `param:alert` | `var:engineer`, `var:status` | `acknowledged`, `escalated` | on-call engineer, backup engineer |
| `Incident/Diagnose` | "reads the alert and writes `diagnosis.md`"; "they say why and the assistant tries again" | `param:alert`, `var:feedback` | `file:/diagnosis.md`, `var:severity` | `diagnosed`, `checkFailed`, `failed` | assistant |
| `Incident/NoDiagnosis` | (engine; owner, question 5) | – | `var:status` | `escalated` | – |
| `Incident/Decide` | "The engineer who acknowledged reads the diagnosis and chooses one of" | `file:/diagnosis.md`, `var:engineer`, `param:maxRediagnoses` | `var:feedback`, `var:status` | `mitigate`, `falseAlarm`, `rediagnose`, `escalated` | on-call engineer, backup engineer |
| `Incident/Mitigate` | "The engineer records what they did. For SEV1 the incident commander must confirm" | `var:engineer`, `var:severity` | `var:mitigationNotes`, `var:status` | `confirmed`, `escalated` | on-call engineer, backup engineer, incident commander |
| `Incident/Severity` | "For SEV1 and SEV2"; "SEV3 needs no postmortem" | `var:severity` | `var:postmortemStatus` | `postmortemDue`, `noPostmortem` | – |
| `Incident/Postmortem` | "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `param:alert`, `file:/diagnosis.md`, `var:mitigationNotes` | `file:/postmortem.md`, `var:postmortemStatus` | `drafted`, `checkFailed`, `failed` | assistant |
| `Incident/Close` | "The incident ends as resolved" | – | `var:status` | `resolved` | – |

## Level 2

`Page`, `Decide` and `Mitigate` are groups, listed under `groups` in `contracts.json`.

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Incident/OnCall` (`Page`) | "Page the on-call engineer. They must acknowledge within 15 minutes" | `param:alert` | `var:engineer` | `acknowledged`, `unacknowledged` | on-call engineer |
| `Incident/Backup` (`Page`) | "page the backup engineer instead; if the backup does not acknowledge within 15 minutes either…" | `param:alert` | `var:engineer`, `var:status` | `acknowledged`, `escalated` | backup engineer |
| `Incident/Choose` (`Decide`) | "The engineer who acknowledged reads the diagnosis and chooses one of"; "they say why" | `file:/diagnosis.md`, `var:engineer`, `var:limitNote` | `var:feedback`, `var:status` | `mitigate`, `falseAlarm`, `wrongDiagnosis`, `escalated` | on-call engineer, backup engineer |
| `Incident/Rounds` (`Decide`) | "at most twice" | `param:maxRediagnoses` | `var:limitNote` | `rediagnose`, `limit` | – |
| `Incident/Record` (`Mitigate`) | "The engineer records what they did" | `var:engineer`, `var:notBack` | `var:mitigationNotes`, `var:status` | `recorded`, `escalated` | on-call engineer, backup engineer |
| `Incident/Confirmer` (`Mitigate`) | "For SEV1… for SEV2 and SEV3" | `var:severity` | – | `commanderNeeded`, `engineerEnough` | – |
| `Incident/CommanderConfirm` (`Mitigate`) | "the incident commander must confirm the service is back" | `var:severity`, `var:mitigationNotes` | `var:notBack`, `var:status` | `confirmed`, `notBack`, `escalated` | incident commander |
| `Incident/EngineerConfirm` (`Mitigate`) | "the engineer's own confirmation is enough" | `var:engineer`, `var:severity`, `var:mitigationNotes` | `var:notBack`, `var:status` | `confirmed`, `notBack`, `escalated` | on-call engineer, backup engineer |

`Decide` and `Mitigate` were refined as composites first; each shares one cell inside (`limitNote`, `notBack`) while four cross it, so validate reports D5 and both are groups too.

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Incident/Page` | + reads `param:alert` | "When monitoring raises an alert: page the on-call engineer": the page has to say what the alert is | `Incident`, level 1 |
