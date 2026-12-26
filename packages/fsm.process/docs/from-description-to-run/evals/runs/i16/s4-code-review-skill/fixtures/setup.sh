# Builds the fake repositories and the tracker's issues from the stand-in's JSON copy (processes/CodeReview/scripted/repos.json):
# repos/<case> on branch feature/discount (two commits) off main, tag v1.0 on main; fixed dates and names, so the ids are fixed.
set -e
node .server/build.cjs "$WORK/processes/CodeReview/scripted/repos.json" "$PWD"
