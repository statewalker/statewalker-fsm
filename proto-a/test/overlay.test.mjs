import assert from "node:assert/strict";
import { test } from "node:test";
import { GitOverlayFiles, collect } from "../src/git-overlay-files.mjs";
import { memBackend, filesBackend } from "../src/backends.mjs";

const enc = new TextEncoder();
const dec = new TextDecoder();
const text = async (f, p) => dec.decode(await collect(f.read(p)));

for (const mode of ["eager", "buffered"]) {
  for (const kind of ["mem", "files"]) {
    test(`${kind}/${mode}: overlay over HEAD, one commit per step`, async () => {
      const b = kind === "mem" ? await memBackend() : await filesBackend(`/tmp/claude-0/s/731387645006/scratchpad/proto-a/tmp/t-${mode}`);
      const f = await new GitOverlayFiles(b.history, { mode }).open();
      await f.write("/a/b/c.txt", [enc.encode("one")]);
      await f.append("/a/log.jsonl", enc.encode("1\n"));
      assert.equal(await text(f, "/a/b/c.txt"), "one");
      assert.deepEqual((await Array.fromAsync(f.list("/a"))).map((e) => [e.name, e.kind]), [["b", "directory"], ["log.jsonl", "file"]]);
      const c1 = await f.commit("step 1");
      assert.ok(c1);
      assert.equal(f.dirty, false);
      await f.append("/a/log.jsonl", enc.encode("2\n"));
      assert.equal(await text(f, "/a/log.jsonl"), "1\n2\n");
      await f.copy("/a/b", "/x/y");
      await f.remove("/a/b");
      assert.equal(await f.exists("/a/b/c.txt"), false);
      assert.equal(await text(f, "/x/y/c.txt"), "one");
      await f.write("/a/b/d.txt", [enc.encode("d")]); // write under a removed folder
      assert.deepEqual((await Array.fromAsync(f.list("/a/b"))).map((e) => e.name), ["d.txt"]);
      await f.commit("step 2");
      const g = await new GitOverlayFiles(b.history, { mode }).open();
      assert.equal(await text(g, "/a/log.jsonl"), "1\n2\n");
      assert.equal(await text(g, "/x/y/c.txt"), "one");
      assert.equal(await g.exists("/a/b/c.txt"), false);
      assert.equal(await text(g, "/a/b/d.txt"), "d");
      assert.deepEqual((await Array.fromAsync(g.list("/", { recursive: true }))).map((e) => e.path),
        ["/a", "/a/b", "/a/b/d.txt", "/a/log.jsonl", "/x", "/x/y", "/x/y/c.txt"]);
      assert.equal((await g.stats("/a/log.jsonl")).size, 4);
      const msgs = []; for await (const c of g.commitLog()) msgs.push(c.message.trim());
      assert.deepEqual(msgs, ["step 2", "step 1"]);
      b.cleanup();
    });
  }
}
