// Static scans of process code, not a parser: enough for the conventions of process folders, and
// the bundler reports anything they miss. Imports are read with patterns (static ones count only
// at the start of a line, so import-like text inside strings is not one); exports and proposed
// events are read from the code's tokens (code-tokens.ts).
import { type Tokens, tokenize } from "./code-tokens.ts";
import { instanceFolderPath } from "./instance-paths.ts";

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
  const { list, partner, topLevel } = tokenize(text);
  const is = (i: number, v: string) =>
    list[i] !== undefined && list[i].kind !== "string" && list[i].text === v;
  const names: string[] = [];
  for (let i = 0; i < list.length; i++) {
    if (!topLevel[i] || !is(i, "export")) continue;
    let j = i + 1;
    if (is(j, "async")) j++;
    if (is(j, "function")) j += is(j + 1, "*") ? 2 : 1;
    else if (["const", "let", "var", "class"].some((k) => is(j, k))) j++;
    else if (is(j, "{")) {
      // `export { a, b as c, type T }`: the exported name is the last of each part.
      let last: string | undefined;
      for (let k = j + 1; k <= partner[j]; k++) {
        if (is(k, ",") || k === partner[j]) {
          if (last && last !== "default") names.push(last);
          last = undefined;
        } else if (list[k].kind === "name" && !(is(k, "type") && list[k + 1]?.kind === "name")) {
          if (!is(k, "as")) last = list[k].text;
        }
      }
      continue;
    } else continue;
    if (list[j]?.kind === "name") names.push(list[j].text);
  }
  return names;
}

/**
 * The events each exported trigger proposes literally (P2). Only literals in event position count:
 * what the trigger's own function returns (an `observe` callback, an `observe:` or `on:` function)
 * through parentheses, ternaries and `&&`/`||`/`??`, the `event` field of an object it returns,
 * a local helper's returns when it returns the helper's call, and `watchFolder`'s `added` and
 * `removed`. Literals in nested functions, arguments, comments and other strings do not (#306).
 */
export function proposedEvents(text: string): Map<string, Set<string>> {
  return new Map([...returnedEvents(text)].map(([name, r]) => [name, r.events]));
}

/** What a trigger returns, as far as its code shows (P2, P10). */
export type TriggerReturns = {
  /** The events it returns literally, as {@link proposedEvents} reads them. */
  events: Set<string>;
  /**
   * Whether `events` are all it can return: every value it returns is a literal in event position
   * or no event (`undefined`, `null`, `false`, a bare `return`, an object without `event`), through
   * the forms `proposedEvents` follows. False as soon as one value is anything else: a value read
   * from the view, a parameter, a local assigned again after its declaration, an imported helper,
   * the left side of `??` or `||`, an object with a spread, or a trigger not written with
   * `observe`, `subscribe` or `watchFolder` (statewalker-fsm#427).
   */
  complete: boolean;
};

/** {@link TriggerReturns} of each exported trigger. */
export function returnedEvents(text: string): Map<string, TriggerReturns> {
  return new TriggerScan(tokenize(text)).events();
}

/**
 * The input names each exported stand-in reads (`inputs.name`, `inputs?.name`,
 * `inputs["name"]`) within its own code, up to the next top-level `export` (P9, #312).
 */
export function inputReads(text: string): Map<string, Set<string>> {
  const tokens = tokenize(text);
  const { list } = tokens;
  const is = (i: number, v: string) =>
    list[i] !== undefined && list[i].kind !== "string" && list[i].text === v;
  const out = new Map<string, Set<string>>();
  for (const { name, start, end } of exportRanges(tokens)) {
    const names = new Set<string>();
    for (let i = start; i < end; i++) {
      if (list[i].kind !== "name" || list[i].text !== "inputs") continue;
      const key = list[i + 2];
      if ((is(i + 1, ".") || is(i + 1, "?.")) && key?.kind === "name") names.add(key.text);
      else if (is(i + 1, "[") && key?.kind === "string" && !key.dynamic && is(i + 3, "]"))
        names.add(key.text);
    }
    out.set(name, names);
  }
  return out;
}

