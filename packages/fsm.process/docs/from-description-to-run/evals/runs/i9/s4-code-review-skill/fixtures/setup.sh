# Builds the fake repositories (fixtures/repos/<case>) and the fake tracker (fixtures/tracker) from
# processes/CodeReview/scripted/repo.json, the same JSON the stand-ins read. Runs in a fresh copy.
node build.mjs "$WORK/processes/CodeReview/scripted/repo.json" "$(pwd)"
