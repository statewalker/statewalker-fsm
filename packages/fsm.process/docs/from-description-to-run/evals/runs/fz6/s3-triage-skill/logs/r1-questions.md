┌─ root/OwnerForm/1/answers
▌ 12 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I60
  source: "grill it into shape a round of questions at a time"
  question: When a request needs fleshing out, who answers the grilling questions: the maintainer in the session, or the reporter?
  also asked as: states:decline-after:AnswerQuestions
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: outside-tracker-access
  about: access to the issue tracker and its config
  source: (the source says nothing of it)
  question: Which issue tracker does triage work on, how does an agent reach it (for example the GitHub `gh` CLI), and where is the issue-tracker config with the role-to-label mapping? Without an answer, the tracker, its command-line tool and the config path are parameters of the run.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-reference-files
  about: the AGENT-BRIEF.md and OUT-OF-SCOPE.md reference files
  source: (the source says nothing of it)
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md are linked but not included with the source. Can you provide them, or should the run read them from a path given as a parameter? Without them, the format of the agent brief and of an out-of-scope file is not specified.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-repo-publish
  about: committing and pushing the files written to the repository
  source: (the source says nothing of it)
  question: After writing a `.out-of-scope/` file, GLOSSARY.md or an ADR, should the run commit and push it, or leave it uncommitted in the working tree for you? The comment linking to an out-of-scope file only resolves for readers once that file is pushed. Without an answer, the run leaves the files uncommitted.
  if unanswered: assume the formalizer's own reading of the source
- id: outside-new-issue
  about: opening new issues
  source: (the source says nothing of it)
  question: The disclaimer rule covers every comment "or issue" posted during triage, but no step creates an issue. Does triage ever open new issues, and if so at which point? Without an answer, the run creates none.
  if unanswered: assume the formalizer's own reading of the source
- id: states:verification-failed
  about: I57
  source: "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: When verification fails or finds insufficient detail, the source only says to report it. What happens next?
  options: The maintainer reads the report and directs again / Insufficient detail goes straight to needs-info, a failed one back to the maintainer / Both go straight to needs-info
  if unanswered: assume The maintainer reads the report and directs again
- id: states:direct-outcome
  about: I53,I54
  source: (the source says nothing of it)
  question: Can the maintainer's direction after the recommendation apply an outcome at once (for example an already implemented wontfix), or is the claim always verified first?
  options: The maintainer chooses: verify first or apply now / Only an already implemented wontfix skips verification / Always verify first
  if unanswered: assume The maintainer chooses: verify first or apply now
- id: states:verify-enhancement
  about: I54,I55,I56
  source: (the source says nothing of it)
  question: The source says how to verify a bug and a PR. How is the claim of an enhancement issue without code verified?
  options: Confirm in the codebase that the requested behavior is absent and the described current behavior is right / Skip verification for it
  if unanswered: assume Confirm in the codebase that the requested behavior is absent and the described current behavior is right
- id: states:unlabeled-first
  about: I29
  source: "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`."
  question: An unlabeled issue normally goes to needs-triage first. Does the run write that label when it starts evaluating the issue, or only the final state role?
  options: Write only the final state role; the evaluation in the run stands for needs-triage / Write needs-triage when the evaluation starts, then replace it
  if unanswered: assume Write only the final state role; the evaluation in the run stands for needs-triage
- id: gap:conflict:I33+I73
  about: I33, I73
  source: (the source says nothing of it)
  question: Which rule wins: An unusual transition is flagged and asked about, but an override is trusted and applied directly. The override rule is the more specific: the flag is shown in the override's own confirmation, with no second question.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I22+I73
  about: I22, I73
  source: (the source says nothing of it)
  question: Which rule wins: An override is applied directly, but conflicting state roles are asked about before anything else. The conflict rule is the more specific: the conflict is settled first, then the override is confirmed.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I64+I76
  about: I64, I76
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent always posts an agent brief, but without a grilling session the maintainer is asked whether they want one. The question belongs to the quick override: a full triage that needed no grilling posts the brief.?
  if unanswered: assume the more specific rule wins
answers*: []
