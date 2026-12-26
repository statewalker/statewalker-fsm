Read `itemRef`, `itemTitle`, `doneSoFar`.

Call the Skill tool twice: once for `grilling`, once for `domain-modeling`. The rounds are asked by later steps that do not see the skills themselves, so hand their instructions on. Ask no question yet.

Return:

- `grillingGuide`: the instructions of both skills, complete enough to follow in every round.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: a call to one of the two skills failed.
  - `skillsReady`: both skills were called and answered.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
