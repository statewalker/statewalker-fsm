// Saving a file the page reads as a stream (a folder's archive, statewalker-root#649): written to
// a file the person picks as it comes where the browser can (the File System Access API), so the
// page never holds it whole (statewalker/statewalker-fsm#359); gathered into a Blob elsewhere.

/** A file opened as a stream: its file name and media type, and its bytes as they come. */
export type StreamedFile = { name: string; type: string; content: AsyncIterable<Uint8Array> };

/** What a save writes to: the part of the picked file's `FileSystemWritableFileStream` it uses. */
export type FileWritable = {
  write(chunk: Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort(reason?: unknown): Promise<void>;
};

/** The part of the File System Access API's `showSaveFilePicker` a save uses. */
export type SaveFilePicker = (options: {
  suggestedName?: string;
}) => Promise<{ createWritable(): Promise<FileWritable> }>;

export type SaveStreamOptions = {
  /**
   * Where to ask for the file: absent, the page's `showSaveFilePicker` where it has one; `null`,
   * none (the Blob download).
   */
  picker?: SaveFilePicker | null;
};

/** The page's `showSaveFilePicker`, or `null` where the browser has none. */
function pagePicker(): SaveFilePicker | null {
  const g = globalThis as { showSaveFilePicker?: SaveFilePicker };
  return typeof g.showSaveFilePicker === "function"
    ? (options) => (g.showSaveFilePicker as SaveFilePicker)(options)
    : null;
}

const isAbort = (error: unknown) => (error as { name?: unknown })?.name === "AbortError";

/**
 * Saves a file the page reads as a stream, opened by `open` once the place to save it is known.
 *
 * Where the browser has `showSaveFilePicker`, it asks the person for the file (suggesting
 * `suggestedName`) and writes each part there as it comes: the page holds one part at a time. A
 * failure aborts the write (the file keeps what it had; one the picker created stays empty).
 * Elsewhere, or where the picker is refused (a cross-origin frame), the parts are gathered into a
 * Blob the browser downloads under the opened file's own name.
 *
 * Call it from the click's handler before anything is awaited: the picker needs the click's user
 * activation, so it is asked for first, and `open` runs only after. Resolves `false` when the
 * person cancels the picker (nothing is opened), `true` once the file is saved.
 */
export async function saveStream(
  suggestedName: string,
  open: () => Promise<StreamedFile>,
  options: SaveStreamOptions = {},
): Promise<boolean> {
  const picker = options.picker === undefined ? pagePicker() : options.picker;
  let handle: Awaited<ReturnType<SaveFilePicker>> | undefined;
  if (picker) {
    try {
      handle = await picker({ suggestedName });
    } catch (error) {
      if (isAbort(error)) return false;
    }
  }
  const opened = await open();
  if (!handle) {
    await downloadBlob(opened);
    return true;
  }
  const writable = await handle.createWritable();
  try {
    for await (const part of opened.content) await writable.write(part);
  } catch (error) {
    await writable.abort(error).catch(() => {});
    throw error;
  }
  await writable.close();
  return true;
}

/** Gathers a streamed file into a Blob, and has the browser download it. */
async function downloadBlob({ name, type, content }: StreamedFile) {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part);
  const url = URL.createObjectURL(new Blob(parts as BlobPart[], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
