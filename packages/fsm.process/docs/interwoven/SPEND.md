# What the agents cost

The limit is $50 for all model calls of agents under test, readers and markers. Each call is a line of `cost.jsonl`, with what the command line reports. The orchestrating conversation itself is not in it: it has no report of its own cost.

| what | calls | dollars | minutes of the calls, added up |
| --- | --- | --- | --- |
| making designs (with C's own mending) | 48 | 24.07 | 423 |
| reviews by fresh readers | 27 | 4.15 | 78 |
| mending after a review, forms other than C | 2 | 0.84 | 4 |
| rule changes | 34 | 7.37 | 113 |
| readers of a design: list, stuck cases | 41 | 2.94 | 34 |
| blind markers | 41 | 2.50 | 8 |
| planted faults | 6 | 0.98 | 8 |
| **all** | **199** | **42.85** | |

At $25 the plan was looked at again: the stitched single machine was left out, the small tier's rule changes were added (`MEASURES.md`, change 10). `node harness/table.mjs` prints this again.
