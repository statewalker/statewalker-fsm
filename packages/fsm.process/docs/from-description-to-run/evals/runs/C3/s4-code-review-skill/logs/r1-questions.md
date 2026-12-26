┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: When no issue tracker was provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or go on without the tracker?
  recommended: Stop: check it first, tell the user to run /setup-matt-pocock-skills, and end the run as setupNeeded with nothing reviewed.
- id: q2
  question: When the fixed point does not resolve or the diff is empty, does the run end, or is the user asked for another fixed point?
  recommended: End the run there and tell the user the reason (badRef or emptyDiff); the user starts again with another fixed point.
- id: q3
  question: When the user says where the spec is but it cannot be read there, what happens, and how many times?
  recommended: Ask again, naming what could not be read, with no limit; the user ends it by giving a readable place or saying there is no spec.
- id: q4
  question: When one of the two reviewers fails to return a report, does the run fail, or is the other axis reported alone?
  recommended: The run fails; no one-axis report is presented as the review.
- id: q5
  question: When the user dismisses the question about the spec without answering, does the review go on without a spec, or is it cancelled?
  recommended: Go on as if there is no spec: only the Standards review runs and the report says "no spec available".
- id: q6
  question: When the commits reference an issue that cannot be fetched from the tracker, does the search for the spec go on to the next place, or does the run stop?
  recommended: Go on to the next place in the order (the user's path, then the spec folders, then asking the user), and name the issue that could not be fetched in the final report.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
