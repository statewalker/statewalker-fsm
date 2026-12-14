// A Node host in a process of its own (test/node/killed-host.test.ts): starts run `m1` of the
// published `Mailbox` process in the home given as its argument, prints `armed` once its trigger
// is armed, and stays up until it is killed.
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
const run = await host.start("Mailbox", { runId: "m1" });
for (;;) {
  if (run.handle.snapshot()[0].triggers?.some((r) => r.state === "Wait" && r.armed)) break;
  await new Promise((r) => setTimeout(r, 5));
}
// The step that armed it is recorded before the trigger is evaluated: let the history write it.
await run.settle({ idle: 50 });
process.stdout.write("armed\n");
setInterval(() => {}, 1_000);
