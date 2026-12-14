// Display blocks: what state data shows. Checked when a state shows them; a file block's reference
// is filled in by the engine from the file it names, when the block is published.
import { instancePathProblem } from "../definitions/index.ts";
import type { DisplayBlock, ShowContent } from "./context.ts";
import { runFilePath } from "./layout.ts";
import type { RunFiles } from "./ports.ts";
import {
  dataUri,
  type FileReference,
  fileNameOf,
  fileReference,
  formatRunUri,
  parseRunUri,
  type RunUri,
  runUriPath,
} from "./run-uri.ts";

/** Why `block` is not a display block; undefined when it is. */
export function blockProblem(block: unknown): string | undefined {
  return blockProblemWith(block, parseRunUri, instancePathProblem);
}

/**
 * The check, self-contained (generated into a Worker Loader isolate, context-runtime.ts): the
 * run-URI parser and the rule of a path in the instance's files (definitions/instance-paths.ts)
 * are given to it. Methods only, no named arrows (a build's keepNames wraps them).
 */
export function blockProblemWith(
  block: unknown,
  parse: (uri: string) => RunUri | undefined,
  pathProblem: (path: string) => string | undefined,
): string | undefined {
  const is = {
    object(v: unknown): v is Record<string, unknown> {
      return typeof v === "object" && v !== null && !Array.isArray(v);
    },
    optionalString(v: unknown) {
      return v === undefined || typeof v === "string";
    },
  };
  if (!is.object(block)) return "a display block is an object with a kind";
  switch (block.kind) {
    case "markdown":
      return typeof block.text === "string" ? undefined : "a markdown block has its text";
    case "progress": {
      const v = block.value;
      if (v !== undefined && (typeof v !== "number" || !(v >= 0 && v <= 1))) {
        return "a progress block's value is a number from 0 to 1 (absent: not known)";
      }
      return is.optionalString(block.label) ? undefined : "a progress block's label is text";
    }
    case "citation": {
      if (typeof block.title !== "string" || !block.title) return "a citation has a title";
      if (!is.optionalString(block.quote)) return "a citation's quote is text";
      const url = block.url;
      if (url === undefined) return undefined;
      const ok =
        typeof url === "string" &&
        (/^https?:\/\/[^\s]+$/.test(url) || (parse(url) !== undefined && !url.includes("?")));
      return ok ? undefined : "a citation links to an http(s) URL or a run: URI of its run";
    }
    case "file": {
      if (!is.optionalString(block.label)) return "a file block's label is text";
      if (block.path !== undefined && block.uri !== undefined) {
        return "a file block names its file by path or by uri, not both";
      }
      if (block.path !== undefined) {
        if (typeof block.path !== "string") return "a file block's path is text";
        const problem = pathProblem(block.path);
        return problem ? `a file block's path ${JSON.stringify(block.path)} ${problem}` : undefined;
      }
      if (typeof block.uri === "string") {
        const uri = parse(block.uri);
        return uri && !uri.at
          ? undefined
          : "a file block's uri is a run: URI of its run, without ?at=";
      }
      return "a file block names its file: a path in the instance's files, or a run: URI";
    }
    default:
      return `the display block kind ${JSON.stringify(block.kind)} is not markdown, progress, file or citation`;
  }
}

/** `content` as blocks, checked: throws a TypeError naming the first block that is not one. */
export function checkedBlocks(content: ShowContent): DisplayBlock[] {
  return checkedBlocksWith(content, blockProblem);
}

/** The normalization, self-contained: the block check is given to it. */
export function checkedBlocksWith(
  content: ShowContent,
  problemOf: (block: unknown) => string | undefined,
): DisplayBlock[] {
  const blocks: unknown[] =
    typeof content === "string"
      ? [{ kind: "markdown", text: content }]
      : Array.isArray(content)
        ? content
        : [content];
  blocks.forEach((block, i) => {
    const problem = problemOf(block);
    if (problem) throw new TypeError(`display block ${i}: ${problem}`);
  });
  return structuredClone(blocks) as DisplayBlock[];
}

const TYPES: Record<string, string> = {
  md: "text/markdown",
  markdown: "text/markdown",
  txt: "text/plain",
  csv: "text/csv",
  json: "application/json",
  jsonl: "application/jsonl",
  html: "text/html",
  xml: "application/xml",
  yaml: "application/yaml",
  yml: "application/yaml",
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  zip: "application/zip",
};

/** A file's media type from its name: advisory only. */
export function mediaTypeOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return (dot > 0 && TYPES[name.slice(dot + 1).toLowerCase()]) || "application/octet-stream";
}

export const toHex = (bytes: Uint8Array) =>
  [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/** The run URI a file block names, in the run of `instance`. */
export function blockUri(block: Extract<DisplayBlock, { kind: "file" }>, instance: string): RunUri {
  if (block.path !== undefined) return dataUri(instance, block.path);
  return parseRunUri(block.uri as string) as RunUri;
}

/**
 * The reference of a file of a run, from its current content in the run folder; throws when it is
 * not there. Display blocks name small files a state wrote: it is read whole.
 */
export async function referenceOf(
  files: RunFiles,
  run: string,
  uri: RunUri,
): Promise<FileReference> {
  const full = runFilePath(run, runUriPath(uri));
  if (!(await files.exists(full))) throw new Error(`no file ${formatRunUri(uri)}`);
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of files.read(full)) {
    parts.push(part);
    size += part.length;
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const p of parts) {
    all.set(p, offset);
    offset += p.length;
  }
  const hash = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", all)));
  return fileReference(uri, { size, type: mediaTypeOf(fileNameOf(uri)), hash });
}

/** Fills in the references of file blocks; other blocks stay as they are. */
export async function resolveBlocks(
  blocks: DisplayBlock[],
  files: RunFiles,
  run: string,
  instance: string,
): Promise<DisplayBlock[]> {
  const out: DisplayBlock[] = [];
  for (const block of blocks) {
    if (block.kind !== "file") out.push(block);
    else out.push({ ...block, file: await referenceOf(files, run, blockUri(block, instance)) });
  }
  return out;
}
