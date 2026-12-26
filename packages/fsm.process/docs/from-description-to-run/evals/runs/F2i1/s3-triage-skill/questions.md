# Questions to the process owner

1. "flag transitions that look unusual": which moves are unusual? Proposed: usual are a full triage of an unlabeled item to any state, `needs-triage` to any state, any item to `needs-triage`, `needs-info` to any state once the reporter replied, and re-applying the same state; every other move is flagged.
2. "Grill (if needed)": who decides it is needed? Proposed: the maintainer, after reading the verification report.
3. Quick override to `needs-info`, `ready-for-human` or `wontfix`: is the comment of step 5 still written? Proposed: yes, and shown in the confirmation before acting; only `ready-for-agent` asks first whether to write a brief.
4. After the recommendation, may the maintainer skip the verification? Proposed: yes ("Wait for direction"), for instance for an already implemented request.
5. The maintainer orders `wontfix` directly without saying why, though the comment depends on why. Proposed: ask why (already implemented, or rejected).
