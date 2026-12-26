Get a checkout of the repository `repository`.

- When `inCloud` is true: attach the repository with `add_repo` and `access: "push"`, clone it, and
  register it.
- When `inCloud` is false: use the checkout already on this machine; clone the repository when
  there is none.

Do not create or switch branches: the lane does that.

Return `event` `checkedOut` with `checkout`, the absolute path of the checkout.

When push access is refused or the repository cannot be cloned or registered, return `event`
`blocked` with:

- `problem`: what was refused, in the words of the error;
- `humanStep`: the exact step a human takes to unblock it (which access to grant, on which
  repository, or what to fix before cloning or registering again).
