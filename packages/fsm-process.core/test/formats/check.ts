// The format guard: each stored format, and each file or protocol shape that had alternatives, is
// read and written through one owner module. A source file outside a format's owners must not hold
// the format's literals (its paths, file names, extensions, data-model paths and id patterns), and
// only the owners of a JSON format (`json`) may encode or decode JSON: call `JSON.parse`, read a
// request's or a response's `.json()`, or hand `JSON.stringify`'s text to storage or the wire (a
// write, an encoder, a send, a `Response` or a request body, or pretty-printed). JSON that belongs
// to no format (what a person typed, command-line arguments) is exempt by file, with why. Literals
// are what the code holds in strings, template literals and regular expressions; comments do not
// count.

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
  /**
   * What JSON the format is, when it is JSON: its owners, and only they, may encode and decode it
   * (`JSON.parse`, `.json()`, `JSON.stringify` to storage or the wire).
   */
  json?: string;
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
  /** Files whose JSON belongs to no format (what a person typed, command-line arguments), each with why. */
  jsonExempt?: Record<string, string>;
};

export type FormatIssue = {
  file: string;
  line: number;
  kind: "literal" | "code" | "json-parse" | "json-write" | "json-read";
  /** The format whose literal it is (for `literal`). */
  format?: string;
  text: string;
};

/** One literal of a source file: a string, a template literal's text, a regular expression or JSX text. */
export type Literal = { text: string; line: number };

/** Keywords after which a `/` starts a regular expression (and a `<` a JSX element), not an operator. */
const BEFORE_EXPRESSION = new Set(
  "return typeof case do else in of new delete void throw yield await instanceof".split(" "),
);

/**
 * The literals of a TypeScript source, the text of its code (comments and literals blanked) and
 * its source without comments (`bare`); `code` and `bare` keep the source's lines. With `jsx`
 * (a `.tsx` file), JSX elements are read too: attribute strings and JSX text are literals,
 * `{…}` containers are code. Limits: in a `.tsx` file a generic function type (`type F = <T>(x: T)
 * => T`) reads as JSX, and a regular expression right after `)` (`if (x) /re/`) as a division.
 */
