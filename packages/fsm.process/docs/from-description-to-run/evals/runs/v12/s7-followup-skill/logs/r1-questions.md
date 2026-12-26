┌─ root/OwnerForm/1/answers
▌ 29 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:root-ticket-for-list
  about: I87
  source: "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines"
  question: When the human gives a list of references instead of a root ticket, which ticket gets the checkpoint, the note link and the label?
  options: ask the human for a root ticket / no root ticket: skip the ticket comments and only report to the human / checkpoint each listed issue instead
  if unanswered: assume ask the human for a root ticket
- id: data:root-pull-request
  about: I90
  source: "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left (`docs/process/handoffs.md`, "When to write a note"), and commit it in the session's root pull request."
  question: Where does the session's root pull request come from? No step opens one.
  options: it already exists and is given at the start / the session opens it when it writes the handoff note
  if unanswered: assume the session opens it when it writes the handoff note
- id: data:comment-without-note
  about: I98
  source: "comment one line on the root ticket linking the note"
  question: When no handoff note is written because the issues hold what is left, what does the line on the root ticket link?
  options: skip the line: the checkpoint comment is enough / comment one line linking the checkpoint comment
  if unanswered: assume skip the line: the checkpoint comment is enough
- id: data:deferred-bugs-use
  about: I35
  source: "List its deferred bugs."
  question: What is the list of deferred bugs used for?
  options: pass it to the lane as per-issue notes / add the deferred bugs to the lane's issues / report it in the hand-off
  if unanswered: assume pass it to the lane as per-issue notes
- id: outside:tracker-access
  about: I112
  source: "the project's own tracker"
  question: Which tracker and code host hold the issues and pull requests, and how does the run reach them?
  options: GitHub issues and pull requests through the gh CLI or the session's GitHub tools / another tracker or code host, named by a parameter
  if unanswered: assume GitHub issues and pull requests through the gh CLI or the session's GitHub tools
- id: outside:process-docs-location
  about: I8
  source: "`docs/process/README.md` sets the landing order and the release"
  question: Which repository holds docs/process/, docs/agents/ and docs/projects.md?
  options: the session's root repository, read at run time / each target repository has its own copy
  if unanswered: assume the session's root repository, read at run time
- id: outside:brief-files
  about: I48
  source: "the lane brief from [LANE-BRIEF.md](LANE-BRIEF.md)"
  question: LANE-BRIEF.md and REVIEWER-BRIEF.md are referred to but not provided. How does the run get them?
  options: read them at run time from a folder named by a parameter / the process writes its own briefs from the source's rules
  if unanswered: assume read them at run time from a folder named by a parameter
- id: outside:attach-outside-cloud
  about: I33
  source: "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it."
  question: What does the run do to prepare a repository outside the cloud, and what does 'register it' mean?
  options: outside the cloud use an existing checkout or clone it; 'register' is the cloud session's registration of the clone, skipped elsewhere / the run is cloud only
  if unanswered: assume outside the cloud use an existing checkout or clone it; 'register' is the cloud session's registration of the clone, skipped elsewhere
- id: states:condition:ClaimIssues
  about: ClaimIssues
  source: "the session claims each issue"
  question: When does the session claim an issue?
  options: all issues of the lanes at once, before the lanes start / each issue when its lane starts it
  if unanswered: assume all issues of the lanes at once, before the lanes start
- id: states:next:CheckIssues
  about: CheckIssues
  source: "For each issue, check three things" … "it is open" … "it has no live claim" … "it is not a duplicate"
  question: What does the run do when every issue is set aside and no lane is left to start?
  options: go straight to the hand-off: checkpoint the root ticket and report / end at once with only a report to the human
  if unanswered: assume go straight to the hand-off: checkpoint the root ticket and report
- id: states:condition:PlanLanes
  about: PlanLanes
  source: "Write the lane brief from [LANE-BRIEF.md](LANE-BRIEF.md) into the scratchpad." … "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"." … "Split a lane of more than about seven issues into sequential batches" … "The last batch owns the release."
  question: Is "about seven" a judgement of the session or a fixed limit?
  options: the session judges it / a fixed limit: more than seven issues are split
  if unanswered: assume the session judges it
- id: states:condition:RunLanes
  about: RunLanes
  source: "Start one background lane per repository, all at once." … "Done when every lane is running and none of their issues overlap."
  question: All lanes start at once: does a higher layer's repository have to wait for the lower layers before it merges or releases?
  options: no: the order only decides which goes first when several are ready / its release waits until the lower layers' releases ended / its merges and its release wait until the lower layers' releases ended
  if unanswered: assume no: the order only decides which goes first when several are ready
- id: states:bound:PrepareRepositories
  about: PrepareRepositories
  source: "For each repository:" … "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." … "List its deferred bugs." … "Note its release mechanics" … "Lanes get one branch name per repository: the session branch."
  question: How many repositories may one run take at most?
  options: 10 / 20 / 50
  if unanswered: assume 20
- id: states:bound:WorkIssue
  about: WorkIssue
  source: "A lane is one subagent working one repository's issues strictly in sequence." … "working one repository's issues strictly in sequence" … "A pull request left open blocks the branch." … "never restart the branch over an open pull request" … "For each handback:" … "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue."
  question: How many issues may one lane take at most, over all its batches?
  options: 10 / 20 / 50
  if unanswered: assume 20
