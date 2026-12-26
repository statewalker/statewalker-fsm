┌─ root/OwnerForm/1/answers
▌ 20 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I55
  source: "grill it into shape a round of questions at a time"
  question: Who answers the grilling questions: the maintainer in the session, or the reporter through the issue tracker?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: cast:who-takes-ready-for-human
  about: I16
  source: "`ready-for-human`: needs human implementation"
  question: Who takes a ready-for-human item to implement it (or merge a PR): the maintainer, or another human outside the triage run?
  options: another human outside the run / maintainer
  if unanswered: assume another human outside the run
- id: outside:tracker-access
  about: I1
  source: "the project issue tracker"
  question: Which issue tracker is it, and how does the run reach it?
  options: whatever the tracker config names, through its command-line tool (gh for GitHub) / GitHub only, through gh / no direct access: the run writes comments, labels and closes as files for a person to apply
  if unanswered: assume whatever the tracker config names, through its command-line tool (gh for GitHub)
- id: outside:config-location
  about: I4
  source: "see the issue-tracker config"
  question: Where are the issue-tracker config and the label mapping, which the source says should have been provided?
  options: a file path given as a run parameter / the file /setup-matt-pocock-skills writes into the repository, at its usual place
  if unanswered: assume a file path given as a run parameter
- id: outside:agent-brief-doc
  about: I9
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md is referred to but not provided. How does the run get its guidance?
  options: read it from a path given as a run parameter / you supply its text now so it is built into the process / write briefs without it
  if unanswered: assume read it from a path given as a run parameter
- id: outside:out-of-scope-doc
  about: I10
  source: "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md): how the `.out-of-scope/` knowledge base works"
  question: OUT-OF-SCOPE.md is referred to but not provided. How does the run get the entry format and rules?
  options: read it from a path given as a run parameter / you supply its text now so it is built into the process / without it: one Markdown file per rejected concept with the reason and the request's link
  if unanswered: assume read it from a path given as a run parameter
- id: outside:skills-access
  about: I54
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: Are the grilling and domain-modeling skills available to the agent that runs this process?
  options: yes, the agent calls them by name / no, the run reads their files from a path given as a parameter / no, grill from this source's description alone
  if unanswered: assume yes, the agent calls them by name
- id: outside:repo-writes
  about: I43
  source: "the codebase"
  question: Should changes to GLOSSARY.md, ADRs and .out-of-scope/ be committed and pushed, or left in the working tree? A comment linking to an .out-of-scope entry only resolves for others once it is pushed.
  options: leave uncommitted for the maintainer / commit locally / commit and push before posting the link
  if unanswered: assume leave uncommitted for the maintainer
- id: states:route:RouteRequest
  about: RouteRequest
  source: "Examples:" … "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly."
  question: What does the run do with a request that is none of the four examples?
  options: Treat it as a question about the tracker: answer with a list and change nothing / Ask the maintainer to rephrase it
  if unanswered: assume Treat it as a question about the tracker: answer with a list and change nothing
- id: states:implemented:Recommend
  about: I45
  source: "If found, it's an already-implemented `wontfix` (step 5)."
  question: When the request is found already implemented, does the maintainer still direct before the item is closed?
  options: Yes: wontfix is recommended and the maintainer directs / No: the item is closed as already implemented at once
  if unanswered: assume Yes: wontfix is recommended and the maintainer directs
- id: states:skip-verify:GiveDirection
  about: GiveDirection
  source: "from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." … "Wait for direction."
  question: When the maintainer answers the recommendation by naming a state, such as wontfix, is the claim still verified first?
  options: No: naming a state to apply now is an override, confirmed and applied without verification or grilling / Yes: the claim is always verified before any outcome is applied
  if unanswered: assume No: naming a state to apply now is an override, confirmed and applied without verification or grilling
- id: states:verify:VerifyClaim
  about: VerifyClaim
  source: "Verify the claim. Before any grilling, check that the claim holds up." … "For a bug, reproduce it from the reporter's steps." … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands."
  question: How is the claim of an enhancement issue, neither a bug nor a PR, verified?
  options: Check what it says of the current behavior against the codebase / Skip verification for it
  if unanswered: assume Check what it says of the current behavior against the codebase
- id: states:unconfirmed:NeedsGrilling
  about: I52
  source: "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: What follows when the claim failed or lacks detail and the request needs no fleshing out?
  options: The maintainer sees the result and names the state to apply / needs-info is applied without asking / The state directed before the verification is applied
  if unanswered: assume The maintainer sees the result and names the state to apply
- id: states:after-grilling:SettleOutcome
  about: SettleOutcome
  source: "from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: Once the grilling has no question left, who settles the state to apply?
  options: The maintainer names it / The state directed before the grilling is applied
  if unanswered: assume The maintainer names it
- id: states:decline-after:AnswerRound
  about: AnswerRound
  source: "grill it into shape a round of questions at a time"
  question: When the maintainer stops during or after the grilling without naming a state, how does the run end?
  options: undecided: the item's roles stay as they are and nothing is posted / needsTriage: needs-triage is applied with a comment holding the progress so far
  if unanswered: assume undecided: the item's roles stay as they are and nothing is posted
- id: states:condition:ConfirmChange
  about: ConfirmChange
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." … "Confirm what you're about to do (role changes, comment, close), then act." … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief."
  question: On an override, does the run wait for the maintainer's yes before acting?
  options: Yes: it states the changes and waits for a yes / No: it states the changes and acts, asking only when the transition looks unusual or a brief is to be decided
  if unanswered: assume Yes: it states the changes and waits for a yes
- id: gap:conflict:I67+I68
  about: I67, I68
  source: (the source says nothing of it)
  question: Which rule wins: An override is applied directly, yet what is about to be done is confirmed first. The confirmation is the more specific: the changes are stated and confirmed, then applied without gathering, verification or grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I45+I47+I48
  about: I45, I47, I48
  source: (the source says nothing of it)
  question: Which rule wins: A request found already implemented is a wontfix sent to step 5, yet the recommendation says whether it is already implemented and waits for direction. The recommendation names the case itself, so it wins: wontfix is recommended and the maintainer directs.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I23+I67
  about: I23, I67
  source: (the source says nothing of it)
  question: Which rule wins: An unlabeled item normally goes to needs-triage first, yet an override applies the named role directly. The override is the more specific: the item skips needs-triage, and the transition is flagged when it looks unusual.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I58+I70
  about: I58, I70
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent posts an agent brief, yet an override without a grilling session asks whether to write one. The override's rule is the more specific: there, the brief is posted only when the maintainer wants it.?
  if unanswered: assume the more specific rule wins
answers*: []
