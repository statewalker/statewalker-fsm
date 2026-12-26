┌─ root/OwnerForm/1/answers
▌ 22 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-is-grilled
  about: I57
  source: "grill it into shape a round of questions at a time"
  question: Who answers the grilling questions: the maintainer in the session, or the reporter through the issue tracker?
  options: maintainer / reporter
  if unanswered: assume maintainer
- id: data:override-wontfix-reason
  about: I69
  source: "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly"
  question: When the maintainer overrides an item straight to wontfix, where do the reason (already implemented, or rejected) and the category come from, since the closing comment depends on them?
  options: ask the maintainer for whatever is missing when confirming the actions / infer them from the issue and the codebase, and show them in the confirmation
  if unanswered: assume ask the maintainer for whatever is missing when confirming the actions
- id: outside:tracker-access
  about: I3
  source: "the project issue tracker"
  question: How does the run reach the issue tracker to read it and to post, label and close?
  options: The command-line tool named in the issue-tracker config / The tracker's web API / No direct access: the run writes the changes as files for a person to apply
  if unanswered: assume The command-line tool named in the issue-tracker config
- id: outside:tracker-config
  about: I5
  source: "see the issue-tracker config"
  question: Where does the run find the issue-tracker config and the label mapping?
  options: Files in the repository, with their paths given as a run parameter / Given directly as run parameters
  if unanswered: assume Files in the repository, with their paths given as a run parameter
- id: outside:reference-docs
  about: I10
  source: "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs"
  question: AGENT-BRIEF.md and OUT-OF-SCOPE.md were not given with the source. Can you supply them, or should the run read them from a path at run time?
  options: Read them at run time from a path given as a parameter / Supply them now so their rules are built into the process / Do without them and use only what the source says
  if unanswered: assume Read them at run time from a path given as a parameter
- id: outside:grilling-skills
  about: I56
  source: "call the Skill tool twice, for "grilling" and "domain-modeling""
  question: Are the "grilling" and "domain-modeling" skills available to the agent that runs the grilling step?
  options: Yes, the agent calls them with the Skill tool / No, the agent grills from what the source says
  if unanswered: assume Yes, the agent calls them with the Skill tool
- id: outside:repo-writes
  about: I47
  source: "`.out-of-scope/*.md`"
  question: Are changes to .out-of-scope/, GLOSSARY.md and ADRs only left in the working copy, or also committed and pushed? A comment linking to an unpushed file would not resolve on the tracker.
  options: Leave them in the working copy for the maintainer to commit / Commit and push them before posting the link
  if unanswered: assume Leave them in the working copy for the maintainer to commit
- id: states:unclear:InterpretRequest
  about: InterpretRequest
  source: "The maintainer invokes `/triage` and describes what they want in natural language" … "Interpret the request and act"
  question: What happens when the request does not say clearly what is wanted?
  options: Show what needs attention and let the maintainer pick / Ask the maintainer to say it again
  if unanswered: assume Show what needs attention and let the maintainer pick
- id: states:not-found:ResolveItem
  about: ResolveItem
  source: "If this repo treats external pull requests as a request surface" … "Resolve a bare `#42` to an issue or PR per the tracker config" … "Discovery surfaces only *external* PRs (the tracker config defines who counts as external), so a collaborator's in-flight PR is not triage work. This filter is discovery-only; an explicitly named PR is always triaged regardless of author"
  question: What happens when the tracker has no issue or PR with the number given?
  options: Tell the maintainer and end / Ask the maintainer for another number
  if unanswered: assume Tell the maintainer and end
- id: states:needs-triage-first:GatherContext
  about: GatherContext
  source: "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" … "Parse any prior triage notes so you don't re-ask resolved questions" … "Explore the codebase using the project's domain glossary, respecting ADRs in the area" … "redundancy: search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked" … "prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request" … "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing" … "Don't re-ask resolved questions"
  question: Does the run put needs-triage on an unlabeled item, or on a needs-info item the reporter has replied to, when its triage starts?
  options: No: the tracker changes only when the chosen outcome is applied / Yes: needs-triage is applied before the context is gathered
  if unanswered: assume No: the tracker changes only when the chosen outcome is applied
