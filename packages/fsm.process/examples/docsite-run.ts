// DocSite's registered run (statewalker/statewalker-fsm#356): one real run, kept in git, that every
// later debugger session works on instead of calling the agents again. The fixture
// (processes/DocSite/examples/run/) holds the run's repository as a git bundle, its run index
// entry, and the bundles of the definitions it is pinned to, so it does not depend on the sources.
//
// `seedDocSiteRun(home)` unbundles it into a host's home and adds each scenario as an alternative
// of it: a branch `alternatives/<scenario>` of the same repository, restarted from a stamp of the
// run. With `agents: "recorded"` (the default: CI, the screenshots) the scenarios replay the agent
// calls the run recorded; with `agents: "live"` they call the host's agents (a real mode).
//
//   esbuild examples/docsite-run.ts --bundle --platform=node --format=esm --conditions=source \
//     --outfile=tmp/docsite-run.mjs && node tmp/docsite-run.mjs --export <home> <run> <fixture dir>
import { createReadStream } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { webrunVcs } from "../src/adapters/vcs/index.ts";
import type { AgentBinding } from "../src/core/index.ts";
import { singleUserPolicy } from "../src/core/index.ts";
import { runFolder, runIndexPath } from "../src/core/layout.ts";
import { createNodeHost, nodeRunStore } from "../src/node/index.ts";

export const DOCSITE_RUN_DIR = fileURLToPath(
  new URL("./processes/DocSite/examples/run", import.meta.url),
);

/** A scenario: an alternative of the registered run, from the step at `at`. */
export type DocSiteScenario = {
  id: string;
  at: string;
  about: string;
  /** Opens held, as a debugger that paused it left it: its proposals wait for a debugger. */
  paused?: boolean;
};

export type DocSiteRunFixture = {
  /** The registered run's id. */
  run: string;
  /** The definition hashes it is pinned to (their bundles are in `bundles/`). */
  pinned: string[];
  scenarios: DocSiteScenario[];
};

/** The person who owns the registered run and its scenarios, as on the CLI. */
export const DOCSITE_OWNER = { kind: "person" as const, id: "user" };

const MANIFEST = "run.json";
const REPOSITORY = "repository.bundle";
/** The run's LFS objects beside the bundle, one file per oid. */
const LFS = "lfs";
const INDEX_ENTRY = "index-entry.json";

/**
 * The id a test's attempt opens a scenario under: its own id on the first attempt (0), its own
 * copy on a retry (`seedDocSiteRun`'s `attempts`), so a retry finds the scenario as fresh as the
 * first attempt did, not as that attempt left it (#435).
 */
export function docSiteScenario(id: string, attempt = 0): string {
  return attempt === 0 ? id : `${id}-attempt-${attempt}`;
}

export async function readDocSiteFixture(dir = DOCSITE_RUN_DIR): Promise<DocSiteRunFixture> {
  return JSON.parse(await readFile(join(dir, MANIFEST), "utf8"));
}

/**
 * Seeds `home` (a Node host's home, not opened by a host yet) with the registered run and its
 * scenarios. With `attempts` above 1, each scenario is seeded once per attempt of a test that
 * changes it, under `docSiteScenario(id, attempt)`. Resolves with the fixture's manifest.
 */
