import { afterEach, describe, expect, it, vi } from "vitest";
import { type FileWritable, type SaveFilePicker, saveStream } from "../src/save-file.ts";

/** A writable that records what reaches it, as the picked file's `createWritable()` gives it. */
function fakeWritable() {
  const written: Uint8Array[] = [];
  const writable: FileWritable & { closed: boolean; aborted: unknown } = {
    closed: false,
    aborted: undefined,
    async write(chunk) {
      written.push(chunk);
    },
    async close() {
      writable.closed = true;
    },
    async abort(reason) {
      writable.aborted = reason ?? true;
    },
  };
  return { written, writable };
}

/** A picker handing out `writable`; records the names it was asked to suggest. */
function fakePicker(writable: FileWritable) {
  const asked: string[] = [];
  const picker: SaveFilePicker = async (options) => {
    asked.push(options.suggestedName ?? "");
    return { createWritable: async () => writable };
  };
  return { picker, asked };
}

const parts = (n: number, size: number) =>
  Array.from({ length: n }, (_, i) => new Uint8Array(size).fill(i));

const createObjectURL = URL.createObjectURL;
afterEach(() => {
  URL.createObjectURL = createObjectURL;
});

describe("saveStream", () => {
  it("writes each part to the picked file as it comes, holding none of them back", async () => {
    const { written, writable } = fakeWritable();
    const { picker, asked } = fakePicker(writable);
    const blobs = vi.fn(() => "blob:never");
    URL.createObjectURL = blobs;
    const all = parts(64, 1024);
    let yielded = 0;
    // Before each next part, the file already has every part yielded so far: the page holds at
    // most the part in hand, never the file whole (statewalker/statewalker-fsm#359).
    const content = (async function* () {
      for (const part of all) {
        expect(written.length).toBe(yielded);
        yielded++;
        yield part;
      }
    })();
    const saved = await saveStream(
      "r1-root.zip",
      async () => ({ name: "r1-root.zip", type: "application/zip", content }),
      { picker },
    );
    expect(saved).toBe(true);
    expect(asked).toEqual(["r1-root.zip"]);
    expect(written.length).toBe(all.length);
    expect(written.every((part, i) => part === all[i])).toBe(true);
    expect(writable.closed).toBe(true);
    expect(blobs).not.toHaveBeenCalled();
  });

  it("asks for the file before it opens the stream (in the click's user activation)", async () => {
    const order: string[] = [];
    const { writable } = fakeWritable();
    const picker: SaveFilePicker = (options) => {
      order.push(`pick ${options.suggestedName}`);
      return Promise.resolve({ createWritable: async () => writable });
    };
    const done = saveStream(
      "a.zip",
      async () => {
        order.push("open");
        return { name: "a.zip", type: "application/zip", content: (async function* () {})() };
      },
      { picker },
    );
    // the picker was called synchronously, before anything awaited
    expect(order).toEqual(["pick a.zip"]);
    await done;
    expect(order).toEqual(["pick a.zip", "open"]);
  });

  it("opens nothing when the person cancels the picker", async () => {
    const open = vi.fn();
    const picker: SaveFilePicker = async () => {
      throw new DOMException("The user aborted a request.", "AbortError");
    };
    expect(await saveStream("a.zip", open, { picker })).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });

  it("aborts the picked file's write when the stream fails, and rejects", async () => {
    const { written, writable } = fakeWritable();
    const { picker } = fakePicker(writable);
    const failure = new Error("the connection closed");
    const content = (async function* () {
      yield new Uint8Array([1]);
      throw failure;
    })();
    await expect(
      saveStream("a.zip", async () => ({ name: "a.zip", type: "x", content }), { picker }),
    ).rejects.toBe(failure);
    expect(written).toHaveLength(1);
    expect(writable.aborted).toBe(failure);
    expect(writable.closed).toBe(false);
  });

  it("rejects without writing when the stream cannot be opened", async () => {
    const { writable } = fakeWritable();
    const { picker } = fakePicker(writable);
    const createWritable = vi.spyOn(writable, "write");
    const refused = Object.assign(new Error("no files"), { code: "not-found" });
    await expect(
      saveStream(
        "a.zip",
        async () => {
          throw refused;
        },
        { picker },
      ),
    ).rejects.toBe(refused);
    expect(createWritable).not.toHaveBeenCalled();
  });

  /** Captures the Blob download: the Blob made and the name its link downloads as. */
  function captureBlobDownload() {
    const saved: { blob?: Blob; name?: string } = {};
    URL.createObjectURL = (blob: Blob) => {
      saved.blob = blob;
      return "blob:file";
    };
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.name = this.download;
    });
    return { saved, restore: () => click.mockRestore() };
  }

  it("gathers the parts into a Blob the browser downloads where there is no picker", async () => {
    const { saved, restore } = captureBlobDownload();
    try {
      const content = (async function* () {
        yield new TextEncoder().encode("PK");
        yield new TextEncoder().encode("rest");
      })();
      const result = await saveStream(
        "suggested.zip",
        async () => ({ name: "r1-root.zip", type: "application/zip", content }),
        { picker: null },
      );
      expect(result).toBe(true);
      expect(saved.name).toBe("r1-root.zip");
      expect(saved.blob?.type).toBe("application/zip");
      expect(await saved.blob?.text()).toBe("PKrest");
    } finally {
      restore();
    }
  });

  it("falls back to the Blob when the picker is refused (not cancelled)", async () => {
    const { saved, restore } = captureBlobDownload();
    try {
      const picker: SaveFilePicker = async () => {
        throw new DOMException("Cross origin sub frames aren't allowed", "SecurityError");
      };
      const content = (async function* () {
        yield new Uint8Array([80, 75]);
      })();
      expect(
        await saveStream("a.zip", async () => ({ name: "b.zip", type: "x", content }), { picker }),
      ).toBe(true);
      expect(saved.name).toBe("b.zip");
    } finally {
      restore();
    }
  });

  it("uses the page's showSaveFilePicker when no picker is given", async () => {
    const { written, writable } = fakeWritable();
    const { picker, asked } = fakePicker(writable);
    const g = globalThis as { showSaveFilePicker?: unknown };
    g.showSaveFilePicker = picker;
    try {
      const content = (async function* () {
        yield new Uint8Array([7]);
      })();
      await saveStream("x.zip", async () => ({ name: "x.zip", type: "x", content }));
      expect(asked).toEqual(["x.zip"]);
      expect(written).toEqual([new Uint8Array([7])]);
    } finally {
      delete g.showSaveFilePicker;
    }
  });
});
