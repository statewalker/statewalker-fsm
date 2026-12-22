// The git layer's memory profile (statewalker-fsm#412): `webrunVcs({ memory })` hands webrun-vcs's
// `MemoryProfile` to every repository it opens (`createGitFilesBackend({ memory })`: the pack
// set's delta-base cache), to a bundle's `writePack` (the delta window and cache) and to its
// `importPack` (the resolved-base cache). Without a profile, webrun-vcs's defaults stay. The
// backends, `writePack` and `importPack` are webrun-vcs's own, observed as they are called.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it, vi } from "vitest";

type Observed = { packs?: { baseCache?: { limit: number } }; memory?: unknown };
const seen = vi.hoisted(() => ({
  backends: [] as Observed[],
  writes: [] as Array<Record<string, unknown>>,
  imports: [] as Array<Record<string, unknown>>,
}));

vi.mock("@statewalker/vcs-store-files", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@statewalker/vcs-store-files")>();
  return {
    ...actual,
    createGitFilesBackend: async (...args: Parameters<typeof actual.createGitFilesBackend>) => {
      const backend = await actual.createGitFilesBackend(...args);
      seen.backends.push(backend as Observed);
      return backend;
    },
  };
});

vi.mock("@statewalker/vcs-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@statewalker/vcs-core")>();
  return {
    ...actual,
    writePack: (...args: Parameters<typeof actual.writePack>) => {
      seen.writes.push({ ...(args[2] ?? {}) });
      return actual.writePack(...args);
    },
    importPack: (...args: Parameters<typeof actual.importPack>) => {
      seen.imports.push({ ...(args[2] ?? {}) });
      return actual.importPack(...args);
    },
  };
});

const { SMALL_HOST_MEMORY_PROFILE } = await import("@statewalker/vcs-core");
const { webrunVcs } = await import("../../src/adapters/vcs/index.ts");
const { DURABLE_OBJECT_MEMORY_PROFILE, RUN_GIT_PROTOCOL } = await import(
  "../../src/durable-object/index.ts"
);

const MiB = 1024 * 1024;
const encoder = new TextEncoder();
const T0 = Date.UTC(2026, 0, 1);

afterEach(() => {
  seen.backends.length = 0;
  seen.writes.length = 0;
  seen.imports.length = 0;
});

/**
 * A run repository of four commits, repacked, read, bundled and loaded into another folder, linked
 * as a worktree and unlinked, and served over git.
 */
async function exercise(vcs: ReturnType<typeof webrunVcs>) {
  const { bundle: bundleOf, unbundle, worktree, unlink, uploadPack } = vcs;
  if (!bundleOf || !unbundle || !worktree || !unlink || !uploadPack)
    throw new Error("webrunVcs bundles, links and serves");
  const files = new MemFilesApi();
  const repo = await vcs.open(files, "/runs/r1");
  for (let i = 0; i < 4; i++) {
    const path = `instances/root/data/${i % 2}.txt`;
    await files.write(`/runs/r1/${path}`, [encoder.encode(`version ${i}`)]);
    await repo.commit({ paths: [path], message: `c${i}`, time: T0 + i * 1000 });
  }
  expect(await repo.repack?.()).toBeDefined();
  const reader = await vcs.read(files, "/runs/r1");
  expect(reader).toBeDefined();
  const { bundle, lfs } = await bundleOf(files, "/runs/r1");
  await unbundle(files, "/runs/r2", bundle, lfs);
  await worktree(files, "/runs/r3", { repo: "/runs/r1", branch: "alt", name: "r3" });
  expect(await unlink(files, "/runs/r3")).toBe(true);
  // The run repository served over git (statewalker-fsm#490): its capabilities.
  const served = await uploadPack(
    files,
    "/runs/r1",
    new Request("http://run/git/info/refs?service=git-upload-pack", {
      headers: { "Git-Protocol": "version=2" },
    }),
    { filters: [RUN_GIT_PROTOCOL.filter] },
  );
  expect(served.status).toBe(200);
}

describe("the git layer under a memory profile", () => {
  it("opens every repository with its delta-base cache limit, and bundles and imports under it", async () => {
    const memory = { deltaBaseCache: 2 * MiB, keepOversizedBase: false, deltaWindow: 3 * MiB };
    await exercise(webrunVcs({ reflog: false, memory }));
    expect(seen.backends.length).toBeGreaterThanOrEqual(8);
    for (const backend of seen.backends) {
      expect(backend.packs?.baseCache?.limit).toBe(2 * MiB);
      expect(backend.memory).toEqual(memory);
    }
    expect(seen.writes.length).toBeGreaterThanOrEqual(2);
    for (const write of seen.writes) {
      expect(write.memory).toEqual(memory);
      expect(write.deltaSearch).toBe(true);
    }
    expect(seen.imports.length).toBe(1);
    for (const read of seen.imports) expect(read.memory).toEqual(memory);
  });

  it("writes bundles without a delta search when the profile turns it off", async () => {
    await exercise(webrunVcs({ reflog: false, memory: { deltaSearch: false } }));
    const bundle = seen.writes.at(-1);
    expect(bundle?.deltaSearch).toBe(false);
  });

  it("keeps webrun-vcs's defaults without a profile: a 96 MiB delta-base cache", async () => {
    await exercise(webrunVcs({ reflog: false }));
    for (const backend of seen.backends) {
      expect(backend.packs?.baseCache?.limit).toBe(96 * MiB);
      expect(backend.memory).toBeUndefined();
    }
  });
});

describe("DURABLE_OBJECT_MEMORY_PROFILE's git layer", () => {
  it("is webrun-vcs's profile for 128 MB hosts: 16 MiB delta-base cache, no oversized base kept", () => {
    const vcs = DURABLE_OBJECT_MEMORY_PROFILE.vcs;
    expect(vcs).toMatchObject(SMALL_HOST_MEMORY_PROFILE);
    expect(vcs.deltaBaseCache).toBe(16 * MiB);
    expect(vcs.keepOversizedBase).toBe(false);
  });
});
