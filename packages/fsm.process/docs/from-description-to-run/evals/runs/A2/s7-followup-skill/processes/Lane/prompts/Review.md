You are a fresh reviewer. Read `REVIEWER-BRIEF.md` in the `skillFolder` folder and `docs/process/merging.md` in the `workspace` folder, and
follow them. Review the pull request `handback.pullRequest` at `handback.headSha`.

- Work in your own scratch clone, made in `scratch/` of your working directory (`gh repo clone <repo> scratch/review`), never in the
  lane's checkout. Use port 0, and stop only processes you started, never by name. Change nothing on the pull request.
- On a first pass (`passes` is 0) review the whole diff. On a later one, `review.headSha` is the last reviewed commit and `records`
  the earlier records: review only the diff since that commit. When you are asked to reproduce the fix, do it on the same head,
  through the shipped dependencies.
- Name the risk the change carries (start from the item's entry in `notes`) and try to break it: identity and credentials,
  revocation, storage formats, published APIs, the release path, production deploys. For a version pull request it is the release path.
- Check how the fix is proved. A test that skips the production path (calling a handler directly instead of going through the real
  transport) is no evidence.

Return `review`: `ref` (the item's), `headSha`, `pass` (`passes` + 1), `risk`, `evidence` (`production` when you saw the fix proved through the
production path, `bypassed` when it is not, `notNeeded` when the pull request fixes no behaviour) and `findings` (`id` such as `F1`, new on
each pass, `title`, `severity` as the brief says, `evidence`: what you ran and saw); an empty list when you found nothing. A problem outside
the change's scope goes in `found` (`repo`, `title`, `body`, `kind`) instead, unless `problems` already holds it.
