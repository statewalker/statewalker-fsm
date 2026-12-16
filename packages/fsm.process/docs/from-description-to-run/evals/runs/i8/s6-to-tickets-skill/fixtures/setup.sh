# Builds the fakes from processes/ToTickets/scripted/fake.json (the stand-ins' copy), in the fresh fixtures copy.
node "$(pwd)/tracker/build.mjs" "$WORK/processes/ToTickets/scripted/fake.json" "$(pwd)"
cd repo && git init -q -b main && git add -A && git -c user.name=fake -c user.email=fake@example.com commit -qm "Ledger" && echo "repo: built"
