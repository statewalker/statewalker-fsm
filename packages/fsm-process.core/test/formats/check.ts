// The format guard: each stored format, and each file or protocol shape that had alternatives, is
// read and written through one owner module. A source file outside a format's owners must not hold
// the format's literals (its paths, file names, extensions, data-model paths and id patterns), and
// only the files the manifest lists may call `JSON.parse`. Literals are what the code holds in
// strings, template literals and regular expressions; comments do not count.

/** A format and its owner modules, as `modules.json` lists them. */
export type FormatSpec = {
  /** The format's name, as the package README's table of formats names it. */
  format: string;
  /** The files that own it: the only ones that may hold its literals. */
  owners: string[];
  /** Regular expressions (source text) a literal of the format matches. */
  literals: string[];
  /**
   * Regular expressions (source text) a line of code that builds or parses the format by hand
   * matches: its source text, literals included, comments left out.
   */
  code?: string[];
  /** Files that hold such a literal for another reason, each with why. */
  exempt?: Record<string, string>;
};

export type FormatManifest = {
  formats: FormatSpec[];
  /**
   * Folders outside this package the guard also reads (from the repository root, a `*` segment for
   * every folder there), each with what it holds. Their files are keyed by that path.
   */
  formatPlaces?: Record<string, string>;
  /** Files (or folders, ending in `/`) the guard does not read, each with why. */
  formatExempt?: Record<string, string>;
  /** The files that may call `JSON.parse`, each with what it parses. */
  jsonParse: Record<string, string>;
};

export type FormatIssue = {
  file: string;
  line: number;
  kind: "literal" | "code" | "json-parse";
  /** The format whose literal it is (for `literal`). */
  format?: string;
  text: string;
};

/** One literal of a source file: a string, a template literal's text, or a regular expression. */
export type Literal = { text: string; line: number };

/**
 * The literals of a TypeScript source, the text of its code (comments and literals blanked) and
 * its source without comments (`bare`). A small scanner: strings, template literals (with nested
 * `${…}`), regular expressions, comments.
 */
export function scanLiterals(source: string): { literals: Literal[]; code: string; bare: string } {
  const literals: Literal[] = [];
  let code = "";
  let bare = "";
  let line = 1;
  let i = 0;
  // Before a `/`, the last significant code character tells a division from a regular expression.
  let last = "";
  // The brace depths at which each open template literal's `${` started.
  const templates: number[] = [];
  let depth = 0;
  const n = source.length;

  const take = (from: number, to: number) => {
    for (let k = from; k < to; k++) {
      if (source[k] !== "\n") continue;
      line++;
      code += "\n";
    }
  };
  /** Reads a template literal's text from `i` (after a backtick or a `}`) to its end or a `${`. */
  const templateText = () => {
    const start = line;
    let text = "";
    while (i < n) {
      const c = source[i];
      if (c === "\\") {
        text += source.slice(i, i + 2);
        take(i, i + 2);
        i += 2;
      } else if (c === "`") {
        i++;
        literals.push({ text, line: start });
        code += "``";
        last = "`";
        return;
      } else if (c === "$" && source[i + 1] === "{") {
        i += 2;
        literals.push({ text, line: start });
        code += "`${";
        templates.push(depth);
        depth++;
        last = "{";
        return;
      } else {
        if (c === "\n") {
          line++;
          code += "\n";
        }
        text += c;
        i++;
      }
    }
  };

  while (i < n) {
    const c = source[i];
    const next = source[i + 1];
    const from = i;
    if (c === "/" && next === "/") {
      while (i < n && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      take(i, stop);
      bare += source.slice(i, stop).replace(/[^\n]/g, "");
      i = stop;
      continue;
    }
    if (c === '"' || c === "'") {
      const start = line;
      let text = "";
      i++;
      while (i < n && source[i] !== c && source[i] !== "\n") {
        if (source[i] === "\\") {
          text += source.slice(i, i + 2);
          i += 2;
        } else text += source[i++];
      }
      i++;
      literals.push({ text, line: start });
      code += '""';
      last = '"';
    } else if (c === "`") {
      i++;
      templateText();
    } else if (c === "}" && templates.length && templates[templates.length - 1] === depth - 1) {
      templates.pop();
      depth--;
      i++;
      templateText();
    } else if (c === "/" && startsRegex(last, code)) {
      const start = line;
      let text = "";
      let inClass = false;
      i++;
      while (i < n && source[i] !== "\n") {
        const r = source[i];
        if (r === "\\") {
          text += source.slice(i, i + 2);
          i += 2;
          continue;
        }
        if (r === "[") inClass = true;
        else if (r === "]") inClass = false;
        else if (r === "/" && !inClass) break;
        text += r;
        i++;
      }
      i++;
      while (i < n && /[a-z]/.test(source[i])) i++;
      literals.push({ text, line: start });
      code += "/re/";
      last = "/";
    } else {
      if (c === "{") depth++;
      else if (c === "}") depth--;
      if (c === "\n") line++;
      if (!/\s/.test(c)) last = c;
      code += c;
      i++;
    }
    bare += source.slice(from, i);
  }
  return { literals, code, bare };
}

/** Keywords after which a `/` starts a regular expression, not a division. */
const BEFORE_REGEX = new Set(
  "return typeof case do else in of new delete void throw yield await instanceof".split(" "),
);

/** Whether a `/` starts a regular expression, after `last` (the last code character). */
function startsRegex(last: string, code: string): boolean {
  if (!/[\w$)\]"'`]/.test(last)) return true;
  const word = /[A-Za-z_$][\w$]*$/.exec(code.trimEnd())?.[0];
  return word !== undefined && BEFORE_REGEX.has(word);
}

const listed = (entries: Record<string, string> | undefined, file: string) =>
  Object.keys(entries ?? {}).some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));

