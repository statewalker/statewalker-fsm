// Transfer streams: the bytes of one download or one upload, on webrun-rpc beside the A2UI frames
// of the same connection (a MessagePort, or any webrun-rpc MessageTarget). The A2UI profile's
// client functions `openFile(uri, {range?})` and `uploadFile({surface, field, name, type, size})`
// map onto them; engine API clients name the run and the request's address instead. A folder
// downloads as one archive (statewalker-root#649): `openArchive(uri, {format})`, its bytes
// streamed as the engine writes them.
//
// One webrun-rpc multiplexer runs over the port (`overPipe`, structured messages that A2UI's JSON
// string frames never look like, and the other way round). Each transfer is one stream:
//   client → server   a header (4-byte length, then JSON: `{op: "open", …}`, `{op: "archive", …}`
//                     or `{op: "upload", …}`), then, for an upload, the bytes
//   server → client   open: a header `{reference}`, then the bytes; archive: a header `{archive}`,
//                     then the bytes; upload: `{upload, name, …}`
// A refusal is the stream's error, with its `code` (a TransferRefusal).
import {
  connect,
  type MessageTarget,
  overPipe,
  serve,
  structuredCodec,
} from "@statewalker/webrun-rpc";
import { utf8Decode } from "../../core/index.ts";
import {
  type Actor,
  type ArchiveReference,
  type DataAddress,
  draftPropertyOf,
  type FileReference,
  FileTransferError,
  type StagedUpload,
  type TransferRefusal,
  type UploadOptions,
} from "../../hitl/index.ts";

/** What transfers read and write: the engine's uploadFile and the history's openFile. */
export type FileService = {
  openFile(
    run: string,
    uri: string,
    options: { actor: Actor; range?: { start?: number; length?: number } },
  ): Promise<{ reference: FileReference; content: AsyncIterable<Uint8Array> }>;
  uploadFile(
    options: UploadOptions,
    content: AsyncIterable<Uint8Array>,
    actor: Actor,
  ): Promise<StagedUpload>;
  /** The history's openArchive: a folder as one archive; absent, archives are refused. */
  openArchive?(
    run: string,
    uri: string,
    options: { actor: Actor; format: ArchiveFormat },
  ): Promise<{ archive: ArchiveReference; content: AsyncIterable<Uint8Array> }>;
};

/** The formats a folder downloads in (the history's ARCHIVE_FORMATS). */
export type ArchiveFormat = "zip" | "tar.gz";

export type ServeFileTransfersOptions = {
  files: FileService;
  /** Who the connection's client is, as the host identified it. */
  actor: Actor;
  /** The run of an A2UI connection; absent, each transfer names its run (the engine API). */
  run?: string;
  /** The state data a surface id names (StateViews.addressOf). */
  addressOf?(surface: string): DataAddress | undefined;
};

type OpenHeader = {
  op: "open";
  run?: string;
  uri: string;
  range?: { start?: number; length?: number };
};
type ArchiveHeader = {
  op: "archive";
  run?: string;
  uri: string;
  format: ArchiveFormat;
};
type UploadHeader = {
  op: "upload";
  run?: string;
  surface?: string;
  address?: DataAddress;
  field: string;
  name: string;
  type: string;
  size: number;
};

const encoder = new TextEncoder();
const MAX_HEADER = 64 * 1024;

function frame(value: unknown): Uint8Array {
  const body = encoder.encode(JSON.stringify(value));
  const out = new Uint8Array(4 + body.length);
  new DataView(out.buffer).setUint32(0, body.length);
  out.set(body, 4);
  return out;
}

/** Reads a length-prefixed JSON header off a byte stream; the rest of the stream follows it. */
async function readHeader(
  it: AsyncIterator<Uint8Array>,
): Promise<{ header: unknown; rest: AsyncIterable<Uint8Array> }> {
  let buffered = new Uint8Array(0);
  const need = async (n: number) => {
    while (buffered.length < n) {
      const next = await it.next();
      if (next.done) throw refusal("invalid", "the stream ended before its header");
      const joined = new Uint8Array(buffered.length + next.value.length);
      joined.set(buffered);
      joined.set(next.value, buffered.length);
      buffered = joined;
    }
  };
  await need(4);
  const length = new DataView(buffered.buffer, buffered.byteOffset).getUint32(0);
  if (length > MAX_HEADER) throw refusal("invalid", "the header is too long");
  await need(4 + length);
  const header = JSON.parse(utf8Decode(buffered.subarray(4, 4 + length)));
  const left = buffered.subarray(4 + length);
  const rest = (async function* () {
    if (left.length) yield left;
    for (let next = await it.next(); !next.done; next = await it.next()) yield next.value;
  })();
  return { header, rest };
}

/**
 * An error for the wire: its message and code only. (webrun-rpc's stream tier would otherwise
 * send the server's stack along.)
 */
const refusals = new WeakSet<Error>();
function refusal(code: TransferRefusal, message: string): Error {
  const error = new Error(message) as Error & { code: string };
  error.code = code;
  error.stack = undefined;
  refusals.add(error);
  return error;
}

const wire = (error: unknown) =>
  error instanceof FileTransferError
    ? refusal(error.code, error.message)
    : refusal("invalid", error instanceof Error ? error.message : String(error));

/**
 * `files` for reading only: the files of a run no engine here advances (it ended, or its views
 * are gone) still download; an upload is refused, there is no request to answer
 * (statewalker/statewalker-fsm#389).
 */
