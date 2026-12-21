// Reading the archives the apps' e2e tests download (statewalker-root#649): the explorer's and
// the debugger's.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync, inflateRawSync } from "node:zlib";
import type { Download } from "playwright";

/** An archive's regular files as text, by path (zip: stored or deflated; tar.gz). */
export async function archiveFiles(format: "zip" | "tar.gz", bytes: Uint8Array) {
  const files: Record<string, string> = {};
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  if (format === "tar.gz") {
    const tar = gunzipSync(bytes);
    for (let at = 0; at + 512 <= tar.length; ) {
      const header = tar.subarray(at, at + 512);
      if (header.every((b) => b === 0)) break;
      const name = text(header.subarray(0, 100)).replace(/\0.*$/s, "");
      const size = Number.parseInt(
        text(header.subarray(124, 136)).replace(/\0.*$/s, "").trim() || "0",
        8,
      );
      const type = String.fromCharCode(header[156] || 0x30);
      if (type === "0") files[name] = text(tar.subarray(at + 512, at + 512 + size));
      at += 512 + Math.ceil(size / 512) * 512;
    }
    return files;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 0; view.getUint32(at, true) === 0x04034b50; ) {
    const flags = view.getUint16(at + 6, true);
    const method = view.getUint16(at + 8, true);
    let size = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const start = at + 30 + nameLength + view.getUint16(at + 28, true);
    const name = text(bytes.subarray(at + 30, at + 30 + nameLength));
    // A data descriptor (a streamed entry) is not used for files this small.
    if (flags & 8) throw new Error(`${name}: an entry with a data descriptor`);
    const data = bytes.subarray(start, start + size);
    if (!name.endsWith("/")) files[name] = text(method === 8 ? inflateRawSync(data) : data);
    at = start + size;
    size = 0;
  }
  return files;
}

/** A download's bytes: the shared browser is remote, so the download is copied here first. */
export async function downloadedBytes(saved: Download): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), "fsm-download-"));
  try {
    const file = join(dir, saved.suggestedFilename());
    await saved.saveAs(file);
    return await readFile(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
