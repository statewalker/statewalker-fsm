# Builds the fake from the stand-in's JSON copy, so both read the same notes: one file per title.
mkdir -p notes
node -e 'const n=require(process.argv[1]);for(const[t,x]of Object.entries(n))require("fs").writeFileSync(`notes/${t}.md`,x+"\n")' "$WORK/processes/Notes/scripted/notes.json"
