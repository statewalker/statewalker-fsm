┌─ root/OwnerForm/1/answers
▌ 8 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-pages
  about: I5
  source: "Page the on-call engineer."
  question: Who sends the pages to the on-call and backup engineers and escalates to the engineering manager: an automatic paging service or the assistant?
  options: an automatic paging service / the assistant
  if unanswered: assume an automatic paging service
- id: outside:alert-intake
  about: I1
  source: "monitoring raises an alert"
  question: How does the alert reach the run: handed over as a file when the run is started, or fetched by the run from monitoring with its command-line tool?
  options: handed over as a file at start / fetched by the run with monitoring's command-line tool
  if unanswered: assume handed over as a file at start
- id: outside:paging-channel
  about: I5
  source: "Page the on-call engineer."
  question: How are the pages to the on-call and backup engineers, and the escalation to the engineering manager, sent? The source names no paging tool.
  options: the run writes each message as a file for a person or a later system to send / an agent sends it with a paging tool's command line (name the tool)
  if unanswered: assume the run writes each message as a file for a person or a later system to send
- id: states:exhausted:Decide
  about: Decide
  source: "reads the diagnosis and chooses one of" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*" … "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)"
  question: What can the engineer do when the assistant has used its last retry and the diagnosis is still wrong?
  options: choose only mitigate or false alarm: rediagnose is no longer offered / the incident is escalated to the engineering manager
  if unanswered: assume choose only mitigate or false alarm: rediagnose is no longer offered
- id: states:decline-after:Decide
  about: Decide
  source: "reads the diagnosis and chooses one of" … "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*" … "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)"
  question: How does the incident end when the engineer who acknowledged gives it up, at the decision or during the mitigation? The source escalates only when nobody acknowledges.
  options: escalated: the engineering manager takes over / an end of its own: abandoned
  if unanswered: assume escalated: the engineering manager takes over
- id: states:decline-after:ConfirmByCommander
  about: ConfirmByCommander
  source: "the incident commander must confirm the service is back"
  question: What happens when the incident commander (SEV1) or the engineer (SEV2, SEV3) does not confirm that the service is back?
  options: back to Mitigate: the engineer continues the fix and the confirmation is asked again / escalated: the engineering manager takes over / an end of its own: notRestored
  if unanswered: assume back to Mitigate: the engineer continues the fix and the confirmation is asked again
- id: states:bound:Diagnose
  about: Diagnose
  source: "reads the alert and writes `diagnosis.md`"
  question: How many times may the assistant write diagnosis.md in one round before a missing cause, service list or severity stops the work?
  options: 3 / 5
  if unanswered: assume 3
- id: states:bound:DraftPostmortem
  about: DraftPostmortem
  source: "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes"
  question: How many times may the assistant draft postmortem.md before a draft that fails its check stops the work?
  options: 3 / 5
  if unanswered: assume 3
answers*: []
