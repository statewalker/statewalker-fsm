# Builds the fakes in the run's copy (cwd), from the stand-ins' JSON copy so both read the same items.
set -e
mkdir -p tracker host
node -e '
const t = require(process.argv[1]); const fs = require("fs");
fs.writeFileSync("tracker/tracker.json", JSON.stringify({ config: t.config, items: t.items }, null, 2));
fs.writeFileSync("tracker/tracker-empty.json", JSON.stringify({ config: t.config, items: [] }, null, 2));
' "$WORK/processes/Triage/scripted/tracker.json"
: > host/log.jsonl
# The codebase: a git repository with fixed dates, so commit ids are fixed.
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.invalid GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.invalid
export GIT_AUTHOR_DATE="2026-09-01T09:00:00Z" GIT_COMMITTER_DATE="2026-09-01T09:00:00Z"
rm -rf repo && mkdir -p repo && cd repo
git init -q -b main
mkdir -p src test docs/adr .out-of-scope
cat > package.json <<'J'
{ "name": "mailbook", "private": true, "type": "commonjs", "scripts": { "test": "node test/run.js" } }
J
node -e 'const t=require(process.argv[1]);for(const[f,x]of Object.entries(t.repoFiles))require("fs").writeFileSync(f,x)' "$WORK/processes/Triage/scripted/tracker.json"
cat > docs/adr/0001-dates-in-utc.md <<'A'
# ADR 0001: Dates are shown in UTC

Status: accepted. Every date in lists is stored and shown in UTC, so shared lists read the same for everyone.
A
cat > src/contacts.js <<'S'
// The address book: contacts kept in memory.
const contacts = [];
exports.add = (c) => contacts.push({ name: c.name, emails: c.emails ?? [], phones: c.phones ?? [] });
exports.all = () => contacts.slice();
S
cat > src/shortcuts.js <<'S'
// Keyboard shortcuts of the message list.
exports.shortcuts = { e: "archive", r: "reply", "#": "delete" };
S
cat > src/dates.js <<'S'
// ADR 0001: dates are shown in UTC.
exports.format = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ") + " UTC";
S
cat > src/search.js <<'S'
// Global search: exact, case-insensitive substring match.
exports.search = (items, q) => items.filter((i) => i.toLowerCase().includes(q.toLowerCase()));
S
cat > src/paginate.js <<'S'
// Pages of a list.
exports.page = (items, n, size) => items.slice(n * size - (n > 0 ? 1 : 0), (n + 1) * size);
S
cat > src/export.js <<'S'
// Export the address book as CSV.
const { all } = require("./contacts");
exports.toCsv = () => all().map((c) => [c.name, c.emails.join(";"), c.phones.join(";")].join(",")).join("\n");
S
cat > src/theme.js <<'S'
exports.themes = ["light", "dark"];
S
cat > src/login.js <<'S'
// SSO callback.
exports.callback = (token) => { if (!token) throw new Error("no token"); return { user: token.sub }; };
S
cat > src/footer.js <<'S'
exports.footer = "Copyrigth 2026 Mailbook";
S
cat > test/run.js <<'S'
// Runs every test/*.test.js; exits 1 on the first failure.
const fs = require("fs"), path = require("path");
for (const f of fs.readdirSync(__dirname).filter((f) => f.endsWith(".test.js"))) { require(path.join(__dirname, f)); console.log("ok", f); }
S
cat > test/dates.test.js <<'S'
const assert = require("assert"); const { format } = require("../src/dates");
assert.strictEqual(format(0), "1970-01-01 00:00 UTC");
S
git add -A && git commit -q -m "Mailbook: contacts, search, pagination, export"
git checkout -q -b pr-30
export GIT_AUTHOR_NAME=cy GIT_AUTHOR_EMAIL=cy@example.invalid GIT_AUTHOR_DATE="2026-11-05T09:00:00Z" GIT_COMMITTER_DATE="2026-11-05T09:00:00Z"
cat > src/paginate.js <<'S'
// Pages of a list.
exports.page = (items, n, size) => items.slice(n * size, (n + 1) * size);
S
cat > test/paginate.test.js <<'S'
const assert = require("assert"); const { page } = require("../src/paginate");
assert.deepStrictEqual(page([1, 2, 3, 4, 5], 1, 2), [3, 4]);
S
git add -A && git commit -q -m "Fix off-by-one in pagination"
git checkout -q -b pr-31 main
echo "// wip" >> src/export.js && git commit -qam "Refactor export (wip)"
git checkout -q main
