// esbuild-wasm in a test Worker, ready to bundle: initialized once, and warmed by a first build of
// a one-line module, whose compile the first real bundle would otherwise pay (about 1 s on a CI
// runner). The Workers call it before their tests, so a test times its own bundle.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";

let ready: Promise<typeof esbuild> | undefined;

/** esbuild-wasm, initialized and warmed. */
export function esbuildReady(): Promise<typeof esbuild> {
  ready ??= (async () => {
    await esbuild.initialize({ wasmURL, worker: false });
    await esbuild.build({
      stdin: { contents: "export const warm = 1;" },
      bundle: true,
      write: false,
      format: "esm",
    });
    return esbuild;
  })();
  return ready;
}
