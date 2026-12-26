▌ 22 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-answers-grilling
  about: I100
  source: "grill it into shape a round of questions at a time"
  question: Who answers the rounds of grilling questions that flesh out a request: the maintainer in the session, or the reporter on the tracker?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: data:adr-folder
  about: I72
  source: "ADRs in the area"
  question: Where do the ADRs live in the repository? The source names no folder, yet triage reads them and writes new ones.
  if unanswered: assume the formalizer's own reading of the source
- id: data:override-confirmation
  about: I128
  source: "Confirm what you're about to do (role changes, comment, close)"
  question: On a quick state override, does "confirm what you're about to do" mean waiting for the maintainer's approval before acting, or only announcing the changes and then acting?
  if unanswered: assume the formalizer's own reading of the source
- id: data:override-brief-content
  about: I133
  source: "whether they want to write an agent brief"
  question: When the maintainer wants an agent brief on an override without grilling, where does its content come from: the agent gathers context from the issue and the codebase, or the maintainer supplies the text?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-tracker
  about: I2
  source: "the project issue tracker"
  question: Which issue tracker does the run work on, and with which command-line tool does an agent step reach it (for example GitHub with gh, GitLab with glab, or local files)?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-tracker-config
  about: I5,I34
  source: (the source says nothing of it)
  question: Where are the issue-tracker config and the mapping of role names to labels: at which path in the repository, or given as parameters of the run?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-reference-docs
  about: I11,I13
  source: (the source says nothing of it)
  question: Can you supply AGENT-BRIEF.md and OUT-OF-SCOPE.md, to be packaged with the run?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-repo-writes
  about: I14,I71,I72,I102,I120
  source: (the source says nothing of it)
  question: How should changes to .out-of-scope/, GLOSSARY.md and the ADRs reach the repository: left uncommitted in the working tree, committed locally, pushed to the default branch, or proposed as a pull request?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-adr-location
  about: I71,I72
  source: (the source says nothing of it)
  question: Where are the glossary and the ADRs kept (for example GLOSSARY.md at the root and docs/adr/)?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-skills
  about: I97,I98,I99
  source: (the source says nothing of it)
  question: Are the grilling and domain-modeling skills installed where the agent steps run, or should their text be packaged with the run?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-post-issue
  about: I2,I8
  source: (the source says nothing of it)
  question: Does triage ever create a new issue on the tracker? If so, when?
  if unanswered: assume the formalizer's own reading of the source
- id: Q1
  about: the bound of the grilling loop (I100)
  source: (the source says nothing of it)
  question: How many rounds of grilling at most, and what happens when questions are still open after the last?
  if unanswered: assume the formalizer's own reading of the source
- id: Q2
  about: the bound of the needs-info loop and a reporter who never replies (I41, I42)
  source: (the source says nothing of it)
  question: How many times may an issue go back from needs-info to needs-triage, and what happens when the reporter never replies?
  if unanswered: assume the formalizer's own reading of the source
- id: Q3
  about: the way on after a verification that is not confirmed (I93)
  source: (the source says nothing of it)
  question: When verification fails or lacks detail, who decides what comes next?
  if unanswered: assume the formalizer's own reading of the source
- id: Q4
  about: verifying an enhancement issue without a PR (I85, I87)
  source: (the source says nothing of it)
  question: How is the claim of an enhancement issue without a PR verified? The source covers only bugs and PRs.
  if unanswered: assume the formalizer's own reading of the source
- id: Q5
  about: verification when the direction is wontfix or needs-triage (I83, I85)
  source: (the source says nothing of it)
  question: Is the claim still verified when the maintainer directs the item to wontfix or needs-triage?
  if unanswered: assume the formalizer's own reading of the source
- id: Q6
  about: the confirmation of a state override (I128)
  source: (the source says nothing of it)
  question: Does "confirm what you're about to do" on an override wait for the maintainer's approval, or only announce the changes?
  if unanswered: assume the formalizer's own reading of the source
- id: Q7
  about: the request for what is ready for agents (I47, I49)
  source: (the source says nothing of it)
  question: What is shown for "What's ready for agents to pick up?", which the source gives as an example without describing it?
  if unanswered: assume the formalizer's own reading of the source
- id: gap:conflict:I45+I46+I127
  about: I45, I46, I127
  source: (the source says nothing of it)
  question: Which rule wins: An ordered state is applied directly on trust, yet an unusual transition is flagged and asked about first. The rule on unusual transitions is the more specific: it wins for those, trust holds for the others.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I127+I128
  about: I127, I128
  source: (the source says nothing of it)
  question: Which rule wins: "Apply the role directly" against "confirm what you're about to do, then act". The confirmation is the more specific: "directly" is read as without gathering context, verifying or grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I77+I80+I83
  about: I77, I80, I83
  source: (the source says nothing of it)
  question: Which rule wins: An existing implementation makes the request a wontfix and points straight to step 5, yet step 2 tells the maintainer whether it is already implemented and waits for direction. Step 2 names this very case: the wontfix is recommended, and applied once directed.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I104+I105+I132+I133
  about: I104, I105, I132, I133
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent always posts a brief, yet on an override the maintainer is asked whether they want one. The override rule is the more specific: without a wanted brief, only the role is applied.?
  if unanswered: assume the more specific rule wins
answers*: []
