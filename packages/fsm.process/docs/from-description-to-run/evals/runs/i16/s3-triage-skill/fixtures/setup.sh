# Builds the fake tracker's data from the stand-ins' JSON copy, so both read the same items.
cp "$WORK/processes/Triage/scripted/tracker.json" .server/data.json
: > .server/log.jsonl
