// The Web Locks run lock: its port suite in Chromium, a lock held by a Worker, a stolen lease.
import { describe, expect, it } from "vitest";
import { webLocksRunLock } from "../../src/adapters/browser/index.ts";
import { runLockSuite } from "../../src/conformance/index.ts";

let tests = 0;
/** A lock-name prefix of its own per test: Web Locks are shared by the whole origin. */
const freshPrefix = () => `fsm-test-${Date.now().toString(36)}-${++tests}:`;

describe("run lock port: webLocksRunLock", () => {
  for (const test of runLockSuite.tests) {
    it(test.name, () => {
      const prefix = freshPrefix();
      // No ttl and no abandon: a Web Lock does not expire, it lives as long as its holder.
      return test.run({
        lock: () => webLocksRunLock({ prefix }),
        wait: (ms) => new Promise((r) => setTimeout(r, ms)),
      });
    });
  }
});

describe("webLocksRunLock", () => {
  it("a run held by a Worker is refused to the page, and free once the Worker is gone", async () => {
    const prefix = freshPrefix();
    const worker = new Worker(new URL("./lock-holder.ts", import.meta.url), { type: "module" });
    const held = await new Promise<boolean>((resolve, reject) => {
      worker.onerror = (e) => reject(new Error(e.message));
      worker.onmessage = (m) => resolve(m.data.held);
      worker.postMessage({ run: "r1", prefix });
    });
    expect(held).toBe(true);
    const lock = webLocksRunLock({ prefix });
    expect(await lock.acquire("r1")).toBeUndefined();
    worker.terminate();
    let lease: Awaited<ReturnType<typeof lock.acquire>>;
    for (let i = 0; i < 200 && !lease; i++) {
      lease = await lock.acquire("r1");
      if (!lease) await new Promise((r) => setTimeout(r, 10));
    }
    expect(lease?.held).toBe(true);
    await lease?.release();
  });

  it("a lease stolen by another context is lost: no longer held, onLost called once", async () => {
    const prefix = freshPrefix();
    const lease = await webLocksRunLock({ prefix }).acquire("r1");
    expect(lease?.held).toBe(true);
    let lost = 0;
    lease?.onLost(() => lost++);
    await navigator.locks.request(`${prefix}r1`, { steal: true }, async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(lease?.held).toBe(false);
    expect(lost).toBe(1);
    await lease?.release();
    expect(lost).toBe(1);
  });
});
