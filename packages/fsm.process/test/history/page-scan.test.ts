// Paging through a wide run (statewalker/statewalker-fsm#289): a page merges every instance's log
// by stamp. Each page opened every instance whose last entry came after the page's start: in a
// run of many interleaved children, every page re-read nearly every child's log, so a scan of the
// run by pages read pages × children logs. A page after a cut one opens an instance only once
// its next entry, known from the cut page, is due.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { prepareShape } from "../../src/conformance/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "../scenario-timeouts.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

describe("paging through a wide run", () => {
  it(
    "reads each instance's log a few times, not once per page",
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "fsm-page-scan-"));
      dirs.push(dir);
      const width = 32;
      const prepared = await prepareShape(
        { bundler: nodeBundler(), runStore: () => nodeRunStore(dir) },
        { width, depth: 1 },
      );
      for (const handle of prepared.handles) await handle.finished;
      const [run] = prepared.runIds;
      // A history of another engine: nothing of the run is cached yet.
      const { history } = prepared.setup.another();
      const work = prepared.work;
      const reads = work.reads;
      let entries = 0;
      let pages = 0;
      let since: string | undefined;
      for (;;) {
        const page = await history.page(run, { ...(since ? { since } : {}), limit: 8 });
        entries += page.entries.length;
        pages++;
        if (!page.next) break;
        since = page.next;
      }
      const read = work.reads - reads;
      expect(pages).toBeGreaterThan(10);
      expect(entries).toBeGreaterThan(width * 4);
      // Each instance's folder name, its log chunks: a few reads each, whatever the pages.
      expect(read, `${read} reads in ${pages} pages`).toBeLessThan((width + 1) * 6);
    },
    SCENARIO_TIMEOUT,
  );
});
