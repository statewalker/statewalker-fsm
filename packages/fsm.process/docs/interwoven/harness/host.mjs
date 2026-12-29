// The host: delivers events at least once, one at a time, wakes the design when something of its own is due, and
// starts it again after a stop. A design's runtime is { handle(event), tick(), wake(), restart(), dump() }.
import { ms, START } from "./time.mjs";
import { createWorld } from "./world.mjs";

const TRIES = 10;
/** After a try that failed: 10 s, 20 s, 40 s and so on. */
export const backoff = (tries) => 10_000 * 2 ** (tries - 1);
const settled = () => new Promise((r) => setImmediate(r));

export async function playCase({ play, silent, scenario, runtime, until = "200 days" }) {
  const world = createWorld(play, scenario);
  let halted;
  let stops = 0;
  const env = {
    now: () => world.now,
    call: (op, input, key) => world.call(op, input, key),
  };
  const problems = [];
  const rt = await runtime(env, (p) => problems.push(p));
  world.onStop(() => {
    stops++;
    halted?.();
  });
  /** Runs one piece of the design's work; true when it went through. */
  const guard = async (work) => {
    const stop = new Promise((r) => {
      halted = () => r("stopped");
    });
    const end = Promise.resolve()
      .then(work)
      .then(
        () => "ok",
        (e) => e,
      );
    let out = await Promise.race([end, stop]);
    if (out === "stopped") {
      await settled();
      await rt.restart();
      out = "stopped";
    }
    return out;
  };
  const retry = []; // events to deliver again
  const last = START + ms(until);
  const stopAt = Number(scenario.until ?? Infinity); // a case left as it stands, to be looked at
  for (let i = 0; i < 100_000; i++) {
    const due = [...retry, ...world.queue].sort((a, b) => a.at - b.at || a.n - b.n)[0];
    const wake = rt.wake() ?? Infinity;
    const next = Math.min(due?.at ?? Infinity, wake);
    if (next === Infinity || next > last || next > stopAt) break;
    world.now = next;
    // what the design itself has due comes first
    if (wake <= world.now) {
      const out = await guard(() => rt.tick());
      if (out !== "ok" && out !== "stopped") problems.push(`tick: ${out.message}`);
      if ((rt.wake() ?? Infinity) <= wake && out !== "stopped") {
        problems.push("the design's own clock does not go on");
        break;
      }
      continue;
    }
    const from = retry.includes(due) ? retry : world.queue;
    from.splice(from.indexOf(due), 1);
    if (silent?.(world.state, due)) continue;
    if (!due.tries) world.heard.push({ at: world.now, type: due.type, payload: due.payload });
    const event = structuredClone({
      id: due.id,
      type: due.type,
      payload: due.payload,
      at: world.now,
    });
    let out = await guard(() => rt.handle(event));
    if (out === "stopped") out = await guard(() => rt.handle(event));
    if (out !== "ok") {
      due.tries = (due.tries ?? 0) + 1;
      if (due.tries >= TRIES) problems.push(`gave up on ${due.type}: ${out.message ?? out}`);
      else {
        if (due.tries === 3) problems.push(`trouble with ${due.type}: ${out.message ?? out}`);
        retry.push({ ...due, at: world.now + backoff(due.tries) });
      }
    }
  }
  return {
    records: world.records,
    heard: world.heard,
    problems,
    stops,
    dump: rt.dump(),
    state: world.state,
  };
}
