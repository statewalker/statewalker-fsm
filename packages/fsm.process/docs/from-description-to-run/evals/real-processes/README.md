# Real processes with several participants

**Not yet.** The Formalizer models a real process with several participants well enough to be a useful first draft, but not well enough to be run with real people. It finds the right people and most of what they tell each other: of 48 interactions in two public texts, the models made with interview and review keep 34 in full and 11 in part, and none goes to the wrong role. It also finds the questions the text leaves open. What it loses is the life between the people. News does not reach somebody who is busy elsewhere, a message nobody asked for is lost, some people affected by a decision are never told, two people with the same role are treated as one, and a silent person can stop the run for ever. In four played cases two ended as they should, and every one held at least one grave mistake. Change this first: **let running processes signal each other through shared data, and give the model a step that tells somebody something without asking.** The engine can already do the first. Only the Formalizer's model language hides it.

## What was tested

| | Source | Version | Licence | Words | Done |
|---|---|---|---|---|---|
| p1 | GOV.UK, [Party walls and building work](https://www.gov.uk/party-walls-building-works) | updated 17 October 2024, read 29 December 2026 | Open Government Licence v3.0 | 919 | all steps |
| p2 | Kubernetes Security Response Committee, [Security Release Process](https://github.com/kubernetes/committee-security-response) | commit `537335d0`, 16 December 2026 | Apache 2.0 | 1828 | **key only, no model** |
| p3 | PagerDuty, [During an incident](https://github.com/PagerDuty/incident-response-docs) | commit `464fc9d3`, 2 July 2026 | Apache 2.0 | 1237 | all steps |

The sources hold roles only. Names in an example of p3 were taken out, and the parts of p2 on membership and scoring were left out. All cases are invented. Nobody was contacted.

How it went, for p1 and p3:

1. A fresh agent of the big tier read the source alone and wrote the key ([scenarios/](scenarios)): who takes part, who tells whom what, what runs side by side, time limits, disagreements, ends, open points, ten questions and two cases. It was committed before the first run of that process.
2. The Formalizer made two models. **Plain** is without interview and review. **Full** is with both. A fresh expert that saw the source and the questions, not the key, answered.
3. A fresh judge of the big tier compared each model with the key ([judged/](judged)). It did not know which model was which.
4. The usual evaluator gave its score out of 24.
5. A generator read the interactions out of each model by code ([harness/interactions.mjs](harness/interactions.mjs)).
6. People played by agents of the normal tier acted two cases on the full model ([plays/](plays)). A fresh judge read the logs.
7. Fresh readers answered the ten questions, once from the source and once from the generated `MAPPING.md` ([read/](read)).

The full model was the better one of both processes by the key, so the cases were played on it.

## Do the models hold the process?

| | p1 plain | p1 full | p3 plain | p3 full |
|---|---|---|---|---|
| Interactions kept / in part / lost / left out and said so | 11 / 7 / 1 / 0 | 13 / 5 / 1 / 0 | 21 / 7 / 0 / 1 | 21 / 6 / 1 / 1 |
| Other points of the key held / in part / missed / left out | 37 / 8 / 0 / 0 | 35 / 5 / 0 / 5 | 33 / 7 / 1 / 0 | 32 / 9 / 0 / 0 |
| Open points asked / assumed and noted / decided silently / not met | 5 / 3 / 2 / 1 | 9 / 0 / 2 / 0 | 3 / 0 / 6 / 3 | 9 / 0 / 3 / 0 |
| Faults found (grave) | 12 (7) | 11 (2) | 11 (6) | 8 (1) |
| Things invented | 6 | 5 | 4 | 4 |
| Usual score, of 24 | 20 | 17 | 18 | 17 |

- **Interview and review help with what the text does not say.** Open points put to the owner go from 8 to 18 of 23. Grave faults go from 13 to 3. The number of interactions kept hardly moves (32 to 34 of 48).
- **They cost 2.4 times as much**: $14.05 against $5.94 for the two runs.
- **The usual score does not see this.** It puts plain above full in both processes, although plain has the more grave faults in both (7 against 2, 6 against 1). It looks more at the shipped paths. It also has no criterion for "everybody who must know is told".
- **All generated paths pass, in every run.** They pass with short timers and stand-ins that answer what the path expects. They showed none of the faults below.

### What is lost, most important first

1. **News waits.** A child process can give news to its parent only when it ends. In p3 full the commander sees the first expert's finding only when the slowest expert has answered and three support turns are over. In p3 plain each duty is its own child, and a rise in severity is seen by one duty only.
2. **A message nobody asked for is lost.** There is no form open for it. This happened in all four plays: a crack reported during the works, "the incident is now SEV-1" (twice), a neighbour who writes "one surveyor for both is fine", a liaison who asks whether to post.
3. **People are not told.** The model can only ask. So the neighbour never hears that the work was given up, the workmen never hear the cutting hours, and the experts never hear which repair was chosen.
4. **Two people with one role are one person.** In p1 full both surveyors share one form. One of them can make the award alone, and in the first play one did. The neighbour's surveyor never got a single message.
5. **Silence.** The generator counts the forms to people that have no time limit: 11 (p1 plain), 10 (p1 full), 16 (p3 plain), 7 (p3 full). Some are right, because the text waits too. Others block the run for ever: in p1 plain, access to the neighbour's land; in p3 plain, one silent expert; in p3 full, the commander's own forms.
6. **Roles that only act outside disappear.** The workmen (p1) and the service owners (p3) are words in a message, not roles. In p1 full nobody asks the neighbour to pay their share.
7. **Dates.** A typed date is compared but never waited for. In p1 plain, work "started 2027-04-05" in a run of December 2026. In p1 full a notice of 31 December gives "First day allowed: 2027-02-31".

## Interactions

**Can code draw the exact sequence diagram?** From a finished run, yes. [interactions.mjs](harness/interactions.mjs) makes it from the model and the run's log; the four plays have one each (`sequence.md`). From the model alone it finds, by code:

- which role is shown data another role wrote, and at which step;
- who is asked after whom without being shown what the other said;
- which roles are asked at the same time;
- which files no person is ever shown;
- which forms have no time limit.

That was enough to find several of the faults above without an agent. It is a cheap check to add to the compiler.

What the model lacks for an exact diagram:

- **a notice.** Telling somebody is a text inside a form, or a line in a file nobody opens.
- **a person behind a role.** "The other neighbour's surveyor" cannot be written down, so two lifelines fall into one.
- **who said it.** Texts collected in one cell or file lose their author.
- **who hears of an end.** An end has a name and outputs, but no readers.
- **actors outside.** A role without a form does not exist.

**One process that talks to people, or one process per role?** The Formalizer always chose one process that talks to people by forms, with child processes. It never made one process per role.

| | Structure | Right? |
|---|---|---|
| p1 plain | one child per neighbour, with nearly everything in it | In part. Each neighbour gets their own works and builders. |
| p1 full | children per neighbour, dispute, appeal, part of the work and damage | Yes. These things really run apart. |
| p3 plain | one child per duty (deputy, scribe, liaisons, experts) | The right people work side by side, but they cannot hear each other. |
| p3 full | one loop; deputy, liaison and scribe get their turn after each round | The news flows, but nothing runs beside the experts. |

One process per role is not needed. One process that leads, plus one lasting child for each duty that goes on by itself, is the right shape for an incident. The writer saw this. Its own notes name what stopped it: a child cannot hand over news before it ends, one start makes one kind of child, and children cannot stop each other. **The last two reasons are limits of the model language, not of the engine.** A chart may watch shared data ([README of the engine](../../../../README.md), [authoring](../../../authoring.md)). The evaluator of p3 plain added one such rule by hand. It closed the scribe's form, and the run ended as it should. The evaluator of p3 full sees a limit here: a child tells its parent directly only how it ended. So the way is shared data, and it was tried once, by hand. Try it on the commander's open form before building on it.

## Played cases

| Case | Facts held | End | Should have been said, was not (grave) | Said wrongly (grave) |
|---|---|---|---|---|
| p1, one neighbour silent, one consents | 11 of 12 | right | 4 (2) | 7 (2) |
| p1, counter notice, then given up | 10 of 12 | wrong: "not allowed" | 4 (2) | 4 (1) |
| p3, checkout fails, first no commander | 11 of 12 | right | 7 (0) | 8 (1) |
| p3, slow search | 9 of 12 | none, cut off after 70 messages | 4 (1) | 6 (1) |

Five of the 25 wrong things come from the played people, not from the machine. The worst moments:

- **A proposal became the award.** The owner's surveyor proposed cutting from 08:00 to 18:00. Both sides were told this was the award. The other surveyor, who would have refused, was never asked.
- **"I am going to appeal" became an appeal.** The form did not say that filling it in sends the appeal. The court decided on it. The owner and the neighbour were not told.
- **"Yes, if the neighbour pays" became "refuse".** A choice was taken and the condition written beside it went nowhere.
- **The severity rose at 14:20.** The commander learned of it at 14:32.
- **The storage expert was paged but never asked anything.** The commander waited for their finding and answered "hold" again and again for four hours. Here the played commander is to blame too: the form offered "delegate". But the form said "Paging: none yet", which was untrue, and showed a stopped task as open.

What went well: late answers and refusals were taken in most cases, deadlines fired on the right day, and the missing commander was handled.

## Size and reading

| | Source | p1 plain | p1 full | Source | p3 plain | p3 full |
|---|---|---|---|---|---|---|
| Words of source | 919 | | | 1237 | | |
| Lines of `model.json` | | 5422 | 5718 | | 3050 | 4274 |
| Processes / steps in the model | | 3 / 57 | 6 / 63 | | 4 / 31 | 3 / 39 |
| States in the charts | | 76 | 82 | | 42 | 65 |
| Generated files / lines | | 66 / 33747 | 75 / 28804 | | 51 / 20687 | 68 / 25126 |
| Words of `MAPPING.md` | | 9690 | 10607 | | 5640 | 7807 |
| Ten questions, right answers | 10 | 10 | 9.5 | 10 | 9 | 8.5 |

A page of text becomes 17 to 37 generated lines per word. **The source is the better text to read**: as good or better answers from a fifth to a twelfth of the words. The test is easy, though. All readers are near the top, and `MAPPING.md` quotes the source. The generated document is of use to check the model against the source, not to learn the process.

## What to change first

1. **Signals between running processes.** Let a form, a wait or a running child react to shared data. Let one start make several kinds of children. (`model.schema.json`, `compiler/chart.ts`, and `writer/GUIDE.md`, which does not mention it.)
2. **A step that tells.** Recipients, text, no answer. With it a check: who is affected by this decision or this end, and who tells them?
3. **A person, not only a role.** Let a form go to "the surveyor of this neighbour".
4. **A door that is always open.** Each role can say something at any time, and it reaches whoever leads.
5. **A check for silence.** Each form to another person has a time limit, or a noted reason why it has none.
6. **A check for people.** Each participant and each duty in the source has a step, or a line that says why not.

Then play one case with people before calling a model done. The plays found what neither the paths nor the review found, for $1 to $7 a case here, spoiled plays included.

## Issues to file (none was filed)

1. Model language: react to shared data between running processes; say so in the guide.
2. Model language: one start, several kinds of children.
3. Model language: a notice step with recipients, and recipients for ends.
4. Model language: address a named person of a role.
5. Compiler: report forms to people without a time limit, files no person is shown, and people asked without being shown what they answer to. `interactions.mjs` can be the start.
6. Compiler or runtime: take a message nobody asked for.
7. Compiler: a comment beside a choice must be read by a later step, or be reported.
8. Review: list each participant and duty of the source. No reviewer saw that the workmen and the neighbour's payment were missing (p1 full).
9. Paths: for each end of a child, one path that goes on to the good end. In p1 full no shipped path finishes the work after a dispute or a counter notice, although the chart can.
10. Paths: false `NO CASE … counterLate` in `check.sh` (p1 full). It stops the check before any path has run.
11. Paths: fixed dates. In p1 plain 27 of 56 paths stop passing from 5 February 2027.
12. Dates: count months by the calendar, and wait until a typed date.
13. `compiler/simulate.ts:209` checks only the first two lines of each shared file, so the line that makes a path different is often missed (found by the evaluator of p3 plain).
14. Evaluation: add "is everybody told who must know" and "what happens when somebody is silent" to the 24 points.
15. Form texts: say what filling in the form sets off ("this lodges the appeal").

16. Paths: play each value of a fixed choice (`compiler/routes.ts:86` takes the first). In p3 full no path answers "unsure" or "recovering", and only 4 of the 10 storylines are fully played, although nine more written by hand all pass.
17. Paths: the evaluator of p3 full found that the child `StandDown` runs in no path, not even in the two named after it. Report such a child.

## What was not done, and how far to trust this

- **p2 has a key and no model.** The budget would not have reached for the same full check. The key (16 participants, 48 interactions) is ready to use.
- **One run of each kind.** Differences of a few points between plain and full may be chance. The change in open points and in grave faults is large and the same way in both processes.
- **The key, the judges and the played people are agents.** I checked several of the judge's grave faults of the plain models in the model files, and those were right. I did not check all of them.
- **Plays were run on the full models only**, so nothing shows how the plain models would do.
- **My own mistakes in the player.** A refusal without a reason, a missing start value and one-hour pauses in an incident spoiled the first plays. I fixed the player and played those cases again. The kept results are of the later plays. The spoiled ones are in the cost.
- **The limit of 70 messages** ended the last play. A longer play might have ended, but four hours of "hold" say enough.
- **Pages refused by the network** (the GitLab handbook, PagerDuty's own site) were not used. The official repositories were.
- The task names a harness file that does not exist (`formalize3.sh`). The existing `run-f3.mjs` and `eval-f3.sh` were used.

## Costs

| | |
|---|---|
| Keys (3) | $1.78 |
| Formalizer runs (4) and their experts | $20.65 |
| Judge against the key (4) | $3.91 |
| Usual evaluator (4) | $9.81 |
| Plays, with the spoiled ones, and their judge | $11.19 |
| Reading | $0.60 |
| **Total** | **$47.94** of $50 |

Each call is in [costs.tsv](costs.tsv).

| Run | Cost | Machine time |
|---|---|---|
| p1 plain | $3.97 | 22 min |
| p1 full | $8.30 | 54 min |
| p3 plain | $1.97 | 7 min |
| p3 full | $5.75 | 16 min |

## Run it again

Set `SCRATCH` to a folder outside the checkout, then `harness/setup.sh`. After that: `key.mjs` (key), `run-f3.mjs` of the usual harness (run), `collect.sh` (keep a run), `judge.mjs`, `evaluate.sh`, `readers.mjs`, `play.mjs`, `judge-play.mjs`, and `interactions.mjs <model.json> [--log <log.json>]`.
