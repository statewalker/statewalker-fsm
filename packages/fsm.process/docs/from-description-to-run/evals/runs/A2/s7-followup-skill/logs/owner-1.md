# Questions to the owner of the follow-up process

## release-after-block

Repositories are ordered by layer "so lower layers merge and release first". When a lower-layer repository's release ends waiting on a human (a first publish, a missing trusted publisher), what happens to the repositories above it?

- (a) go on: gate, merge and release each of them as far as it can go, and report what waits
- (b) hold every repository above it, and report them as waiting too

Default: (a).

## branch-refused

A pull request left open blocks a lane's branch, and the session asks the human for another branch name. The human does not give one (declines). What happens to that repository?

- (a) its remaining issues are left as waiting on human; what it already merged is still released
- (b) its remaining issues are left as waiting on human, and its release is held too

Default: (a).

## merged-but-unreleased

Which result counts as the good end of a run: every issue merged and every version served by npm, or also a run in which some items wait on a human?

- (a) two different ends: "complete" when nothing waits on a human, "waiting on human" otherwise
- (b) one end: the hand-off is the goal, and what waits is only data in the report

Default: (a).
