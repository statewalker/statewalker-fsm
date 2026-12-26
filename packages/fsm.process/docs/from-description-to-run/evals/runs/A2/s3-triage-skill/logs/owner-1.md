# Questions to the owner

## override-unusual

"Quick state override" says to trust the maintainer and apply the role directly after confirming; "State transitions" says to flag transitions that look unusual and ask before proceeding. When the maintainer says "move #42 to ready-for-agent" and #42 was never triaged (no state role), what happens?

- a: the unusual move is flagged and asked about first, then the usual confirmation of the changes follows (two questions)
- b: only the confirmation of the changes, with no flag (the override is trusted)

Default: a.

## already-implemented

When the codebase check finds the requested behaviour already implemented, does the maintainer still give direction before the issue is closed as `wontfix`?

- a: yes, it is recommended to the maintainer, who directs it; verifying and grilling are then skipped by default
- b: no, it goes straight to closing

Default: a.

## needs-info-end

After posting triage notes for `needs-info`, does this process wait for the reporter's reply?

- a: no, the run ends; the reply shows up in a later "needs attention" listing and a new run resumes from the notes
- b: yes, the run stays open until the reporter replies, then evaluates again

Default: a.
