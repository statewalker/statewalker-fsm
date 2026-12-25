# Builds the fake world in the run's copy of fixtures/: host state from the stand-ins' JSON, git repositories.
node "$WORK/fixtures/build-world.mjs" "$WORK" "$(pwd)"
