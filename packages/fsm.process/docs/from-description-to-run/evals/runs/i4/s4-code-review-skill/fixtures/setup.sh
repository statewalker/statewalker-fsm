# Runs in a fresh copy of fixtures/ ($WORK is the work folder): builds the fake repos and tracker
# from the stand-ins' JSON. Each process keeps its own copy (P6); they must not drift.
P="$WORK/processes"
for k in StandardsReview SpecReview; do
  cmp -s "$P/CodeReview/scripted/repos.json" "$P/$k/scripted/repos.json" || { echo "fixtures: $k/scripted/repos.json differs from CodeReview's" >&2; exit 1; }
done
node build.mjs "$P/CodeReview/scripted/repos.json"
