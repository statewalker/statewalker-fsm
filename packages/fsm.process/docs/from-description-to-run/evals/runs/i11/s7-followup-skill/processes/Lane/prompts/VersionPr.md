The lane's issues are merged (`results`). Hand back the repository's version pull request ("version packages") as its release mechanics say (`release`): create or update it with the command line in `bin` (`host version-pr`), and wait for its CI to be green (a background until-loop).

Return `vpr` (the number, digits only), `vheadSha` (a bare 40-character hex string), `vci` (`green` or `red`) and `packages`: an array of `{ "name", "version": "<the new version>", "isNew": <true when the package has never been published> }`.
