┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: What should happen when the reference cannot be fetched, or when neither the conversation nor a reference gives any work to break into tickets?
  recommended: Tell the user why and ask for another reference or the text itself, repeating until it is usable; if the user declines, the run ends cancelled with nothing published.
- id: q2
  question: Does "Work the frontier: any ticket whose blockers are all done" ask this process to implement the tickets after publishing them?
  recommended: No. The run ends once the tickets are published; the sentence says how they are picked up afterwards, so it is out of scope.
- id: q3
  question: What should happen when publishing stops part-way, with some tickets already published?
  recommended: End the run as failed, keep the tickets already published and list them in the publication record; delete nothing and do not retry automatically, to avoid duplicates.
- id: q4
  question: With local files, what should happen when .scratch/<feature-slug>/issues/ already holds ticket files?
  recommended: Never overwrite them: use a new feature slug (with a suffix such as -2) and number from 01 there.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
