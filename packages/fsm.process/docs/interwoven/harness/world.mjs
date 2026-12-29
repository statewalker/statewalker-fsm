// The outside world of one case, the same for all designs: simulated time, events that come in, operations that
// may be busy, lose their answer, or see the machine stop. What the systems and people do is in processes/<p>/world.mjs.
import { ms, START } from "./time.mjs";

export function createWorld(play, scenario) {
  const records = []; // every operation that took effect: { at, op, input, answer }
  const heard = []; // every event delivered: { at, type, payload }
  const queue = []; // events to come
  const known = new Map(); // answers by key
  const counts = {};
  const faults = (scenario.faults ?? []).map((f) => ({ ...f }));
  let now = START;
  let n = 0;
  let onStop = () => {};
  const send = (after, type, payload) =>
    queue.push({ at: now + ms(after), n: ++n, id: `e${n}`, type, payload });
  const state = {};
  const does = play({ scenario, state, send, now: () => now });
  for (const e of scenario.events ?? []) {
    const at = START + ms(e.at);
    queue.push({ at, n: ++n, id: `e${n}`, type: e.type, payload: e.payload });
  }
  /** Takes effect once for a key. Throws when no answer comes. */
  async function call(op, input, key) {
    if (!does[op]) throw new Error(`there is no operation ${op}`);
    if (typeof key !== "string" || !key) throw new Error(`${op}: a call needs a key`);
    counts[op] = (counts[op] ?? 0) + 1;
    const f = faults.find((x) => x.op === op && x.nth === counts[op]);
    if (f?.play === "busy") throw new Error(`${op}: busy, try again later`);
    const sent = JSON.parse(JSON.stringify(input ?? {}));
    const k = `${op} ${key}`;
    let answer = known.get(k);
    if (!answer) {
      answer = does[op](sent);
      known.set(k, answer);
      records.push({ at: now, op, input: sent, answer });
    }
    if (f?.play === "lost") throw new Error(`${op}: no answer after 30 seconds`);
    if (f?.play === "stop") {
      onStop();
      return new Promise(() => {});
    }
    return structuredClone(answer);
  }
  return {
    call,
    records,
    heard,
    queue,
    state,
    get now() {
      return now;
    },
    set now(t) {
      now = Math.max(now, t);
    },
    onStop(f) {
      onStop = f;
    },
  };
}
