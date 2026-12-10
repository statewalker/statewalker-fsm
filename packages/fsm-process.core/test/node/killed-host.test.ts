// A change made while a run's host was down (killed, SIGKILL) fires the run's trigger once another
// host loads the run (statewalker-root#693).
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { afterAll, describe, expect, it } from "vitest";
import { buildLibrary, dataFolder, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../src/node/index.ts";

const me = { kind: "person" as const, id: "me" };
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const dirs: string[] = [];
afterAll(async () => {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** Mailbox: its one leaf waits for a file in its inbox (a subscription), then the run ends. */
function mailboxLibrary(): Record<string, string> {
  return {
    "Mailbox/process.json": file({ name: "Mailbox", version: 1, description: "Wait for mail." }),
    "Mailbox/process.fsm.json": file({
      key: "Mailbox",
      description: "Wait for mail.",
      outcome: "Mail arrived.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "received", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait for a file.",
          outcome: "A file arrived.",
          events: { received: "A file arrived in the inbox." },
        },
      ],
    }),
    "Mailbox/triggers/wait.ts": [
      `import { watchFolder } from "@statewalker/fsm-process.core/triggers";`,
      `export const Wait = watchFolder("/inbox", { added: "received" });`,
      ``,
    ].join("\n"),
  };
}

/** The host script as one ES module runnable by Node (as scripts/cli.mjs bundles the CLI). */
async function bundleHost(dir: string) {
  const outfile = join(dir, "host.mjs");
  const esbuildPath = fileURLToPath(import.meta.resolve("esbuild"));
  await build({
    entryPoints: [fileURLToPath(new URL("./fixtures/mailbox-host.ts", import.meta.url))],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    conditions: ["source"],
    plugins: [
      {
        name: "esbuild-by-path",
        setup(b) {
          b.onResolve({ filter: /^esbuild$/ }, () => ({ path: esbuildPath, external: true }));
        },
      },
    ],
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    logLevel: "warning",
  });
  return outfile;
}

describe("a run whose host was killed", { timeout: 60_000 }, () => {
  it("sees a file written into its inbox while no host ran it, once another host loads it", async () => {
    const home = await mkdtemp(join(tmpdir(), "fsm-killed-"));
    const scratch = await mkdtemp(join(tmpdir(), "fsm-killed-bin-"));
    dirs.push(home, scratch);
    const built = await buildLibrary(mailboxLibrary(), { bundler: nodeBundler() });
    expect(built.issues).toEqual([]);
    const publisher = await createNodeHost({ home, actor: me, policy: singleUserPolicy(me) });
    await publisher.publish(built.bundles);
    await publisher.close();

    // The first host, in a process of its own: it starts the run, then is killed.
    const child = spawn(process.execPath, [await bundleHost(scratch), home], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let err = "";
    child.stderr.on("data", (d) => {
      err += d;
    });
    await new Promise<void>((resolve, reject) => {
      child.stdout.on("data", (d) => {
        if (String(d).includes("armed")) resolve();
      });
      child.on("exit", (code) => reject(new Error(`the host exited (${code}): ${err}`)));
    });
    const exited = new Promise((r) => child.on("exit", r));
    child.kill("SIGKILL");
    await exited;

    // While no host runs it, a file arrives in its inbox.
    const inbox = join(home, ...dataFolder("m1", "root").split("/"), "inbox");
    await mkdir(inbox, { recursive: true });
    await writeFile(join(inbox, "a.txt"), "mail");

    // Another host: it resumes the run once the killed host's lease expired.
    await new Promise((r) => setTimeout(r, 1_200));
    const next = await createNodeHost({
      home,
      actor: me,
      policy: singleUserPolicy(me),
      lease: { ttl: 1_000 },
    });
    try {
      const run = await next.open("m1");
      expect(await run.handle.finished).toEqual({ status: "completed", event: "received" });
    } finally {
      await next.close();
    }
  });
});
