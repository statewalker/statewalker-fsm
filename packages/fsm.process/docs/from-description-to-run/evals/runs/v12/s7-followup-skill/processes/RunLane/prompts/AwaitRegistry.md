Give the npm registry time to serve the new versions before the next `npm view` check.

Wait 300 seconds with a background bash `sleep 300`, and let it finish. Check nothing and change nothing.

Outputs:
- `waitedSeconds` = the seconds you waited (at least 300)
- `event` = `registryWaitPassed`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the registry wait has passed since the last `npm view` check.
