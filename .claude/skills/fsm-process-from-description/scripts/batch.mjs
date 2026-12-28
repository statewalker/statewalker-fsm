// Many scripted paths in one process: what check.sh does for a path, without starting Node seven times for it.
//
//   node batch.mjs <work> <cli bundle> <logs> <jobs> <path name>…
//
// It only ever says PASS: a path that ended where the path file says, with a trace the path's checks accept
// (trace.mjs, as in check.sh), gets its `<name>.result` and `.result.done`. Every other one is left as it was
// found, for check.sh to run on its own and say what is wrong. Each path has its own home, host and answers;
// $CHECK_PATH, which the stand-ins read, is the path's own through the async context.
import { AsyncLocalStorage } from "node:async_hooks";
import { execFile } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";

const [work, bundle, logs, jobs, ...names] = process.argv.slice(2);
const trace = join(dirname(fileURLToPath(import.meta.url)), "trace.mjs");
/** A path with no word for this long is not going to pass: check.sh finds out what it waits for. */
const QUIET = Number(process.env.BATCH_QUIET ?? 4000);
/** The most a path may take here, however much it says; and what a path told to stop has to do so. A path over
 * its time cannot be stopped from outside and slows the others down, so it ends the whole batch. */
const LIMIT = Number(process.env.BATCH_LIMIT ?? 20_000);
const GRACE = 5000;
const OVER = "over its time";

const own = new AsyncLocalStorage();
const real = process.env;
process.env = new Proxy(real, {
  get: (env, key) => own.getStore()?.[key] ?? env[key],
  has: (env, key) => key in (own.getStore() ?? {}) || key in env,
  getOwnPropertyDescriptor: (env, key) => {
    const mine = own.getStore()?.[key];
    if (mine === undefined) return Object.getOwnPropertyDescriptor(env, key);
    return { value: mine, writable: true, enumerable: true, configurable: true };
  },
});
const { main } = await import(pathToFileURL(bundle).href);

const run = (command, args, options = {}) =>
  new Promise((done) =>
    execFile(command, args, { maxBuffer: 1 << 26, ...options }, (error, stdout, stderr) =>
      done({ code: error ? (error.code ?? 1) : 0, out: `${stdout}${stderr}` }),
    ),
  );

/** Whether the path passes; its log, its path file and its trace are where check.sh puts them. */
async function passes(name) {
  const home = join(work, ".home", name);
  const world = join(home, "world");
  const at = (suffix) => join(logs, `${name}.${suffix}`);
  rmSync(home, { recursive: true, force: true });
  mkdirSync(home, { recursive: true });
  // the library as check.sh built it: a run of the home's own definitions, with nothing built again
  cpSync(join(work, ".home/_build"), home, { recursive: true });
  let log = "";
  if (existsSync(join(work, "fixtures"))) {
    cpSync(join(work, "fixtures"), world, { recursive: true });
    if (existsSync(join(world, "bin")))
      for (const f of readdirSync(join(world, "bin"))) chmodSync(join(world, "bin", f), 0o755);
    if (existsSync(join(world, "setup.sh")))
      log += (await run("sh", ["setup.sh"], { cwd: world, env: { ...real, WORK: work } })).out;
  }
  const text = readFileSync(join(work, "paths", `${name}.json`), "utf8")
    .split("$FIXTURES")
    .join(world)
    .replace(/"\$NOW([+-]\d+)?"/g, (_, d) => String(Date.now() + Number(d ?? 0)));
  writeFileSync(at("path.json"), text);
  const path = JSON.parse(text);

  const stdin = new PassThrough();
  let quiet;
  let late;
  let gaveUp;
  const over = new Promise((_, reject) => {
    gaveUp = () => reject(new Error(OVER));
  });
  const limit = setTimeout(gaveUp, LIMIT);
  const stop = () => {
    late ??= setTimeout(gaveUp, GRACE);
    stdin.end("quit\n");
  };
  const heard = (chunk) => {
    log += chunk;
    clearTimeout(quiet);
    quiet = setTimeout(stop, QUIET);
    if (/^run [0-9a-f-]+: ended \(|^ *refused:|^error: /m.test(chunk)) stop();
  };
  heard("");
  const args = [
    "run",
    path.process,
    "--answers",
    at("path.json"),
    "--params",
    JSON.stringify(path.params ?? {}),
  ];
  const env = {
    CHECK_PATH: name,
    PATH: `${join(world, "bin")}:${real.PATH}`,
    GIT_CEILING_DIRECTORIES: dirname(work),
    FSM_LIBRARY: join(work, "processes"),
  };
  const ended = own.run(env, () =>
    main([...args, "--home", home, "--agent", "scripted"], {
      cwd: process.cwd(),
      stdout: heard,
      stderr: heard,
      stdin,
    }),
  );
  try {
    await Promise.race([ended, over]);
  } finally {
    for (const timer of [quiet, late, limit]) clearTimeout(timer);
  }
  writeFileSync(at("txt"), log);
  const end = [...log.matchAll(/^run [0-9a-f-]+: ended \(([a-zA-Z]*)\)/gm)].at(-1)?.[1];
  if (end !== path.expect) return undefined;
  const recorded = await run(process.execPath, [trace, "record", home, at("trace.json"), world]);
  const checked = await run(process.execPath, [trace, "check", at("path.json"), at("trace.json")]);
  writeFileSync(at("txt"), `${log}${recorded.out}${checked.out}`);
  return recorded.code || checked.code ? undefined : end;
}

const queue = [...names];
await Promise.all(
  Array.from({ length: Number(jobs) }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const end = await passes(name).catch((error) => {
        if (error.message !== OVER) return undefined;
        console.log(`stopped: ${name} is ${OVER}; the paths without a PASS are left`);
        process.exit(0);
      });
      console.log(`${end === undefined ? "left" : "PASS"} ${name}`);
      if (end === undefined) continue;
      writeFileSync(join(logs, `${name}.result`), `PASS       ${name} (${end})\n`);
      writeFileSync(join(logs, `${name}.result.done`), "");
    }
  }),
);
process.exit(0);
