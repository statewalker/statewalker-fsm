# Runs in the fresh copy of fixtures/ ($WORK is the work folder): builds the git repositories and the
# tracker from the stand-ins' JSON.
node build.mjs "$WORK/processes/CodeReview/scripted/repos.json"
