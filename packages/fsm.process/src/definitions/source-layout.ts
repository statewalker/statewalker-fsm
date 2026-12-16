// A process folder of a library, as an author writes it, read only here:
//
//   <Name>/process.json         the manifest
//   <Name>/process.fsm.json     the chart
//   <Name>/triggers/ handlers/ exits/ cleanups/ scripted/ lib/    code (and the data files code imports)
//   <Name>/prompts/             prompts (Markdown)
//   <Name>/surfaces/<State>.json  hand-written surfaces
//   <Name>/migrations/<from>-<to>.json|.ts  migration steps (definitions/migrations.ts)
//
// Anything else in the folder (examples/, README.md) is not part of the definition.

/** The manifest and the chart, by their path in the process folder. */
export const SOURCE_FILES = { manifest: "process.json", chart: "process.fsm.json" } as const;

/** The folders of a process folder that hold its definition. */
export const SOURCE_FOLDERS = {
  triggers: "triggers/",
  handlers: "handlers/",
  exits: "exits/",
  cleanups: "cleanups/",
  scripted: "scripted/",
  lib: "lib/",
  prompts: "prompts/",
  surfaces: "surfaces/",
  migrations: "migrations/",
} as const;

export type SourceFolder = keyof typeof SOURCE_FOLDERS;

/** The folders of process code (and the data files code imports). */
export const CODE_FOLDERS: SourceFolder[] = [
  "triggers",
  "handlers",
  "exits",
  "cleanups",
  "scripted",
  "lib",
  "migrations",
];

const DEFINITION_FILES: string[] = Object.values(SOURCE_FILES);
const SURFACE = /^surfaces\/([^/]+)\.json$/;

/** A file of a process folder (relative to it), in the library (`<Name>/<path>`). */
export const sourcePath = (process: string, path: string) => `${process}/${path}`;

/** The definition folder a file of a process folder is in; undefined when none. */
export const folderOf = (path: string): SourceFolder | undefined =>
  (Object.keys(SOURCE_FOLDERS) as SourceFolder[]).find((f) => path.startsWith(SOURCE_FOLDERS[f]));

/** Whether a file of a process folder is part of its definition. */
export const isDefinitionFile = (path: string) =>
  DEFINITION_FILES.includes(path) || folderOf(path) !== undefined;

/** Whether a file of a process folder is in a code folder. */
export const isInCodeFolder = (path: string) => {
  const folder = folderOf(path);
  return folder !== undefined && CODE_FOLDERS.includes(folder);
};

const PROMPT = /^prompts\/([^/]+)\.md$/;

/** A prompt's file in a process folder. */
export const promptFile = (prompt: string) => `${SOURCE_FOLDERS.prompts}${prompt}.md`;

/** The prompt a file is; undefined when it is not `prompts/<name>.md`. */
export const promptOf = (path: string): string | undefined => PROMPT.exec(path)?.[1];

/** The state a surface file is named after; undefined when it is not `surfaces/<State>.json`. */
export const surfaceStateOf = (path: string): string | undefined => SURFACE.exec(path)?.[1];
