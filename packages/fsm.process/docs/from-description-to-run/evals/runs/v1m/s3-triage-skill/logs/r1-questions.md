┌─ root/OwnerForm/1/answers
▌ 25 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I64
  source: "grill it into shape a round of questions at a time"
  question: Who answers the grilling questions when a request needs fleshing out: the maintainer, during the run, or the reporter?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: data:override-category
  about: I78
  source: "trust them and apply the role directly."
  question: On a quick state override of an item that has no category role, where does the category (bug or enhancement) come from, given every triaged issue carries exactly one?
  options: ask the maintainer for the category / the agent picks it and names it in the confirmation / apply only the state role and leave the category unset
  if unanswered: assume the agent picks it and names it in the confirmation
- id: data:override-wontfix-reason
  about: I78
  source: "trust them and apply the role directly."
  question: When the maintainer overrides straight to wontfix without saying why, where does the reason (already implemented, or rejected) and the explanation for the closing comment come from?
  options: ask the maintainer for the reason before confirming / the agent drafts a reason and shows it in the confirmation / close without a reason
  if unanswered: assume ask the maintainer for the reason before confirming
- id: outside:tracker-access
  about: I3
  source: "the project issue tracker"
  question: Which issue tracker does the run use, and how does it reach it?
  options: The tracker and CLI named in the issue-tracker config (GitHub with gh if it names none) / GitHub with gh only / Nothing is posted: the run writes comments, labels and closes as files for a person to apply
  if unanswered: assume The tracker and CLI named in the issue-tracker config (GitHub with gh if it names none)
- id: outside:tracker-config-location
  about: I5
  source: "the issue-tracker config"
  question: Where are the issue-tracker config and the role-to-label mapping?
  options: Files in the repository under docs/agents/, with the path overridable by a parameter / Given to the run as parameters
  if unanswered: assume Files in the repository under docs/agents/, with the path overridable by a parameter
- id: outside:reference-docs
  about: I10
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md are not included with the source. Where do the brief and out-of-scope formats come from?
  options: The run reads both files from a folder named by a parameter, and uses a minimal format if they are absent / You supply both files now so their rules become part of the process
  if unanswered: assume The run reads both files from a folder named by a parameter, and uses a minimal format if they are absent
- id: outside:repo-writes
  about: I12
  source: "the `.out-of-scope/` knowledge base"
  question: Are changes to .out-of-scope/, GLOSSARY.md and ADRs only written in the checkout, or also committed and pushed? A comment linking to an unpushed file would not resolve.
  options: Written in the checkout only; the maintainer commits and pushes, and the comment links to the path / Committed and pushed before the comment that links to them is posted
  if unanswered: assume Written in the checkout only; the maintainer commits and pushes, and the comment links to the path
- id: outside:grilling-skills
  about: I63
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: What does the run do if the grilling and domain-modeling skills are not available?
  options: Grill anyway: ask the maintainer a round of questions at a time and record terms and decisions / Stop and ask the maintainer to install the skills
  if unanswered: assume Grill anyway: ask the maintainer a round of questions at a time and record terms and decisions
- id: outside:issue-creation
  about: I3
  source: "the project issue tracker"
  question: The disclaimer rule mentions posted issues, but no step creates one. Does triage ever open a new issue?
  options: No: triage only comments, labels and closes / Yes, when the maintainer asks for one
  if unanswered: assume No: triage only comments, labels and closes
- id: states:request:Interpret
  about: Interpret
  source: "The maintainer invokes `/triage` and describes what they want in natural language." … "Interpret the request and act." … ""Show me anything that needs my attention"" … ""Let's look at #42" (issue or PR)" … ""Move #42 to ready-for-agent"" … ""What's ready for agents to pick up?"" … "If the maintainer says "move #42 to ready-for-agent""
  question: What happens when the maintainer's request is none of the kinds the examples show?
  options: show what needs attention and let the maintainer pick / ask the maintainer to say it again / end the run and say why
  if unanswered: assume show what needs attention and let the maintainer pick
- id: states:label:StartTriage
  about: StartTriage
  source: "Move issues and external PRs through a state machine of triage roles" … "`needs-triage`: maintainer needs to evaluate" … "Every triaged issue should carry exactly one category role and one state role." … "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "`needs-info` returns to `needs-triage` once the reporter replies." … "If prior triage notes exist on the issue or PR"
  question: When is `needs-triage` applied to an unlabeled item, or to a `needs-info` item whose reporter replied?
  options: when its triage starts, before the recommendation / only when the maintainer directs `needs-triage`
  if unanswered: assume when its triage starts, before the recommendation
- id: states:route:alreadyImplemented
  about: I54
  source: "If found, it's an already-implemented `wontfix` (step 5)."
  question: When the change already exists in the codebase, does the maintainer still give the direction before the item is closed?
  options: yes: it is recommended as `wontfix` and waits for direction / no: it is commented and closed at once
  if unanswered: assume yes: it is recommended as `wontfix` and waits for direction
