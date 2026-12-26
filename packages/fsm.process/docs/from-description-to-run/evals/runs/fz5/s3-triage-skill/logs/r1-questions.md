┌─ root/OwnerForm/1/answers
▌ 13 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: Q-tracker
  about: issue tracker
  source: "the project issue tracker"
  question: Which issue tracker does the run work with (for example GitHub, GitLab, or markdown files in the repository), and how does it reach it (which command-line tool, which parameter names the project)?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-config
  about: issue-tracker config and label mapping
  source: "see the issue-tracker config"
  question: Where are the issue-tracker config and the label mapping (which files or parameter), and what do they look like?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-reference-docs
  about: AGENT-BRIEF.md and OUT-OF-SCOPE.md
  source: (the source says nothing of it)
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md were not provided with the source. Can you provide them, or say where the run reads them?
  if unanswered: assume the formalizer's own reading of the source
- id: Q-repo-publish
  about: .out-of-scope/ knowledge base, domain glossary and ADRs
  source: (the source says nothing of it)
  question: Should changes to .out-of-scope/, GLOSSARY.md and ADRs stay as uncommitted files in the working copy, or be committed and pushed (to which branch)? A comment linking a new out-of-scope entry only works once that file is where the reporter can see it.
  if unanswered: assume the formalizer's own reading of the source
- id: Q-skills
  about: grilling and domain-modeling skills
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: Will the grilling and domain-modeling skills be available to the run? If not, can you provide their instructions?
  if unanswered: assume the formalizer's own reading of the source
- id: states:needs-info-wait
  about: NeedsInfo
  source: "`needs-info`: waiting on reporter for more information" … "once the reporter replies" … "The maintainer can override at any time"
  question: After the triage notes are posted, does the run end, or does it stay open until the reporter replies?
  options: The run ends; a later /triage resumes from the notes / The run waits for the reply and then triages the item again
  if unanswered: assume The run ends; a later /triage resumes from the notes
- id: states:needs-triage-first
  about: NeedsTriage
  source: "`needs-triage`: maintainer needs to evaluate" … "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "The maintainer can override at any time"
  question: When an unlabeled item is triaged, is the needs-triage role applied in the tracker before the evaluation, or only the final role at the end?
  options: Only the final role is applied / needs-triage is applied first, then replaced by the final role
  if unanswered: assume Only the final role is applied
- id: states:verify-failed
  about: RouteVerified
  source: "confirmed (with code path), failed, or insufficient detail" … "If the request needs fleshing out"
  question: What happens when the claim fails verification or lacks the detail to be verified?
  options: The maintainer chooses the state role again on the reported result / Insufficient detail goes to needs-info at once; a failure goes to the maintainer / The maintainer's earlier direction is applied, with the result in the comment
  if unanswered: assume The maintainer chooses the state role again on the reported result
- id: states:verify-enhancement
  about: VerifyClaim
  source: "For a bug, reproduce it from the reporter's steps." … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: What is verified for an enhancement issue with no code attached? The source says how to verify only a bug and a PR.
  options: Nothing; it goes on to grilling or its outcome / That the current behavior is as the request describes it
  if unanswered: assume Nothing; it goes on to grilling or its outcome
- id: states:override-comment
  about: ApplyOverride
  source: "trust them and apply the role directly"
  question: When the maintainer overrides to a role other than ready-for-agent, is that role's usual comment (brief, triage notes, closing explanation) posted too?
  options: Yes, the same comment and close as in a full triage / No, only the role is applied, and the item closed for wontfix
  if unanswered: assume Yes, the same comment and close as in a full triage
- id: gap:conflict:I58+I61
  about: I58, I61
  source: (the source says nothing of it)
  question: Which rule wins: I58 sends an already implemented request straight to the wontfix of step 5; I61 waits for the maintainer's direction on every recommendation, which itself says whether the request is already implemented. Kept: wontfix is what is recommended, the maintainer still directs, and that direction skips verification and grilling.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I27+I93
  about: I27, I93
  source: (the source says nothing of it)
  question: Which rule wins: I27 asks the maintainer about conflicting state roles before anything else; I93 applies a role the maintainer names directly. The override is more specific: the role named settles the conflict, and the plan to confirm flags it.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I33+I79
  about: I33, I79
  source: (the source says nothing of it)
  question: Which rule wins: needs-info is both where a triage run stops (I79) and a role the item leaves when the reporter replies (I33, I34). Kept: the run ends at needsInfo, the wait and the return belong to the item's lifecycle, and a later run resumes from the notes.?
  if unanswered: assume the more specific rule wins
answers*: []
