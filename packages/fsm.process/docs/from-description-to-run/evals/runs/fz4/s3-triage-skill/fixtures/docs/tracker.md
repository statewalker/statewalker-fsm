# Issue tracker

Sprout's issues and pull requests are on the project's own tracker. Use its command-line tool,
`tracker`, and always name the repository: `tracker show 12 -R <repository>`. `tracker --help`
lists its commands.

## Pull requests

External pull requests are a request surface: triage covers them like issues.

An author is external when the item's `authorAssociation` is `external`; `collaborator` is a member
of the project.

## Numbers

Issues and pull requests share one numbering. A bare `#12` is whichever `tracker show 12` gives: its
`type` is `issue` or `pr`. `tracker diff 12` prints a pull request's diff, and its head is fetched
with `git fetch origin pull/12/head`.

## Comments

`tracker comment` prints the link of the comment it posts. `tracker show` gives every comment with
its author, date and link.

## Links to files

A file pushed to `main` is at `https://git.example/sprout/blob/main/<path>`.
