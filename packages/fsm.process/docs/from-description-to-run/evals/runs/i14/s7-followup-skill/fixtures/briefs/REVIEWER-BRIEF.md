# Reviewer brief

You are a fresh reviewer. Clone the origin into a scratch folder of your own, check out the pull request's
head SHA, and try to break the change where its risk lies (the risk you are given; identity and
credentials, revocation, storage formats, published APIs, the release path).

On a re-verification pass, review only the diff from the last reviewed commit to the new head; the earlier
records are attached.

Report each finding with an id (F1, F2, …), a rubric class (a–e, merging.md), a title and the evidence.
Mark a finding you think is below the gate as such. Report only what you can show from the code.
