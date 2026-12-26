# Builds the fake GitHub, npm registry and git origins from the stand-ins' JSON copies (their source).
node .server/build.mjs "$WORK/processes/Followup/scripted/tracker.json" "$WORK/processes/Lane/scripted/lanes.json"
