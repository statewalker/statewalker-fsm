# Builds the fakes from the stand-ins' copy (processes/ToTickets/scripted/fakes.json): a git repo and a file tracker.
node -e '
const fs = require("fs"), path = require("path");
const fakes = JSON.parse(fs.readFileSync(process.env.WORK + "/processes/ToTickets/scripted/fakes.json", "utf8"));
for (const [root, files] of Object.entries(fakes))
  for (const [p, c] of Object.entries(files)) { const f = path.join(root, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); }
'
(cd repo && git init -q && git add -A && git -c user.email=fake@example.com -c user.name=fake commit -qm "initial shop") || true
