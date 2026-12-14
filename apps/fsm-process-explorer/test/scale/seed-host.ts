// The apps' workerd host with a seed route, for the scale tests only (statewalker-root#774):
// `POST /__seed` with a batch (store-transfer.ts) writes its files into the tenant's engine object
// through the object's own run store. The test restarts the host after seeding, so the engine
// starts over the seeded storage as it would over its own.
import host, { FsmEngine as AppEngine } from "../../workerd/host.ts";
import { SEED_PATH } from "./seed-route.ts";
import { writeBatch } from "./store-transfer.ts";

type Env = Parameters<typeof host.fetch>[1];

export class FsmEngine extends AppEngine {
  override async fetch(request: Request) {
    if (new URL(request.url).pathname !== SEED_PATH) return super.fetch(request);
    const written = await writeBatch(this.engine.store.files, await request.text());
    return new Response(String(written));
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === SEED_PATH && request.method === "POST") {
      return env.ENGINE.get(env.ENGINE.idFromName("default")).fetch(request);
    }
    return host.fetch(request, env);
  },
};