- id: states:verify:direction
  about: VerifyClaim
  source: "Before any grilling, check that the claim holds up." … "For a bug, reproduce it from the reporter's steps." … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: Is the claim verified whatever state the maintainer directs, such as a rejection or `needs-info`?
  options: yes: every direction but an already-implemented `wontfix` / only when the direction is `ready-for-agent` or `ready-for-human`
  if unanswered: assume yes: every direction but an already-implemented `wontfix`
- id: states:verify:enhancement
  about: I58
  source: "Before any grilling, check that the claim holds up."
  question: What does verifying the claim mean for an enhancement issue that has no attached code?
  options: check against the codebase that what the request says about it is true / nothing: skip the verification
  if unanswered: assume check against the codebase that what the request says about it is true
- id: states:outcome:SettleOutcome
  about: SettleOutcome
  source: "The maintainer can override at any time" … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: Who settles the state when the claim fails or lacks detail after the maintainer gave a direction?
  options: the maintainer, seeing the report / nobody: the earlier direction stands / the triage agent: `needs-info` when detail is insufficient, `wontfix` when the claim failed
  if unanswered: assume the maintainer, seeing the report
- id: states:grill:CheckFleshing
  about: CheckFleshing
  source: "If the request needs fleshing out"
  question: Who says that the request needs fleshing out?
  options: the triage agent, with its verification report / the maintainer, with the direction
  if unanswered: assume the triage agent, with its verification report
- id: states:decline:AnswerRound
  about: AnswerRound
  source: "grill it into shape a round of questions at a time"
  question: Where does the item go when the maintainer stops answering the grilling questions?
  options: `needs-triage`, with the partial progress in a comment / the run stops and applies no outcome / the outcome already directed is applied
  if unanswered: assume `needs-triage`, with the partial progress in a comment
- id: states:condition:CheckTransition
  about: CheckTransition
  source: "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "flag transitions that look unusual and ask before proceeding."
  question: Which transitions look unusual?
  options: every change of role the source's state transitions do not list / only moves out of `ready-for-agent`, `ready-for-human` or `wontfix`
  if unanswered: assume every change of role the source's state transitions do not list
- id: states:condition:ConfirmOverride
  about: ConfirmOverride
  source: "Confirm what you're about to do (role changes, comment, close), then act." … "Skip grilling." … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief."
  question: Does an override wait for the maintainer's yes, or is it only announced?
  options: it waits for the maintainer's yes / it is announced and applied at once
  if unanswered: assume it waits for the maintainer's yes
- id: states:override:missing
  about: ConfirmOverride
  source: "Confirm what you're about to do (role changes, comment, close), then act." … "Skip grilling." … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief."
  question: In an override, who gives what the request leaves out: the category role of an item that has none, and why an item goes to `wontfix`?
  options: the maintainer, in the confirmation / the triage agent, from the item
  if unanswered: assume the maintainer, in the confirmation
- id: states:bound:checks
  about: triage agent
  source: "Interpret the request and act." … "Query the issue tracker and present three buckets, oldest first" … "Show counts and a one-line summary per item." … "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." … "Parse any prior triage notes so you don't re-ask resolved questions." … "Explore the codebase using the project's domain glossary, respecting ADRs in the area." … "search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked." … "read `.out-of-scope/*.md` and surface any that resembles this request." … "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented)." … "Before any grilling, check that the claim holds up." … "For a bug, reproduce it from the reporter's steps." … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." … "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." … "`ready-for-agent`: post an agent brief comment" … "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" … "`needs-info`: post triage notes" … "Point to where it lives; do not write to `.out-of-scope/`" … "Rejected (bug): give a polite explanation, then close." … "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" … "`needs-triage`: apply the role. Optional comment if there's partial progress." … "trust them and apply the role directly." … "Confirm what you're about to do (role changes, comment, close), then act." … "read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing." … "This was generated by AI during triage."
  question: How many times may a step of the triage agent run when its result fails its check, before the work ends?
  options: 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I4+I46
  about: I4, I46
  source: (the source says nothing of it)
  question: Which rule wins: Triage covers PRs only if the repo treats external PRs as a request surface, yet an explicitly named PR is always triaged. The named PR is the more specific case and wins: the config and the author filter only discovery.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I54+I56+I57
  about: I54, I56, I57
  source: (the source says nothing of it)
  question: Which rule wins: An existing implementation makes it a `wontfix` (step 5), yet the recommendation says whether it is already implemented and waits for direction. The recommendation is `wontfix`, already implemented, and the maintainer still directs; it then goes to step 5 without verification or grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I78+I79
  about: I78, I79
  source: (the source says nothing of it)
  question: Which rule wins: An override is applied directly, yet what is about to be done is confirmed first. The confirmation is the more specific and wins: directly means without evaluation or grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I78+I33
  about: I78, I33
  source: (the source says nothing of it)
  question: Which rule wins: The maintainer's override is trusted, yet unusual transitions are flagged and asked about. The flag is the more specific and wins: an unusual override is asked about before its confirmation.?
  if unanswered: assume the more specific rule wins
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
