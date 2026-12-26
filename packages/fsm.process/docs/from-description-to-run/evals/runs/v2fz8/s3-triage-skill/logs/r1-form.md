┌─ root/AnswerQuestions/1/answerQuestions
▌ The process leaves these points open. For each question state the fact, pick one of its options, write "accept" to take the suggested assumption, or write "decline". A declined question keeps its suggested default, recorded as an assumption.

q1: An item can be set to `needs-info`, get a reporter reply, be triaged again and go back to `needs-info`. How many times may this repeat, and what happens after the last time?
  Options: 3 times, then triage stops asking the reporter and the maintainer decides the outcome | 3 times, then the item is closed as `wontfix` | No limit
  Suggested: 3 times, then triage stops asking the reporter and the maintainer decides the outcome

q2: How many rounds of grilling questions are allowed in one triage, and what happens if the request is still not in shape after the last one?
  Options: 3 rounds, then the item goes to `needs-info` with triage notes listing what is still open | 3 rounds, then the item stays in `needs-triage` with a partial-progress comment | 3 rounds, then the maintainer decides the outcome | No limit
  Suggested: 3 rounds, then the maintainer decides the outcome

q3: A triage can end with the item still in `needs-triage`, to be picked up again later. How many times may this happen, and what happens after the last time?
  Options: 3 times, then the maintainer must choose another state | 3 times, then it is flagged to the maintainer and left in `needs-triage` | No limit
  Suggested: 3 times, then the maintainer must choose another state

q4: When a reporter replies to a `needs-info` item, when does its label change to `needs-triage`, and who changes it?
  Options: It stays `needs-info` until the maintainer picks it; the agent then sets `needs-triage` | The label changes as soon as the reply arrives, done by something outside this process | It stays `needs-info` until an outcome is applied
  Suggested: It stays `needs-info` until the maintainer picks it; the agent then sets `needs-triage`

q5: How long should an item wait in `needs-info` for the reporter, and what happens if no reply ever comes?
  Options: No time limit: it stays `needs-info` until a reply arrives or the maintainer overrides | After a set period it is shown to the maintainer as needing attention | After a set period it is closed as `wontfix`
  Suggested: No time limit: it stays `needs-info` until a reply arrives or the maintainer overrides

q6: What happens when the reporter has replied but answered only some, or none, of the outstanding questions?
  Options: Show the maintainer an updated picture and continue triage; unanswered questions may be asked again through `needs-info` | Put the item straight back to `needs-info` with the unanswered questions | Continue triage and drop the unanswered questions
  Suggested: Show the maintainer an updated picture and continue triage; unanswered questions may be asked again through `needs-info`

q7: After an item is set to `needs-info` or left in `needs-triage`, is that triage finished, or does it stay open and wait?
  Options: Finished; the item is taken up again only when `/triage` is invoked again | It stays open and waits
  Suggested: Finished; the item is taken up again only when `/triage` is invoked again