export function scanLiterals(
  source: string,
  options: { jsx?: boolean } = {},
): { literals: Literal[]; code: string; bare: string } {
  const jsx = options.jsx === true;
  const literals: Literal[] = [];
  const n = source.length;
  const lineStarts = [0];
  for (let k = 0; k < n; k++) if (source[k] === "\n") lineStarts.push(k + 1);
  const lineAt = (pos: number) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= pos) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const newlines = (s: string) => s.replace(/[^\n]/g, "");

  let code = "";
  let bare = "";
  let i = 0; // the scanner's position
  let o = 0; // what is written out so far
  // Before a `/` or a `<`, the last code token tells an operator from the start of an expression.
  let last = "";
  let lastWord = "";

  /** Writes the source up to `to` as code. */
  const keep = (to: number) => {
    const s = source.slice(o, to);
    code += s;
    bare += s;
    o = to;
  };
  /** Writes the source up to `to` as a literal's text: blanked in `code`. */
  const blank = (to: number) => {
    const s = source.slice(o, to);
    code += newlines(s);
    bare += s;
    o = to;
  };
  /** Writes the source up to `to` as a comment: blanked in both. */
  const drop = (to: number) => {
    const s = newlines(source.slice(o, to));
    code += s;
    bare += s;
    o = to;
  };
  /** Records `source[from, to)` as a literal (its text is then blanked in `code`). */
  const literal = (from: number, to: number, text = source.slice(from, to), at = from) => {
    literals.push({ text, line: lineAt(at) });
    keep(from);
    blank(to);
  };
  const expressionStarts = () => !/[\w$)\]"'`]/.test(last) || BEFORE_EXPRESSION.has(lastWord);
  const value = () => {
    last = '"';
    lastWord = "";
  };

  /** Code up to the end, or (with `inBraces`) up to the `}` closing the enclosing `{`/`${`. */
  const scanCode = (inBraces: boolean) => {
    let depth = 0;
    while (i < n) {
      const c = source[i];
      const next = source[i + 1];
      if (c === "/" && next === "/") {
        keep(i);
        const end = source.indexOf("\n", i);
        i = end < 0 ? n : end;
        drop(i);
      } else if (c === "/" && next === "*") {
        keep(i);
        const end = source.indexOf("*/", i + 2);
        i = end < 0 ? n : end + 2;
        drop(i);
      } else if (c === '"' || c === "'") {
        const start = ++i;
        while (i < n && source[i] !== c && source[i] !== "\n") i += source[i] === "\\" ? 2 : 1;
        literal(start, Math.min(i, n));
        if (source[i] === c) i++;
        value();
      } else if (c === "`") {
        template();
      } else if (c === "/" && expressionStarts()) {
        regex();
      } else if (jsx && c === "<" && expressionStarts() && startsJsx(i + 1)) {
        element();
        value();
      } else if (/[\w$]/.test(c)) {
        const word = /[\w$]+/y;
        word.lastIndex = i;
        const w = word.exec(source)?.[0] ?? c;
        i += w.length;
        last = w[w.length - 1];
        lastWord = /^\d/.test(w) ? "" : w;
      } else {
        if (c === "{") depth++;
        else if (c === "}") {
          if (depth === 0 && inBraces) return;
          depth--;
        }
        if (!/\s/.test(c)) {
          last = c;
          lastWord = "";
        }
        i++;
      }
    }
  };

  /** A template literal from its backtick: its text parts are literals, `${…}` is code. */
  const template = () => {
    let start = ++i;
    while (i < n) {
      const c = source[i];
      if (c === "\\") i += 2;
      else if (c === "`") {
        literal(start, i);
        i++;
        value();
        return;
      } else if (c === "$" && source[i + 1] === "{") {
        literal(start, i);
        i += 2;
        last = "{";
        lastWord = "";
        scanCode(true);
        if (i < n) i++;
        start = i;
      } else i++;
    }
    literal(start, n);
  };

  const regex = () => {
    const start = ++i;
    let inClass = false;
    while (i < n && source[i] !== "\n") {
      const r = source[i];
      if (r === "\\") {
        i += 2;
        continue;
      }
      if (r === "[") inClass = true;
      else if (r === "]") inClass = false;
      else if (r === "/" && !inClass) break;
      i++;
    }
    literal(start, Math.min(i, n));
    i++;
    while (i < n && /[a-z]/.test(source[i])) i++;
    value();
  };

  /**
   * Whether a `<` before `at`, in expression position, opens a JSX element: a fragment or a
   * name, not a type parameter list (`<T,>`, `<T extends …>`, `<T = …>`).
   */
  const startsJsx = (at: number) => {
    if (source[at] === ">") return true;
    const m = /([A-Za-z_$][\w$.:-]*)(\s*)(.?)/y;
    m.lastIndex = at;
    const r = m.exec(source);
    if (!r) return false;
    if (r[3] === "," || r[3] === "=") return false;
    return !(r[2] && /^extends\b/.test(source.slice(at + r[1].length + r[2].length)));
  };

  /** A JSX element from its `<`, up to the end of its closing tag (or its `/>`). */
  const element = () => {
    i++;
    if (source[i] === ">") {
      i++;
      children();
      return;
    }
    while (i < n) {
      const c = source[i];
      if (c === "/" && source[i + 1] === ">") {
        i += 2;
        return;
      }
      if (c === ">") {
        i++;
        children();
        return;
      }
      if (c === "{") {
        i++;
        container();
      } else if (c === '"' || c === "'") {
        // JSX attribute strings have no escapes and may span lines.
        const start = ++i;
        const end = source.indexOf(c, start);
        i = end < 0 ? n : end;
        literal(start, i);
        i++;
      } else if (c === "<") {
        element();
      } else i++;
    }
  };

  /** A `{…}` expression container, from after its `{` to after its `}`. */
  const container = () => {
    last = "{";
    lastWord = "";
    scanCode(true);
    if (i < n) i++;
  };

  /** The children of a JSX element, from after its opening tag to after its closing tag. */
  const children = () => {
    let start = i;
    const text = () => {
      const raw = source.slice(start, i);
      const t = raw.trim();
      if (t) literal(start, i, t, start + raw.indexOf(t));
    };
    while (i < n) {
      const c = source[i];
      if (c === "{") {
        text();
        i++;
        container();
        start = i;
      } else if (c === "<" && source[i + 1] === "/") {
        text();
        const end = source.indexOf(">", i);
        i = end < 0 ? n : end + 1;
        return;
      } else if (c === "<") {
        text();
        element();
        start = i;
      } else i++;
    }
    text();
  };

  // A `#!` line is trivia, as TypeScript reads it.
  if (source.startsWith("#!")) {
    i = source.indexOf("\n") < 0 ? n : source.indexOf("\n");
    drop(i);
  }
  scanCode(false);
  keep(n);
  return { literals, code, bare };
}

