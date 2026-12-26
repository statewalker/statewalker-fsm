# Publishing @acme/core

Merging the "version packages" pull request (branch `changeset-release/main`) runs the `publish` job of ci.yml. First publish of a new package: a human runs `npm publish`, then adds the trusted publisher with `npm trust github @acme/core --repo acme/core --file ci.yml`.
