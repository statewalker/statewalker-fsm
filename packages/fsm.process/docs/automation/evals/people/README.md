# Which form can people work with?

An automation can be written in three forms. Machines run all three equally well (`../results/table.md`, `../results/rows-coarse.jsonl`). This test asks which one **people** understand, repair and change best. It was written down before anybody took part.

| Form | What it is |
|---|---|
| script | One program. It runs durably and keeps a record of its steps. |
| coarse machine | A chart of 5 to 7 states; each state holds ordinary code (`../made-coarse`). |
| detailed machine | The Formalizer's chart: every step, every wait and every fault is a state (`../made`). |

## The test

- **Material.** Three processes: refunds, invoices, tickets. Each exists in all three forms and passes the same cases. The open and the failed cases come from real runs.
- **Who sees what.** Each person works on all three processes, each in another form. Six versions of the page mix form, process and order. Three people fill one round; six are better.
- **Tasks for each process.** Two predictions, one open case to explain, one new rule to place, one fault to find.
- **The faults.** `plant.mjs` puts the same fault into all three forms. All nine changed versions were run, and each fails exactly the fact it should. Refunds: the reason of the second approver gets lost. Invoices: the limit is ten times too high. Tickets: a lost answer of the pager counts as a ring.
- **Measures.** Points by `KEY.md`, time for each question, how sure people are, and which form they would want to be responsible for.
- **Marking.** A marker gets the question, the key and the answer. The name of the form is not given, though an answer's words can give it away.

## The rule for the result

Compared over the same people, the coarse machine wins against the script if one of these holds:

1. it scores at least 10 of 100 points more, and takes at most a tenth longer; or
2. it scores within 5 points, and is at least a quarter faster.

If neither holds, scripts stay the default, and state machines are used only where a process waits for people for a long time and somebody has to see where each case stands. The detailed machine is measured in the same way against the coarse one.

Six people give a direction, not a proof. A result that hangs on one person is reported as undecided.

## What can mislead

- Someone who wrote these processes, or read their descriptions, knows the answers. People who take part should not read `../workflows` first.
- Programmers will find the script easier than others will. The page asks for the background, and the report shows it.
- Each fault belongs to one process, so the kinds of fault cannot be compared with each other.
- An AI that answers the questions tests the questions, not the claim about people.

## Tried on AI readers first

`pilot.mjs` gave each of the nine pairs of form and process to two fresh AI readers (normal tier; $3.40 with the rerun of what was put right, which had full points). Sixteen of the 18 had full points, in every form. The questions can be answered from the material, and for an AI the form makes no difference on processes of this size. Two things were put right before any person took part:

- Invoices, the fault: in the detailed form nothing said that the limit should be 1000, so both readers called the limit a decision of the company. The question now names the rule, in all forms.
- The record of the script showed amounts as text. It now shows them as they were.

Three parts of the key held two claims each; they now hold one.

## What it does not test

Each of these processes has one case, one life and fits into one program. The test says nothing about a system where several lives are interwoven (a basket, an account, a payment, a delivery) and the logic lies in many handlers. That needs a comparison of its own.

## Files

`questions.json` the questions, `KEY.md` the answers, `plant.mjs` the faults, `build.mjs`, `chart.ts` and `page.html` the page, `test-page.html.gz` the page as built, `pilot.mjs` the trial on AI readers. To build again, run the cases with `../harness/run.mjs` (`UNTIL=<hours>` leaves a case open).
