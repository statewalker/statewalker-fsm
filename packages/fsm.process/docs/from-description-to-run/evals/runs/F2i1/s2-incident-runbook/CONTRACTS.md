# CONTRACTS

## Level 0

`Incident`: parameter `alert`; ends `resolved`, `falseAlarm`, `escalated`.

## Level 1 (Incident)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Incident/Page` | "Page the on-call engineer. They must acknowledge within 15 minutes … page the backup engineer instead" | `var:alert` | `var:engineer`, `var:status` | `acknowledged`, `escalated` | on-call engineer, backup engineer |
| `Incident/Diagnose` | "reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity" | `var:alert`, `var:why`, `file:/diagnosis.md` | `file:/diagnosis.md`, `var:severity` | `diagnosed`, `checkFailed`, `failed` | assistant |
| `Incident/Escalate` | (engine; owner, question 6) | – | `var:status` | `escalated` | engineering manager |
| `Incident/Decide` | "reads the diagnosis and chooses one of: *mitigate* … *false alarm* … or *rediagnose*" | `file:/diagnosis.md`, `var:engineer` | `var:why`, `var:status` | `mitigating`, `falseAlarm`, `rediagnose`, `escalated` | on-call engineer, backup engineer |
| `Incident/Mitigate` | "The engineer records what they did. For SEV1 the incident commander must confirm the service is back" | `var:engineer`, `var:severity`, `var:mitigation`, `var:stillWrong` | `var:mitigation`, `var:status`, `var:stillWrong` | `serviceBack`, `escalated` | on-call engineer, backup engineer, incident commander |
| `Incident/Postmortem` | "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `var:alert`, `file:/diagnosis.md`, `var:severity`, `var:mitigation` | `var:status` (and `postmortem.md`, which no state reads, so `$K` leaves it out) | `resolved` | assistant |

## Level 1, the parts refined into groups

The members sit in the root in the group's place (they share too few cells for a composite, D5).

| part | group | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- | --- |
| `Incident/PageOnCall` | Page | "Page the on-call engineer. They must acknowledge within 15 minutes" | `var:alert` | `var:engineer` | `acknowledged`, `unacknowledged` | on-call engineer |
| `Incident/PageBackup` | Page | "page the backup engineer instead; if the backup does not acknowledge within 15 minutes either, the incident is escalated" | `var:alert` | `var:engineer`, `var:status` | `acknowledged`, `escalated` | backup engineer |
| `Incident/RecordMitigation` | Mitigate | "The engineer records what they did" | `var:engineer`, `var:mitigation`, `var:stillWrong` | `var:mitigation`, `var:status` | `recorded`, `escalated` | on-call engineer, backup engineer |
| `Incident/Confirmer` | Mitigate | "For SEV1 … for SEV2 and SEV3" | `var:severity` | – | `commanderConfirms`, `engineerConfirms` | – |
| `Incident/CommanderConfirm` | Mitigate | "For SEV1 the incident commander must confirm the service is back" | `var:mitigation` | `var:stillWrong`, `var:status` | `serviceBack`, `notBack`, `escalated` | incident commander |
| `Incident/EngineerConfirm` | Mitigate | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `var:engineer`, `var:mitigation` | `var:stillWrong`, `var:status` | `serviceBack`, `notBack`, `escalated` | on-call engineer, backup engineer |
| `Incident/PostmortemNeeded` | Postmortem | "For SEV1 and SEV2 … SEV3 needs no postmortem" | `var:severity` | `var:status` | `needed`, `notNeeded` | – |
| `Incident/DraftPostmortem` | Postmortem | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `var:alert`, `file:/diagnosis.md`, `var:mitigation` | `var:status` | `drafted`, `checkFailed`, `failed` | assistant |
| `Incident/Close` | Postmortem | "The incident ends as resolved" (engine: one leaf for three ways in) | – | – | `resolved` | – |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Incident/Mitigate` | + reads `var:stillWrong`, + writes `var:stillWrong` | "must confirm the service is back": when it is not, the engineer mitigates again with the comment shown (owner, question 4); the members share the comment, and a group has no cells of its own, so the root holds it | `Incident`, level 1 |
