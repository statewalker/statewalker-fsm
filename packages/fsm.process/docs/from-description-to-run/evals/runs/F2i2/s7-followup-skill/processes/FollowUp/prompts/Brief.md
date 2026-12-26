Write `lane-brief.md`, the brief every lane works from, from `LANE-BRIEF.md` in the folder `briefs` names. Keep what that file says; it must hold at least:

- `## Branch`: the lane has one branch name, the session branch. It restarts that branch from `origin/main` only after its previous pull request has **merged**; the restarted branch may then be pushed with `--force-with-lease`; where that push is refused, it merges the previous pull request's squashed head instead, which adds nothing to the next diff. It never restarts the branch over an open pull request.
- `## Handback`: once CI on the head is green, the lane hands back the repository, the pull request, the head SHA and the ticket. It merges only after the gate's verdict, with `expectedHeadSha`.

Then read each lane's issues and return `laneNotes`, one entry per lane: `{ "lane": the lane's id, "notes": one line per issue }`. A line names the issue and the risk to watch, says "first publish needed" when the change adds a package npm has never served (see the lane's `release` in `repositories`), and names a deferred bug of the repository it touches.

Return `event`: `briefed`. Write `lane-brief.md` on every round; read it before rewriting it.
