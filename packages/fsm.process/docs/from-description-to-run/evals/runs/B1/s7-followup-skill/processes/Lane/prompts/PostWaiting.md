Post `waiting.md`, exactly as it is, as one comment: on the issue `item` when `kind` is `issue`, on the pull request `pr` when `kind` is `version` (on `repo`'s own tracker when `pr` is empty). Name the repository in the command (`-R <repo>`). Leave the pull request open, and merge, close and label nothing.

When this step is asked again, the comment may already be there: read the comments first and post nothing twice.

Return the variables `commentUrl`: the comment's URL; `postedFor`: the item, as in `item`. When the tracker cannot be reached, return nothing.