/**
 * The variables each exported handler reads from its context (P11, statewalker-fsm#436), within its
 * own code up to the next top-level `export`. The context is the handler's first parameter (any
 * name, or destructured as `{ variables }`); its variables are `<ctx>.variables`, or a name bound
 * to them (`const v = ctx.variables`, `const { variables: v } = ctx`). Reads: `v.name`, `v?.name`,
 * `v["name"]`, and the keys of `const { name, other = 1, renamed: x } = v`; an assignment to
 * `v.name` (`=`) writes, it does not read. Not seen, so never guessed: computed names, a spread or
 * the variables passed whole to a function, and helpers the handler calls.
 */
export function handlerVariableReads(text: string): Map<string, Set<string>> {
  const tokens = tokenize(text);
  const { list, partner } = tokens;
  const is = (i: number, v: string) =>
    list[i] !== undefined && list[i].kind !== "string" && list[i].text === v;
  const member = (i: number) => is(i, ".") || is(i, "?.");
  const declares = (i: number) => is(i, "const") || is(i, "let") || is(i, "var");
  const after = (i: number) => (partner[i] > i ? partner[i] + 1 : i + 1);
  /** The keys of the object pattern `{ … }` opening at `open`, with what each binds. */
  const patternKeys = (open: number) => {
    const keys: Array<{ key: string; binds?: string }> = [];
    for (let j = open + 1; j < partner[open]; j++) {
      if (partner[j] > j) {
        j = partner[j];
        continue;
      }
      if (!is(j - 1, "{") && !is(j - 1, ",")) continue;
      const t = list[j];
      if (!(t.kind === "name" || (t.kind === "string" && !t.dynamic))) continue;
      const binds = is(j + 1, ":") && list[j + 2]?.kind === "name" ? list[j + 2].text : undefined;
      keys.push({ key: t.text, binds: binds ?? (t.kind === "name" ? t.text : undefined) });
    }
    return keys;
  };
  const out = new Map<string, Set<string>>();
  for (const { name, start, end: rangeEnd } of exportRanges(tokens)) {
    const names = new Set<string>();
    out.set(name, names);
    // The first parameter: the first `(` (or a lone name before `=>`) of the export.
    let context: string | undefined;
    const aliases = new Set<string>();
    let k = start;
    while (k < rangeEnd && !is(k, "(") && !(list[k].kind === "name" && is(k + 1, "=>"))) k++;
    if (k >= rangeEnd) continue;
    // The handler's own code ends with its body: a helper declared after it is not its code.
    let body = is(k, "(") ? partner[k] + 1 : k + 1;
    while (body < rangeEnd && !is(body, "{") && !is(body, "=>")) body = after(body);
    if (is(body, "=>")) body++;
    let end = rangeEnd;
    if (is(body, "{") && partner[body] > body) end = partner[body] + 1;
    else {
      // An expression body: up to the `;` or the declaration that follows it.
      for (let j = body; j < rangeEnd; j = after(j)) {
        if (
          is(j, ";") ||
          (j > body && ["function", "const", "let", "var", "class"].some((w) => is(j, w)))
        ) {
          end = j;
          break;
        }
      }
    }
    const first = is(k, "(") ? k + 1 : k;
    if (list[first]?.kind === "name") context = list[first].text;
    else if (is(first, "{")) {
      for (const p of patternKeys(first))
        if (p.key === "variables" && p.binds) aliases.add(p.binds);
    }
    /** The end of a variables root at `i` (`<ctx>.variables` or an alias), or -1. */
    const rootEnd = (i: number) => {
      if (list[i].kind !== "name" || member(i - 1)) return -1;
      if (aliases.has(list[i].text)) return i;
      if (list[i].text === context && member(i + 1) && is(i + 2, "variables")) return i + 2;
      return -1;
    };
    // Bindings to the variables: `const v = <root>;`, `const { variables: v } = <ctx>`.
    for (let i = start; i < end; i++) {
      if (!declares(i)) continue;
      if (list[i + 1]?.kind === "name" && is(i + 2, "=")) {
        const r = rootEnd(i + 3);
        if (r >= 0 && !member(r + 1) && !is(r + 1, "[")) aliases.add(list[i + 1].text);
      } else if (is(i + 1, "{") && is(partner[i + 1] + 1, "=")) {
        const value = partner[i + 1] + 2;
        if (list[value]?.text === context && list[value].kind === "name" && !member(value + 1)) {
          for (const p of patternKeys(i + 1)) {
            if (p.key === "variables" && p.binds) aliases.add(p.binds);
          }
        }
      }
    }
    // An alias is followed only where every use of its name is one of the forms below; a name
    // that appears otherwise (a parameter of the same name, passed on, declared again) may be
    // another binding, which a token scan cannot tell apart, so it is not followed.
    for (const alias of [...aliases]) {
      for (let i = start; i < end; i++) {
        if (list[i].kind !== "name" || list[i].text !== alias || member(i - 1)) continue;
        const known =
          member(i + 1) || // v.name
          is(i + 1, "[") || // v["name"]
          is(i - 1, "=") || // = v (a destructuring's source)
          is(i - 1, ":") || // { variables: v }
          ((is(i - 1, "{") || is(i - 1, ",")) && alias === "variables") || // { variables }
          (declares(i - 1) && is(i + 1, "=")); // const v = ctx.variables
        if (!known) {
          aliases.delete(alias);
          break;
        }
      }
    }
    for (let i = start; i < end; i++) {
      const r = rootEnd(i);
      if (r < 0) continue;
      const writes = (next: number) => is(next, "=") || is(i - 1, "delete");
      if (member(r + 1) && list[r + 2]?.kind === "name") {
        // A method called on the variables (`hasOwnProperty`) is not a variable.
        if (!writes(r + 3) && !is(r + 3, "(")) names.add(list[r + 2].text);
      } else if (is(r + 1, "[") && list[r + 2]?.kind === "string" && !list[r + 2].dynamic) {
        if (is(r + 3, "]") && !writes(r + 4)) names.add(list[r + 2].text);
      } else if (is(i - 1, "=") && is(i - 2, "}") && declares(partner[i - 2] - 1)) {
        // `const { a, b = 1, c: d } = <root>`
        for (const p of patternKeys(partner[i - 2])) names.add(p.key);
      }
    }
  }
  return out;
}

