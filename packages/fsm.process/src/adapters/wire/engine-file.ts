// Where a page finds its engine (statewalker/statewalker-root#768). Read and written only here:
//
//   ?engine=<ws URL>   on the page's address: that engine, whatever else is served
//   engine.json        served beside the page by a host: {"format": 1, "connect": "<path or URL>"},
//                      resolved against the page's address, as a WebSocket of the page's scheme;
//                      a host of one object per run (statewalker/statewalker-root#770) adds
//                      "runs": "<path or URL with {run}>", where a run's own views and debugger
//                      are served, resolved the same way with the run's id in place of {run}
//   neither            the page runs its own engine in a Worker (the browser setup)
//
// A host (the Node engine server, the workerd host Worker) writes the file; the apps read it.

/** The file's name beside the page. */
export const ENGINE_FILE = "engine.json";

const FORMAT = 1;

/** What the engine file says: where the page connects. */
export type EngineFile = {
  connect: string;
  /** Where a run's views and debugger are served: a path or URL with `{run}` in it. */
  runs?: string;
};

/** Where the page's engine is. */
export type EngineLocation =
  | { kind: "worker" }
  | {
      kind: "websocket";
      url: string;
      /** A run's own WebSocket: the URL with `{run}` for the run's id (one object per run). */
      runs?: string;
    };

/** The placeholder of a run's id in `runs`. */
export const RUN_PLACEHOLDER = "{run}";

export function encodeEngineFile(file: EngineFile): string {
  return JSON.stringify({
    format: FORMAT,
    connect: file.connect,
    ...(file.runs !== undefined ? { runs: file.runs } : {}),
  });
}

/** `template`'s URL with the run's id for `{run}`. */
export const runSocketUrl = (template: string, run: string) =>
  template.replace(RUN_PLACEHOLDER, encodeURIComponent(run));

/** The engine file's content; undefined when the text is not one this version reads. */
export function readEngineFile(text: string): EngineFile | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const { format, connect, runs } = (value ?? {}) as {
    format?: unknown;
    connect?: unknown;
    runs?: unknown;
  };
  if (format !== FORMAT || typeof connect !== "string") return undefined;
  if (runs !== undefined && (typeof runs !== "string" || !runs.includes(RUN_PLACEHOLDER))) {
    return undefined;
  }
  return runs === undefined ? { connect } : { connect, runs };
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
  const socketUrl = (path: string) => {
    const url = new URL(path, address);
    if (url.protocol === "https:") url.protocol = "wss:";
    else if (url.protocol === "http:") url.protocol = "ws:";
    url.hash = "";
    return url;
  };
  const url = socketUrl(file.connect).href;
  if (file.runs === undefined) return { kind: "websocket", url };
  // The placeholder survives the URL's encoding of its braces.
  const runs = socketUrl(file.runs).href.replace(encodeURI(RUN_PLACEHOLDER), RUN_PLACEHOLDER);
  return { kind: "websocket", url, runs };
}
