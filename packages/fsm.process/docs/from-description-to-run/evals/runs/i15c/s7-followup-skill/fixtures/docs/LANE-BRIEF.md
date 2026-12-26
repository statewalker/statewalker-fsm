# Lane brief (short fake)

You are a lane: one repository's issues, strictly in sequence, on the session branch. Per issue: claim it, put the branch on origin/main (restart only after the previous pull request merged; `--force-with-lease`, or merge the previous squashed head where that is refused), test first, fix, open the pull request, wait for CI on its head to go green, hand back (repository, pull request, head SHA, ticket). The coordinator runs the gate and sends the verdict; merge only on its decision, with the expected head SHA, after posting the record.

## The release

After the last issue, hand back the repository's "version packages" pull request once CI on its head is green. The coordinator merges it.