/**
 * The variables each exported trigger assigns (`assign: { name: …, "other": …, short }`) within
 * its own code, up to the next top-level `export` (A2, #324). Keys a spread adds are not seen.
 */
export function assignedVariables(text: string): Map<string, Set<string>> {
  const tokens = tokenize(text);
  const { list, partner } = tokens;
  const is = (i: number, v: string) =>
    list[i] !== undefined && list[i].kind !== "string" && list[i].text === v;
  const out = new Map<string, Set<string>>();
  for (const { name, start, end } of exportRanges(tokens)) {
    const names = new Set<string>();
    for (let i = start; i < end; i++) {
      const key = list[i];
      if (!(key.kind === "name" || (key.kind === "string" && !key.dynamic))) continue;
      if (key.text !== "assign" || !is(i + 1, ":") || !is(i + 2, "{")) continue;
      const close = partner[i + 2];
      if (close < 0) continue;
      // The object's own keys: a name or a string after `{` or `,`, before `:`, `,` or `}`.
      for (let j = i + 3; j < close; j++) {
        const t = list[j];
        if (partner[j] > j) {
          j = partner[j];
          continue;
        }
        if (j - 1 !== i + 2 && !is(j - 1, ",")) continue;
        const named = t.kind === "name" || (t.kind === "string" && !t.dynamic);
        if (named && (is(j + 1, ":") || is(j + 1, ",") || j + 1 === close)) names.add(t.text);
      }
    }
    out.set(name, names);
  }
  return out;
}

