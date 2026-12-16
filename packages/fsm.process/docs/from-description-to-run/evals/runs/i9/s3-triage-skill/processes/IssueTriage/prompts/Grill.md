The request of item `item` needs fleshing out. Grill it into shape one round of questions at a time: call the Skill tool for "grilling" and for "domain-modeling" and follow them; if those skills are not installed, do it yourself: ask the few questions whose answers most change what gets built, sharpening the domain terms as you go.

`grillAnswers` holds the maintainer's answers so far, one entry per earlier round (absent on the first round). Record every decision the answers settle. When a decision fixes a domain term, write the repository's `GLOSSARY.md` (read it from `repo` first) with the term added or sharpened, as `GLOSSARY.md` in your folder.

Write `grill.md` with `## Decisions` (what is settled so far, or "none yet") and, while questions remain, `## Questions` (this round's questions only). When nothing important is left open, leave `## Questions` out.

Return the variables `grillStatus` (`questions` while you ask, `shaped` when nothing is left to ask) and `summary` (one line on this round).
