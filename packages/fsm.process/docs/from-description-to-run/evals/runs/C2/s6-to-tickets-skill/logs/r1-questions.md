┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: What should happen when there is nothing to break down: no plan in the conversation and no reference, or a reference that cannot be read?
  recommended: Ask the user for a readable reference or the text itself, repeating until they give one or decline; declining ends the run as cancelled with nothing published.
- id: q2
  question: The source says to iterate until the user approves the breakdown. Can the user also stop without approving?
  recommended: Yes: the user can decline at any round, which ends the run as cancelled with nothing published. There is no limit on the number of rounds.
- id: q3
  question: What should happen when the issue tracker refuses a ticket after some have already been created?
  recommended: Stop at that ticket, keep the issues already created, and end as incomplete with a list of the created, refused and not attempted tickets. No automatic retry.
- id: q4
  question: Does "Work the frontier: any ticket whose blockers are all done" mean this process should also implement the tickets?
  recommended: No: the run ends once the tickets are published. Implementing them, in frontier order, is later work outside this process.
- id: q5
  question: When the issue tracker or the label vocabulary was not provided, should the run end after telling the user to run /setup-matt-pocock-skills, or wait for the setup and continue?
  recommended: End the run after telling the user; they start it again once the setup is done.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