- id: states:next:WorkIssue
  about: WorkIssue
  source: "A lane is one subagent working one repository's issues strictly in sequence." … "working one repository's issues strictly in sequence" … "A pull request left open blocks the branch." … "never restart the branch over an open pull request" … "For each handback:" … "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue."
  question: When the pull request left open was the lane's last issue, does the lane still go on to the version pull request without asking for another branch name?
  options: yes: go on to the version pull request without asking / no: ask for another branch name first / no: the repository is not released in this run
  if unanswered: assume yes: go on to the version pull request without asking
- id: states:next:AskBranchName
  about: AskBranchName
  source: "Ask the human for another branch name before starting the rest of that lane"
  question: When the human names no other branch, what happens to the lane's remaining issues and its release?
  options: the lane stops: the remaining issues are listed as waiting on human for a branch name, and nothing is released / the remaining issues are listed as waiting on human for a branch name, and what was merged is still released
  if unanswered: assume the lane stops: the remaining issues are listed as waiting on human for a branch name, and nothing is released
- id: states:next:HandBackVersion
  about: HandBackVersion
  source: "A lane's last step hands back its repository's version pull request ("version packages")."
  question: What does the lane do when the repository has no version pull request, for example because none of its pull requests merged?
  options: end the lane without a release / list the release as waiting on human
  if unanswered: assume end the lane without a release
- id: states:bound:AwaitChecks
  about: HandleFailedChecks
  source: "Re-run only the failed jobs, and file the flake in the project's tracker" … "never retry inside a test or push an empty commit" … "If the same flake fails on `main` and skips a deploy, raise it on its issue."
  question: How many rounds of checks may one head take when its failures are flakes, the first run included?
  options: 2 / 3 / 5
  if unanswered: assume 3
- id: states:bound:ApplyFixes
  about: ApplyFixes
  source: "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request." … "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human."
  question: How many times may the lane fix its own change to get CI green before the work on the pull request ends?
  options: 3 / 5
  if unanswered: assume 3
- id: states:condition:ApplyFixes
  about: ApplyFixes
  source: "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request." … "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human."
  question: After the decision merge after a fix, does the lane wait for green CI on the new head before it merges?
  options: the lane merges once the fix is made, as the source says / the lane waits for green CI on the new head, then merges
  if unanswered: assume the lane merges once the fix is made, as the source says
- id: states:condition:RouteVerdict
  about: RouteVerdict
  source: "That happens on `Waiting on human`, or when a critical finding is still open after three passes." … "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human."
  question: Does the first review count as one of the three passes?
  options: yes: three passes in all, the first review included / no: the first review and up to three re-verifications
  if unanswered: assume yes: three passes in all, the first review included
- id: states:bound:JudgeFindings
  about: JudgeFindings
  source: "Judge every finding yourself, by the rubric" … "A change that newly grants authority to requests that did not have it is class d." … "A test that exercises the code without the production path (for example, calling a handler directly instead of going through the real transport) is not evidence for the fix." … "Ask the reviewer to reproduce the fix through the shipped dependencies." … "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request."
  question: How many times may one gate pass ask the reviewer for a reproduction before the findings are judged on what there is?
  options: 1 / 2 / 3
  if unanswered: assume 2
- id: states:next:RoutePublish
  about: RoutePublish
  source: "A 404 for a package that already exists means npm has no trusted publisher for this repository." … "The job holds back that package's dependents too."
  question: What happens when the publish job fails for a cause other than a 404 for an existing package?
  options: the release waits on the human, naming the failed job and its error / a flake is re-run as on any CI job; any other cause waits on the human
  if unanswered: assume the release waits on the human, naming the failed job and its error
- id: states:next:ConfirmVersions
  about: ConfirmVersions
  source: "Confirm the new versions with `npm view`." … "A green job is not proof that npm serves the versions."
  question: What happens when the publish job is green and npm view does not show a new version?
  options: the release waits on the human, naming the missing versions / check npm view again a few times, then wait on the human
  if unanswered: assume the release waits on the human, naming the missing versions
- id: states:condition:CheckpointRoot
  about: CheckpointRoot
  source: "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" … "a table of issue → pull request → release" … "the numbered Waiting on human list"
  question: When the human gave a list of references and no root ticket, where do the checkpoint, the note's link and the label go?
  options: nowhere: those steps are skipped and the report to the human holds it all / on a root ticket the human is asked for at the start
  if unanswered: assume nowhere: those steps are skipped and the report to the human holds it all
- id: states:bound:checks
  about: OrderLanes
  source: "Group the issues by repository." … "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first." … "Within a repository, order the issues as follows" … "bugs before features" … "an issue that another one builds on before that other one" … "by issue number" … "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason."
  question: How many times may an agent's step be sent back by the check of its outcome before the work ends?
  options: 3 / 5
  if unanswered: assume 3
- id: gap:conflict:I24+I49
  about: I24, I49
  source: (the source says nothing of it)
  question: Which rule wins: Lower layers merge and release first, yet all lanes start at once. The start is the more specific sentence for starting: every lane starts at once. How far the layer order then holds back merges and releases is asked (states:condition:RunLanes).?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I4+I5+I31
  about: I4, I5, I31
  source: (the source says nothing of it)
  question: Which rule wins: Each issue ends merged and closed or waiting on human, yet step 1 also sets issues aside. The more specific wins: an issue that fails the check of step 1 ends setAside; every issue in a lane ends in one of the other two.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I71+I76
  about: I71, I76
  source: (the source says nothing of it)
  question: Which rule wins: The lane merges a pull request whose decision is merge, yet the session merges the version pull request, which is gated like any other. The more specific wins: the lane merges the issues' pull requests, the session the version pull request.?
  if unanswered: assume the more specific rule wins
answers*: []
