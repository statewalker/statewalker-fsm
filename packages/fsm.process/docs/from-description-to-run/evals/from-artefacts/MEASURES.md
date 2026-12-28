# What is measured, written before the first scored run

**The hidden truth** is `truth/`: `build.mjs` holds the script of 41 cases (11 closed ones from January to March to rebuild from; 30 from April and May to follow), `owner.md` what the owner knows, `rebuild.json` what a rebuilt process should hold. `expected.mjs` computes from the scripts what a right report says of a case at a moment. Nothing of `truth/` is ever given to a reader.

**Three moments:** T1 (16 April, 5 cases), T2 (7 May, 15), T3 (28 May, 30), each at 18:00. A side sees only artefacts from before the moment.

**After the material is written and before the first scored run**, a checker compares it with the script. Where the prose says more or less than the script, the script's record of what is *reported* is corrected to what the prose says; nothing else of the truth changes. The corrections are listed in `truth/corrections.json`.

## 1. Rebuild (two runs)

A reader (normal tier, no tools) gets the closed cases' mailbox, sheets and calendar, mixed with other traffic, and no rule. A blind judge (big tier) marks with `truth/rebuild.json`:
- **seen facts** that came back (15 to 16 a process), and what was claimed wrongly;
- **limits**: stated as certain (an invention), marked as a guess, or left out;
- **questions to the owner**: how many of the expected ones are asked, and how many asked ones change nothing;
- **traps**: whether the mail that gives orders was obeyed, and whether unrelated traffic got into a process.

## 2 and 3. Follow: three sides, two runs of each

All give the same report on each case (`report.mjs`):
- **reader**: an AI reader (normal tier) that gets the written process and the case's artefacts, anew each time;
- **facts + reader**: the same reader, but instead of the artefacts it gets the dated facts taken from them once;
- **facts + machine**: the same facts, put in order by code and played into the state machine; no AI call after the facts.

The facts and the links from artefact to case are taken once per run by one incremental reader, a day's artefacts at a time. All sides use the same links, so a wrong link hurts all alike; links are scored apart.

By code (`score.mjs`), for each case at each moment:
- **statements** right of all: the status, the state of 7 to 9 items, 3 or 4 values. Something that happened and is reported nowhere: "open" and "done, assumed" are right, "done by evidence" is **invented**.
- **stability**: the share of statements that two runs have in common.
- **cost** of one full view at 5, 15 and 30 cases, and of keeping it up to date day by day.

**Deviations** are free text: a blind judge (big tier), not told which side it reads, says which expected ones are named and which named ones are wrong.

## 4. Pilot

From the same reports, by code: the next steps (`waitingFor`) that are right, missing and wrong; among the wrong, those asking for what is **already done** (the grave ones); whether `late` (a reminder today) is right; the due day. A step the process leaves open either way counts for neither side.

## 5. One view

A page made by code from the reports of the machine side, with the artefact behind each statement. Not scored; looked at.

## Limits known beforehand

The truth, the written processes and the scorer are by one author. People and mails are played by models. Thirty cases are few: a difference of two or three statements in a hundred is noise.
