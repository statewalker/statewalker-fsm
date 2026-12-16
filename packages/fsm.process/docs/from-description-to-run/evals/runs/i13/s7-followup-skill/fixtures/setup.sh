# Builds the fake world in this copy of fixtures/: the tracker, registry and trust switches from
# world.json (the stand-ins' source), one bare origin per seed repository, and a hub checkout.
set -e
mkdir -p host origins .server
WORLD="$WORK/processes/Followup/scripted/world.json" node -e '
const fs = require("fs"); const w = JSON.parse(fs.readFileSync(process.env.WORLD, "utf8"));
const t0 = Date.now(); const tracker = {}, registry = {}, trust = {};
for (const [ref, i] of Object.entries(w.issues)) {
  const [repo, n] = ref.split("#");
  const comments = (i.comments ?? []).map((body) => ({ author: "maintainer", body, createdAt: new Date(t0 - 86400000 * 3).toISOString() }));
  if (i.claim === "live") comments.push({ author: "other-session", body: "Claim: claude/other-session", createdAt: new Date(t0 - 3600000).toISOString() });
  tracker[ref] = { repo, number: Number(n), title: i.title, body: i.body ?? "", state: i.state, labels: i.labels ?? [], comments };
}
for (const [repo, p] of Object.entries(w.projects)) {
  for (const k of p.packages ?? []) if (k.published) registry[k.name] = [k.published];
  trust[repo] = p.trusted !== false;
}
fs.writeFileSync("host/tracker.json", JSON.stringify(tracker, null, 2));
fs.writeFileSync("host/prs.json", "{}"); fs.writeFileSync("host/runs.json", "[]"); fs.writeFileSync("host/log.jsonl", "");
fs.writeFileSync("host/registry.json", JSON.stringify(registry, null, 2));
fs.writeFileSync(".server/trust.json", JSON.stringify(trust, null, 2));'
for d in seed/*/; do
  name=$(basename "$d")
  (cd "$d" && git init -q -b main && git add -A && git -c user.name=Maintainer -c user.email=maintainer@example.invalid commit -q -m "initial")
  git clone -q --bare "$d" "origins/$name.git"
  rm -rf "$d/.git"
done
git clone -q origins/acme-hub.git hub
git -C hub config user.name "Follow-up Session"; git -C hub config user.email followup@example.invalid