export function readOnlyFiles(files: FileService): FileService {
  return {
    openFile: files.openFile,
    ...(files.openArchive ? { openArchive: files.openArchive } : {}),
    uploadFile: async () => {
      throw new FileTransferError("not-writable", "the run is not advanced here: read only");
    },
  };
}

/** Serves the transfer streams of one connection; returns the function that stops them. */
export function serveFileTransfers(port: MessageTarget, options: ServeFileTransfersOptions) {
  const { files, actor } = options;
  const runOf = (header: { run?: string }) => {
    const run = options.run ?? header.run;
    if (!run || (options.run && header.run && header.run !== options.run)) {
      throw refusal("invalid", "a transfer names its run");
    }
    return run;
  };
  const stop = serve(
    { mux: overPipe(port, { codec: structuredCodec, side: "responder" }) },
    async function* transfer(input) {
      const it = (input as AsyncIterable<Uint8Array>)[Symbol.asyncIterator]();
      try {
        const { header, rest } = await readHeader(it);
        const h = header as OpenHeader | ArchiveHeader | UploadHeader;
        if (h?.op === "open") {
          const opened = await files.openFile(runOf(h), h.uri, {
            actor,
            ...(h.range ? { range: h.range } : {}),
          });
          yield frame({ reference: opened.reference });
          yield* opened.content;
          return;
        }
        if (h?.op === "archive") {
          if (!files.openArchive) throw refusal("invalid", "this host makes no archives");
          const opened = await files.openArchive(runOf(h), h.uri, { actor, format: h.format });
          yield frame({ archive: opened.archive });
          yield* opened.content;
          return;
        }
        if (h?.op === "upload") {
          const run = runOf(h);
          const address = h.surface ? options.addressOf?.(h.surface) : h.address;
          if (!address) throw refusal("gone", `no surface ${h.surface ?? "(none)"}`);
          const staged = await files.uploadFile(
            {
              run,
              address,
              field: draftPropertyOf(h.field),
              name: h.name,
              type: h.type,
              size: h.size,
            },
            rest,
            actor,
          );
          yield frame(staged);
          return;
        }
        throw refusal("invalid", "a transfer opens a file or an archive, or uploads a file");
      } catch (error) {
        throw refusals.has(error as Error) ? error : wire(error);
      }
    },
  );
  return () => {
    void stop.then((teardown) => teardown());
  };
}

/** The client of a connection's transfer streams (a renderer, a CLI, an agent, a test). */
export function fileTransfersClient(port: MessageTarget, options: { run?: string } = {}) {
  const connection = connect({
    mux: overPipe(port, { codec: structuredCodec, side: "initiator" }),
  });
  const known = (error: unknown) => {
    const code = (error as { code?: unknown })?.code;
    const message = error instanceof Error ? error.message : String(error);
    return typeof code === "string"
      ? new FileTransferError(code as TransferRefusal, message)
      : error;
  };
  return {
    /** Opens a file by its run URI: its reference, then its bytes (the range asked for). */
    async openFile(
      uri: string,
      open: { range?: { start?: number; length?: number }; run?: string } = {},
    ): Promise<{ reference: FileReference; content: AsyncIterable<Uint8Array> }> {
      const run = open.run ?? options.run;
      const output = (await connection).call([
        frame({
          op: "open",
          uri,
          ...(run ? { run } : {}),
          ...(open.range ? { range: open.range } : {}),
        }),
      ]);
      try {
        const { header, rest } = await readHeader(output[Symbol.asyncIterator]());
        const content = (async function* () {
          try {
            yield* rest;
          } catch (error) {
            throw known(error);
          }
        })();
        return { reference: (header as { reference: FileReference }).reference, content };
      } catch (error) {
        throw known(error);
      }
    },
    /**
     * Opens a folder by its run folder URI as one archive of `format` (zip, tar.gz): what it is,
     * then its bytes, streamed as the engine writes them.
     */
    async openArchive(
      uri: string,
      open: { format: ArchiveFormat; run?: string },
    ): Promise<{ archive: ArchiveReference; content: AsyncIterable<Uint8Array> }> {
      const run = open.run ?? options.run;
      const output = (await connection).call([
        frame({ op: "archive", uri, format: open.format, ...(run ? { run } : {}) }),
      ]);
      try {
        const { header, rest } = await readHeader(output[Symbol.asyncIterator]());
        const content = (async function* () {
          try {
            yield* rest;
          } catch (error) {
            throw known(error);
          }
        })();
        return { archive: (header as { archive: ArchiveReference }).archive, content };
      } catch (error) {
        throw known(error);
      }
    },
    /**
     * Uploads a file for a request: by its surface and field (an A2UI connection: the field is
     * the draft's path the uploadFile function names) or by run and address (the engine API).
     */
    async uploadFile(
      upload: {
        surface?: string;
        run?: string;
        address?: DataAddress;
        field: string;
        name: string;
        type: string;
        size: number;
      },
      content: AsyncIterable<Uint8Array>,
    ): Promise<StagedUpload> {
      const run = upload.run ?? options.run;
      const input = (async function* () {
        yield frame({ op: "upload", ...upload, ...(run ? { run } : {}) });
        yield* content;
      })();
      try {
        const { header } = await readHeader((await connection).call(input)[Symbol.asyncIterator]());
        return header as StagedUpload;
      } catch (error) {
        throw known(error);
      }
    },
    close() {
      void connection.then((c) => c.close());
    },
  };
}
