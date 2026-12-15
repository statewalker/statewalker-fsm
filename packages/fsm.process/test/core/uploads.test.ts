// Uploads: files sent for a files request are staged outside the run repository, checked while
// they stream, and moved into the instance's inputs/<request id>/ by the answer that names them.
import { describe, expect, it } from "vitest";
import {
  type AccessPolicy,
  type Actor,
  type Answer,
  FileTransferError,
  type ManualClock,
  type RunStore,
  type UploadCheck,
} from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const reader: Actor = { kind: "person", id: "reader" };
const bytes = (text: string) => new TextEncoder().encode(text);
async function* chunks(...parts: string[]) {
  for (const p of parts) yield bytes(p);
}
const sha256 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(text)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
async function readText(store: RunStore, path: string) {
  let s = "";
  for await (const b of store.files.read(path)) s += new TextDecoder().decode(b);
  return s;
}
async function listAll(store: RunStore, path: string) {
  const out: string[] = [];
  if (!(await store.files.exists(path))) return out;
  for await (const f of store.files.list(path, { recursive: true }))
    if (f.kind === "file") out.push(f.path);
  return out.sort();
}

/** `Collect` opens a form for scans (files); its trigger keeps the answer in `variables.answer`. */
function scansLibrary(ask: Record<string, unknown> = {}) {
  return library(
    [
      {
        key: "Collect",
        events: { done: "Collected." },
        outputs: { variables: [{ name: "answer" }] },
        asks: { scans: { kind: "files", message: "Upload the scans", ...ask } },
      },
    ],
    [
      ["", "*", "Collect"],
      ["Collect", "done", ""],
    ],
    {
      "handlers/main/collect.ts": `export function Collect(ctx: any) {\n  ctx.form("scans");\n}\n`,
      // The trigger keeps the answer (accepted or declined) with who answered and uploaded.
      "triggers/collect.ts": [
        `export const Collect = { watch: ["form:scans"], observe: (d: any) => {`,
        `  const f = d.get("form:scans");`,
        `  if (f?.status !== "answered" && f?.status !== "declined") return undefined;`,
        `  const { answeredBy, answeredAt, uploadedBy } = f;`,
        `  return { event: "done", assign: { answer: { ...f.answer, answeredBy, answeredAt, uploadedBy } } };`,
        `} };`,
        ``,
      ].join("\n"),
    },
  );
}

const address = { instance: "root", state: "Collect", key: "scans" };

async function started(
  ask: Record<string, unknown> = {},
  setup: Parameters<typeof engineFor>[1] = {},
) {
  const t = await engineFor(scansLibrary(ask), { policy: everyone, ...setup });
  const run = await t.engine.start({ process: t.hash, actor: user, runId: "r1" });
  const data = t.engine.data("r1");
  if (!data) throw new Error("no run data");
  await until(() => data.list().length === 1);
  const upload = (name: string, type: string, parts: string[], size?: number, actor = user) =>
    t.engine.uploadFile(
      { run: "r1", address, field: "files", name, type, size: size ?? parts.join("").length },
      chunks(...parts),
      actor,
    );
  return { ...t, run, data, upload };
}

const refused = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof FileTransferError) return e.code;
    throw e;
  }
  throw new Error("not refused");
};

