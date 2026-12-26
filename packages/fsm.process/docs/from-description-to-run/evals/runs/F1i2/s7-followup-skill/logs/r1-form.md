┌─ root/Ask/1/ask
▌ Answer the open questions about the process, one line per id (q1: …):
q1: If a lane is blocked by an open pull request and the human does not give another branch name in this session, how do its remaining issues end? (recommended: Mark each Waiting on human (a branch name is needed), release its claim, and hand off while the other lanes finish)
q2: When an issue in a higher layer needs a lower layer's change that is not yet released, what does its lane do? (recommended: Defer that issue until the release is confirmed on npm and continue with independent ones; if the release is waiting on human, mark it Waiting on human)
q3: How many times may failed CI or publish jobs be re-run before the session stops and leaves the work Waiting on human? (recommended: Twice, then file the failure and mark Waiting on human)
q4: If the publish job fails for another reason, or succeeds but npm does not serve the new versions before the wait runs out, how does the release end? (recommended: Comment Waiting on human with the evidence, hold dependent releases and hand off)
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
