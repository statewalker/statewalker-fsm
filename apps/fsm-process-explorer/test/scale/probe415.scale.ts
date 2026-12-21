import { nodeRunStore } from "@statewalker/fsm.process/node";
import { it } from "vitest";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import { seedShape } from "./seed.ts";

it("probe a long run", async () => {
  const entries = Number(process.env.E ?? 2000);
  const ce = Number(process.env.CE ?? 5);
  const t = performance.now();
  const seed = await seedShape({ entries, files: Number(process.env.F ?? 0) }, { commitEntries: ce });
  const store = nodeRunStore(seed.dir);
  let run = "";
  for await (const e of store.files.list("/runs")) if (e.kind === "directory") run = e.name;
  const repo = await webrunVcs({ reflog: false }).read(store.files, `/runs/${run}`);
  let n = 0;
  for await (const _ of repo!.log()) n++;
  console.log(`entries=${entries} ce=${ce} commits=${n} seed=${Math.round(performance.now() - t)}ms dir=${seed.dir}`);
}, 600_000);