export async function seedDocSiteRun(
  home: string,
  {
    agents = "recorded",
    dir = DOCSITE_RUN_DIR,
    attempts = 1,
  }: { agents?: "recorded" | "live"; dir?: string; attempts?: number } = {},
): Promise<DocSiteRunFixture> {
  const fixture = await readDocSiteFixture(dir);
  // The definitions the run is pinned to, as the host publishes them.
  for (const hash of fixture.pinned) {
    await cp(join(dir, "bundles", hash), join(home, "bundles", hash), { recursive: true });
  }
  // The run's repository, checked out into its run folder, and its run index entry.
  const store = nodeRunStore(home);
  const vcs = webrunVcs({ reflog: false });
  const unbundle = vcs.unbundle;
  if (!unbundle) throw new Error("the vcs layer cannot read bundles");
  const lfsDir = join(dir, LFS);
  const oids = await readdir(lfsDir).catch(() => [] as string[]);
  await unbundle(
    store.files,
    runFolder(fixture.run),
    createReadStream(join(dir, REPOSITORY)) as AsyncIterable<Uint8Array>,
    oids.map((oid) => ({
      oid,
      content: createReadStream(join(lfsDir, oid)) as AsyncIterable<Uint8Array>,
    })),
  );
  const entry = join(home, ...runIndexPath(fixture.run).split("/"));
  await mkdir(join(entry, ".."), { recursive: true });
  await writeFile(entry, await readFile(join(dir, INDEX_ENTRY)));
  // Each scenario: a branch of the run's repository, its agents bound to the recordings.
  const binding: AgentBinding | undefined =
    agents === "recorded" ? { default: "recorded" } : undefined;
  const host = await createNodeHost({
    home,
    actor: DOCSITE_OWNER,
    policy: singleUserPolicy(DOCSITE_OWNER),
  });
  try {
    for (const scenario of fixture.scenarios) {
      for (let attempt = 0; attempt < attempts; attempt++) {
        await host.history.alternative({
          run: fixture.run,
          at: scenario.at,
          alt: docSiteScenario(scenario.id, attempt),
          owner: DOCSITE_OWNER,
          ...(binding ? { agents: binding } : {}),
        });
      }
    }
  } finally {
    await host.close();
  }
  // A paused scenario's Run control, as a debugger leaves it (debug/run-controls.ts).
  for (const scenario of fixture.scenarios.filter((s) => s.paused)) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      const run = docSiteScenario(scenario.id, attempt);
      const control = join(home, "debug", "runs", run);
      await mkdir(control, { recursive: true });
      await writeFile(
        join(control, "control.json"),
        `${JSON.stringify({ layout: 1, run, paused: true, breakpoints: [] }, null, 2)}\n`,
      );
    }
  }
  return fixture;
}

/** Writes the fixture of `run` from `home` (its scenarios are kept from the fixture there). */
export async function exportDocSiteRun(home: string, run: string, dir = DOCSITE_RUN_DIR) {
  const store = nodeRunStore(home);
  const bundle = webrunVcs({ reflog: false }).bundle;
  if (!bundle) throw new Error("the vcs layer cannot write bundles");
  const entryText = await readFile(join(home, ...runIndexPath(run).split("/")), "utf8");
  const pinned = (JSON.parse(entryText).pinned as string[]) ?? [];
  const scenarios = await readDocSiteFixture(dir)
    .then((f) => f.scenarios)
    .catch(() => []);
  await mkdir(join(dir, "bundles"), { recursive: true });
  const written = await bundle(store.files, runFolder(run));
  await writeFile(join(dir, REPOSITORY), written.bundle);
  // LFS objects beside the bundle, one file each (statewalker-fsm#411).
  await rm(join(dir, LFS), { recursive: true, force: true });
  for await (const object of written.lfs) {
    await mkdir(join(dir, LFS), { recursive: true });
    await writeFile(join(dir, LFS, object.oid), object.content);
  }
  await writeFile(join(dir, INDEX_ENTRY), entryText);
  for (const hash of pinned) {
    await cp(join(home, "bundles", hash), join(dir, "bundles", hash), { recursive: true });
  }
  const manifest: DocSiteRunFixture = { run, pinned, scenarios };
  await writeFile(join(dir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  return { files: await readdir(dir) };
}

const at = process.argv.indexOf("--export");
if (at >= 0) {
  const [home, run, dir] = process.argv.slice(at + 1);
  await exportDocSiteRun(home, run, dir ?? DOCSITE_RUN_DIR);
}
