# Questions to the process owner

1. After the recommendation the maintainer gives a direction, and may come back to it after the verification and after each grilling. We let the maintainer choose there: verify the claim, grill (only once the claim was verified), or decide one of the outcomes at once (which skips the verification). Is it right that an outcome may be decided without a verification, or must every triaged item be verified first unless it is an already-implemented wontfix?
2. Which transitions are "unusual" and must be flagged and confirmed? Our reading: any move of an item that already is in `ready-for-agent`, `ready-for-human` or `wontfix` to another state, and any move out of `needs-info` before the reporter replied. For a quick override also a move of an unlabeled item directly to a state other than `needs-triage`. Right?
3. Quick override to `ready-for-agent`: "ask whether they want to write an agent brief". If the maintainer says yes, does the agent write and post the brief, or does the maintainer write it?
4. Quick override to `needs-info`, `ready-for-human` or `wontfix`: does the agent still post the comment that state asks for in "Apply the outcome" (triage notes, brief with the reason it needs a human, closing explanation), after the confirmation?
5. When an unlabeled item is picked, is the `needs-triage` label put on the tracker at once, before the evaluation, or are the roles changed only when the outcome is applied?
6. When the maintainer picks nothing from the attention list, or the list is empty, is the run simply over with the list shown?
7. Does the list of "what's ready for agents to pick up" end the run, with no choice of an item?
