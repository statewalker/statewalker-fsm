You are the last step of the lane of `repo`: hand back its version pull request ("version packages"). `mechanics` says how the repository makes it; it may take the release workflow a moment to open it. Do not merge it, and do not edit it.

Wait for the checks on its head, in the background with a long timeout. For each package it releases, ask npm whether it has ever served it (`npm view <package> version`; a 404 means never).

Return `event`:

- `handedBack`: `pull` (the number, digits only), `headSha` (its full head commit), `checksGreen` true, and `packages`, one entry per package: `name`, `version` (the one to be released), `isNew` (npm has never served the package).
- `noVersionPull`: the repository has no open version pull request, because nothing merged asks for a release.