q8: After the agent gives its category and state recommendation, which answers can the maintainer give, and what does each lead to?
  Options: Agree (continue to verification); give a different category or state (continue with the maintainer's choice); ask for more analysis (the agent recommends again); stop (item left as it is) | Agree or give a different choice only; both continue to verification | Any free direction, which the agent follows
  Suggested: Agree (continue to verification); give a different category or state (continue with the maintainer's choice); ask for more analysis (the agent recommends again); stop (item left as it is)

q9: After verification and any grilling, does the direction the maintainer gave before verification still decide the outcome, or must the maintainer be asked again?
  Options: The earlier direction stands unless verification or grilling changes the picture; then ask again | Always ask the maintainer again before applying the outcome | The earlier direction always stands
  Suggested: The earlier direction stands unless verification or grilling changes the picture; then ask again

q10: When the agent finds that the request is already implemented, is the item closed as `wontfix` at once, or only after the maintainer has seen the recommendation and agreed?
  Options: Only after the maintainer has seen the recommendation and agreed | At once, without waiting
  Suggested: Only after the maintainer has seen the recommendation and agreed

q11: When an earlier rejection in `.out-of-scope/` resembles the request, what happens after it is surfaced?
  Options: The maintainer decides whether to reject again or reconsider | It is rejected again automatically | It is noted only and triage continues as usual
  Suggested: The maintainer decides whether to reject again or reconsider

q12: What happens when the claim fails verification, for example a bug cannot be reproduced or a PR's tests fail?
  Options: Report it to the maintainer, who chooses the outcome | Set it to `needs-info` | Close it as `wontfix`
  Suggested: Report it to the maintainer, who chooses the outcome

q13: When verification finds insufficient detail, does the item always go to `needs-info` without grilling, or does someone decide?
  Options: The maintainer decides; `needs-info` is what the agent recommends | It always goes to `needs-info` without grilling | The agent decides whether to grill or set `needs-info`
  Suggested: The maintainer decides; `needs-info` is what the agent recommends

q14: How is the claim of an enhancement issue with no attached code verified?
  Options: Verification is skipped for it | The agent checks the described current behaviour against the codebase and reports the result
  Suggested: Verification is skipped for it

q15: Who decides that a request needs grilling, and who answers the grilling questions?
  Options: The agent decides; the maintainer answers | The maintainer decides and answers | The agent decides; the reporter answers through `needs-info`
  Suggested: The agent decides; the maintainer answers

q16: When is `needs-triage` applied to an unlabeled item, and in which cases may it be skipped?
  Options: Applied when triage of the item starts; skipped only on a maintainer override | Applied only if the triage ends without another outcome | Applied when triage starts, with no exceptions
  Suggested: Applied when triage of the item starts; skipped only on a maintainer override

q17: When is the category label (`bug` or `enhancement`) applied, and what happens if an item has none or both?
  Options: Applied with the outcome, as the maintainer directed; none or both is corrected then, asking the maintainer if unclear | Applied as soon as the maintainer answers the recommendation; none or both is corrected then | None or both is flagged and the maintainer is asked before anything else
  Suggested: Applied with the outcome, as the maintainer directed; none or both is corrected then, asking the maintainer if unclear

q18: When an item has conflicting state labels and the maintainer has been asked, what happens once they answer?
  Options: The agent keeps the state they name, removes the others and continues the triage | The agent keeps the state they name and ends the triage | The maintainer fixes the labels and invokes `/triage` again
  Suggested: The agent keeps the state they name, removes the others and continues the triage

q19: When the label mapping is missing and the user has been told to run `/setup-matt-pocock-skills`, what does triage do?
  Options: Stop; `/triage` is invoked again after the setup | Wait for the setup, then continue | Continue with the canonical role names
  Suggested: Stop; `/triage` is invoked again after the setup

q20: Which state changes count as unusual, should the agent question one even when the maintainer asks for it, and what happens after the maintainer confirms or refuses it?
  Options: Any change not listed in the state transitions is unusual; flag it and ask even on an override; apply it if confirmed, otherwise leave the item unchanged | Never question a move the maintainer asks for; flag only moves the agent itself proposes | Only moves out of `ready-for-agent`, `ready-for-human` or `wontfix` are unusual; apply if confirmed, otherwise leave unchanged
  Suggested: Any change not listed in the state transitions is unusual; flag it and ask even on an override; apply it if confirmed, otherwise leave the item unchanged

q21: On a quick override (for example "move #42 to ready-for-agent"), must the agent wait for the maintainer's approval of what it is about to do, and what if they refuse?
  Options: Yes, wait; if refused, change nothing | No: state what it will do and act at once
  Suggested: Yes, wait; if refused, change nothing

q22: When the maintainer moves an item to `ready-for-agent` without grilling: if they do not want an agent brief, is the item left ready without one, and if they do, who writes it?
  Options: Left `ready-for-agent` without a brief if declined; if wanted, the agent writes and posts it | A brief is always required; the agent writes it | Left without a brief if declined; if wanted, the maintainer writes it
  Suggested: Left `ready-for-agent` without a brief if declined; if wanted, the agent writes and posts it

q23: On a quick override to `ready-for-human`, `needs-info` or `wontfix`, are the usual brief, triage notes or closing comment still required, and where does their content come from without grilling?
  Options: Yes, required; the agent drafts it from the item and the maintainer's words, and shows it in the confirmation | No: only the label (and closure for `wontfix`) is applied | Yes, required; the maintainer supplies the content
  Suggested: Yes, required; the agent drafts it from the item and the maintainer's words, and shows it in the confirmation

q24: For a PR that is ready for a human to merge, is a brief still needed, and must it say why the work cannot be delegated?
  Options: Yes, post the same brief as for an issue, including why it cannot be delegated | Post a brief without the delegation reason | No brief; only apply the label
  Suggested: Yes, post the same brief as for an issue, including why it cannot be delegated

q25: When a PR is marked `wontfix`, is the PR itself closed, and which closing comment is used?
  Options: Close the PR, using the same three kinds of comment as for issues | Apply the label and comment but leave the PR open
  Suggested: Close the PR, using the same three kinds of comment as for issues

q26: Are `ready-for-agent`, `ready-for-human` and `wontfix` final for triage, or can an item return from them (for example when the work fails or a closed issue is reopened)?
  Options: Final, except by a maintainer override | They can return to `needs-triage` when the work fails or the item is reopened
  Suggested: Final, except by a maintainer override

q27: When a repo does not treat external PRs as a request surface, is a PR the maintainer names explicitly still triaged?
  Options: Yes, a named PR is always triaged | No, the maintainer is told PRs are out of scope
  Suggested: Yes, a named PR is always triaged

q28: What happens when the attention list is empty or the maintainer picks nothing, and is the list shown again after one item is triaged?
  Options: The request ends in both cases; after one item is triaged the list is not shown again | The request ends if empty or nothing is picked; after each item the list is shown again until the maintainer stops
  Suggested: The request ends in both cases; after one item is triaged the list is not shown again

q29: What should be shown when the maintainer asks "What's ready for agents to pick up?", and does the request end there?
  Options: The `ready-for-agent` items, oldest first with a one-line summary each; the request ends | The same list, and the maintainer may pick one to triage
  Suggested: The `ready-for-agent` items, oldest first with a one-line summary each; the request ends

q30: What happens when the maintainer's request cannot be understood, or the named issue or PR cannot be found?
  Options: Tell the maintainer and ask again, up to 3 times, then stop | Tell the maintainer and stop
  Suggested: Tell the maintainer and stop

q31: How long should triage wait for the maintainer's direction or answer (on labels, the recommendation, an unusual move or an override), and what happens if none comes?
  Options: No time limit: triage waits and changes nothing until the maintainer answers | After a set period triage stops and leaves the item unchanged
  Suggested: No time limit: triage waits and changes nothing until the maintainer answers

q32: What happens when a tool triage relies on fails, such as the issue tracker refusing a comment, label or closure, or a called skill being unavailable?
  Options: Stop, and tell the maintainer what failed and what was already done | Retry up to 3 times, then stop and report | Carry on without the failed step and note it
  Suggested: Stop, and tell the maintainer what failed and what was already done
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
q26: 
q27: 
q28: 
q29: 
q30: 
q31: 
q32: ]
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
