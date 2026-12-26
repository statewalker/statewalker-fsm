Write `mapping.md` and `report.md`. With `read_data`, read `workFolder`, `questions`, `assumptions`, `unhandledEvents`, `proofResults`, `libraryStage`, `sendBacks`, `joinRounds`, `measures` and `deliveryVerdict`. From the work folder, read the source, the inventory, the model, the library's charts and the path files.

`mapping.md`: one table headed `| Step | States | Paths |`, with one row for every step of the source in the source's order, naming the states and the paths that cover it. Write `none` where nothing covers a step.

`report.md`:

- a line `Verdict: ` followed by the value of `deliveryVerdict`;
- `## Measures`: the counts in `measures`;
- `## Paths`: every path run with its result; say so when none was run;
- `## Questions`: every question with its status and answer, both word for word;
- `## Assumptions`: every assumption, word for word;
- `## Untested`: what was left untested and why. Name each item of `proofResults.unshown` word for word (an end, a loop or an owner answer no path shows), and say what kept it unproven (how far `libraryStage` got, the send-backs used, the joins made);
- `## Failing checks`: one line for each entry of `proofResults.failures`, naming its check (and its path, when it has one) with its `reason` word for word, and one line for each of `unhandledEvents` by name. With any unhandled event, say that the library was `not proven`. Write `none` when there is nothing to list.

Report only what the data and the files hold. Then copy both files into the work folder, keeping your own copies.

Return `event`: `reported`, and `mappedSteps`: each step of the source, worded exactly as its row in the table words it.

When the previous visit was sent back, change only what the reason names.

Done when the mapping has a row for every step of the source, the report holds every part above, and the work folder holds both files.

Under a `## Sequence` heading of `report.md`, put the output of `node <engineCli> sequence <workFolder>/library` (`engineCli` by `read_data`) in a ```mermaid block.
