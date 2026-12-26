┌─ root/OwnerForm/1/answers
▌ 11 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-pages
  about: I6
  source: "Page the on-call engineer."
  question: Who pages the on-call engineer and the backup, and escalates to the engineering manager: an automated paging service, the AI assistant, or a person?
  options: an automated paging service / the AI assistant / a person (name the role)
  if unanswered: assume an automated paging service
- id: outside:monitoring-alert
  about: I2
  source: "monitoring"
  question: How does the run get the alert from monitoring: is it handed to the run at start, or does the run fetch it from monitoring?
  options: handed to the run as an input file at start / the run starts with an alert id and an agent fetches the alert with monitoring's CLI
  if unanswered: assume handed to the run as an input file at start
- id: outside:paging-access
  about: I6
  source: "Page the on-call engineer."
  question: How are pages sent, and how does an acknowledgement reach the run?
  options: an agent sends each page with a paging command named by a parameter; the acknowledgement arrives as an event to the run / an agent sends each page with the paging command and also reads the acknowledgement from the paging system / the run writes each page as a file for a person or a later system to send; the acknowledgement arrives as an event to the run
  if unanswered: assume an agent sends each page with a paging command named by a parameter; the acknowledgement arrives as an event to the run
- id: outside:escalation-notice
  about: I13
  source: "the incident is escalated to the engineering manager"
  question: Does escalating send the engineering manager a message from the run, and how?
  options: page the manager through the same paging command, without waiting for an acknowledgement / write the escalation message as a file for someone to send / send nothing; only record the incident as escalated
  if unanswered: assume page the manager through the same paging command, without waiting for an acknowledgement
- id: states:bound:PageOnCall
  about: PageOnCall
  source: "When monitoring raises an alert" … "Page the on-call engineer."
  question: How many times may the run try to send a page (to the on-call engineer, the backup engineer or the engineering manager) that does not go out, until the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:decline:PageOnCall
  about: AcknowledgeOnCall
  source: "They must acknowledge within 15 minutes." … "If nobody acknowledges in time"
  question: When a paged engineer answers that they cannot take the incident, does the runbook move on at once or wait out the 15 minutes?
  options: move on at once, as if the page was not acknowledged / wait until the 15 minutes have passed
  if unanswered: assume move on at once, as if the page was not acknowledged
- id: states:bound:Diagnose
  about: Diagnose
  source: "reads the alert and writes `diagnosis.md`"
  question: How many times may the assistant try to write a complete diagnosis.md, before the engineer sees it, until the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: states:rediagnose-exhausted:Decide
  about: Decide
  source: "The engineer who acknowledged reads the diagnosis" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*"
  question: What can the engineer do when the diagnosis is still wrong after the assistant has tried again twice?
  options: choose only mitigate or false alarm / have the incident escalated to the engineering manager
  if unanswered: assume choose only mitigate or false alarm
- id: states:decline-after:Decide
  about: Decide
  source: "The engineer who acknowledged reads the diagnosis" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*"
  question: How does the incident end when the engineer who acknowledged steps back later, while deciding or mitigating?
  options: escalated, to the engineering manager / an end of its own, abandoned
  if unanswered: assume escalated, to the engineering manager
- id: states:decline-after:ConfirmService
  about: ConfirmService
  source: "the incident commander must confirm the service is back"
  question: What happens when the incident commander does not confirm that the service is back?
  options: the incident goes back to the engineer to mitigate again / escalated, to the engineering manager / an end of its own, notConfirmed
  if unanswered: assume the incident goes back to the engineer to mitigate again
- id: states:bound:Postmortem
  about: Postmortem
  source: "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes"
  question: How many times may the assistant try to write a complete postmortem.md until the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
answers*: []
