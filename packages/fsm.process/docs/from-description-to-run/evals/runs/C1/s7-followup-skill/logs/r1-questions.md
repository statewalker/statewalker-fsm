┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: Lower layers should "merge and release first", yet all lanes start "all at once". What does the layer order govern?
  recommended: Only the releases: lanes fix and merge in parallel, then the repositories release one at a time, lower layers first.
- id: q2
  question: When a lower layer's release is blocked on a human, do the higher layers still release?
  recommended: Yes. They go on, and the report names the blocked lower release beside them.
- id: q3
  question: Does "at most three passes" count the first review?
  recommended: Yes: three reviews in total. A critical finding still open after the third makes the pull request Waiting on human.
- id: q4
  question: An open pull request blocks a lane and the human is asked for another branch name. Is there a deadline, and what happens if they decline?
  recommended: No deadline. On a decline the lane stops and its remaining issues are listed as Waiting on human.
- id: q5
  question: If some of a repository's issues are waiting on a human, or its lane stopped, is the work already merged there still released?
  recommended: Yes, whatever merged is released. A repository where nothing merged has no release.
- id: q6
  question: How long may CI on a pull request run, and how many repairs or re-runs of failed jobs are allowed before giving up?
  recommended: 60 minutes per wait and three attempts in total, then Waiting on human.
- id: q7
  question: What happens when the publish job fails for a reason other than a 404, does not finish, or is green while npm does not serve the versions?
  recommended: Wait at most 60 minutes for the job, then check npm five times, one minute apart. If it is still not published, mark the release Waiting on human with what was seen.
- id: q8
  question: When the human gives only a list of issues and no root ticket, where does the hand-off go?
  recommended: Skip the root ticket's comments and label. Still write the note when it is needed, and always report to the human.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