- id: states:verify-enhancement:VerifyClaim
  about: VerifyClaim
  source: "Before any grilling, check that the claim holds up" … "For a bug, reproduce it from the reporter's steps" … "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands" … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" … "A confirmed verification makes a much stronger agent brief"
  question: What is verified for an enhancement issue, which has neither steps to reproduce nor a diff?
  options: That what it says about the current behaviour holds in the codebase / Nothing: verification is skipped
  if unanswered: assume That what it says about the current behaviour holds in the codebase
- id: states:needs-grilling:DecideGrilling
  about: DecideGrilling
  source: "If the request needs fleshing out"
  question: Who judges whether the request needs fleshing out?
  options: The triage agent, when it reports the verification / The maintainer, after reading the verification report
  if unanswered: assume The triage agent, when it reports the verification
- id: states:final-outcome:ChooseOutcome
  about: ChooseOutcome
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" … "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" … "Apply the outcome:"
  question: Who settles the state to apply once the claim is verified and any grilling is done?
  options: The maintainer chooses it then, seeing the report / The direction given after the recommendation stands / The triage agent chooses it from the report
  if unanswered: assume The maintainer chooses it then, seeing the report
- id: states:confirm:ConfirmOverride
  about: ConfirmOverride
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" … "Confirm what you're about to do (role changes, comment, close), then act" … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief"
  question: On an override, does the run wait for the maintainer's go-ahead, or only say what it is about to do?
  options: Wait for the go-ahead / Say it and act; wait only when the transition looks unusual
  if unanswered: assume Wait for the go-ahead
- id: states:brief-writer:ConfirmOverride
  about: ConfirmOverride
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" … "Confirm what you're about to do (role changes, comment, close), then act" … "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief"
  question: When the maintainer wants a brief on an override, who writes it?
  options: The triage agent / The maintainer
  if unanswered: assume The triage agent
- id: states:override-category:PrepareOverride
  about: PrepareOverride
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" … "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly" … "Skip grilling"
  question: On an override of an item without exactly one category role, where does the category come from?
  options: The triage agent proposes it in the plan the maintainer confirms / The maintainer chooses it when confirming / The category is left as it is
  if unanswered: assume The triage agent proposes it in the plan the maintainer confirms
- id: states:unusual:PrepareOverride
  about: I29
  source: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding"
  question: Which transitions count as unusual?
  options: Every transition the skill does not list / Those the triage agent judges unusual
  if unanswered: assume Every transition the skill does not list
- id: states:bound:agentChecks
  about: I78
  source: "This was generated by AI during triage."
  question: How many times may the triage agent try a step whose result fails its check before the work ends?
  options: 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I4+I37
  about: I4, I37
  source: (the source says nothing of it)
  question: Which rule wins: I4 covers PRs only when the repo treats external PRs as a request surface; I37 says an explicitly named PR is always triaged. The more specific I37 wins for a named PR; I4 decides only what the attention list shows.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I45+I48+I49
  about: I45, I48, I49
  source: (the source says nothing of it)
  question: Which rule wins: I45 sends an already-implemented request to step 5; I48 and I49 have the recommendation say whether it is already implemented and wait for direction. Step 2 names this case itself, so the wontfix is recommended and the maintainer can have it applied at once, without verification.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I69+I29+I70
  about: I69, I29, I70
  source: (the source says nothing of it)
  question: Which rule wins: I69 trusts the maintainer and applies the role directly; I29 flags an unusual transition and asks first; I70 confirms before acting. The flag is shown on I70's confirmation, so there is one ask, and no grilling or verification.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I60+I19+I72
  about: I60, I19, I72
  source: (the source says nothing of it)
  question: Which rule wins: I60 posts a brief for every ready-for-agent, and I19 says a brief is attached; I72 only asks whether one is wanted when an override skipped grilling. The more specific I72 wins for an override.?
  if unanswered: assume the more specific rule wins
answers*: []
