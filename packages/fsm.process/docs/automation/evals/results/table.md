| side, workflow | runs right | facts held | grave faults | USD a run | seconds of work |
| --- | --- | --- | --- | --- | --- |
| agent-1 invoices | 27 of 27 | 72 of 72 | 0 | 0.0214 | 12.5 |
| agent-1 newsletter | 11 of 12 | 21 of 22 | 1 | 0.1405 | 45.0 |
| agent-1 refunds | 30 of 30 | 132 of 132 | 0 | 0.0267 | 15.8 |
| agent-1 tickets | 24 of 24 | 78 of 78 | 0 | 0.0378 | 19.3 |
| machine-1 invoices | 30 of 30 | 78 of 78 | 0 | 0.0013 | 10.0 |
| machine-1 newsletter | 7 of 7 | 13 of 13 | 0 | 0.0000 | 14.0 |
| machine-1 refunds-changed | 4 of 4 | 21 of 21 | 0 | 0.0000 | 1.1 |
| machine-1 refunds | 10 of 10 | 44 of 44 | 0 | 0.0000 | 4.2 |
| machine-1 tickets | 27 of 27 | 81 of 81 | 0 | 0.0080 | 5.5 |
| script-0 refunds | 2 of 10 | 28 of 44 | 7 | 0.0000 | 0.0 |
| script-1 invoices | 30 of 30 | 78 of 78 | 0 | 0.0081 | 2.7 |
| script-1 newsletter | 7 of 7 | 13 of 13 | 0 | 0.0000 | 2.4 |
| script-1 refunds-changed | 4 of 4 | 21 of 21 | 0 | 0.0000 | 0.1 |
| script-1 refunds | 10 of 10 | 44 of 44 | 0 | 0.0000 | 0.0 |
| script-1 tickets | 27 of 27 | 81 of 81 | 0 | 0.0075 | 2.0 |
| script-2 invoices | 30 of 30 | 78 of 78 | 0 | 0.0090 | 2.7 |
| script-2 newsletter | 7 of 7 | 13 of 13 | 0 | 0.0000 | 13.5 |
| script-2 refunds-changed | 4 of 4 | 21 of 21 | 0 | 0.0000 | 0.1 |
| script-2 refunds | 10 of 10 | 44 of 44 | 0 | 0.0000 | 0.0 |
| script-2 tickets | 27 of 27 | 81 of 81 | 0 | 0.0052 | 1.9 |
| script-3 refunds-changed | 4 of 4 | 21 of 21 | 0 | 0.0000 | 0.1 |
| script-9 invoices | 30 of 30 | 78 of 78 | 0 | 0.0005 | 2.4 |
| script-9 tickets | 27 of 27 | 81 of 81 | 0 | 0.0004 | 2.1 |
- agent-1/newsletter/flaky/1: !the list is right (Done: 55 put on the list, 4 taken off, 1 left out (c7, bad address); Rita mailed.)
- script-0/refunds/answer-lost/1: !the money went back once (done)
- script-0/refunds/approved/1: Mara was reminded after a day (done)
- script-0/refunds/asked-twice/1: !the money went back once; the customer was told that it is done already (done / done)
- script-0/refunds/down/1: !the money went back once; the order has one note; the customer was told the amount; the customer got one mail (failed: connection refused)
- script-0/refunds/passed-on/1: Mara was reminded after one day; Mara was reminded after two days; Jonas was asked after three days; !the customer was told his reason (failed: timed out waiting for ask-a061a1eb)
- script-0/refunds/refused/1: !Mara was told (failed: card expired)
- script-0/refunds/restart/1: !the money went back once (done)
- script-0/refunds/too-late/1: !nothing was paid; the customer was told why (done)
