# Builds the fakes from the stand-ins' own copy, so the two cannot drift.
#   repo/     the codebase: glossary, ADRs, specs
#   tracker/  a fake issue tracker: one JSON file per issue (README.md states the operations)
node -e '
const fs = require("fs"), path = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
for (const [root, files] of Object.entries(fake))
  for (const [p, text] of Object.entries(files)) {
    const f = path.join(root, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text);
  }
' "$WORK/processes/ToTickets/scripted/fake.json"
