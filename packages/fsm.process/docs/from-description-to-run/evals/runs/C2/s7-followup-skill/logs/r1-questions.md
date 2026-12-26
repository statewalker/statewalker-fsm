┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: The skill says lower-layer repositories "merge and release first", but also to start every lane "all at once". Should a higher-layer lane wait before merging until the lower-layer repositories have released?
  recommended: No. All lanes start, merge and release independently; layer order only sets the order in which repositories are listed and handbacks are gated.
- id: q2
  question: When a pull request left open blocks a lane, the human is asked for another branch name. What happens to the rest of that lane if they decline, and is there a deadline for the answer?
  recommended: On a decline the lane ends and its remaining issues are reported as waiting on human. There is no deadline; the other lanes keep running meanwhile.
- id: q3
  question: Should a repository still be released when one of its issues ended waiting on human?
  recommended: Yes, if at least one of its pull requests merged and the lane worked through all its issues. If the lane stopped early because no other branch name was given, do not release; say so in the hand-off.
- id: q4
  question: What should happen when the publish job fails for a reason other than a 404, or is green but npm does not show the new versions?
  recommended: Re-run the failed jobs once if it is a flake; otherwise do not retry, and add a Waiting on human line naming the job and what was seen.
- id: q5
  question: The skill gives only "a long timeout" for waiting on CI and on the publish job. How long should each wait be, how many times may failed jobs be re-run, and what follows if CI never turns green?
  recommended: 60 minutes per wait and one re-run of the failed jobs. After that the pull request is left open and its issue is marked Waiting on human.
- id: q6
  question: When a test is not evidence for the fix and the reviewer is asked to reproduce it through the shipped dependencies, does that count as one of the "at most three passes"?
  recommended: Yes. It is a review pass like any other; if there is still no evidence after the third pass, the pull request is left open as Waiting on human.
- id: q7
  question: The human may name only a list of issues, with no root ticket. Where do the progress checkpoint, the note's link and the ready-for-human label go then?
  recommended: Nowhere: each waiting issue carries its own Waiting on human comment, and the report to the human holds the table and the waiting list. No root ticket is created.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
