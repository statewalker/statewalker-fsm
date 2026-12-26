┌─ root/AnswerQuestions/1/answerQuestions
▌ The process leaves these points open. For each question state the fact, pick one of its options, write "accept" to take the suggested assumption, or write "decline". A declined question keeps its suggested default, recorded as an assumption.

q1: When an item is sent to the reporter for information (needs-info) and comes back to needs-triage after a reply, how many times may this repeat for one item, and what happens at the limit?
  Options: At most 3 times; then the agent stops asking the reporter and the maintainer decides the outcome | At most 3 times; then the item is closed as wontfix | No limit: it repeats as long as information is still missing
  Suggested: At most 3 times; then the agent stops asking the reporter and the maintainer decides the outcome

q2: How many rounds of grilling questions are allowed for one request, and what happens if it is still not in shape after the last round?
  Options: At most 3 rounds; then the maintainer decides the outcome | At most 3 rounds; then the item goes to needs-info with the open questions in the triage notes | At most 3 rounds; then the item stays in needs-triage | No limit: grill until the request is in shape
  Suggested: At most 3 rounds; then the maintainer decides the outcome

q3: A triage session may leave an item in needs-triage, so that it shows up again as needing attention. How many times may this happen to one item, and what happens at the limit?
  Options: At most 3 times; then the maintainer must choose another state (needs-info, ready-for-agent, ready-for-human or wontfix) | At most 3 times; then the agent flags the item as stalled but it may stay in needs-triage | No limit
  Suggested: At most 3 times; then the maintainer must choose another state (needs-info, ready-for-agent, ready-for-human or wontfix)

q4: If verification fails (the bug cannot be reproduced, or the PR does not do what it claims), what happens next?
  Options: The agent reports it and the maintainer decides the outcome | The item goes to needs-info | The item is closed as wontfix
  Suggested: The agent reports it and the maintainer decides the outcome

q5: If verification finds that there is not enough detail, what happens next?
  Options: The agent recommends needs-info and the maintainer decides | The item goes straight to needs-info | Grilling is tried first, and needs-info is used only if that does not fill the gap
  Suggested: The agent recommends needs-info and the maintainer decides

q6: For an enhancement request with no code attached, is there anything to verify before grilling?
  Options: No: verification is skipped and triage goes on to grilling or the outcome | Yes: the agent checks that the need described holds against the current codebase and reports the result
  Suggested: No: verification is skipped and triage goes on to grilling or the outcome

q7: The maintainer gives direction before the claim is verified and grilled. If verification or grilling changes the picture, who settles the final outcome?
  Options: The agent asks the maintainer again when the picture has changed, and otherwise applies the earlier direction | The agent always asks the maintainer to confirm the outcome before applying it | The agent applies the earlier direction without asking again
  Suggested: The agent asks the maintainer again when the picture has changed, and otherwise applies the earlier direction

q8: When the agent finds that the requested behavior is already implemented, may it close the item as wontfix without the maintainer's agreement?
  Options: No: it reports the finding and closes only after the maintainer agrees | Yes: it closes the item at once, pointing to where the behavior lives
  Suggested: No: it reports the finding and closes only after the maintainer agrees

q9: When a request resembles an earlier rejection, who decides what happens, and what happens to the earlier rejection record if the request is now accepted?
  Options: The maintainer decides; if accepted, the earlier record is removed or updated | The maintainer decides; if accepted, the earlier record stays unchanged | The agent rejects the item again, linking the earlier record
  Suggested: The maintainer decides; if accepted, the earlier record is removed or updated

q10: After making its recommendation, how long does the agent wait for the maintainer's direction, and what happens to the item if none comes?
  Options: No time limit; nothing about the item changes until the maintainer answers | The session ends and the item is left in needs-triage
  Suggested: No time limit; nothing about the item changes until the maintainer answers

q11: How long does an item wait in needs-info for the reporter, and what happens if the reporter never replies?
  Options: No time limit: it stays in needs-info until the reporter replies or the maintainer overrides | After a period the maintainer sets, it is brought back to the maintainer to decide | After a period the maintainer sets, it is closed as wontfix
  Suggested: No time limit: it stays in needs-info until the reporter replies or the maintainer overrides

q12: After the reporter replies to a needs-info item, who changes its role back to needs-triage, and when?
  Options: The agent, when the maintainer picks or names the item for triage | The agent, when it shows the attention list | The change happens at the moment of the reply, outside the triage session
  Suggested: The agent, when the maintainer picks or names the item for triage

q13: When is needs-triage applied to an unlabeled item, by whom, and when may it be skipped?
  Options: The agent applies it when it starts triaging the item; it is skipped only when the maintainer moves the item directly to another state | The agent applies it only if the session ends without another outcome | The agent applies it after the maintainer gives direction
  Suggested: The agent applies it when it starts triaging the item; it is skipped only when the maintainer moves the item directly to another state

q14: Who answers the grilling questions, and who decides that a request needs grilling and when it is finished?
  Options: The maintainer answers; the agent proposes grilling and when to stop, and the maintainer decides both | The maintainer answers; the agent decides alone whether to grill and when it is finished | The reporter answers, through questions posted on the item; the maintainer decides when to grill and stop
  Suggested: The maintainer answers; the agent proposes grilling and when to stop, and the maintainer decides both

