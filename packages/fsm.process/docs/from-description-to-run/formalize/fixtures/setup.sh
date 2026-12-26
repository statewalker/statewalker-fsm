# Builds the fake sources from the stand-ins' JSON copy, so the real agent and the stand-in read the same texts.
mkdir -p sources target
node -e 'const fs=require("fs");const s=require(process.argv[1]);for(const[n,t]of Object.entries(s))fs.writeFileSync(`sources/${n}`,t)' "$WORK/processes/Formalize/scripted/sources.json"
# The context Formalize's spawning handlers give their children copies the chart (a handler cannot read it):
# when the root's outcome or Analyse's or Build's description or outcome differs, context-stale.txt names them (the path formalized fails).
node -e 'const fs=require("fs");const [w]=process.argv.slice(1);const c=require(`${w}/processes/Formalize/process.fsm.json`);const h=fs.readFileSync(`${w}/processes/Formalize/handlers/main/formalize.ts`,"utf8");
const texts=[c.outcome,...["Analyse","Build"].flatMap((k)=>{const s=c.states.find((x)=>x.key===k);return [s.description,s.outcome]})];
const stale=texts.filter((t)=>!h.includes(JSON.stringify(t)));if(stale.length)fs.writeFileSync("context-stale.txt",`the context constants of the handler differ from process.fsm.json: ${stale.join(" | ")}\n`)' "$WORK"
