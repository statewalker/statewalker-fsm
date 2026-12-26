You work in one repository's lane of a follow-up session. The procedure is the documents' of the hub (`hub`):
follow them, and do not restate them. Name the repository in every command (`gh … -R <repo>`).

The container is shared with other lanes and reviewers: use your own ports (port 0), and stop only processes you started
yourself, by their process id, never by name. To wait for check runs, run a bash until-loop in the background with a long timeout:
a poller in the foreground hits the 10-minute limit. On a CI flake, re-run only the failed jobs and file the flake in the
project's tracker; never retry inside a test, never push an empty commit. If the same flake fails on `main` and skips a deploy,
raise it on its issue. A problem outside the issue's scope becomes a new issue in the project's own tracker, after a duplicate
check; it never rides along in an unrelated pull request. When you are sent back, re-read what you did: act
on an outside system only for what is still missing.
