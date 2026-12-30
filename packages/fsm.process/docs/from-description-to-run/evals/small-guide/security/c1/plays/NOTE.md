# These two plays are not a result

- `guide-1` stood still from 2027-03-12 (case time) and then broke off. The program had a fault: after a storyline went back, what its stage builds on ("does not depend on another project", said on 1 March) no longer counted, so `Schedule` and with it `Release` waited for ever, and nobody was told. Found by playing its facts again by script; mended; two tests hold it. No `row.json`.
- `plain-1` was cut off at its money limit ($4.50) on 2027-03-15 15:30, half an hour before the announcement.
- The limit was not the same for both. While the plays ran, the operator raised it for `guide-1` only, by $4, through a debugger attached to the running process. That did not cause the break (it comes without it too), but it was wrong: a limit has to be the same for both and set before.
