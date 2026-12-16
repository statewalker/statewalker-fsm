# Builds the fakes in this fresh copy from the stand-ins' JSON (processes/*/scripted/world.json), so the two cannot drift.
set -e
cmp -s "$WORK/processes/Lane/scripted/world.json" "$WORK/processes/Followup/scripted/world.json" || { echo "world.json copies differ"; exit 1; }
node "$PWD/build-fakes.cjs" "$WORK/processes/Lane/scripted/world.json" "$PWD"
