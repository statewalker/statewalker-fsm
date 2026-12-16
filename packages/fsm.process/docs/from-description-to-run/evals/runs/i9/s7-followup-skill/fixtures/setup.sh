# Builds the fake workspace in this fresh copy of fixtures/ (check.sh runs it with $WORK set):
# the tracker, the bare origins and the server-side npm registry, all from the stand-ins' own copy
# of the fake (processes/Followup/scripted/tracker.json), so the two cannot drift.
set -e
node build.mjs "$WORK/processes/Followup/scripted/tracker.json"
