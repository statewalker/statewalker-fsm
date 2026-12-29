import { change } from "../../lib/facts.ts";
const wait = () => new Promise((r) => setTimeout(r, Math.random() * 6));
/** Reads, waits a little, writes: so that the others can write in between. */
const slow = (shared) => ({
  async read(f) {
    const r = await shared.read(f);
    await wait();
    return r;
  },
  write: (...a) => shared.write(...a),
});
export async function Decide(ctx) {
  let asked = 0;
  await change({ shared: slow(ctx.shared) }, "race", "race", (r) => (asked++, r?.is ? r : { is: ctx.variables.word })); // the first wins
  await change(ctx, "tries", ctx.variables.id, () => asked);
}
