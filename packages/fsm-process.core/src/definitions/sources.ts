// Static scans of process code. They read the text with patterns, not a parser: enough for the
// conventions of process folders, and the bundler reports anything they miss. Static imports
// count only at the start of a line, so import-like text inside strings is not one.

export type ImportRef = {
  specifier: string;
  /** `import type` / `export type … from`: erased by the build. */
  typeOnly: boolean;
  /** A dynamic import: a call of `import`. */
  dynamic: boolean;
  /** 1-based line of the import. */
  line: number;
};

const IMPORT_PATTERNS: Array<{ pattern: RegExp; dynamic: boolean }> = [
  {
    pattern: /^[ \t]*import\s+(type\s+)?[\w*{}\s,$]*?\s*from\s*["']([^"']+)["']/gm,
    dynamic: false,
  },
  {
    pattern:
      /^[ \t]*export\s+(type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s*from\s*["']([^"']+)["']/gm,
    dynamic: false,
  },
  { pattern: /^[ \t]*import\s*()["']([^"']+)["']/gm, dynamic: false },
  { pattern: /\bimport\s*\(()\s*["']([^"']+)["']\s*\)/g, dynamic: true },
];

const lineAt = (text: string, index: number) => text.slice(0, index).split("\n").length;

/** The imports of a source file, in order of appearance. */
export function scanImports(text: string): ImportRef[] {
  const found: Array<ImportRef & { index: number }> = [];
  for (const { pattern, dynamic } of IMPORT_PATTERNS) {
    for (const m of text.matchAll(pattern)) {
      const index = (m.index ?? 0) + (m[0].length - m[0].trimStart().length);
      found.push({
        specifier: m[2],
        typeOnly: !!m[1],
        dynamic,
        line: lineAt(text, index),
        index,
      });
    }
  }
  return found.sort((a, b) => a.index - b.index).map(({ index: _, ...ref }) => ref);
}

/** The names a source file exports (functions, variables, classes and `export { … }` lists). */
export function exportNames(text: string): string[] {
  const names: string[] = [];
  for (const m of text.matchAll(
    /\bexport\s+(?:async\s+)?(?:function\s*\*?|const|let|var|class)\s*(\w+)/g,
  )) {
    names.push(m[1]);
  }
  for (const m of text.matchAll(/\bexport\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(",")) {
      const name = part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (name && name !== "default") names.push(name);
    }
  }
  return names;
}

/**
 * The events each exported trigger proposes literally: `return "e"`, `=> "e"`, `? "e"`,
 * `{ event: "e" }`, and a folder watch's `added: "e"` and `removed: "e"`. A trigger's code runs to
 * the next top-level `export`.
 */
export function proposedEvents(text: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const starts = [...text.matchAll(/^export\s+(?:async\s+)?(?:function\s*\*?\s*|const\s+)(\w+)/gm)];
  starts.forEach((m, i) => {
    const body = text.slice(m.index ?? 0, starts[i + 1]?.index ?? text.length);
    const events = new Set<string>();
    for (const e of body.matchAll(
      /(?:\breturn\s+|=>\s*|\?\s*|\b(?:event|added|removed)\s*:\s*)["'`](\w+)["'`]/g,
    )) {
      events.add(e[1]);
    }
    out.set(m[1], events);
  });
  return out;
}

/** Process names spawned literally: `spawn(key, { process: "Name", … })`. */
export function spawnedNames(text: string): string[] {
  return [...text.matchAll(/\bspawn\([^;{]*\{[^}]*?\bprocess\s*:\s*["'`]([\w-]+)["'`]/g)].map(
    (m) => m[1],
  );
}
