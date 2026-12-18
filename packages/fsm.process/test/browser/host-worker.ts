// A tab's browser engine host (createBrowserEngineHost), as an app's page Worker runs it: the
// runs on OPFS (in the folder `dir` the test gives, shared by its Workers as tabs of one origin
// share OPFS), one real Web Lock per run. The test page asks it to start with a library
// ({ library, dir }: it answers { resumed }), to start Expense ({ start: true }: { run }) and to
// cancel a run ({ cancel }: { cancelled: status }).
import { createBrowserEngineHost } from "../../src/adapters/browser/index.ts";
import type { EngineApi } from "../../src/debug/index.ts";
import { opfsRunStore, type ProcessBundle } from "../../src/index.ts";

const user = { kind: "person" as const, id: "me" };

let api: EngineApi | undefined;

self.onmessage = async (event: MessageEvent) => {
  const { library, dir, start, cancel } = event.data as {
    library?: ProcessBundle[];
    dir?: string;
    start?: boolean;
    cancel?: string;
  };
  try {
    if (library && dir) {
      const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, {
        create: true,
      });
      const host = await createBrowserEngineHost({
        actor: user,
        bundles: library,
        runStore: await opfsRunStore({ root }),
      });
      api = host.api;
      self.postMessage({ resumed: { opened: host.resumed.opened, locked: host.resumed.locked } });
    }
    if (start && api) {
      const { run } = await api.start(user, { process: "Expense" });
      self.postMessage({ run });
    }
    if (cancel && api) {
      const { status } = await api.cancel(user, cancel);
      self.postMessage({ cancelled: status });
    }
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