q15: When earlier triage notes exist, at which step does the session continue, and what if the reporter answered only some of the questions or none?
  Options: After presenting the updated picture, the agent goes on to recommend and wait for direction; unanswered questions stay listed as open and the maintainer decides | The agent goes on from the step where the last session stopped; unanswered questions stay open | If any question is unanswered, the item stays in needs-info and the session ends
  Suggested: After presenting the updated picture, the agent goes on to recommend and wait for direction; unanswered questions stay listed as open and the maintainer decides

q16: If the label mapping is missing, does triage stop after telling the user to run `/setup-matt-pocock-skills`, or go on using the standard role names?
  Options: It stops | It goes on with the standard role names as labels | It asks the maintainer whether to go on with the standard role names
  Suggested: It stops

q17: When the maintainer asks for an unusual state change, does the agent apply it directly or flag it and ask first? And which changes count as unusual?
  Options: Flag and ask first; unusual means any move not among the normal ones (unlabeled to needs-triage; needs-triage to needs-info, ready-for-agent, ready-for-human or wontfix; needs-info to needs-triage) | Flag and ask first only when leaving wontfix, ready-for-agent or ready-for-human | Apply it directly: the usual confirmation of what will be done is enough
  Suggested: Flag and ask first; unusual means any move not among the normal ones (unlabeled to needs-triage; needs-triage to needs-info, ready-for-agent, ready-for-human or wontfix; needs-info to needs-triage)

q18: After saying what it is about to do (on a quick override or an unusual change), must the agent wait for the maintainer's yes, and what happens on a no?
  Options: It waits for a yes; on a no, nothing is changed and the request ends | It waits for a yes; on a no, it asks the maintainer what to do instead | It announces the actions and carries them out without waiting
  Suggested: It waits for a yes; on a no, nothing is changed and the request ends

q19: On a quick override, may an item become ready-for-agent without an agent brief, and if a brief is wanted, who writes it?
  Options: Yes, if the maintainer declines a brief; if wanted, the agent writes and posts it | Yes, if the maintainer declines a brief; if wanted, the maintainer writes it | No: every ready-for-agent item gets a brief, written by the agent
  Suggested: Yes, if the maintainer declines a brief; if wanted, the agent writes and posts it

q20: When is the category (bug or enhancement) applied, and what happens if an item has both categories, or is moved by a quick override with none?
  Options: It is applied together with the state role; if there are both or none, the agent asks the maintainer which one | It is applied as soon as the maintainer gives direction; if there are both or none, the agent asks | It is applied together with the state role; the agent picks the category itself when there are both or none
  Suggested: It is applied together with the state role; if there are both or none, the agent asks the maintainer which one

q21: When a PR is marked ready-for-human, what must the comment on it say?
  Options: The same structure as an agent brief, noting why a human has to take it (ready to merge, plus any judgment or manual check left) | Only that it is ready for a human to merge | No comment is needed
  Suggested: The same structure as an agent brief, noting why a human has to take it (ready to merge, plus any judgment or manual check left)

q22: If the repo does not treat external PRs as a request surface, is a PR that the maintainer names explicitly still triaged?
  Options: No: the agent says PRs are not covered in this repo and stops | Yes: a named PR is always triaged
  Suggested: No: the agent says PRs are not covered in this repo and stops

q23: When the maintainer asks what is ready for agents to pick up, what should the answer show, and does the request end there?
  Options: The ready-for-agent items, oldest first, with a count and a one-line summary each; the request then ends | The same list, and the maintainer may pick one to look at
  Suggested: The ready-for-agent items, oldest first, with a count and a one-line summary each; the request then ends

q24: For the attention list: what happens when it is empty, when the maintainer picks nothing, and after a picked item is done?
  Options: Empty or nothing picked: the request ends; after an item is done it also ends, without showing the list again | Empty or nothing picked: the request ends; after an item is done the list is shown again for another pick
  Suggested: Empty or nothing picked: the request ends; after an item is done it also ends, without showing the list again

q25: When an outside action fails (querying, labeling, commenting or closing in the issue tracker, checking out a PR, or calling the grilling skills), what should happen?
  Options: The agent tells the maintainer what failed and what was already done, and stops | The agent retries up to 3 times, then tells the maintainer and stops | The agent tells the maintainer and asks whether to retry or stop
  Suggested: The agent tells the maintainer what failed and what was already done, and stops

q26: The rules for writing an agent brief (AGENT-BRIEF.md) and a rejection record (OUT-OF-SCOPE.md) are not included in the source. What must a brief and a record contain to be accepted?
  Options: Whatever those two files require: the agent follows them as they stand, and the process adds no further content rules | I will supply the contents of both files, or list the required parts in a comment
  Suggested: Whatever those two files require: the agent follows them as they stand, and the process adds no further content rules
answers: [q1: 
q2: 
q3: 
q4: 
q5: 
q6: 
q7: 
q8: 
q9: 
q10: 
q11: 
q12: 
q13: 
q14: 
q15: 
q16: 
q17: 
q18: 
q19: 
q20: 
q21: 
q22: 
q23: 
q24: 
q25: 
q26: ]
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
