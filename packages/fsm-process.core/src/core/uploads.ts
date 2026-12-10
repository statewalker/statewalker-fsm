// Uploads: files a client sends for a files request. They are staged in the run store outside the
// run repository (`/uploads/<run>/`), sized and hashed while they stream, offered to the host's
// upload check, and moved into the answering instance's `inputs/<request id>/` by the accepted
// answer that names them. Unused ones expire after 24 h; a declined or removed request drops its
// own at once.

import type { InputRequest } from "./context.ts";
import { runFilePath } from "./layout.ts";
import type { Actor, RunFiles } from "./ports.ts";
import { type FileReference, fileReference, inputsUri, runUriPath } from "./run-uri.ts";
import { Sha256 } from "./sha256.ts";
import type { DataAddress } from "./state-data.ts";

/** Why a transfer was refused. */
export type TransferRefusal =
  | "not-writable"
  | "not-readable"
  | "gone"
  | "invalid"
  | "too-large"
  | "size-mismatch"
  | "type"
  | "refused"
  | "not-found";

/** A refused upload or download, with its code. */
export class FileTransferError extends Error {
  constructor(
    readonly code: TransferRefusal,
    message: string,
  ) {
    super(message);
    this.name = "FileTransferError";
  }
}

/** What a client declares when it starts an upload. */
export type UploadOptions = {
  run: string;
  /** The files request the upload is for. */
  address: DataAddress;
  /** The request's files property (`files`). */
  field: string;
  name: string;
  /** The declared media type: advisory, checked against the request's `accept`. */
  type: string;
  /** The declared size in bytes; the stream must match it. */
  size: number;
};

/** A staged upload: what an answer names (by `upload`) and what the client shows. */
export type StagedUpload = {
  upload: string;
  name: string;
  type: string;
  size: number;
  hash: string;
};

/** What the upload check is told of an upload, beside its bytes. */
export type UploadInfo = UploadOptions & { actor: Actor; hash: string };

/**
 * The optional upload check port (a virus scan, say): it reads an upload's bytes before the upload
 * is staged and may refuse it. Absent, every upload within the limits is staged.
 */
export type UploadCheck = {
  check(
    upload: UploadInfo,
    content: AsyncIterable<Uint8Array>,
  ): Promise<{ ok: true } | { ok: false; reason: string }>;
};

/** The host's ceilings: a request's limits may lower them, never raise them. */
export type FileCeilings = { maxSize?: number; perRequest?: number };

export const DEFAULT_CEILINGS: Required<FileCeilings> = {
  maxSize: 100 * 1024 * 1024,
  perRequest: 1024 * 1024 * 1024,
};

/** How long an upload no accepted answer names is kept. */
export const UPLOAD_TTL = 24 * 3600_000;

export const UPLOADS = "/uploads";

type Stored = StagedUpload & { run: string; address: DataAddress; actor: Actor; at: number };

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const fail = (code: TransferRefusal, message: string) => new FileTransferError(code, message);

async function readJson<T>(files: RunFiles, path: string): Promise<T | undefined> {
  if (!(await files.exists(path))) return undefined;
  let text = "";
  for await (const b of files.read(path)) text += decoder.decode(b, { stream: true });
  try {
    return JSON.parse(text + decoder.decode()) as T;
  } catch {
    return undefined;
  }
}

/** Whether a file of `name` and `type` is one `accept` lists (MIME types, `type/*`, `.ext`). */
export function accepts(accept: string[] | undefined, name: string, type: string): boolean {
  if (!accept?.length) return true;
  const lower = name.toLowerCase();
  return accept.some((a) =>
    a.startsWith(".")
      ? lower.endsWith(a.toLowerCase())
      : a.endsWith("/*")
        ? type.toLowerCase().startsWith(a.slice(0, -1).toLowerCase())
        : type.toLowerCase() === a.toLowerCase(),
  );
}

/** An upload's name as one safe path segment; undefined when nothing is left of it. */
function safeName(name: string): string | undefined {
  const base =
    name
      .split(/[/\\]/)
      .pop()
      ?.split("")
      .filter((c) => c.charCodeAt(0) >= 0x20)
      .join("")
      .trim() ?? "";
  if (!base || base === "." || base === ".." || GIT_RESERVED.has(base.toLowerCase()))
    return undefined;
  return base;
}

