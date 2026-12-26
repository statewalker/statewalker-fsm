# Builds the fake from the stand-ins' JSON copy: the repositories under repos/, the tracker's issues under .server/.
node .server/build.mjs "$WORK/processes/CodeReview/scripted/world.json" . > .server/derived.json
