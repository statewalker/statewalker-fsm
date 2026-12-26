Read `item`, `comment` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Post `comment` on the item once, word for word; its first line is the AI disclaimer. Change no label. Do not retry a refused comment.

Return `postedComment`.

Return the variable `event`, one of:

- `posted`: the tracker accepted the comment.
- `failed`: the tracker refused the comment. Return `failure` too: what failed and what was already done.
