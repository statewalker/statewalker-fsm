┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: After an item is moved to needs-info, should the run wait for the reporter's reply, or end there?
  recommended: End there. A reply shows up in the next "needs attention" list, and a new run picks the item up from its triage notes.
- id: q2
  question: The maintainer gives direction before the claim is verified and grilled. If verification fails, lacks detail, or grilling points to another outcome, who decides the final outcome?
  recommended: The maintainer is asked again, but only when the evidence no longer matches their direction or the role change is unusual. Otherwise the directed outcome is applied without asking.
- id: q3
  question: The source says how to verify a bug and a PR. Should an enhancement issue without code be verified too?
  recommended: Yes. The agent checks in the codebase that the requested behaviour really is missing as the request claims.
- id: q4
  question: Is there a maximum number of grilling rounds?
  recommended: No fixed maximum. Grilling ends when the agent finds the request in shape, or when the maintainer says it is enough.
- id: q5
  question: After an item picked from the attention list is triaged, should the run return to the list for the next one?
  recommended: No. One item per run; the maintainer starts triage again for the next.
- id: q6
  question: When may verification and grilling be skipped in a normal triage, for example for a request that is already implemented?
  recommended: When the maintainer, seeing the recommendation, sets the outcome to apply as it is (wontfix for either reason, needs-triage, or any other). Even an already implemented request waits for that direction before it is closed.
- id: q7
  question: For a quick override ("move #42 to ready-for-agent"), does "confirm what you're about to do, then act" mean waiting for the maintainer's go-ahead, or only announcing it?
  recommended: Wait for one go-ahead. A single form shows the role changes, comment and closing, flags an unusual change, and asks about the agent brief when moving to ready-for-agent.
- id: q8
  question: When should needs-triage be put on an unlabeled item, or on a needs-info item whose reporter has replied?
  recommended: As soon as the agent starts evaluating that item in a triage run, before the maintainer gives direction. It stays if the maintainer then stops the run.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
