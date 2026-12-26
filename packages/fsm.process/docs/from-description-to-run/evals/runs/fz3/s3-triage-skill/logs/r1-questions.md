┌─ root/OwnerForm/1/answers
▌ 14 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I63
  source: "grill it into shape a round of questions at a time"
  question: When a request needs fleshing out, who answers the grilling questions: the maintainer in the session, or the reporter?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: cast:who-takes-ready-for-human
  about: I20
  source: "ready for a human to merge"
  question: Is the human who implements or merges a ready-for-human item the maintainer, or someone else?
  options: maintainer / another person
  if unanswered: assume maintainer
- id: outside-tracker
  about: I1
  source: "the project issue tracker"
  question: Which issue tracker does the project use and with which command-line tool is it reached (for example GitHub with `gh`)? Where is the issue-tracker config (label mapping, whether external PRs are in scope, who counts as external)? Please provide it if you have it.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-reference-docs
  about: I8
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md are referenced but not included. Can you provide them? They set the format of the agent brief and of the .out-of-scope/ entries.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-repo-writes
  about: I76
  source: "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close"
  question: Should the changes to .out-of-scope/, GLOSSARY.md and ADRs only be left as files in the working copy, or also committed and pushed (directly or through a PR)? A comment can only link to an out-of-scope entry that is visible to the reporter once it is pushed.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-grilling-skills
  about: I65
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: Are the `grilling` and `domain-modeling` skills installed where the run executes? If not, please provide their instructions.
  if unanswered: assume the formalizer's own reading of the source
- id: states-final-outcome
  about: I67
  source: "Apply the outcome:"
  question: After verification and any grilling, who settles the state that is applied?
  options: The maintainer confirms the final category and state / The agent applies the state the maintainer directed, and asks only when verification or grilling contradicts it
  if unanswered: assume The maintainer confirms the final category and state
- id: states-unlabeled-first
  about: I33
  source: "flag transitions that look unusual and ask before proceeding"
  question: When a full triage takes an unlabeled item straight to an outcome other than needs-triage, is that transition usual or must it be flagged?
  options: Usual: being triaged counts as having passed through needs-triage / Usual, but the needs-triage role is first applied on the tracker when triage starts / Unusual: flag it and ask the maintainer
  if unanswered: assume Usual: being triaged counts as having passed through needs-triage
- id: states-verify-enhancement
  about: I57
  source: "Verify the claim. Before any grilling, check that the claim holds up."
  question: What does verifying the claim mean for an enhancement issue with no attached code? The source describes only bugs and PRs.
  options: Check the current behaviour it describes against the codebase / Skip verification for it
  if unanswered: assume Check the current behaviour it describes against the codebase
- id: states-no-reply
  about: I14
  source: "`needs-info`: waiting on reporter for more information"
  question: What happens to a needs-info item whose reporter never replies?
  options: It stays in needs-info until the maintainer overrides it / It returns to the maintainer's attention list after a set time / It is closed as wontfix after a set time
  if unanswered: assume It stays in needs-info until the maintainer overrides it
- id: states-other-request
  about: I35
  source: "Interpret the request and act."
  question: What should happen when the request is neither a listing, a triage of an item nor a state move, or is unclear?
  options: Treat it as a question about the tracker and answer it / Ask the maintainer to rephrase it / Stop and say what triage can do
  if unanswered: assume Treat it as a question about the tracker and answer it
- id: gap:conflict:I53+I55+I56
  about: I53, I55, I56
  source: (the source says nothing of it)
  question: Which rule wins: I53 sends an already implemented request to step 5 at once; I55 and I56 have the maintainer told whether it is already implemented and direction awaited first. I55 names this very case, so it wins: wontfix is recommended, and on the maintainer's direction the item goes to step 5 without verification or grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I33+I78+I79
  about: I33, I78, I79
  source: (the source says nothing of it)
  question: Which rule wins: I78 says to trust an override and apply it directly; I33 asks before an unusual transition and I79 confirms before acting. I79, the more specific for a quick override, wins: one confirmation, which also carries the unusual-transition flag.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I68+I81
  about: I68, I81
  source: (the source says nothing of it)
  question: Which rule wins: I68 always posts an agent brief for ready-for-agent; I81 asks whether one is wanted. I81, the more specific, wins for a quick override; a full triage always posts the brief.?
  if unanswered: assume the more specific rule wins
answers*: []
