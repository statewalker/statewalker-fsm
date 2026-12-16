# Builds the fakes from the stand-ins' JSON (one source): repos/<case>/…, tracker/ and tracker-locked/.
node - "$WORK/processes/ToTickets/scripted/fake.json" <<'JS'
const fs = require("fs"), path = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
for (const [name, files] of Object.entries(fake.repos))
  for (const [p, text] of Object.entries(files)) { const f = path.join("repos", name, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
for (const t of ["tracker", "tracker-locked"]) {
  fs.mkdirSync(t, { recursive: true });
  fs.copyFileSync("tracker.mjs", path.join(t, "tracker.mjs"));
  fs.writeFileSync(path.join(t, "issues.json"), JSON.stringify(fake.tracker, null, 2));
  fs.writeFileSync(path.join(t, "log.jsonl"), "");
}
fs.mkdirSync("tracker-locked/.server", { recursive: true });
fs.writeFileSync("tracker-locked/.server/max-creates", "1");
fs.unlinkSync("tracker.mjs");
JS
