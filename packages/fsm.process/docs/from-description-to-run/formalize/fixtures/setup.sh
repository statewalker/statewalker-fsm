# Builds the fake sources from the stand-ins' JSON copy, so the real agent and the stand-in read the same texts.
mkdir -p sources target
node -e 'const fs=require("fs");const s=require(process.argv[1]);for(const[n,t]of Object.entries(s))fs.writeFileSync(`sources/${n}`,t)' "$WORK/processes/Formalize/scripted/sources.json"