describe("uploads", () => {
  it("two files answers at once: the loser moves nothing, the winner's file is its own", async () => {
    const { upload, data, run, runStore } = await started();
    const other: Actor = { kind: "person", id: "other" };
    const mine = await upload("a.pdf", "application/pdf", ["AAAA-from-me"]);
    const theirs = await upload("a.pdf", "application/pdf", ["BBBB-from-other"], undefined, other);
    const [first, second] = await Promise.all([
      data.answer(address, { action: "accept", value: { files: [mine] } }, user),
      data.answer(address, { action: "accept", value: { files: [theirs] } }, other),
    ]);
    expect(first).toEqual({ accepted: true });
    expect(second).toMatchObject({ accepted: false });
    await run.finished;
    const inputs = await listAll(runStore, "/runs/r1/instances/root/inputs");
    expect(inputs).toEqual(["/runs/r1/instances/root/inputs/scans/a.pdf"]);
    expect(await readText(runStore, inputs[0])).toBe("AAAA-from-me");
  });

  it("stages an upload outside the run repository, checked while it streams", async () => {
    const { upload, runStore } = await started();
    const staged = await upload("a.pdf", "application/pdf", ["%PDF", "-1.7"]);
    expect(staged).toEqual({
      upload: expect.any(String),
      name: "a.pdf",
      type: "application/pdf",
      size: 8,
      hash: await sha256("%PDF-1.7"),
    });
    expect((await listAll(runStore, "/runs/r1")).filter((p) => p.includes("a.pdf"))).toEqual([]);
  });

  it("an answer naming uploads moves them to inputs/<request id>/ and gives their references", async () => {
    const { upload, data, run, runStore } = await started();
    const a = await upload("a.pdf", "application/pdf", ["%PDF-1.7"]);
    const b = await upload("notes.txt", "text/plain", ["hello"]);
    expect(
      await data.answer(address, { action: "accept", value: { files: [a, b] } }, user),
    ).toEqual({ accepted: true });
    await run.finished;
    const answer = run.snapshot()[0].variables.answer as Answer;
    expect(answer).toMatchObject({
      action: "accept",
      value: {
        files: [
          {
            uri: "run:root/inputs/scans/a.pdf",
            name: "a.pdf",
            size: 8,
            type: "application/pdf",
            hash: a.hash,
          },
          {
            uri: "run:root/inputs/scans/notes.txt",
            name: "notes.txt",
            size: 5,
            type: "text/plain",
            hash: b.hash,
          },
        ],
      },
    });
    expect(await readText(runStore, "/runs/r1/instances/root/inputs/scans/notes.txt")).toBe(
      "hello",
    );
    expect(await listAll(runStore, "/uploads")).toEqual([]);
  });

  it("names that repeat are kept apart", async () => {
    const { upload, data, run } = await started();
    const a = await upload("a.txt", "text/plain", ["1"]);
    const b = await upload("a.txt", "text/plain", ["2"]);
    await data.answer(
      address,
      { action: "accept", value: { files: [{ upload: a.upload }, { upload: b.upload }] } },
      user,
    );
    await run.finished;
    const answer = run.snapshot()[0].variables.answer as { value: { files: { uri: string }[] } };
    expect(answer.value.files.map((f) => f.uri)).toEqual([
      "run:root/inputs/scans/a.txt",
      "run:root/inputs/scans/a-2.txt",
    ]);
  });

  it.each([
    [
      "a file over the request's maxSize, at the start",
      { maxSize: 4 },
      ["12345"],
      undefined,
      "too-large",
    ],
    ["a stream longer than declared, cut off", {}, ["12345", "6789"], 5, "size-mismatch"],
    ["a stream shorter than declared", {}, ["123"], 5, "size-mismatch"],
    ["a type the request does not accept", { accept: ["image/*"] }, ["x"], undefined, "type"],
  ])("refuses %s", async (_name, ask, parts, size, code) => {
    const { upload, runStore } = await started(ask);
    expect(await refused(upload("a.pdf", "application/pdf", parts, size))).toBe(code);
    expect(await runStore.files.exists("/uploads/r1")).toBe(false);
  });

  it.each([".git", ".GIT", ".gitattributes", ".gitmodules", "dir/.Git"])(
    "refuses a name git reserves: %s",
    async (name) => {
      const { upload } = await started();
      expect(await refused(upload(name, "text/plain", ["x"]))).toBe("invalid");
    },
  );

  it("concurrent uploads together stay under the per-request ceiling", async () => {
    const { upload } = await started({}, { fileCeilings: { perRequest: 10 } });
    const results = await Promise.allSettled([
      upload("a.txt", "text/plain", ["12345678"]),
      upload("b.txt", "text/plain", ["12345678"]),
      upload("c.txt", "text/plain", ["12345678"]),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    // A failed upload frees what it reserved.
    const { upload: again } = await started({}, { fileCeilings: { perRequest: 10 } });
    expect(await refused(again("big.txt", "text/plain", ["123"], 20))).toBe("too-large");
    await again("ok.txt", "text/plain", ["123456789"]);
  });

  it("the recorded answer names who uploaded each file", async () => {
    const { upload, data, run } = await started();
    const a = await upload("a.txt", "text/plain", ["x"], undefined, reader);
    await data.answer(address, { action: "accept", value: { files: [a] } }, user);
    await run.finished;
    const answer = run.snapshot()[0].variables.answer as Answer & {
      uploadedBy?: Record<string, Actor>;
    };
    expect(answer.answeredBy).toEqual(user);
    expect(answer.uploadedBy).toEqual({ "run:root/inputs/scans/a.txt": reader });
  });

  it("applies the host's ceilings, which a request may only lower", async () => {
    const { upload } = await started(
      { maxSize: 1000 },
      { fileCeilings: { maxSize: 4, perRequest: 6 } },
    );
    expect(await refused(upload("a.txt", "text/plain", ["12345"]))).toBe("too-large");
    await upload("a.txt", "text/plain", ["1234"]);
    // The request's uploads together may not pass the per-request ceiling.
    expect(await refused(upload("b.txt", "text/plain", ["123"]))).toBe("too-large");
  });

  it("cuts a stream off at the ceiling even when it declared less", async () => {
    const { upload } = await started({}, { fileCeilings: { maxSize: 4 } });
    expect(await refused(upload("a.txt", "text/plain", ["12", "345"], 2))).toBe("size-mismatch");
  });

  it("the upload check may refuse an upload before it is staged", async () => {
    const seen: string[] = [];
    const uploadCheck: UploadCheck = {
      async check(upload, content) {
        let text = "";
        for await (const b of content) text += new TextDecoder().decode(b);
        seen.push(`${upload.name}:${text}`);
        return text.includes("EICAR") ? { ok: false, reason: "malware" } : { ok: true };
      },
    };
    const { upload, runStore } = await started({}, { uploadCheck });
    await upload("ok.txt", "text/plain", ["fine"]);
    const e = upload("bad.txt", "text/plain", ["EICAR"]);
    expect(await refused(e)).toBe("refused");
    expect(seen).toEqual(["ok.txt:fine", "bad.txt:EICAR"]);
    // Staged files are named by random ids: only ok.txt's content and its record are there.
    expect((await listAll(runStore, "/uploads")).filter((p) => p.endsWith(".bin"))).toHaveLength(1);
  });

  it("uploads are checked as answering: run.answer and the addressee", async () => {
    const policy: AccessPolicy = {
      can: (a, act) => act !== "run.answer" || a.id !== "reader",
      hasRole: () => false,
    };
    const { upload } = await started({}, { policy });
    expect(await refused(upload("a.txt", "text/plain", ["x"], undefined, reader))).toBe(
      "not-writable",
    );
  });

  it.each([
    ["no such request", { ...address, key: "nope" }, "files", "gone"],
    ["a field that is not the files", address, "other", "invalid"],
  ])("refuses an upload to %s", async (_name, at, field, code) => {
    const { engine } = await started();
    const p = engine.uploadFile(
      { run: "r1", address: at, field, name: "a", type: "text/plain", size: 1 },
      chunks("x"),
      user,
    );
    expect(await refused(p)).toBe(code);
  });

  it("unused uploads expire after 24 h: an answer may no longer name them", async () => {
    const { upload, data, clock, engine, runStore } = await started();
    const old = await upload("a.txt", "text/plain", ["x"]);
    (clock as unknown as ManualClock).advance(24 * 3600_000 + 1);
    await engine.expireUploads();
    expect(await listAll(runStore, "/uploads")).toEqual([]);
    expect(
      await data.answer(address, { action: "accept", value: { files: [old] } }, user),
    ).toMatchObject({
      accepted: false,
      refusal: "invalid",
    });
  });

  it("a declined request drops its uploads at once", async () => {
    const { upload, data, run, runStore } = await started();
    await upload("a.txt", "text/plain", ["x"]);
    await data.answer(address, { action: "decline", reason: "no scans" }, user);
    await run.finished;
    expect(await listAll(runStore, "/uploads")).toEqual([]);
  });

  it("an answer may only name uploads of its own request", async () => {
    const { data } = await started();
    expect(
      await data.answer(
        address,
        { action: "accept", value: { files: [{ upload: "forged" }] } },
        user,
      ),
    ).toMatchObject({ accepted: false, refusal: "invalid" });
  });
});
