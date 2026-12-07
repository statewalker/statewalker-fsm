// What the bare shared-commands bus gives, without the hub: the reasons approach B needs one.
import { Command, Commands, passthrough } from "@statewalker/shared-commands";
import { describe, expect, it } from "vitest";

const Ask = Command.required("test:ask")
  .input(passthrough<string>())
  .output(passthrough<string>())
  .build();

describe("the bare bus", () => {
  it("lets one listener claim: a second view listening the same way never sees the call", () => {
    const commands = Commands.create();
    const seen: string[] = [];
    commands.listen(Ask, () => {
      seen.push("first");
      return true;
    });
    commands.listen(Ask, () => {
      seen.push("second");
      return true;
    });
    commands.call(Ask, "q");
    expect(seen).toHaveLength(1);
  });

  it("keeps no record of open calls: a listener added later does not see one", () => {
    const commands = Commands.create();
    commands.listen(Ask, () => true);
    commands.call(Ask, "q");
    const late: string[] = [];
    commands.listen(Ask, (cmd) => {
      late.push(cmd.payload);
    });
    expect(late).toEqual([]);
  });

  it("ignores a second resolve silently: its sender is not told", async () => {
    const commands = Commands.create();
    let held: { resolve(v: string): void; settled: boolean } | undefined;
    commands.listen(Ask, (cmd) => {
      held = cmd;
      return true;
    });
    const call = commands.call(Ask, "q");
    held?.resolve("first");
    expect(() => held?.resolve("second")).not.toThrow();
    expect(await call.promise).toBe("first");
    expect(held?.settled).toBe(true); // the only signal: a view must check before answering
  });
});
