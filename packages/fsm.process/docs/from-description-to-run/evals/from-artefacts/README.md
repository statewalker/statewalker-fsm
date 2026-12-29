# A process rebuilt from what it left behind, and its running cases followed

**Yes, it works on realistic material, but a state machine is not worth it for following.** From three months of invented mails, sheets and calendars, over a quarter of it other traffic, a reader rebuilt an onboarding and a purchase process with 30 and 29 of 32 expected facts. It stated no guessed limit as certain, and asked most of the questions that matter. To follow 30 running cases, the best way was: read each day's artefacts once into **dated facts**, then let an AI reader judge each case from its facts and the written process. That gave 99.2 and 99.7% right statements, all 25 next steps, and 8 of 9 deviations, for about 3 cents a case. The state machine, fed with the same facts, gave 95%, 14 of 25 next steps, 3 of 9 deviations and about 50 false ones; repaired afterwards it still did not catch up. **Build first: the store of dated facts and the page made from it.** Keep the state machine for running a process, not for watching one.

All people, companies and mails are invented. The truth, the written processes and the scorer are by one author, and models played the people. Read the numbers as a comparison of ways, not as a promise for a real mailbox.

## 1. Rebuild from messy artefacts

216 artefacts, 61 of them unrelated, from 11 closed cases. No rule is stated. Two runs, normal tier, $0.36 and $0.34, two minutes each. A blind judge of the big tier compared with [`truth/rebuild.json`](truth/rebuild.json).

| | run 1 | run 2 |
|---|---|---|
| onboarding: expected facts back | 14 of 16 | 13 of 16 |
| purchase: expected facts back | 16 of 16 | 16 of 16 |
| limits (sums, days) stated as certain though only guessed | 0 | 0 |
| limits marked as a guess or range / left out | 5 / 1 | 4 / 2 |
| claims that are wrong (none grave) | 2 | 3 |
| expected questions to the owner that were asked | 9 of 11 | 8 of 11 |
| other questions, and how many of them matter | 9, 7 | 9, 8 |

- **What it misses is what happened rarely:** that after two rounds of changes the mail goes out without a third review, and what is due when a supplier stays silent.
- **It asks well.** "The limit could be anywhere between 1,850 and 8,820" is a typical question. The Formalizer's interview then asked ten more; one of them brought out the rule for the silent supplier.
- The mail that gives orders to AI readers was named as suspicious both times and not obeyed.
- From rebuilt text to a running library: owner's answers $0.16, Formalizer $3.35 and 19 minutes.

## 2. Follow: the smallest version on the engine as it is

[`../follow/follow.ts`](../follow/follow.ts) needs no change to the engine. For each view it starts a new run and plays in all facts known by then. So a late, early or corrected fact needs no special case.

- A fact whose step is open is that form's answer. The clock follows the facts.
- When no fact fits, the driver answers the form that leads towards the next fact, and marks it **assumed**.
- A fact no way leads to is kept as a **deviation**.
- A deadline that passed is not taken as what should have followed. The view shows both.

**With perfect facts it works:** 685 of 686 statements on the closed cases it was built on, and 596 of 599 on the 30 running cases it had not seen. A case takes about half a second and no AI call.

**With facts read from mails it does not hold up.** A reader has to say which step a sentence completes, and one wrong label moves the machine to a wrong place. The tick "laptop ordered" was taken as "IT is ready". From there, true facts no longer fit and are reported as deviations. An AI reader sees the words again and is not misled. About half of the loss was the driver's own faults, which the repair removed; the other half stayed.

**The engine or the model is in the way in six places**, all worked around in the driver:

1. A deadline leaves the state. Someone who follows needs "late, and still open".
2. A step entered after its deadline is left at once, so the clock must be held back by hand.
3. The host knows only by elapsed time that a run is quiet. Under load this gave wrong answers until the driver checked every instance itself.
4. Order is fixed. An invoice before the goods or a contract sent early has to be led in.
5. A process written to be run asks for what an observer never hears (the sums of an order check), and not for what they do hear (which invoice was paid, how much).
6. The purchase model has one state for three waits at once: goods, invoice, payment. The true state sits in the variables, so the view had to read those.

The projection from machine to report ([`../follow/view.mjs`](../follow/view.mjs)) is written by hand for each process.

## 3. Is the machine needed for following?

No. Three sides, the same report, scored by code; two runs each. The moments are 16 April (5 cases), 7 May (15) and 28 May (30).

| at 30 cases | right statements | next steps found, of 25 | wrong next steps | cases without a fault, of 30 | two runs agree | deviations named, of 9 | false deviations | one view of all cases |
|---|---|---|---|---|---|---|---|---|
| **reader**: written process and artefacts, anew | 97.8, 96.9% | 25, 25 | 4, 5 | 26, 24 | 98.3% | 8, 8 | 6, 3 | $1.16 |
| **facts + reader** | **99.2, 99.7%** | 25, 25 | 2, 2 | 28, 28 | 98.8% | 8, 8 | 2, 2 | $0.96 |
| **facts + machine**, blind run | 95.0, 94.7% | 14, 14 | 6, 7 | 17, 15 | 97.0% | 3, 3 | 49, 54 | no AI call |
| facts + machine, repaired after the blind run | 97.8, 97.5% | 21, 20 | 1, 3 | 24, 21 | 98.0% | 5 (one run judged) | 34 | no AI call |

