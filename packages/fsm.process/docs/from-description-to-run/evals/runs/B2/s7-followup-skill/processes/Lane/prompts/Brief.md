Write `lane-brief.md` from `LANE-BRIEF.md` in `skillFolder` (read `lane-brief.md` first if it exists: it is the last
batch's). It is the brief of one batch of the lane's issues, worked strictly in sequence. It names:

- the repository `repo`, its checkout (the absolute path `checkout`) and how it releases (`publishing`);
- the issues of `batch` by reference and title, in the given order, and no other issue;
- under each issue its notes: the risk to watch, or "first publish needed"; and any of `deferredBugs` that touches it.

If `LANE-BRIEF.md` is missing, write nothing and say so.
