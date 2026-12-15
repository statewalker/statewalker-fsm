// The tokens of process code, for the build's static scans (sources.ts): strings, template
// literals and regular expressions are single tokens and comments are dropped, so text that only
// looks like code inside them is never read as code (#306). Not a parser: no grammar beyond
// pairing brackets; the bundler reports what the scans cannot see.

export type Token = {
  kind: "name" | "string" | "number" | "regex" | "punct";
  /** A name or punctuator as written; a string's value (escapes resolved). */
  text: string;
  /** Whether a line break comes before it (statements may end there without a `;`). */
  newLine: boolean;
  /** A template literal with `${…}`: its value is not known. */
  dynamic?: boolean;
};

export type Tokens = {
  list: Token[];
  /** For a bracket, the index of its partner (-1 when unpaired); -1 for any other token. */
  partner: number[];
  /** Whether the token is outside every bracket. */
  topLevel: boolean[];
};

const PUNCTUATOR =
  /^(?:\?\?=|\?\?|\?\.(?!\d)|=>|\.\.\.|===|!==|\*\*=|<<=|>>>=|>>=|>>>|&&=|\|\|=|[=!<>]=|&&|\|\||\+\+|--|[-+*/%&|^]=|<<|>>)/;
/** Names after which a `/` starts a regular expression, not a division. */
const BEFORE_REGEX = new Set([
  ...["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void"],
  ...["throw", "yield", "await"],
]);
const OPENING: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const isClosing = (t: Token | undefined) => t?.kind === "punct" && ")]}".includes(t.text);

/** The end of a quoted string starting at `start`, and its value. */
function readString(source: string, start: number): { value: string; end: number } {
  const quote = source[start];
  let value = "";
  let i = start + 1;
  while (i < source.length && source[i] !== quote && source[i] !== "\n") {
    if (source[i] === "\\") i++;
    value += source[i++] ?? "";
  }
  return { value, end: i + 1 };
}

/** The end of a template literal starting at `start`, its static text, and whether it has `${}`. */
function readTemplate(source: string, start: number) {
  let value = "";
  let dynamic = false;
  let i = start + 1;
  while (i < source.length && source[i] !== "`") {
    if (source[i] === "\\") {
      value += source[i + 1] ?? "";
      i += 2;
    } else if (source.startsWith("${", i)) {
      dynamic = true;
      i = lex(source, i + 2, true).end;
    } else value += source[i++];
  }
  return { value, dynamic, end: i + 1 };
}

/** The end of a regular expression literal starting at `start` (with its flags). */
function readRegex(source: string, start: number): number {
  let i = start + 1;
  let inClass = false;
  while (i < source.length && source[i] !== "\n" && (inClass || source[i] !== "/")) {
    if (source[i] === "\\") i++;
    else if (source[i] === "[") inClass = true;
    else if (source[i] === "]") inClass = false;
    i++;
  }
  i++;
  while (/[\w$]/.test(source[i] ?? "")) i++;
  return i;
}

/** The tokens from `pos`; inside a template's `${`, up to its closing `}`. */
function lex(source: string, pos: number, inTemplate: boolean): { list: Token[]; end: number } {
  const list: Token[] = [];
  let newLine = false;
  let depth = 0;
  const push = (kind: Token["kind"], text: string, dynamic = false) => {
    list.push({ kind, text, newLine, ...(dynamic ? { dynamic } : {}) });
    newLine = false;
  };
  while (pos < source.length) {
    const c = source[pos];
    if (c === "\n") {
      newLine = true;
      pos++;
    } else if (/\s/.test(c)) pos++;
    else if (source.startsWith("//", pos)) {
      const eol = source.indexOf("\n", pos);
      pos = eol < 0 ? source.length : eol;
    } else if (source.startsWith("/*", pos)) {
      const close = source.indexOf("*/", pos + 2);
      pos = close < 0 ? source.length : close + 2;
      newLine = true;
    } else if (c === '"' || c === "'") {
      const s = readString(source, pos);
      push("string", s.value);
      pos = s.end;
    } else if (c === "`") {
      const s = readTemplate(source, pos);
      push("string", s.value, s.dynamic);
      pos = s.end;
    } else if (c === "/" && startsRegex(list.at(-1))) {
      const end = readRegex(source, pos);
      push("regex", source.slice(pos, end));
      pos = end;
    } else {
      const word = /^[A-Za-z_$][\w$]*/.exec(source.slice(pos, pos + 256))?.[0];
      const num = word ? undefined : /^\d[\w.]*/.exec(source.slice(pos, pos + 64))?.[0];
      const text = word ?? num ?? PUNCTUATOR.exec(source.slice(pos, pos + 4))?.[0] ?? c;
      if (word) push("name", text);
      else if (num) push("number", text);
      else {
        if (inTemplate && text === "{") depth++;
        if (inTemplate && text === "}" && depth-- === 0) return { list, end: pos + 1 };
        push("punct", text);
      }
      pos += text.length;
    }
  }
  return { list, end: pos };
}

/** Whether a `/` after this token starts a regular expression. */
function startsRegex(previous: Token | undefined): boolean {
  if (!previous) return true;
  if (previous.kind === "punct") return !isClosing(previous);
  return previous.kind === "name" && BEFORE_REGEX.has(previous.text);
}

/** The tokens of a source file, with its brackets paired. */
export function tokenize(source: string): Tokens {
  const list = lex(source, 0, false).list;
  const partner = list.map(() => -1);
  const topLevel = list.map(() => false);
  const open: number[] = [];
  list.forEach((token, i) => {
    topLevel[i] = open.length === 0;
    if (token.kind !== "punct") return;
    if (OPENING[token.text]) open.push(i);
    else if (isClosing(token) && open.length) {
      const o = open.pop() as number;
      partner[o] = i;
      partner[i] = o;
    }
  });
  return { list, partner, topLevel };
}
