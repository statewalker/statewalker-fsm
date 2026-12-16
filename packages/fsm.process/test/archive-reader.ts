// Reads the archives run downloads make (zip, tar.gz) back into their files, for tests.

async function concat(content: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part.slice());
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function inflate(bytes: Uint8Array, format: "gzip" | "deflate-raw"): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const text = (b: Uint8Array) => new TextDecoder().decode(b);

/** A tar archive's regular files, by path (pax headers applied to the next entry). */
export function readTar(bytes: Uint8Array): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>();
  let offset = 0;
  let paxPath: string | undefined;
  while (offset + 512 <= bytes.length) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (start: number, length: number) =>
      text(header.subarray(start, start + length)).replace(/\0.*$/s, "");
    const size = Number.parseInt(field(124, 12).trim() || "0", 8);
    const type = String.fromCharCode(header[156] || 0x30);
    const prefix = field(345, 155);
    const name = prefix ? `${prefix}/${field(0, 100)}` : field(0, 100);
    const body = bytes.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      for (const line of text(body).split("\n")) {
        const m = /^\d+ path=(.*)$/.exec(line);
        if (m) paxPath = m[1];
      }
      continue;
    }
    if (type === "g") continue;
    if (type === "0" || type === "\0") files.set(paxPath ?? name, body.slice());
    paxPath = undefined;
  }
  return files;
}

/** A zip archive's regular files, by path (from its central directory). */
export async function readZip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("no end of central directory");
  let count = view.getUint16(end + 10, true);
  let dir = view.getUint32(end + 16, true);
  if (dir === 0xffffffff || count === 0xffff) {
    const locator = end - 20;
    const zip64 = Number(view.getBigUint64(locator + 8, true));
    count = Number(view.getBigUint64(zip64 + 32, true));
    dir = Number(view.getBigUint64(zip64 + 48, true));
  }
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    const method = view.getUint16(dir + 10, true);
    let compressed = view.getUint32(dir + 20, true);
    const nameLength = view.getUint16(dir + 28, true);
    const extraLength = view.getUint16(dir + 30, true);
    const commentLength = view.getUint16(dir + 32, true);
    let local = view.getUint32(dir + 42, true);
    const name = text(bytes.subarray(dir + 46, dir + 46 + nameLength));
    // zip64 extra field: the sizes and offset that did not fit, in order.
    let extra = dir + 46 + nameLength;
    const extraEnd = extra + extraLength;
    while (extra < extraEnd) {
      const id = view.getUint16(extra, true);
      const length = view.getUint16(extra + 2, true);
      if (id === 0x0001) {
        let at = extra + 4;
        if (view.getUint32(dir + 24, true) === 0xffffffff) at += 8;
        if (compressed === 0xffffffff) {
          compressed = Number(view.getBigUint64(at, true));
          at += 8;
        }
        if (local === 0xffffffff) local = Number(view.getBigUint64(at, true));
      }
      extra += 4 + length;
    }
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + compressed);
    if (!name.endsWith("/")) {
      files.set(name, method === 8 ? await inflate(data, "deflate-raw") : data.slice());
    }
    dir += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

/** An archive's files, by path, read from its bytes in the format named. */
export async function readArchive(
  format: "zip" | "tar.gz",
  content: AsyncIterable<Uint8Array>,
): Promise<Map<string, Uint8Array>> {
  const bytes = await concat(content);
  return format === "zip" ? readZip(bytes) : readTar(await inflate(bytes, "gzip"));
}

/** An archive's files as text, by path. */
export async function readArchiveText(
  format: "zip" | "tar.gz",
  content: AsyncIterable<Uint8Array>,
): Promise<Record<string, string>> {
  const files = await readArchive(format, content);
  return Object.fromEntries([...files].map(([path, bytes]) => [path, text(bytes)]));
}
