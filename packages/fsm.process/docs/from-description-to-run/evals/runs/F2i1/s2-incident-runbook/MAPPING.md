# MAPPING: incident runbook → `Incident`

"Owner, question n" is the process owner's answer in `questions-1.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` (its text) | the run's input |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` | a person's approval with a deadline (`15m`) |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's approval with a deadline (`15m`) |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Diagnose` | agent work, checked, bounded |
| (engine) an incident with no usable diagnosis goes to the manager (owner, question 6) | `Escalate` | a pass-through decision |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice with text; the form shows `diagnosis.md` and names `engineer` |
| "The engineer records what they did." | `RecordMitigation` | a person's form |
| "For SEV1 … for SEV2 and SEV3" | `Confirmer` | a decision from `severity` |
| "For SEV1 the incident commander must confirm the service is back" | `CommanderConfirm` | a person's approval |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `EngineerConfirm` | a person's approval |
| "For SEV1 and SEV2 … SEV3 needs no postmortem." | `PostmortemNeeded` | a decision from `severity` |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `DraftPostmortem` | agent work, checked, bounded |
| (engine) "The incident ends as resolved" | `Close` | a pass-through decision: three ways into one end |

## Required contents

| item | carried by |
| --- | --- |
| "the probable cause, the affected services, and a severity" | the prompt of `Diagnose` (three sections), its rule (three headings, the severity the same as the variable) |
| "from the alert, the diagnosis and the mitigation notes" | the inputs of `DraftPostmortem`, its prompt (a section for each), its rule (three headings) |
| "they say why" | the field `why` of `Decide`: a blank one is asked again; read by `Diagnose` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "If nobody acknowledges in time" | `PageOnCall` `unacknowledged` to `PageBackup`; a refusal counts the same (owner, question 1) |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated … and the runbook stops there" | `PageBackup` `escalated`, `status` `unacknowledged` |
| "*mitigate* (they will fix it now)" | `Decide` `mitigating` to `RecordMitigation` |
| "*false alarm* (close the incident)" | `Decide` `falseAlarm` end |
| "*rediagnose* … the assistant tries again, at most twice" | `Decide` `rediagnose` to `Diagnose` (loop); the third is refused by `noneLeft`, back to `Decide` (owner, question 2); path `rounds`, its `visits` |
| a rediagnosis with no reason | `Decide` `reask` (engine), the message "Say why the diagnosis is wrong." |
| a diagnosis breaking its form | `Diagnose` `revise` (loop), `checkFailed` on the third to `Escalate` |
| the assistant fails to diagnose | `Diagnose` `failed` to `Escalate`, `status` `no diagnosis` |
| the engineer hands the incident back (owner, question 3) | `escalated` from `Decide`, `RecordMitigation`, `EngineerConfirm`, `status` `handed back by the engineer` |
| the service is not back (owner, question 4) | `notBack` from `CommanderConfirm`, `EngineerConfirm` to `RecordMitigation`, the comment in `stillWrong` (loop, unbounded: a person can hand it back); path `rounds`, its `forms` |
| the commander declines to confirm (owner, question 5) | `CommanderConfirm` `escalated`, `status` `not confirmed by the commander` |
| the postmortem breaks its form, or the assistant fails (owner, question 7) | `DraftPostmortem` `revise` (loop); `checkFailed` on the third, `failed`: to `Close`, `status` `postmortem missing` |
| "The incident ends as resolved, false alarm, or escalated." | `resolved`, `falseAlarm`, `escalated` |

## Outside resources

None is acted on. The page is a form addressed to a role: sending it to a phone is the host's work. The assistant reads only the alert's text, as the source says.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run) | – | – |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`), `unacknowledged` |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `escalated` (`PageBackup`) |
| engineer (the on-call engineer or the backup engineer, whoever acknowledged) | `Decide`, `RecordMitigation`, `EngineerConfirm` | `mitigating`, `falseAlarm`, `rediagnose`, `recorded`, `serviceBack` (`EngineerConfirm`), `notBack` (`EngineerConfirm`), `escalated` (`Decide`, `RecordMitigation`, `EngineerConfirm`) |
| assistant | `Diagnose`, `DraftPostmortem` | `diagnosed`, `drafted` |
| incident commander | `CommanderConfirm` | `serviceBack` (`CommanderConfirm`), `notBack` (`CommanderConfirm`), `escalated` (`CommanderConfirm`) |
| engineering manager (out of run: `escalated`) | – | – |
| (check) | `Decide`, `Diagnose`, `DraftPostmortem` | `noneLeft`, `revise`, `checkFailed` |
| (decision) | `Confirmer`, `PostmortemNeeded`, `Escalate`, `Close` | `commanderConfirms`, `engineerConfirms`, `needed`, `notNeeded`, `escalated` (`Escalate`), `resolved` |

## Goals

- "The incident is resolved with the service confirmed back" (`resolved`): `RecordMitigation` (what was done), `CommanderConfirm` or `EngineerConfirm` (the service is back), `PostmortemNeeded` and `DraftPostmortem` (the postmortem, when the severity asks for one), `Close` (the end).
- "closed as a false alarm" (`falseAlarm`): `Decide`.
- "escalated to the engineering manager" (`escalated`): `PageBackup` (nobody acknowledged), `Escalate` (no diagnosis), `Decide`, `RecordMitigation`, `EngineerConfirm` (handed back), `CommanderConfirm` (not confirmed).
- "status says how it ended" (`resolved`, `falseAlarm`, `escalated`): set by each state with an end above, and by `PostmortemNeeded` and `DraftPostmortem` for `resolved`.
- Actions: "writes `diagnosis.md`": `Diagnose`, assistant; "drafts `postmortem.md`": `DraftPostmortem`, assistant; "records what they did": `RecordMitigation`, engineer.
