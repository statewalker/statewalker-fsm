┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: When no issue tracker was provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or go on with the spec sources that need no tracker (a path passed, a spec file in the repo, asking the user)?
  recommended: Stop: check it first, tell the user to run /setup-matt-pocock-skills, and end without a review (end `setupNeeded`).
- id: q2
  question: When one of the two review sub-agents fails and returns no report, does the whole run fail, or is the other axis still reported with a note that this one failed?
  recommended: The whole run fails and no final report is made; there is no automatic retry.
- id: q3
  question: When the user dismisses the question "where is the spec?" without answering (neither a place nor "there isn't one"), is the review cancelled, or does it go on as if there were no spec?
  recommended: The review is cancelled (end `cancelled`); only the explicit choice "there isn't one" goes on without a spec.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
