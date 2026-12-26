┌─ root/OwnerForm/1/answers
▌ 26 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I63
  source: "grill it into shape a round of questions at a time"
  question: Who answers the grilling questions: the maintainer in the session, or the reporter through the issue tracker?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: data:override-category
  about: I77
  source: "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly."
  question: A quick override names only a state role. If the item has no category role, where does the category come from, given every triaged issue carries exactly one?
  options: ask the maintainer for the category before applying / the agent infers it and includes it in the confirmation / apply only the state role and leave the category unset
  if unanswered: assume the agent infers it and includes it in the confirmation
- id: data:override-wontfix-reason
  about: I77
  source: "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly."
  question: When a quick override moves an item to wontfix without saying why, how is the reason (already implemented or rejected) obtained?
  options: ask the maintainer for the reason / the agent determines it from the codebase and confirms it
  if unanswered: assume ask the maintainer for the reason
- id: outside:tracker-access
  about: I3
  source: "the project issue tracker"
  question: How does the run reach the issue tracker: the command-line tool named by the tracker config, its web API, or not at all (it writes comments and label changes as files for a person to apply)?
  options: the command-line tool named by the tracker config / the web API / files for a person to apply
  if unanswered: assume the command-line tool named by the tracker config
- id: outside:tracker-config-location
  about: I6
  source: "the issue-tracker config"
  question: Where does the run find the issue-tracker config and the label mapping?
  options: a file whose path is a run parameter / text passed in as a run parameter
  if unanswered: assume a file whose path is a run parameter
- id: outside:agent-brief-doc
  about: I12
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md is not among the given files. Where does the run get it?
  options: read it from a path given as a run parameter / you supply its content to be built into the process / write briefs without it, using the structure the source implies
  if unanswered: assume read it from a path given as a run parameter
- id: outside:out-of-scope-doc
  about: I13
  source: "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md): how the `.out-of-scope/` knowledge base works"
  question: OUT-OF-SCOPE.md is not among the given files. Where does the run get it?
  options: read it from a path given as a run parameter / you supply its content to be built into the process / write entries without it, one markdown file per rejected request
  if unanswered: assume read it from a path given as a run parameter
- id: outside:repo-writes-publish
  about: I14
  source: "`.out-of-scope/` knowledge base"
  question: Does the run commit and push what it writes in the repository (.out-of-scope/, GLOSSARY.md, ADRs)? The linked file is not visible on the tracker until it is pushed.
  options: leave the files uncommitted for the maintainer, and name the path in the comment / commit and push them before posting the comment
  if unanswered: assume leave the files uncommitted for the maintainer, and name the path in the comment
- id: outside:grilling-skills
  about: I64
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: What should the run do if the grilling and domain-modeling skills are not installed where it runs?
  options: use them if installed, otherwise grill from the source's own description / require them and stop when missing
  if unanswered: assume use them if installed, otherwise grill from the source's own description
- id: states:wait:PostTriageNotes
  about: I35
  source: "`needs-info` returns to `needs-triage` once the reporter replies."
  question: After the triage notes are posted, does the run end and a later /triage take the item up again, or does the run stay open until the reporter replies?
  options: The run ends; a later run sees the reply and sets needs-triage / The run waits for the reporter's reply and goes on by itself
  if unanswered: assume The run ends; a later run sees the reply and sets needs-triage
- id: states:condition:OpenEvaluation
  about: OpenEvaluation
  source: "an unlabeled issue normally goes to `needs-triage` first" … "`needs-info` returns to `needs-triage` once the reporter replies."
  question: When the triage of an unlabeled item starts, is the needs-triage role applied in the tracker before the maintainer has given a direction?
  options: Yes, needs-triage is applied when the triage starts / No, the tracker changes only when the outcome is applied
  if unanswered: assume Yes, needs-triage is applied when the triage starts
- id: states:route:ChooseOutcome
  about: ChooseOutcome
  source: "from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: After the verification and any grilling, who settles the outcome to apply?
  options: The maintainer chooses it, with the report in view / The direction given after the recommendation stands
  if unanswered: assume The maintainer chooses it, with the report in view
