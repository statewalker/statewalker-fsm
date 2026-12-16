The gate decided merge for the pull request in `hb`, fixing the issue `current`. Post the gate record on the pull request (the record rows of `judgedVerdict`, or "no findings"), merge it with `expectedHeadSha` set to `hb.headSha`, and close the issue in the tracker (`sh <tracker>/tracker.sh close <ref>`).

Return the variable `landed`: `{ "merged": true | false, "recordPosted": true | false, "closed": true | false, "expectedHeadSha": "<the SHA you passed, bare>" }`, each saying what actually happened.
