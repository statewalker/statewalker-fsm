# Publishing

Changesets opens the pull request "version packages". Merging it runs the publish job of ci.yml.
A first publish: a human runs `npm publish --access public`, then adds the npm trusted publisher for this repository.
