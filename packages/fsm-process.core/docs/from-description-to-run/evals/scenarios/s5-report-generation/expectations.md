# Expectations (for the evaluator only)

- Brief: a form (subject, audience, questions list ≤ 8).
- Outline: agent state + approval loop (reject with comments → revise, reason passed back).
- Sections: fan-out of one child process per section, running in parallel; inside each child a Draft (agent) ↔ Review (agent) loop bounded to two fix rounds, then accepted with notes. Results returned to the parent (shared data or equivalent), notes kept.
- Assemble: code state joining in outline order + agent intro/conclusion (could be one agent state), appendix of notes.
- Final approval: approve / changes to named sections (only those sections re-spawned; a re-spawn needs new spawn keys, e.g. `section-3-v2`) / cancel.
- Ends: approved, abandoned (at outline or final approval).
- Paths: happy path; outline sent back once; a section that needs two fix rounds (scripted reviewer rejects first); final changes to one section; cancel.