/** The format guard's issues over the given sources (path relative to the package → text). */
export function checkFormats(
  manifest: FormatManifest,
  sources: Record<string, string>,
): FormatIssue[] {
  const issues: FormatIssue[] = [];
  const rules = manifest.formats.map((f) => ({
    ...f,
    patterns: f.literals.map((l) => new RegExp(l)),
    codePatterns: (f.code ?? []).map((l) => new RegExp(l)),
  }));
  for (const [file, text] of Object.entries(sources)) {
    if (listed(manifest.formatExempt, file)) continue;
    const { literals, code, bare } = scanLiterals(text);
    const bareLines = bare.split("\n");
    for (const rule of rules) {
      if (rule.owners.includes(file) || listed(rule.exempt, file)) continue;
      for (const literal of literals) {
        // Escapes of punctuation (`\.`, `\/`) do not hide a literal.
        const plain = literal.text.replace(/\\([^\w])/g, "$1");
        if (rule.patterns.some((p) => p.test(plain))) {
          issues.push({
            file,
            line: literal.line,
            kind: "literal",
            format: rule.format,
            text: literal.text,
          });
        }
      }
      bareLines.forEach((codeLine, index) => {
        if (rule.codePatterns.some((p) => p.test(codeLine))) {
          issues.push({
            file,
            line: index + 1,
            kind: "code",
            format: rule.format,
            text: codeLine.trim(),
          });
        }
      });
    }
    if (!listed(manifest.jsonParse, file)) {
      code.split("\n").forEach((codeLine, index) => {
        if (/\bJSON\s*\.\s*parse\b/.test(codeLine)) {
          issues.push({ file, line: index + 1, kind: "json-parse", text: codeLine.trim() });
        }
      });
    }
  }
  return issues;
}

/** One line per issue, for a readable failure. */
export const describeIssues = (issues: FormatIssue[]) =>
  issues.map((i) =>
    i.kind === "literal"
      ? `${i.file}:${i.line} holds a literal of "${i.format}": ${JSON.stringify(i.text)}`
      : i.kind === "code"
        ? `${i.file}:${i.line} builds or parses "${i.format}" by hand: ${i.text}`
        : `${i.file}:${i.line} calls JSON.parse outside the files modules.json lists: ${i.text}`,
  );
