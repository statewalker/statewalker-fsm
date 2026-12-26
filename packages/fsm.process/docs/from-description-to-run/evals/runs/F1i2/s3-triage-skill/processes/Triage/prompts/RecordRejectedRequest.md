Record a rejected enhancement in the `.out-of-scope/` knowledge base under `repoDir`.

Read the guide at `guides.outOfScope` first and follow its file naming and structure. Read the
existing `.out-of-scope/*.md` files (`assessment.priorRejections` names the ones that resemble this
request): when one already covers the same concept, add this item to it instead of creating a
second file.

Record what was requested, why it was rejected (`decision.reason`, with anything in
`decision.established`) and a reference to the item in `itemRef`. Write only under `.out-of-scope/`;
do not post, label or close anything on the tracker.

Return `outOfScopeName`, the name of the file you wrote without the folder and without `.md` (for
`.out-of-scope/dark-mode.md`, `dark-mode`), and `event`: `rejectionRecorded`.
