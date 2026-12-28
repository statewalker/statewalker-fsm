# A process rebuilt from its mails, and a running case followed against it

A first, small test of one question: can a flow be recreated from what it left behind (mails, documents, sheets), and can a running case then be followed and steered?

**Answer so far: yes on clean mails.** From one mixed mailbox a reader rebuilt both processes with 20 and 19 of 20 expected facts right, marked its guesses, and no claim was found wrong. For three cases stopped in the middle it told the state, what was late, and where the case had left the process: 34 of 36 facts, three claims contested by the judge.

| | expected facts right | claims the judge found wrong | cost of the reader |
|---|---|---|---|
| both processes rebuilt from 219 mails of 5 cases | 20, 19 of 20 | 0, 0 | $0.24 |
| onboarding on the third day: who owes what | 6, 6 of 6 | 0, 0 | $0.05 |
| onboarding with a moved start date: nothing late | 6, 6 of 6 | 0, 0 | $0.05 |
| onboarding that had left its process | 5, 5 of 6 | 3, 0 | $0.09 |

Both times the reader found that the welcome email went out though IT had never confirmed. Both times it counted the rounds of changes otherwise than expected: whether "tell reception 9:30" is a round is a rule only the owner can settle.

## How

The mails are those of the [people test](../../people/README.md), skill side: onboarding (`o1` run 1, `o2` run 2) and incidents (`i1` run 1, `i2` run 2, `i3` run 1), with the assistant's own notes, the lost sessions and the ends taken out. The reader (normal tier, no tools) got the mixed mailbox alone, or the written process and one case's mails up to a moment. `expected.json` was written before the first run, by the one who knew the process. A judge of the big tier compared. Two runs each. The readers cost $0.85 in all, the judges $1.30.

## Why it says little yet

- **The mails are too good.** One coordinator writes to everybody and often states the rule it follows ("at most two rounds"). Real mail leaves that out, and much is said on the phone.
- Only mails: no attachments, sheets, or two documents that contradict each other. No other traffic in the mailbox.
- Five cases show what happened, not what is allowed. A rule seen once is a guess about a rule.
- The people were played by a model.