/** Each top-level `export [async] const|function [*] Name` and its tokens up to the next export. */
function exportRanges({
  list,
  topLevel,
}: Tokens): Array<{ name: string; start: number; end: number }> {
  const is = (i: number, v: string) =>
    list[i] !== undefined && list[i].kind !== "string" && list[i].text === v;
  const exports = list.flatMap((_, i) => (topLevel[i] && is(i, "export") ? [i] : []));
  const out: Array<{ name: string; start: number; end: number }> = [];
  exports.forEach((at, n) => {
    let i = at + 1;
    if (is(i, "async")) i++;
    if (!is(i, "const") && !is(i, "function")) return;
    if (is(i + 1, "*")) i++;
    const name = list[i + 1];
    if (name?.kind !== "name") return;
    out.push({ name: name.text, start: i + 2, end: exports[n + 1] ?? list.length });
  });
  return out;
}

type FunctionBody = { start: number; end: number; expression: boolean; next: number };

/**
 * A function's own `const`/`let`/`var` bindings: each name's initializer, tokens [start, end), and
 * whether the function assigns the name again (its initializer is then not all it can hold).
 */
type Locals = Map<string, { start: number; end: number; reassigned: boolean }>;

/** Names that hold no event when a trigger returns them. */
const NO_EVENT = new Set(["undefined", "null", "false"]);

/** Assignment operators: `=` and the compound ones (`+=`, `??=`, …), not comparisons or `=>`. */
const isAssignment = (t: { kind: string; text: string } | undefined) =>
  t?.kind === "punct" &&
  t.text.endsWith("=") &&
  !["==", "===", "!=", "!==", "<=", ">="].includes(t.text);

/** P2's walk over one file's tokens. */
class TriggerScan {
  /** Top-level functions by name (`function h` or `const h = (…) =>`): their first token. */
  private readonly helpers = new Map<string, number>();

  constructor(private readonly tokens: Tokens) {
    const { list, topLevel } = tokens;
    for (let i = 0; i < list.length; i++) {
      if (!topLevel[i]) continue;
      if (this.is(i, "function") && list[i + 1]?.kind === "name")
        this.helpers.set(list[i + 1].text, i);
      const declares = this.is(i, "const") || this.is(i, "let");
      if (
        declares &&
        list[i + 1]?.kind === "name" &&
        this.is(i + 2, "=") &&
        this.functionAt(i + 3)
      ) {
        this.helpers.set(list[i + 1].text, i + 3);
      }
    }
  }

  /** Set when a value the trigger being read may return is not known (P10). */
  private unknown = false;

  /** The events of every `export const|function` trigger, and whether they are all it returns. */
  events(): Map<string, TriggerReturns> {
    const out = new Map<string, TriggerReturns>();
    for (const { name, start, end } of exportRanges(this.tokens)) {
      this.unknown = false;
      const events = this.triggerEvents(start, end);
      out.set(name, { events, complete: !this.unknown });
    }
    return out;
  }

  /** Reads `read` without letting what it does not know count (an operand never returned). */
  private ignoringUnknown(read: () => void): void {
    const before = this.unknown;
    read();
    this.unknown = before;
  }

  private is(i: number, text: string): boolean {
    const t = this.tokens.list[i];
    return t !== undefined && t.kind !== "string" && t.text === text;
  }

  /** The token after `i`, past its bracket group when it opens one. */
  private after(i: number): number {
    const p = this.tokens.partner[i];
    return p > i ? p + 1 : i + 1;
  }

