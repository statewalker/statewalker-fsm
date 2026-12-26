Call the `Skill` tool twice: once for `grilling`, once for `domain-modeling`.

The steps that ask the questions and record the decisions run after you and see only what you return. Return `skillGuidance`: for each skill, how it says to ask, to sharpen terms, and to update `GLOSSARY.md` and the ADRs. Ask nothing and change nothing yourself.

Do not work without a skill that is unavailable.

Return the variable `event`, one of:

- `loaded`: both skills were loaded.
- `failed`: either skill is unavailable. Return `failure` too: what failed and what was already done.
