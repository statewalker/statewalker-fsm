// Where a page finds its engine (statewalker/statewalker-root#768). Read and written only here:
//
//   ?engine=<ws URL>   on the page's address: that engine, whatever else is served
//   engine.json        served beside the page by a host: {"format": 1, "connect": "<path or URL>"},
//                      resolved against the page's address, as a WebSocket of the page's scheme
//   neither            the page runs its own engine in a Worker (the browser setup)
//
// A host (the Node engine server, the workerd host Worker) writes the file; the apps read it.

/** The file's name beside the page. */
export const ENGINE_FILE = "engine.json";

const FORMAT = 1;

/** What the engine file says: where the page connects. */
export type EngineFile = { connect: string };

/** Where the page's engine is. */
export type EngineLocation = { kind: "worker" } | { kind: "websocket"; url: string };

export function encodeEngineFile(file: EngineFile): string {
  return JSON.stringify({ format: FORMAT, connect: file.connect });
}

/** The engine file's content; undefined when the text is not one this version reads. */
export function readEngineFile(text: string): EngineFile | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const { format, connect } = (value ?? {}) as { format?: unknown; connect?: unknown };
  return format === FORMAT && typeof connect === "string" ? { connect } : undefined;
}

type Fetch = (url: string | URL) => Promise<Response>;

/** Where the page at `page` finds its engine: `?engine=`, then the engine file, then a Worker. */
export async function locateEngine(
  page: string,
  fetchFile: Fetch = (url) => fetch(url),
): Promise<EngineLocation> {
  const address = new URL(page);
  const named = address.searchParams.get("engine");
  if (named) return { kind: "websocket", url: new URL(named).href };
  let file: EngineFile | undefined;
  try {
    const response = await fetchFile(new URL(ENGINE_FILE, address).href);
    if (response.ok) file = readEngineFile(await response.text());
  } catch {
    file = undefined;
  }
  if (!file) return { kind: "worker" };
  const url = new URL(file.connect, address);
  if (url.protocol === "https:") url.protocol = "wss:";
  else if (url.protocol === "http:") url.protocol = "ws:";
  url.hash = "";
  return { kind: "websocket", url: url.href };
}
