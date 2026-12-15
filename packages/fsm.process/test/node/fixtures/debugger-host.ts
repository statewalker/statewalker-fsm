// A Node host in a process of its own (test/node/killed-debugger.test.ts): starts run `d1` of the
// published `Steps` process paused in the home given as its argument, sets breakpoints, steps
// once and attaches a Debug session through its engine API, prints the session as JSON once all
// is stored, and stays up until it is killed.
import { singleUserPolicy } from "../../../src/index.ts";
import { createNodeHost } from "../../../src/node/index.ts";
import { killedLeaseTtl } from "./killed-lease.ts";

const me = { kind: "person" as const, id: "me" };
const host = await createNodeHost({
  home: process.argv[2] as string,
  actor: me,
  policy: singleUserPolicy(me),
  lease: { ttl: killedLeaseTtl },
});
const api = host.api.as(me);
await api.start({ process: "Steps", runId: "d1", paused: true });
const held = async () => {
  for (;;) {
    const state = await api.control("d1");
    if (state.status === "paused" && state.held.length) return state;
    await new Promise((r) => setTimeout(r, 5));
  }
};
await held();
await api.setBreakpoints("d1", [{ id: "atB", kind: "state", state: "B" }]);
await api.step("d1");
const control = await held();
const session = await api.attach("d1", { focus: "root", watches: ["state"] });
process.stdout.write(`${JSON.stringify({ control, session: session.id })}\n`);
setInterval(() => {}, 1_000);
