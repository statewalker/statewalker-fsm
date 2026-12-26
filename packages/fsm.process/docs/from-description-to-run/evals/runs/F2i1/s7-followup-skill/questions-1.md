# Questions to the owner of the follow-up process

Each names the reading taken if you do not decide.

1. **Layer order against lanes at once.** Step 1 orders the repositories "so lower layers merge and release first"; step 3 starts one lane per repository "all at once". Must a higher-layer repository's merges or release wait until the lower-layer repositories have released, or is the order only the order in which you list and start the lanes? (Reading taken: the order lists and starts the lanes; no lane waits for another.)
2. **The gate on several handbacks.** Is every handback gated as soon as it arrives, independently of the other lanes? (Reading taken: yes, no lane waits for another lane's gate.)
3. **Claiming.** Who claims an issue and when: you, for all issues at collection, or the lane, on your behalf, as it starts each issue? (Reading taken: the lane as it starts each issue.)
4. **A list and no root ticket.** When the human names a list of issues and no root ticket, where do the checkpoint, the label and the link go? (Reading taken: nowhere; the report to the human carries the table and the list.)
5. **No new branch name.** A pull request stays open and blocks the branch, and the human gives no other branch name. Does the lane still release what it has already merged, and is the rest listed as waiting on human? (Reading taken: yes to both.)
6. **A waiting issue without an open pull request.** When an issue waits on human before any pull request was opened, may the lane go on with the next issue on the same branch? (Reading taken: yes, only an open pull request blocks the branch.)
7. **npm does not serve the versions** although the publish job is green, even after waiting a while; or the publish job fails for another reason than a 404. What then? (Reading taken: the release waits on human, with what was seen.)
8. **Batches of about seven.** If every issue is worked by a fresh agent that holds only that issue, is the split of a long lane into batches still needed? (Reading taken: no; the last step of the lane owns the release.)
9. **Asking the reviewer to reproduce the fix.** Does sending a pull request back to a reviewer for evidence through the production path count as one of the three passes? (Reading taken: yes, so the loop is bounded.)
10. **Problems outside an issue's scope.** Who files the new issue: the lane or reviewer that found it, or you? (Reading taken: whoever found it files it, after the duplicate check, and you list it.)
