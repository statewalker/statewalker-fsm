┌─ root/OwnerForm/1/answers
▌ 19 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I56
  source: "grill it into shape a round of questions at a time"
  question: During grilling, who answers the triage agent's rounds of questions: the maintainer in the session, or the reporter through the issue tracker?
  also asked as: states:decline-after:AnswerGrilling
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: outside-tracker-access
  about: I1
  source: "the project issue tracker"
  question: Which issue tracker does the run work on, and with which command-line tool does the agent read it, label, comment and close (for example GitHub with `gh`)?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-tracker-config
  about: I4,I27
  source: (the source says nothing of it)
  question: Where is the issue-tracker config, and what does it look like? It should say whether external PRs are in scope, who counts as external, how a bare `#42` resolves and which labels stand for each role.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-reference-docs
  about: I9,I10
  source: (the source says nothing of it)
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md were not provided. Can you supply them? If not, should the run treat them as files read from a location given by a parameter?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-skills
  about: I57
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: Are the "grilling" and "domain-modeling" skills available to the agent that runs triage? If not, what should the grilling step follow instead?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-repo-writes
  about: I11,I45
  source: (the source says nothing of it)
  question: Should changes to `.out-of-scope/`, `GLOSSARY.md` and ADRs be committed and pushed by the run, or left uncommitted in the working copy for the maintainer? A comment linking to a new `.out-of-scope/` file only works for readers once that file is pushed.
  if unanswered: assume the formalizer's own reading of the source
- id: states:named-pr
  about: I3,I39
  source: (the source says nothing of it)
  question: The maintainer names a PR in a repo whose tracker config does not treat external PRs as a request surface. The source says a named PR is always triaged regardless of author, but also that triage covers PRs only if the repo treats them so. What happens?
  options: The named PR is triaged / The run says PRs are not in scope and ends
  if unanswered: assume The named PR is triaged
- id: states:other-request
  about: I32
  source: "Interpret the request and act."
  question: "What's ready for agents to pick up?" is an example request, but the source gives no steps for it. What does the run do with a request that is neither the attention list, one item, nor a move?
  options: Show the answer and end / Show the matching items and let the maintainer pick one to triage
  if unanswered: assume Show the answer and end
- id: states:unlabeled-first
  about: I28
  source: "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`."
  question: An unlabeled issue "normally goes to needs-triage first", but the triage steps set a role only when the outcome is applied. Does the run label an unlabeled item needs-triage before it evaluates it?
  options: No, only the outcome's role is applied / Yes, needs-triage is applied before the context is gathered
  if unanswered: assume No, only the outcome's role is applied
- id: states:verify-when
  about: I51,I47
  source: (the source says nothing of it)
  question: The source sends an already implemented request straight to closing. After any other direction, such as rejecting the request or asking the reporter for more, is the claim still verified first?
  options: Yes, after every other direction / No, only when the direction is ready-for-agent or ready-for-human
  if unanswered: assume Yes, after every other direction
- id: states:verify-enhancement
  about: I51,I52,I53
  source: (the source says nothing of it)
  question: The source says how to verify a bug and a PR. What is verified for an enhancement issue with no code attached?
  options: Its claim about the current behavior is checked against the codebase / Nothing: verification is skipped
  if unanswered: assume Its claim about the current behavior is checked against the codebase
- id: states:verify-result
  about: I54
  source: "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: When the verification failed or found insufficient detail, the source only says to report it. Who settles what happens next?
  options: The maintainer reads the report and gives the outcome / Insufficient detail goes to needs-info without asking; a failed one goes to the maintainer / The earlier direction stands and the run goes on
  if unanswered: assume The maintainer reads the report and gives the outcome
- id: states:condition:CheckShape
  about: I55
  source: "If the request needs fleshing out, call the Skill tool twice"
  question: Grilling happens "if the request needs fleshing out". Who decides that it does?
  options: The triaging agent, when it reports the verification / The maintainer, when giving direction
  if unanswered: assume The triaging agent, when it reports the verification
- id: states:outcome-after-grilling
  about: I50,I56,I59
  source: (the source says nothing of it)
  question: Direction is given before the grilling, which may change the picture. Which outcome is applied once the request is in shape?
  options: The one the maintainer directed before the grilling / The maintainer is asked again for the outcome after the grilling
  if unanswered: assume The one the maintainer directed before the grilling
- id: states:condition:ConfirmOverride
  about: I70,I69
  source: (the source says nothing of it)
  question: On an override, "Confirm what you're about to do, then act": does the run wait for the maintainer's approval?
  options: Yes, it acts only once the maintainer approves / No, it says what it will do and acts, asking only about a flagged transition or a brief
  if unanswered: assume Yes, it acts only once the maintainer approves
- id: states:override-outcome
  about: I69,I70,I59
  source: (the source says nothing of it)
  question: When an override moves an item to ready-for-human, needs-info or wontfix, does the run also do what the triage does for that outcome (brief, triage notes, closing comment and .out-of-scope/ entry)?
  options: Yes, the same as at the end of a triage / No, only the role is applied, and a wontfix item is closed
  if unanswered: assume Yes, the same as at the end of a triage
- id: states:condition:PlanOverride
  about: I30
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding."
  question: Transitions that "look unusual" are flagged. Which ones are they?
  options: Those the triaging agent judges unusual / Every transition the source does not list
  if unanswered: assume Those the triaging agent judges unusual
- id: gap:conflict:I69+I70+I30
  about: I69, I70, I30
  source: (the source says nothing of it)
  question: Which rule wins: An override is to be trusted and applied directly (I69), yet its actions are confirmed first (I70) and an unusual transition is flagged and asked about (I30). The more specific I70 and I30 win: the override skips triage and grilling, but ConfirmOverride comes before acting.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I60+I21+I72
  about: I60, I21, I72
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent comes with a posted agent brief (I60, and I21 for a PR), yet on an override without grilling the maintainer is asked whether they want one (I72). The more specific I72 wins: on an override the brief is written only if the maintainer wants it.?
  if unanswered: assume the more specific rule wins
answers*: []
