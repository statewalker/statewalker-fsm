# Builds the fakes from the stand-ins' JSON copy (ToTickets/scripted/world.json): the codebase as a plain git
# repository (read only), and the tracker's state under .server/ (hidden mechanics).
set -e
W="$WORK/processes/ToTickets/scripted/world.json"
node -e '
const fs=require("fs"),p=require("path");const w=require(process.argv[1]);
for(const[f,t]of Object.entries(w.codebase)){const d=p.join("repos/shop",f);fs.mkdirSync(p.dirname(d),{recursive:true});fs.writeFileSync(d,t);}
const repos={};for(const[r,c]of Object.entries(w.trackers)){repos[r]={native:c.native,next:c.next,labels:c.labels,rejectTitle:c.rejectTitle??null,issues:{},links:{sub:{},blocked:{}}};
 for(const[n,i]of Object.entries(c.issues))repos[r].issues[n]={number:Number(n),id:1000000+Number(n),title:i.title,body:i.body,state:"OPEN",labels:[],comments:i.comments};}
fs.writeFileSync(".server/state.json",JSON.stringify({repos},null,1));fs.writeFileSync(".server/log.jsonl","");
' "$W"
cd repos/shop && git init -q && git add -A && GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z" git -c user.name=dev -c user.email=dev@example.com commit -qm "Shop as it is" && cd ../..
chmod +x bin/gh
