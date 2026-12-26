# Builds the fake world from the stand-ins' JSON copies (processes/*/scripted/*.json), so both read the same data:
# the tracker, the pull requests and the npm registry in .server/state.json (outside any agent's folder),
# one bare origin per repository in origins/<owner>__<repo>.git (fixed dates: fixed ids), the call log in host/log.jsonl.
set -e
mkdir -p host .server origins
: > host/log.jsonl
node lib/build.cjs "$WORK/processes/Followup/scripted/followup.json" "$WORK/processes/Lane/scripted/lane.json"
chmod +x bin/gh bin/npm
