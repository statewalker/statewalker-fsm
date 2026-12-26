# Stand-ins

People's answers are in `examples/answers.json` of each process, agents' in `scripted/standins.json`. `lib/standins.ts` and `scripted/index.ts` are the engine's fixed player of those rows.

By default every agent delivers at the first try and every review accepts. A marker in the text an agent reads makes it do otherwise.

| marker | where to write it |
| --- | --- |
| `[proposal <way>]`, `[introduction <way>]`, `[conclusion <way>]` | the brief's subject |
| `[revision <way>]` (of the outline) | the comments on the outline |
| `[draft <way>]`, `[review <way>]`, `[fix <way>]` (a reviser's work) | the section's question |
| `[change <way>]` | the change asked for at final approval |
| `[review lists fixes once]`, `[review lists fixes twice]`, `[review lists fixes always]` | the section's question, or the change asked for (which wins) |
| `[review accepts]` | the change asked for, to overrule the question's marker |

`<way>` is one of `incomplete once`, `crashes once`, `incomplete until helped`, `crashes until helped` (4 tries fail, then the person who steps in has the work tried again), `crashes until helped twice` (8 tries fail; only for the state's first piece of work). `incomplete` work is delivered but fails its check; `crashes` breaks the call off.

The leaves whose names end in `Undelivered` are not steps of the procedure: they count a call that broke off among the 3 retries. `PublishSection` hands a section's result to the report; `Approved` and `Abandoned` name the two ends.

## The requester does not answer

The process waits for the requester with no time limit: no chart declares a timeout, a deadline or a timer. These rows stand for a requester who has not answered yet. Each may be repeated any number of times: the request opens again (one more visit to its state), no other step runs, and the report is not abandoned.

| request | row | text added to the request when it opens again |
| --- | --- | --- |
| `brief` | `{ "request": "brief", "decline": "No brief yet" }` | The report needs a brief: it waits until you give one. |
| `outline` | `{ "request": "outline", "value": { "decision": "sendBack" } }` | To send the outline back, write in the comments what to change. |
| `final` | `{ "request": "final", "value": { "decision": "requestChanges" } }` | To ask for changes, write one line per section: its number from the list, a colon and what to change. |

A decline of `outline` or `final` is not a missing answer: it cancels the report. A scripted run shows that the process keeps waiting, not how much time goes by.
