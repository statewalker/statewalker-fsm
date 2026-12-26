# Builds the fake world from the stand-ins' copy (processes/ToTickets/scripted/world.json): docs, a codebase, the tracker's state.
node -e '
const fs=require("fs"),p=require("path");const w=require(process.argv[1]);
const put=(f,t)=>{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,t)};
for(const[n,t]of Object.entries(w.docs))put(p.join("docs",n),t+"\n");
for(const[c,files]of Object.entries(w.code))for(const[f,t]of Object.entries(files))put(p.join("code",c,f),t);
put(".server/state.json",JSON.stringify(w.tracker,null,1));
put(".server/log.jsonl","");
' "$WORK/processes/ToTickets/scripted/world.json"
chmod +x bin/gh