  /** The events of the trigger declared in tokens [start, end). */
  private triggerEvents(start: number, end: number): Set<string> {
    const { list, partner } = this.tokens;
    const events = new Set<string>();
    let found = false;
    for (let j = start; j < end; j++) {
      const t = list[j];
      if (t.kind !== "name") continue;
      const isProperty = this.is(j - 1, "{") || this.is(j - 1, ",");
      if (
        (t.text === "observe" || t.text === "watchFolder") &&
        this.is(j + 1, "(") &&
        !isProperty
      ) {
        if (this.is(j - 1, ".")) continue;
        const close = partner[j + 1];
        found = true;
        if (t.text === "watchFolder") {
          // Its events are known only from an object literal of `key: value` entries.
          let comma = -1;
          for (let k = j + 2; k < close && comma < 0; k = this.after(k))
            if (this.is(k, ",")) comma = k;
          const open = comma + 1;
          if (comma < 0 || !this.is(open, "{")) this.unknown = true;
          else {
            for (let k = open + 1; k < partner[open]; k = this.after(k)) {
              const entry = this.is(k - 1, "{") || this.is(k - 1, ",");
              if (entry && !(list[k].kind === "name" && this.is(k + 1, ":"))) this.unknown = true;
            }
          }
          for (let k = j + 2; k < close; k++) {
            const key = list[k];
            if (
              key.kind === "name" &&
              (key.text === "added" || key.text === "removed") &&
              this.is(k + 1, ":")
            ) {
              this.expressionEvents(
                k + 2,
                this.expressionEnd(k + 2, close),
                events,
                new Set(),
                new Map(),
              );
            }
          }
          j = close;
          continue;
        }
        // `observe(options, fn)`: the function is the second argument.
        let comma = -1;
        for (let k = j + 2; k < close && comma < 0; k = this.after(k))
          if (this.is(k, ",")) comma = k;
        const fn = comma >= 0 ? this.functionAt(comma + 1) : undefined;
        if (fn) {
          this.functionEvents(fn, events, new Set());
          j = fn.next - 1;
        } else this.unknown = true;
      } else if ((t.text === "observe" || t.text === "on") && isProperty) {
        // `{ observe: fn }`, `{ on: fn }`, or a method `observe(view) { … }`.
        const fn = this.is(j + 1, ":") ? this.functionAt(j + 2) : this.functionAt(j);
        found = true;
        if (fn) {
          this.functionEvents(fn, events, new Set());
          j = fn.next - 1;
        } else this.unknown = true;
      }
    }
    if (!found) this.unknown = true;
    return events;
  }

  /** The end of the expression at `i`: a `,`, `;` or closing bracket at its level, or `stop`. */
  private expressionEnd(i: number, stop: number, endsAtLineBreak = false): number {
    const { list } = this.tokens;
    const start = i;
    while (i < stop) {
      const t = list[i];
      if (t.kind === "punct" && (t.text === "," || t.text === ";" || ")]}".includes(t.text)))
        return i;
      // Without a `;`, a line break ends a statement between two operands.
      const before = list[i - 1];
      const operandBefore = before.kind !== "punct" || ")]}".includes(before.text);
      if (endsAtLineBreak && i > start && t.newLine && t.kind !== "punct" && operandBefore)
        return i;
      i = this.after(i);
    }
    return stop;
  }

