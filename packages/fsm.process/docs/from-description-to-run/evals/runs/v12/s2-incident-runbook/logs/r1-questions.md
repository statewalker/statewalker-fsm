┌─ root/OwnerForm/1/answers
▌ 8 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: outside:alert-intake
  about: I1
  source: "monitoring raises an alert"
  question: How does the alert from monitoring reach the run?
  options: It is handed to the run as input when it starts; the run never calls monitoring / The run is given a reference and an agent reads the alert from monitoring with its command-line tool
  if unanswered: assume It is handed to the run as input when it starts; the run never calls monitoring
- id: outside:paging-channel
  about: I5
  source: "Page the on-call engineer."
  question: How are the pages (on-call, backup) and the escalation to the engineering manager sent? No paging tool is named.
  options: The run writes each message as a file for a person or a later system to send / An agent sends each message with a paging command-line tool named by a parameter
  if unanswered: assume The run writes each message as a file for a person or a later system to send
- id: states:decline:PageOnCall
  about: AcknowledgeOnCall
  source: "They must acknowledge within 15 minutes." … "If nobody acknowledges in time"
  question: What happens when a paged engineer answers that they cannot take the incident, before the 15 minutes are over?
  options: Move on at once, as if they had not acknowledged: from the on-call engineer to the backup, from the backup to the escalation / Wait until the 15 minutes are over, then move on
  if unanswered: assume Move on at once, as if they had not acknowledged: from the on-call engineer to the backup, from the backup to the escalation
- id: states:bound:Diagnose
  about: Diagnose
  source: "Diagnose. The assistant (an AI agent) reads the alert"
  question: How many times in a row may the assistant write diagnosis.md when it lacks the cause, the services or a valid severity, before the work fails?
  options: 3 / 5
  if unanswered: assume 3
- id: states:exhausted:Decide
  about: Decide
  source: "The engineer who acknowledged reads the diagnosis" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*"
  question: What can the engineer do when the diagnosis is still wrong after the assistant has tried again twice?
  options: Choose only mitigate or false alarm; rediagnose is no longer offered / Choose rediagnose once more, which escalates the incident to the engineering manager
  if unanswered: assume Choose only mitigate or false alarm; rediagnose is no longer offered
- id: states:decline-after:Decide
  about: Decide
  source: "The engineer who acknowledged reads the diagnosis" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*"
  question: How does the incident end when, after an engineer has acknowledged it, that engineer or the incident commander declines to go on (at the decision, the mitigation or the confirmation)?
  options: escalated: the incident goes to the engineering manager / abandoned: an end of its own, separate from nobody having acknowledged
  if unanswered: assume escalated: the incident goes to the engineering manager
- id: states:not-back:ConfirmByCommander
  about: ConfirmByCommander
  source: "the incident commander must confirm the service is back"
  question: What happens when the incident commander, or the engineer for SEV2 and SEV3, finds that the service is not back?
  options: Back to the mitigation: the engineer continues and records what they did / Back to the diagnosis: the assistant diagnoses again / The incident is escalated to the engineering manager
  if unanswered: assume Back to the mitigation: the engineer continues and records what they did
- id: states:bound:DraftPostmortem
  about: DraftPostmortem
  source: "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes"
  question: How many times in a row may the assistant draft postmortem.md when the draft fails its check, before the work fails?
  options: 3 / 5
  if unanswered: assume 3
answers*: []
