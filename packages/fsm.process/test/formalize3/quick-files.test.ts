// The explorer's files in memory answer as the store they extend does, whatever is done to them.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { QuickFiles } from "../../docs/from-description-to-run/formalize3/compiler/quick-files.ts";

it("answers as the store it extends, over many random calls", async () => {
  let seed = 7;
  const pick = <T>(xs: T[]): T => {
    seed = (seed * 48271) % 2147483647;
    return xs[seed % xs.length];
  };
  const names = ["a", "b", "ab"];
  const path = () => {
    const parts = Array.from({ length: pick([1, 2, 2, 3]) }, () => pick(names));
    return pick(["/", "/", "", "/./"]) + parts.join("/") + pick(["", "", "", "/"]);
  };
  for (let round = 0; round < 60; round++) {
    const stores = [new MemFilesApi(), new QuickFiles()];
    for (let i = 0; i < 60; i++) {
      const [call, a, b] = [
        pick([
          "write",
          "write",
          "create",
          "mkdir",
          "move",
          "move",
          "remove",
          "stats",
          "exists",
          "list",
        ]),
        path(),
        path(),
      ];
      const said = await Promise.all(
        stores.map(async (s) => {
          const text = [new TextEncoder().encode(`${i}`)];
          if (call === "write") {
            // a file under a file is no use of a store
            if (!(await s.stats(a))) await s.createExclusive(a, text);
            else if ((await s.stats(a))?.kind === "file") await s.write(a, text);
            return "written";
          }
          if (call === "create") return s.createExclusive(a, text);
          if (call === "mkdir") {
            // the store takes a folder below a file, which no real one does and nobody asks for
            const up = a.split("/").filter((x) => x && x !== ".");
            for (let n = 1; n <= up.length; n++)
              if ((await s.stats(up.slice(0, n).join("/")))?.kind === "file") return "a file";
            return s.mkdir(a);
          }
          if (call === "move") return s.move(a, b);
          if (call === "remove") return s.remove(a);
          if (call === "exists") return s.exists(a);
          if (call === "list") {
            const found: string[] = [];
            for await (const x of s.list(a)) found.push(`${x.kind} ${x.name} ${x.path}`);
            return found;
          }
          return (await s.stats(a))?.kind;
        }),
      );
      expect([call, a, b, said[1]]).toEqual([call, a, b, said[0]]);
      const all = await Promise.all(
        stores.map(async (s) => {
          const out: string[] = [];
          for await (const x of s.list("/", { recursive: true })) {
            let text = "";
            if (x.kind === "file")
              for await (const c of s.read(x.path)) text += new TextDecoder().decode(c);
            out.push(`${x.kind} ${x.path} ${text}`);
          }
          return out;
        }),
      );
      expect(all[1]).toEqual(all[0]);
    }
  }
});