/** Names git reserves: a file so named breaks native git (fsck, checkout) or changes its rules. */
const GIT_RESERVED = new Set([".git", ".gitattributes", ".gitmodules"]);

const sameAddress = (a: DataAddress, b: DataAddress) =>
  a.instance === b.instance && a.state === b.state && a.key === b.key;

const requestKey = (run: string, a: DataAddress) =>
  `${run}\u0000${a.instance}\u0000${a.state}\u0000${a.key}`;

export class Uploads {
  /** Bytes declared by uploads of each request still streaming. */
  private readonly reserved = new Map<string, number>();
  /** Admission of each request's uploads, one at a time. */
  private readonly admission = new Map<string, Promise<void>>();

  constructor(
    private readonly files: RunFiles,
    private readonly options: {
      now(): number;
      check?: UploadCheck;
      ceilings?: FileCeilings;
      newId?: () => string;
    },
  ) {}

  private folder = (run: string) => `${UPLOADS}/${run}`;
  private content = (run: string, id: string) => `${this.folder(run)}/${id}.bin`;
  private meta = (run: string, id: string) => `${this.folder(run)}/${id}.json`;

  /** The uploads staged for a run (all of them, or a request's). */
  async list(run: string, address?: DataAddress): Promise<Stored[]> {
    const folder = this.folder(run);
    const found: Stored[] = [];
    if (!(await this.files.exists(folder))) return found;
    for await (const f of this.files.list(folder)) {
      if (f.kind !== "file" || !f.name.endsWith(".json")) continue;
      const stored = await readJson<Stored>(this.files, `${folder}/${f.name}`);
      if (stored && (!address || sameAddress(stored.address, address))) found.push(stored);
    }
    return found.sort((a, b) => a.at - b.at);
  }

  /** Stages an upload for an open files request (checked by the engine), or refuses it. */
  async stage(
    options: UploadOptions,
    request: InputRequest,
    content: AsyncIterable<Uint8Array>,
    actor: Actor,
  ): Promise<StagedUpload> {
    const name = safeName(options.name);
    if (!name) throw fail("invalid", `"${options.name}" is not a file name`);
    const declared = options.size;
    if (!Number.isInteger(declared) || declared < 0)
      throw fail("invalid", "the size is a byte count");
    const limits = request.files ?? {};
    const ceilings = { ...DEFAULT_CEILINGS, ...this.options.ceilings };
    const maxSize = Math.min(ceilings.maxSize, limits.maxSize ?? Number.POSITIVE_INFINITY);
    if (declared > maxSize) throw fail("too-large", `${name} is over ${maxSize} bytes`);
    if (!accepts(limits.accept, name, options.type)) {
      throw fail("type", `${name} (${options.type}) is not one of ${limits.accept?.join(", ")}`);
    }
    // The request's uploads, staged and still streaming, stay under its ceiling: admission is
    // serialized per request, and a streaming upload holds its declared bytes until it is staged.
    const key = requestKey(options.run, options.address);
    const admitted = (this.admission.get(key) ?? Promise.resolve()).then(async () => {
      const staged = await this.list(options.run, options.address);
      const used = staged.reduce((sum, s) => sum + s.size, 0) + (this.reserved.get(key) ?? 0);
      if (used + declared > ceilings.perRequest) {
        throw fail("too-large", `the request's uploads would pass ${ceilings.perRequest} bytes`);
      }
      this.reserved.set(key, (this.reserved.get(key) ?? 0) + declared);
    });
    this.admission.set(
      key,
      admitted.catch(() => {}),
    );
    await admitted;
    try {
      return await this.receive(options, name, declared, content, actor);
    } finally {
      const left = (this.reserved.get(key) ?? 0) - declared;
      if (left > 0) this.reserved.set(key, left);
      else this.reserved.delete(key);
    }
  }

