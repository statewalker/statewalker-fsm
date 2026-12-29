# What the agents cost

The limit is $40. Amounts are what the CLI reports for each call. For a conversation that goes on, it reports the sum so far; only the call's own part is counted. A few runs that were cut off and started again left no row, so their cost (well under a dollar) is not in the sum. No judge was needed.

| what | USD |
| --- | --- |
| a first trial call of the CLI and a test of the harness (not scored) | 0.06 |
| the Formalizer: `refunds` | 4.43 |
| the Formalizer: `invoices` | 4.01 |
| the Formalizer: `tickets` | 4.14 |
| the Formalizer: `newsletter` | 2.89 |
| the Formalizer: `refunds-changed` | 4.27 |
| the Formalizer: two void runs (the writer never got the list of operations; "Changes" 2 in README.md) | 4.58 |
| scripts made: four, twice | 2.89 |
| scripts changed to the new rule, three times | 0.68 |
| runs of the agent (93) | 3.97 |
| runs of the machines (78) | 0.26 |
| runs of the machines before the harness changes 4 and 5 (84) | 0.39 |
| runs of the scripts, with the control on the small tier (227) | 0.88 |
| **together** | **33.46** |
