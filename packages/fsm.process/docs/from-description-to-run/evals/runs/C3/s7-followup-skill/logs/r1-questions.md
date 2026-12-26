┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: The source starts all lanes "all at once" but also wants "lower layers merge and release first". What must follow the layer order: only the releases, or also the merges of issue pull requests? And does a lower layer that is waiting on a human hold back the higher ones?
  recommended: Only the releases: lanes work and merge in parallel, then repositories are released one at a time, lower layers first. A lower layer waiting on a human does not hold back the others.
- id: q2
  question: In "at most three passes", does the first review count as a pass?
  recommended: Yes: three reviews in all, the first one and at most two re-verifications. A critical finding still open after the third makes the issue waiting on human.
- id: q3
  question: When an open pull request blocks a lane and the human is asked for another branch name, is there a deadline, and what happens to the rest of the lane if they decline?
  recommended: No deadline; the other lanes go on meanwhile. On a decline the lane stops and its remaining issues are listed as waiting on human.
- id: q4
  question: How long may the publish job take (the source says "a long timeout"), and what happens when it is late, fails for a reason other than a 404, or is green while npm does not serve the versions?
  recommended: 60 minutes. A failure other than a 404 is re-run once; a second failure, a late job, or versions npm does not serve make the release waiting on human with the exact steps.
- id: q5
  question: When the human names only a list of issues, there is no root ticket. Where do the progress table and the Waiting on human list go?
  recommended: The root ticket's comments and label are skipped; the final report to the human, and a handoff note when one is needed, carry the same facts.
- id: q6
  question: When a lane stops early on an open pull request, is its repository still released with the issues that did merge?
  recommended: Yes: a repository is released when at least one of its issues merged and it has a version pull request; otherwise there is nothing to release.
- id: q7
  question: What happens to an issue the lane cannot bring to a pull request with green CI?
  recommended: It becomes waiting on human with the reason and the exact steps. The lane goes on with its next issue, asking for another branch name first if a pull request was left open.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
