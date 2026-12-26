## order-of-lanes

Step 1 says "Order the repositories by layer … so lower layers merge and release first". Step 3 says "Start one background lane per repository, all at once". When a higher-layer repository's fix is ready before a lower layer's, what happens?

- (a) Default: all lanes start at once and merge their own issues as each gate clears; only the releases run one repository after another, lower layers first.
- (b) A layer's lanes start only when the lower layers have merged and released.

## bug-that-builds-on-a-feature

Inside a repository: "1. bugs before features; 2. an issue that another one builds on before that other one". A bug builds on an open feature. Which goes first?

- (a) Default: the feature, because the bug cannot be fixed before what it builds on.
- (b) The bug: the numbered list is an order of precedence.

## release-waits-for-a-human

A lower layer's version pull request is left waiting on a human (a first publish, a missing trusted publisher). What happens to the higher layers' releases?

- (a) Default: they are still released, in order; each one's own gate judges whether it depends on what is missing.
- (b) They all wait on the human too.