- id: states:condition:NeedsGrilling
  about: NeedsGrilling
  source: "If the request needs fleshing out"
  question: Who judges whether the request needs fleshing out?
  options: The triaging agent, with its verification report / The maintainer
  if unanswered: assume The triaging agent, with its verification report
- id: states:condition:Verify
  about: Verify
  source: "Before any grilling, check that the claim holds up." … "For a bug, reproduce it from the reporter's steps." … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands." … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)."
  question: What is verified for an enhancement issue with no attached code, for which the source names no check?
  options: What the request says about today's behavior, against the codebase / Nothing: the verification is skipped for it
  if unanswered: assume What the request says about today's behavior, against the codebase
- id: states:condition:CheckTransition
  about: CheckTransition
  source: "from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." … "flag transitions that look unusual and ask before proceeding."
  question: Which transitions count as unusual?
  options: Every change of role the state transitions paragraph does not list / Those the triaging agent judges unusual
  if unanswered: assume Every change of role the state transitions paragraph does not list
- id: states:decline-after:ConfirmTransition
  about: ConfirmTransition
  source: "flag transitions that look unusual and ask before proceeding."
  question: When the maintainer says no to an unusual transition after choosing the outcome, what happens?
  options: The run ends declined, with no outcome applied / The maintainer chooses another outcome
  if unanswered: assume The run ends declined, with no outcome applied
- id: states:condition:ConfirmOverride
  about: ConfirmOverride
  source: "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." … "Confirm what you're about to do (role changes, comment, close), then act." … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief."
  question: Does an override wait for the maintainer's yes, or is it enough to say what will be done and then do it?
  options: It waits for the maintainer's yes / It says what will be done and acts at once
  if unanswered: assume It waits for the maintainer's yes
- id: states:scope:ResolveItem
  about: I46
  source: "This filter is discovery-only; an explicitly named PR is always triaged regardless of author."
  question: Is an explicitly named PR triaged even when the repo does not treat external PRs as a request surface?
  options: Yes, a named PR is always triaged / No, the run ends saying PRs are not covered
  if unanswered: assume Yes, a named PR is always triaged
- id: states:route:notFound
  about: ResolveItem
  source: "Resolve a bare `#42` to an issue or PR per the tracker config."
  question: What happens when the number names no issue or PR?
  options: The run ends and says so / The maintainer is asked for another number
  if unanswered: assume The run ends and says so
- id: states:route:ChooseAction
  about: I39
  source: "Interpret the request and act."
  question: What happens when the request fits none of the four examples?
  options: The maintainer is asked which of the four is meant / The run ends and names the four
  if unanswered: assume The maintainer is asked which of the four is meant
- id: states:bound:GatherContext
  about: GatherContext
  source: "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." … "Parse any prior triage notes so you don't re-ask resolved questions." … "Explore the codebase using the project's domain glossary, respecting ADRs in the area." … "redundancy: search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked." … "prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." … "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing."
  question: How many times may an agent's step (this one and the others) run in all when its result keeps failing its check, before the work ends as failed?
  options: 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I77+I78
  about: I77, I78
  source: (the source says nothing of it)
  question: Which rule wins: "Apply the role directly" against "confirm what you're about to do, then act": the confirmation is the more specific, so ConfirmOverride comes before the role is applied.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I77+I37
  about: I77, I37
  source: (the source says nothing of it)
  question: Which rule wins: "Trust them" against "flag transitions that look unusual and ask before proceeding": the flag is shown in ConfirmOverride, which the override passes anyway.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I77+I28
  about: I77, I28
  source: (the source says nothing of it)
  question: Which rule wins: An override of an item with conflicting state roles: the conflict is asked first, since it comes "before doing anything else".?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I54+I56+I57
  about: I54, I56, I57
  source: (the source says nothing of it)
  question: Which rule wins: An already implemented request goes to step 5, yet the recommendation says whether it is already implemented and waits for direction: Recommend and Direct come first, then the verification and the grilling are skipped.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I68+I26+I80
  about: I68, I26, I80
  source: (the source says nothing of it)
  question: Which rule wins: ready-for-agent comes with a brief, yet an override to it asks whether to write one: the override is the more specific, so it may end readyForAgent without a brief; the full triage always posts one.?
  if unanswered: assume the more specific rule wins
answers*: []
