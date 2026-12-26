## unusual

"Flag transitions that look unusual and ask before proceeding." Which role changes count as unusual?

- a: every change the "State transitions" paragraph does not list. An unlabeled item moved directly ("move #42 to ready-for-agent") skips `needs-triage`, so it is flagged; a full triage session on an unlabeled item counts as its `needs-triage` evaluation, so its outcome is not flagged.
- b: as a, but a direct move of an unlabeled item is not flagged either.
- c: every outcome on an unlabeled item is flagged, a full triage session's too.

Default: a.

## afterVerify

Once the claim is verified (confirmed, failed, insufficient detail), who decides whether to grill and which outcome is applied?

- a: the maintainer, who is shown the verification report (and, later, the grilling notes) and picks: grill, or apply an outcome.
- b: nobody again: the maintainer's direction of step 2 stands, the agent decides by itself whether to grill, then applies it.

Default: a.
