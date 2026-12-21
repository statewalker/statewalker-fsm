import { nodeRunStore } from "@statewalker/fsm.process/node";
import { it } from "vitest";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import { seedShape } from "../scale/seed.ts";

it("inspects the base seed", async () => {
  const seed = await seedShape({});
  console.log(seed.dir);
  const store = nodeRunStore(seed.dir);
  for await (const e of store.files.list("/", { recursive: true })) console.log(e.kind, e.path);
  for await (const entry of store.files.list("/runs")) {
    if (entry.kind !== "directory") continue;
    const repo = await webrunVcs({ reflog: false }).read(store.files, `/runs/${entry.name}`);
    for await (const c of repo!.log()) console.log(c.id, c.message);
  }
});