  /** The function starting at `i` (`function`, an arrow, or a method), or undefined. */
  private functionAt(i: number): FunctionBody | undefined {
    const { list, partner } = this.tokens;
    const block = (open: number): FunctionBody => ({
      start: open + 1,
      end: partner[open],
      expression: false,
      next: partner[open] + 1,
    });
    if (this.is(i, "async")) i++;
    if (this.is(i, "function")) {
      while (i < list.length && !this.is(i, "(")) i++;
      i = this.after(i);
      while (i < list.length && !this.is(i, "{")) i = this.after(i);
      return i < list.length ? block(i) : undefined;
    }
    if (list[i]?.kind === "name" && this.is(i + 1, "(") && this.is(partner[i + 1] + 1, "{")) {
      return block(partner[i + 1] + 1);
    }
    if (!this.is(i, "(") && !(list[i]?.kind === "name" && this.is(i + 1, "=>"))) return undefined;
    let arrow = this.after(i);
    while (arrow < list.length && !this.is(arrow, "=>")) {
      const t = list[arrow];
      if (t.kind === "punct" && /^[,;)\]}]$/.test(t.text)) return undefined;
      arrow = this.after(arrow);
    }
    if (arrow >= list.length) return undefined;
    if (this.is(arrow + 1, "{")) return block(arrow + 1);
    const end = this.expressionEnd(arrow + 1, list.length);
    return { start: arrow + 1, end, expression: true, next: end };
  }

  /** The events a function returns, skipping the functions nested in it. */
  private functionEvents(fn: FunctionBody, out: Set<string>, seen: Set<number>): void {
    const locals: Locals = new Map();
    if (fn.expression) {
      this.expressionEvents(fn.start, fn.end, out, seen, locals);
      return;
    }
    const { list, partner } = this.tokens;
    // The names the function (or a function in it) assigns after their declaration.
    const reassigned = new Set<string>();
    for (let i = fn.start; i < fn.end; i++) {
      const t = list[i];
      if (t.kind !== "name" || this.is(i - 1, ".") || this.is(i - 1, "?.")) continue;
      const declared = this.is(i - 1, "const") || this.is(i - 1, "let") || this.is(i - 1, "var");
      const changed =
        (isAssignment(list[i + 1]) && !declared) ||
        this.is(i + 1, "++") ||
        this.is(i + 1, "--") ||
        this.is(i - 1, "++") ||
        this.is(i - 1, "--");
      if (changed) reassigned.add(t.text);
    }
    for (let i = fn.start; i < fn.end; ) {
      const declares = this.is(i, "const") || this.is(i, "let") || this.is(i, "var");
      if (declares && list[i + 1]?.kind === "name" && this.is(i + 2, "=")) {
        // `const event = …`: a returned `event` proposes what its initializer gives.
        const end = this.expressionEnd(i + 3, fn.end, true);
        const name = list[i + 1].text;
        locals.set(name, { start: i + 3, end, reassigned: reassigned.has(name) });
        i += 3;
        continue;
      }
      if (this.is(i, "=>") || this.is(i, "function")) {
        const body = this.is(i, "=>") ? i + 1 : i;
        if (this.is(body, "{")) i = this.after(body);
        else i = this.functionAt(body)?.next ?? this.expressionEnd(body, fn.end);
      } else if (
        list[i].kind === "name" &&
        !CONTROL.has(list[i].text) &&
        this.is(i + 1, "(") &&
        this.is(partner[i + 1] + 1, "{")
      ) {
        i = partner[partner[i + 1] + 1] + 1; // a method's body
      } else if (this.is(i, "return")) {
        const end = this.expressionEnd(i + 1, fn.end, true);
        this.expressionEvents(i + 1, end, out, seen, locals);
        i = end;
      } else i++;
    }
  }

  /** The literals in event position in the expression of tokens [s, e). */
  private expressionEvents(
    s: number,
    e: number,
    out: Set<string>,
    seen: Set<number>,
    locals: Locals,
  ): void {
    if (s >= e) return;
    const { list, partner } = this.tokens;
    const local = (name: string) => {
      const binding = locals.get(name);
      if (!binding) {
        if (!NO_EVENT.has(name)) this.unknown = true;
        return;
      }
      if (binding.reassigned) this.unknown = true;
      if (seen.has(binding.start)) return;
      seen.add(binding.start);
      this.expressionEvents(binding.start, binding.end, out, seen, locals);
    };
    if (this.is(s, "(") && partner[s] === e - 1) {
      this.expressionEvents(s + 1, e - 1, out, seen, locals);
      return;
    }
    let question = -1;
    const logical: number[] = [];
    for (let i = s; i < e && question < 0; i = this.after(i)) {
      if (this.is(i, "?")) question = i;
      else if (this.is(i, "&&") || this.is(i, "||") || this.is(i, "??")) logical.push(i);
    }
    if (question >= 0) {
      let nested = 0;
      let colon = question + 1;
      for (; colon < e; colon = this.after(colon)) {
        if (this.is(colon, "?")) nested++;
        else if (this.is(colon, ":") && nested-- === 0) break;
      }
      this.expressionEvents(question + 1, colon, out, seen, locals);
      this.expressionEvents(colon + 1, e, out, seen, locals);
      return;
    }
    if (logical.length) {
      // `a && b` returns `a` only when it is falsy, so only the last operand of a chain of `&&`
      // can return an event; `??` and `||` return their left side when it is set.
      const onlyAnd = logical.every((op) => this.is(op, "&&"));
      [s - 1, ...logical].forEach((op, k) => {
        const end = logical[k] ?? e;
        // An operand read for its events only gets its own `seen`: what it resolves first must
        // still count where it is returned.
        if (onlyAnd && k < logical.length) {
          this.ignoringUnknown(() =>
            this.expressionEvents(op + 1, end, out, new Set(seen), locals),
          );
        } else this.expressionEvents(op + 1, end, out, seen, locals);
      });
      return;
    }
    if (e - s >= 3 && this.is(e - 2, "as") && list[e - 1].kind === "name") e -= 2; // `"x" as const`
    if (e - s === 1 && list[s].kind === "string" && !list[s].dynamic) {
      out.add(list[s].text);
    } else if (e - s === 1 && list[s].kind === "name") {
      local(list[s].text);
    } else if (this.is(s, "void")) {
      // `void x`: undefined.
    } else if (this.is(s, "{") && partner[s] === e - 1) {
      for (let i = s + 1; i < e - 1; i = this.after(i)) {
        const entry = this.is(i - 1, "{") || this.is(i - 1, ",");
        // A spread or a computed key may add an `event`.
        if (entry && (this.is(i, "...") || this.is(i, "["))) this.unknown = true;
        const key = (this.is(i - 1, "{") || this.is(i - 1, ",")) && list[i].text === "event";
        if (key && this.is(i + 1, ":")) {
          this.expressionEvents(i + 2, this.expressionEnd(i + 2, e - 1), out, seen, locals);
        } else if (key && (this.is(i + 1, ",") || i + 1 === e - 1)) local("event"); // `{ event }`
      }
    } else if (list[s].kind === "name" && this.is(s + 1, "(") && partner[s + 1] === e - 1) {
      // A local helper's call: its returns are the trigger's.
      const helper = this.helpers.get(list[s].text);
      if (helper === undefined) {
        this.unknown = true;
        return;
      }
      if (seen.has(helper)) return;
      seen.add(helper);
      const fn = this.functionAt(helper);
      if (fn) this.functionEvents(fn, out, seen);
      else this.unknown = true;
    } else this.unknown = true;
  }
}

