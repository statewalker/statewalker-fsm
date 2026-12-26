Read `item` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Close the issue or the PR; never merge a PR. Post nothing more. Do not retry a refused closure.

Return `closure`.

Return the variable `event`, one of:

- `closed`: the issue or PR is closed, or was closed already.
- `failed`: the tracker refused to close it. Return `failure` too: what failed and what was already done.
