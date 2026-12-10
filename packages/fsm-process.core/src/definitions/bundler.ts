import { TRIGGERS_MODULE, triggersModuleSource } from "./trigger-api.ts";

/** What a bundler is given: the process's files (path in the process folder) and the entry among them. */
export type BundleInput = { entry: string; files: Record<string, string> };

export type BundlerProblem = { file?: string; line?: number; message: string };

/**
 * The bundler port: turns a process's code into one self-contained ES module. It throws an error
 * carrying `problems` when the code does not bundle. Process code imports only its own files,
 * type-only contract imports, which the bundler erases, and the trigger helpers (TRIGGERS_MODULE);
 * any other import must fail.
 */
export type Bundler = (input: BundleInput) => Promise<string>;

/** The part of esbuild's API (native `esbuild` or `esbuild-wasm`) this bundler uses. */
export type EsbuildApi = {
  build(options: Record<string, unknown>): Promise<{ outputFiles?: Array<{ text: string }> }>;
};

type EsbuildMessage = { text: string; location?: { file?: string; line?: number } | null };

const NAMESPACE = "process";
/** The namespace of the trigger helpers the bundler serves. */
const HELPERS = "fsm-process-triggers";

function resolveIn(importer: string, specifier: string): string | undefined {
  const parts = importer.split("/").slice(0, -1);
  for (const segment of specifier.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (!parts.length) return undefined;
      parts.pop();
    } else parts.push(segment);
  }
  return parts.join("/");
}

/**
 * A {@link Bundler} over esbuild's API, given by the caller so this module imports no bundler: the
 * native package on Node, `esbuild-wasm` (once initialized) in browsers and workers. Files are
 * read from memory; any import that is not a relative file of the process fails, but the trigger
 * helpers (TRIGGERS_MODULE), which the bundler serves from the engine's own source.
 */
export function esbuildBundler(esbuild: EsbuildApi): Bundler {
  return async ({ entry, files }) => {
    const plugin = {
      name: "process-files",
      setup(build: {
        onResolve(
          o: { filter: RegExp },
          cb: (a: { path: string; importer: string; kind: string }) => unknown,
        ): void;
        onLoad(
          o: { filter: RegExp; namespace: string },
          cb: (a: { path: string }) => unknown,
        ): void;
      }) {
        build.onResolve({ filter: /.*/ }, ({ path, importer, kind }) => {
          if (kind === "entry-point") return { path, namespace: NAMESPACE };
          if (path === TRIGGERS_MODULE) return { path, namespace: HELPERS };
          const target = path.startsWith(".") ? resolveIn(importer, path) : undefined;
          if (target === undefined || files[target] === undefined) {
            return { errors: [{ text: `import "${path}" is not a file of the process` }] };
          }
          return { path: target, namespace: NAMESPACE };
        });
        build.onLoad({ filter: /.*/, namespace: HELPERS }, () => ({
          contents: triggersModuleSource(),
          loader: "js",
        }));
        build.onLoad({ filter: /.*/, namespace: NAMESPACE }, ({ path }) => ({
          contents: files[path],
          loader: path.endsWith(".json") ? "json" : path.endsWith(".ts") ? "ts" : "js",
        }));
      },
    };
    try {
      const result = await esbuild.build({
        entryPoints: [entry],
        bundle: true,
        write: false,
        format: "esm",
        platform: "neutral",
        target: "es2022",
        logLevel: "silent",
        legalComments: "none",
        charset: "utf8",
        plugins: [plugin],
      });
      return result.outputFiles?.[0]?.text ?? "";
    } catch (e) {
      const errors = (e as { errors?: EsbuildMessage[] }).errors ?? [];
      const problems: BundlerProblem[] = errors.map((m) => ({
        ...(m.location?.file ? { file: m.location.file.replace(`${NAMESPACE}:`, "") } : {}),
        ...(m.location?.line ? { line: m.location.line } : {}),
        message: m.text,
      }));
      throw Object.assign(new Error((e as Error).message), {
        problems: problems.length ? problems : [{ message: (e as Error).message }],
      });
    }
  };
}