const listed = (entries: Record<string, string> | undefined, file: string) =>
  Object.keys(entries ?? {}).some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));

/** The format guard's issues over the given sources (path relative to the package → text). */
export function checkFormats(
  manifest: FormatManifest,
  sources: Record<string, string>,
): FormatIssue[] {
  const issues: FormatIssue[] = [];
  const jsonOwners = new Set(manifest.formats.filter((f) => f.json).flatMap((f) => f.owners));
  const rules = manifest.formats.map((f) => ({
    ...f,
    patterns: f.literals.map((l) => new RegExp(l)),
    codePatterns: (f.code ?? []).map((l) => new RegExp(l)),
  }));
  for (const [file, text] of Object.entries(sources)) {
    if (listed(manifest.formatExempt, file)) continue;
    const { literals, code, bare } = scanLiterals(text, { jsx: file.endsWith(".tsx") });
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
    if (!jsonOwners.has(file) && !listed(manifest.jsonExempt, file)) {
      issues.push(...jsonIssues(file, code.split("\n")));
    }
  }
  return issues;
}

/** Where a text goes to storage or the wire: a write, an encoder, a send, a response or a body. */
const SINK =
  /\b(write\w*|encode\w*|send\w*|postMessage|end|put)\s*\(|\bnew\s+Response\s*\(|\bfetch\s*\(|\bbody\s*:/;
const STRINGIFY = /\bJSON\s*\.\s*stringify\s*\(/;
/** How far (in lines) a variable holding `JSON.stringify`'s text is followed to a sink. */
const FOLLOW = 8;

/** The JSON a file encodes or decodes itself, line by line (`lines`: its code, literals blanked). */
function jsonIssues(file: string, lines: string[]): FormatIssue[] {
  const issues: FormatIssue[] = [];
  const at = (index: number, kind: FormatIssue["kind"]) =>
    issues.push({ file, line: index + 1, kind, text: lines[index].trim() });
  lines.forEach((line, index) => {
    if (/\bJSON\s*\.\s*parse\b/.test(line)) at(index, "json-parse");
    if (/\.json\s*\(\s*\)/.test(line)) at(index, "json-read");
    if (STRINGIFY.test(line) && stringifyWrites(lines, index)) at(index, "json-write");
  });
  return issues;
}

/** Whether the `JSON.stringify` on line `index` hands its text to storage or the wire. */
function stringifyWrites(lines: string[], index: number): boolean {
  const line = lines[index];
  if (SINK.test(line)) return true;
  // Pretty-printed: a file's text.
  if (/\bJSON\s*\.\s*stringify\s*\(.*,\s*null\s*,/.test(line)) return true;
  // Returned by an encoder.
  if (/(\breturn|=>)\s*JSON\s*\.\s*stringify\b/.test(line)) {
    for (let k = index; k >= Math.max(0, index - 3); k--) {
      const name = /\b(?:function\s+|const\s+|let\s+)([A-Za-z_$][\w$]*)/.exec(lines[k])?.[1];
      if (name) return /^(encode|serialize)/i.test(name);
    }
  }
  // Held in a variable that reaches a sink.
  const held = /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*JSON\s*\.\s*stringify\b/.exec(line)?.[1];
  if (held) {
    const name = new RegExp(`\\b${held.replace(/\$/g, "\\$")}\\b`);
    for (let k = index + 1; k <= Math.min(lines.length - 1, index + FOLLOW); k++) {
      if (SINK.test(lines[k]) && name.test(lines[k])) return true;
    }
  }
  return false;
}

/** One line per issue, for a readable failure. */
export const describeIssues = (issues: FormatIssue[]) =>
  issues.map((i) =>
    i.kind === "literal"
      ? `${i.file}:${i.line} holds a literal of "${i.format}": ${JSON.stringify(i.text)}`
      : i.kind === "code"
        ? `${i.file}:${i.line} builds or parses "${i.format}" by hand: ${i.text}`
        : `${i.file}:${i.line} ${JSON_KINDS[i.kind]} outside the owners of a JSON format: ${i.text}`,
  );

const JSON_KINDS: Record<string, string> = {
  "json-parse": "calls JSON.parse",
  "json-read": "reads .json()",
  "json-write": "writes JSON.stringify's text",
};
