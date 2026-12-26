# The process

Claim an issue, write the failing test, fix it, open a pull request, run the gate, merge, release.

- **Landing order:** lower layers of `docs/projects.md` merge and release first.
- **Pull request:** one issue each; its body says `Closes #<n>`; it adds a changeset when the change is to be released.
- **Release:** the bot's "version packages" pull request goes through the gate like any other; merging it publishes. The release is done when `npm view` lists the version.