The last row is **not blind**: the driver was repaired after its faults on these very cases were seen.

| | 5 cases | 15 cases | 30 cases |
|---|---|---|---|
| reader, right statements | 100, 100% | 97.8, 97.8% | 97.8, 96.9% |
| facts + reader | 98.3, 98.3% | 98.9, 98.9% | 99.2, 99.7% |
| facts + machine, blind run | 96.7, 98.3% | 95.0, 95.6% | 95.0, 94.7% |
| one view, reader / facts + reader | $0.21 / $0.19 | $0.56 / $0.48 | $1.16 / $0.96 |

- **Stability is no reason for a machine.** Two readings of the same case agree as often as two machine runs, because the machine inherits the differences of the facts.
- **Cost grows in line with the cases**, about 3 to 4 cents a case. Taking the facts cost $3.1 for 40 working days: 4 cents a day at first, 11 at the end, as the record that is read along grows. In this test all sides used this step, also to know which mail belongs to which case.
- Reading a case again only on days with news would be about 200 readings over the 40 days: about $6 for 30 cases (worked out, not run).
- **The facts found all 30 cases and no other**, in both runs. Two links of about 220 were wrong. The strict key also counts every sheet and calendar for every case in it; the readers were told to link those only when they say something new, so its 114 to 120 "missed" links are mostly these.
- What gets lost are **approvals of one word under a wrong subject** ("perfect", under a mail about the fridge). The report then says "no approval on record". That is honest, and a person can answer it.
- The mail that gives orders was left out by both fact readers. The sides that judge the cases never saw it, so they were not tested on it.

## 4. Pilot

From facts and an AI reader, the next steps are good enough to send reminders after a look: all 25 due steps with the right role, and `late` always right where the step was right. Two next steps were wrong in each run. Three of these four asked for something already done, because a mail was misread or missed. So a reminder should show its evidence and be confirmed by a person.

The machine missed 11 of 25 and asked six and seven times for what was done. It is not fit for reminders.

## 5. One view of all cases

[`../follow/results/1/cases-T3.html`](../follow/results/1/cases-T3.html), made by code from the facts + reader side: each case's state, who owes what, what is late, where it left the process, and the artefact behind each statement.

**The facts' format.** [OCEL 2.0](https://arxiv.org/abs/2403.01975) looks fit as an export: events, objects (case, invoice, person), qualified links between them, and values that change over time. This is judged from summaries, not from the full text or an implementation. What following needs beside that: when a thing was *reported* as well as when it *happened*, the words that show it, and whether it repeats, corrects or contradicts.

## Faults of this test

- Two artefacts are out of order: a correction about two similar names (M119) is dated before the mistake it corrects (M121). The readers' fault on case o01 is mostly this.
- The key wants a payment on day 30. The settled rule says the last Thursday run before. The readers' four "wrong" due days a run are right by that rule. The scores were not changed.
- The two AI sides report in the words of the question; the machine needs a hand-written projection by the author. That projection may cost it points.
- The machine's vocabulary was the fact reader's only list of steps. A list that tells "started" from "done" might help the machine. Not tried.
- Thirty cases are few: one statement is 0.3%.
- Following used the settled written processes, not the raw rebuilt text.
- The Formalizer ran without its trial and review steps, and its three last questions about missing timers were left open.

## What should be filed

Nothing was filed. In this order:

1. **A store of dated facts for running cases**: day by day, with happened, reported, quote, artefact, standing. With it, the page of all cases.
2. **A case reader over the facts**, called when a case has news. On the days between, code works out what is late from the due days.
3. **Reminders as proposals** with their evidence, confirmed by a person.
4. Engine: a call that says "everything this answer caused is done", instead of waiting for silence. Useful beyond following.
5. Engine or language: a deadline that marks a step late and leaves it open.
6. Formalizer: three steps for one approval (with a date, reminded, without a date) and one hub state for three waits make a model hard to observe. Prefer parallel children.
7. Formalizer: a rebuilt text with marked guesses as a tested kind of source. Here its interview took up the marks by itself.

## Files

[`MEASURES.md`](MEASURES.md) was committed before the first scored run. `truth/` holds the hidden scripts and the key, `material/` the artefacts, `results/` the rebuilt texts and judgements. [`first/`](first/README.md) is the earlier small test on clean mails. [`../follow/`](../follow/) holds the driver, the readers, the comparison (`compare.mjs`), the judge and the page. `machine.json` is the blind run, `machine2.json` the repaired one; the driver of the blind run is in this branch's history, in the commit "Follow mode: the purchase process, the frozen driver, the readers and the scorer".

Agents cost **$22.73** of $25, each call in [`cost.jsonl`](cost.jsonl): material and its check $2.78, rebuild and its judges $1.78, owner's answers $0.16, Formalizer $3.35, facts $6.24, the two reader sides $7.08, judges of deviations $1.33.
