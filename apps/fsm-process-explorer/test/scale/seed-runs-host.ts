// The apps' workerd host of one object per run (workerd/runs-host.ts) with a seed route, for the
// scale tests only (statewalker-root#774, #770): `POST /__seed` with a batch (store-transfer.ts)
// is split by where its files go, a run's folder (`/runs/<run>/…`) to the run's object and the
// rest (the run index, the library) to the run directory, each written through the object's own
// store. The test restarts the host after seeding, so the objects start over the seeded storage.
import host, { FsmDirectory as AppDirectory, FsmRun as AppRun } from "../../workerd/runs-host.ts";
import { SEED_PATH } from "./seed-route.ts";
import { splitBatch, writeBatch } from "./store-transfer.ts";
import {
  partialStats,
  resetPartialStats,
} from "../../../../packages/fsm.process/src/adapters/vcs/partial.ts";

/** PROTOTYPE #415: what a run object's store holds, by area (files and bytes). */
async function storeSummary(files: AppRun["run"]["store"]["files"]) {
  const areas: Record<string, { files: number; bytes: number }> = {};
  for await (const entry of files.list("/", { recursive: true })) {
    if (entry.kind !== "file") continue;
    const m = /^\/runs\/([^/]+)\/(\.git\/(objects\/pack|objects|lfs)|\.git|)/.exec(entry.path);
    const key = m ? `${m[1]}:${m[3] ?? (m[2] ? ".git" : "working")}` : entry.path.split("/")[1];
    const area = (areas[key] ??= { files: 0, bytes: 0 });
    area.files++;
    area.bytes += (entry as { size?: number }).size ?? 0;
  }
  return areas;
}

type Env = Parameters<typeof host.fetch>[1];

export class FsmDirectory extends AppDirectory {
  override async fetch(request: Request) {
    if (new URL(request.url).pathname !== SEED_PATH) return super.fetch(request);
    return new Response(String(await writeBatch(this.directory.store.files, await request.text())));
  }
}

export class FsmRun extends AppRun {
  override async fetch(request: Request) {
    if (new URL(request.url).pathname === "/__proto415/store") {
      return Response.json(await storeSummary(this.run.store.files));
    }
    if (new URL(request.url).pathname !== SEED_PATH) return super.fetch(request);
    return new Response(String(await writeBatch(this.run.store.files, await request.text())));
  }
}

/** Where a seeded file goes: its run's object, or the directory. */
const routeOf = (path: string) => /^\/runs\/([^/]+)\//.exec(path)?.[1] ?? "";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    // PROTOTYPE #415: the restart copy's mode, the counters (one isolate), a run object's store.
    if (url.pathname === "/__proto415/mode") {
      (globalThis as { __proto415Mode?: string }).__proto415Mode = url.searchParams.get("m") ?? "bundle";
      return new Response("ok");
    }
    if (url.pathname === "/__proto415/down") {
      (globalThis as { __proto415Down?: boolean }).__proto415Down = url.searchParams.get("v") === "1";
      return new Response("ok");
    }
    if (url.pathname === "/__proto415/stats") {
      const stats = { ...partialStats() };
      if (url.searchParams.has("reset")) resetPartialStats();
      return Response.json(stats);
    }
    if (url.pathname === "/__proto415/store") {
      const run = url.searchParams.get("run") ?? "";
      return env.RUN.get(env.RUN.idFromName(run)).fetch(new Request("http://x/__proto415/store"));
    }
    if (url.pathname !== SEED_PATH || request.method !== "POST") {
      return host.fetch(request, env);
    }
    let written = 0;
    for (const [run, batch] of splitBatch(await request.text(), routeOf)) {
      const object = run
        ? env.RUN.get(env.RUN.idFromName(run))
        : env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"));
      const response = await object.fetch(
        new Request(`http://seed${SEED_PATH}`, { method: "POST", body: batch }),
      );
      const text = await response.text();
      if (!response.ok) return new Response(text, { status: response.status });
      written += Number(text);
    }
    return new Response(String(written));
  },
};