  private async receive(
    options: UploadOptions,
    name: string,
    declared: number,
    content: AsyncIterable<Uint8Array>,
    actor: Actor,
  ): Promise<StagedUpload> {
    const id = this.options.newId?.() ?? crypto.randomUUID();
    const target = this.content(options.run, id);
    const hash = new Sha256();
    let size = 0;
    // Counted and hashed as they arrive: past the declared size (or the ceiling), cut off.
    async function* counted() {
      for await (const chunk of content) {
        size += chunk.length;
        if (size > declared) {
          throw fail("size-mismatch", `${name} is longer than the ${declared} bytes declared`);
        }
        hash.update(chunk);
        yield chunk;
      }
    }
    try {
      await this.files.write(target, counted());
      if (size !== declared) {
        throw fail("size-mismatch", `${name} has ${size} bytes, not the ${declared} declared`);
      }
      const upload: StagedUpload = { upload: id, name, type: options.type, size, hash: hash.hex() };
      if (this.options.check) {
        const verdict = await this.options.check.check(
          { ...options, name, actor, hash: upload.hash },
          this.files.read(target),
        );
        if (!verdict.ok) throw fail("refused", `${name}: ${verdict.reason}`);
      }
      const stored: Stored = {
        ...upload,
        run: options.run,
        address: options.address,
        actor,
        at: this.options.now(),
      };
      await this.files.write(this.meta(options.run, id), [encoder.encode(JSON.stringify(stored))]);
      return upload;
    } catch (error) {
      await this.files.remove(target).catch(() => false);
      await this.removeEmpty(options.run);
      throw error;
    }
  }

  /**
   * The staged uploads an answer names, in its order; refused when one is not a live upload of
   * that request.
   */
  async named(run: string, address: DataAddress, items: unknown[]): Promise<Stored[]> {
    const now = this.options.now();
    const out: Stored[] = [];
    for (const item of items) {
      const id = (item as { upload?: unknown })?.upload;
      const stored =
        typeof id === "string" && /^[A-Za-z0-9-]+$/.test(id)
          ? await readJson<Stored>(this.files, this.meta(run, id))
          : undefined;
      if (!stored || !sameAddress(stored.address, address) || now - stored.at > UPLOAD_TTL) {
        throw fail("invalid", `${JSON.stringify(id)} is not an upload of this request`);
      }
      if (out.some((o) => o.upload === stored.upload))
        throw fail("invalid", "an upload is named twice");
      out.push(stored);
    }
    return out;
  }

  /**
   * Moves named uploads into the instance's `inputs/<request id>/` and gives their references, and
   * who uploaded each (by its URI).
   */
  async commitTo(
    run: string,
    request: string,
    uploads: Stored[],
  ): Promise<{ files: FileReference[]; uploadedBy: Record<string, Actor> }> {
    const refs: FileReference[] = [];
    const uploadedBy: Record<string, Actor> = {};
    const taken = new Set<string>();
    for (const u of uploads) {
      const instance = u.address.instance;
      const stored = (name: string) =>
        runFilePath(run, runUriPath(inputsUri(instance, request, name)));
      const dot = u.name.lastIndexOf(".");
      const [stem, ext] = dot > 0 ? [u.name.slice(0, dot), u.name.slice(dot)] : [u.name, ""];
      let name = u.name;
      for (let n = 2; taken.has(name) || (await this.files.exists(stored(name))); n++) {
        name = `${stem}-${n}${ext}`;
      }
      taken.add(name);
      await this.files.write(stored(name), this.files.read(this.content(run, u.upload)));
      await this.remove(run, u.upload);
      const reference = fileReference(inputsUri(instance, request, name), u);
      refs.push(reference);
      const uri = reference.uri;
      uploadedBy[uri] = u.actor;
    }
    return { files: refs, uploadedBy };
  }

  /** Drops a request's uploads (declined, or its state exited). */
  async drop(run: string, address: DataAddress) {
    for (const u of await this.list(run, address)) await this.remove(run, u.upload);
  }

  /** Removes uploads older than the TTL, in every run. */
  async expire() {
    if (!(await this.files.exists(UPLOADS))) return;
    const now = this.options.now();
    const runs: string[] = [];
    for await (const f of this.files.list(UPLOADS)) if (f.kind === "directory") runs.push(f.name);
    for (const run of runs) {
      for (const u of await this.list(run))
        if (now - u.at > UPLOAD_TTL) await this.remove(run, u.upload);
      await this.removeEmpty(run);
    }
  }

  private async remove(run: string, id: string) {
    await this.files.remove(this.content(run, id)).catch(() => false);
    await this.files.remove(this.meta(run, id)).catch(() => false);
    await this.removeEmpty(run);
  }

  private async removeEmpty(run: string) {
    const folder = this.folder(run);
    if (!(await this.files.exists(folder))) return;
    for await (const _ of this.files.list(folder)) return;
    await this.files.remove(folder).catch(() => false);
  }
}
