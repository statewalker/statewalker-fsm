# Builds the fakes in the fresh copy of fixtures/ from the stand-ins' JSON copies (one source).
set -e
S="$WORK/processes/ToTickets/scripted"
node -e '
const fs=require("fs"),p=require("path");
const repo=require(process.argv[1]);
for (const [f,c] of Object.entries(repo.files)) { fs.mkdirSync(p.dirname(p.join("repo",f)),{recursive:true}); fs.writeFileSync(p.join("repo",f),c); }
fs.mkdirSync("tracker",{recursive:true});
fs.writeFileSync("tracker/issues.json", JSON.stringify(require(process.argv[2]),null,2));
' "$S/repo.json" "$S/tracker.json"
chmod +x tracker.sh
cd repo && git init -q && git add -A && git -c user.name=fixture -c user.email=fixture@example.invalid commit -qm "initial" && cd ..
echo "fixtures: repo and tracker ready"
