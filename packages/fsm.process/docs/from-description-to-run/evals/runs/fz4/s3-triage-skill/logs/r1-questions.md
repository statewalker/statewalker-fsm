┌─ root/OwnerForm/1/answers
▌ 16 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I73
  source: "grill it into shape a round of questions at a time"
  question: Who answers the grilling questions that flesh out a request: the maintainer in the session, or the reporter?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: outside-tracker
  about: I2
  source: "the project issue tracker"
  question: Which issue tracker is used, with which command-line tool, and which file holds its config (role-to-label mapping, whether external PRs are in scope, who counts as external)? Suggested: the run takes the repository and the config file as parameters and the agent uses whatever tool the config names.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-guides
  about: I9
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md are referenced but not included. Can you provide them, or should the run read them from a path given as a parameter?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-skills
  about: I72
  source: ""grilling" and "domain-modeling""
  question: Will the "grilling" and "domain-modeling" skills be installed where the run executes? If not, what should the grilling step follow instead?
  if unanswered: assume the formalizer's own reading of the source
- id: outside-repo-writes
  about: I85
  source: "write to `.out-of-scope/`, link to it"
  question: Should changes to .out-of-scope/, GLOSSARY.md and the ADRs be committed and pushed by the run, or left uncommitted for the maintainer? A comment's link to a new .out-of-scope/ entry only works once the entry is pushed, and no step does that.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-reply-label
  about: I34
  source: "`needs-info` returns to `needs-triage` once the reporter replies"
  question: When the reporter replies to a needs-info item, should the run change its label back to needs-triage itself (and at which point), or only list it for attention? No step makes that change.
  also asked as: S1
  if unanswered: assume the formalizer's own reading of the source
- id: outside-new-issues
  about: I7
  source: "Every comment or issue posted to the issue tracker during triage must start with this disclaimer:"
  question: The disclaimer rule covers every comment or issue posted during triage, but no step creates an issue. Does triage ever open new issues? Suggested: no.
  if unanswered: assume the formalizer's own reading of the source
- id: S2
  about: I36,I37,I32,I33
  source: (the source says nothing of it)
  question: Which transitions count as unusual and are flagged before proceeding?
  options: Any except: from unlabeled or needs-triage to any role, and from needs-info to needs-triage / The same, and also from unlabeled straight to anything but needs-triage / The agent judges case by case
  if unanswered: assume Any except: from unlabeled or needs-triage to any role, and from needs-info to needs-triage
- id: S3
  about: I32,I87
  source: (the source says nothing of it)
  question: When does an unlabeled item get the needs-triage role?
  options: Only when the maintainer directs it as the outcome; otherwise it goes straight to the directed role / As soon as its triage starts, before the context is gathered
  if unanswered: assume Only when the maintainer directs it as the outcome; otherwise it goes straight to the directed role
- id: S4
  about: I62,I63
  source: (the source says nothing of it)
  question: For which directions of the maintainer is the claim still verified?
  options: ready-for-agent, ready-for-human and needs-info; wontfix and needs-triage are applied at once / Every direction except an already-implemented wontfix / Every direction
  if unanswered: assume ready-for-agent, ready-for-human and needs-info; wontfix and needs-triage are applied at once
- id: S5
  about: I67,I68
  source: (the source says nothing of it)
  question: When the verification fails or lacks detail, what comes next?
  options: The maintainer keeps or changes the direction / The item goes to needs-info without asking the maintainer again / Triage continues with the direction already given
  if unanswered: assume The maintainer keeps or changes the direction
- id: S6
  about: I39,I40
  source: (the source says nothing of it)
  question: What is shown for a request about another state, such as "What's ready for agents to pick up?"
  options: The three attention buckets only / The items carrying the state role asked for, in the same list form
  if unanswered: assume The three attention buckets only
- id: S7
  about: I30,I39,I40,I51,I54,I61,I63,I71,I76,I78,I79,I82,I84,I85,I86,I87,I98
  source: (the source says nothing of it)
  question: How many times may the triage agent do a step in all when its result keeps failing its check, before the run fails?
  options: 3 / 2 / 5
  if unanswered: assume 3
- id: gap:conflict:I59+I61+I62
  about: I59, I61, I62
  source: (the source says nothing of it)
  question: Which rule wins: An already-implemented request is sent straight to step 5 as wontfix, yet the recommendation must say whether it is already implemented and wait for direction. The recommendation names this very case, so it wins: wontfix is recommended and the item is closed only on the maintainer's direction.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I16+I22+I93
  about: I16, I22, I93
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent means fully specified (for a PR, a brief is attached), yet an override lets the maintainer skip the brief. The override rule is more specific and wins: an overridden item may be ready-for-agent without a brief.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I89+I90
  about: I89, I90
  source: (the source says nothing of it)
  question: Which rule wins: An override is applied directly, yet the actions are confirmed before acting. The confirmation is more specific and wins: the maintainer confirms once, then the role is applied without gathering, verifying or grilling.?
  if unanswered: assume the more specific rule wins
answers*: []