/** Names before `(…) {` that open a statement, not a method. */
const CONTROL = new Set(["if", "for", "while", "switch", "catch", "with", "function", "return"]);

/** Process names spawned literally: `spawn(key, { process: "Name", … })`. */
export function spawnedNames(text: string): string[] {
  return [...text.matchAll(/\bspawn\([^;{]*\{[^}]*?\bprocess\s*:\s*["'`]([\w-]+)["'`]/g)].map(
    (m) => m[1],
  );
}

/** A path written literally in process code where the instance's files take one. */
export type LiteralPath = {
  /** `ctx.files` (a `files.<method>(…)` call) or `display` (a file display block). */
  where: "ctx.files" | "display";
  path: string;
  /** Its line, from 1. */
  line: number;
};

/**
 * The paths process code writes literally (a quoted string with no `${…}`) as the first argument of
 * a `ctx.files.read|write|exists|remove|removeFolder` call (a trailing "/" dropped, as a folder's), or as the `path` of an object literal of
 * `kind: "file"` (a display block); paths made at run time are not seen.
 */
export function literalPaths(text: string): LiteralPath[] {
  const out: LiteralPath[] = [];
  // The literal is the whole value: followed by `,`, `)` or `}`, not by `+ …`.
  // A state's own files: `ctx.files`, not an agent stand-in's `call.files` (it takes "/x"). The
  // literal is the whole value: followed by `,` or `)`, not by `+ …`.
  const calls =
    /\bctx\.files\.(?:read|write|exists|remove|removeFolder)\(\s*(["'`])((?:(?!\1)[^\\\n$])*)\1\s*[,)]/g;
  for (const m of text.matchAll(calls)) {
    // A folder's trailing "/" is dropped, as removeFolder does: the scan may miss a file path
    // with one, never flag a folder that works.
    out.push({
      where: "ctx.files",
      path: instanceFolderPath(m[2]),
      line: lineAt(text, m.index ?? 0),
    });
  }
  for (const m of text.matchAll(/\{[^{}]*\}/g)) {
    const object = m[0];
    if (!/\bkind\s*:\s*(["'])file\1/.test(object)) continue;
    const path = /\bpath\s*:\s*(["'`])((?:(?!\1)[^\\\n$])*)\1\s*[,}\n]/.exec(object);
    if (path) {
      out.push({
        where: "display",
        path: path[2],
        line: lineAt(text, (m.index ?? 0) + path.index),
      });
    }
  }
  return out.sort((a, b) => a.line - b.line);
}
