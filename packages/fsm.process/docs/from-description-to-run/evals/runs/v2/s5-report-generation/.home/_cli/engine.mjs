import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/errors.js
var CelError = class extends Error {
  #node;
  #code;
  #range;
  #summary;
  constructor({ name, code, message, node, cause, range }) {
    super(message, cause ? { cause } : void 0);
    this.name = name;
    this.#code = code;
    this.#summary = message;
    this.#node = node;
    this.#range = range && normalizeRange(range) || normalizeRange(node);
    if (!node?.input) return;
    this.message = formatErrorWithHighlight(this.#summary, node, this.#range);
  }
  get node() {
    return this.#node;
  }
  get code() {
    return this.#code;
  }
  get range() {
    return this.#range;
  }
  get summary() {
    return this.#summary;
  }
  withAst(node) {
    if (this.#node || !node?.input) return this;
    this.#node = node;
    this.#range ??= normalizeRange(node);
    this.message = formatErrorWithHighlight(this.#summary, node, this.#range);
    return this;
  }
};
function normalizeArgs(name, defaultCode, message, node, cause) {
  if (typeof message === "string") return { name, code: defaultCode, message, node, cause };
  const opts = message;
  if (typeof opts !== "object") throw new Error("First param to error must be a string or object");
  return {
    name,
    code: opts.code || defaultCode,
    message: opts.message,
    node: opts.node,
    cause: opts.cause,
    range: opts.range
  };
}
var ParseError = class extends CelError {
  constructor(message, node, cause) {
    super(normalizeArgs("ParseError", "parse_error", message, node, cause));
  }
};
var EvaluationError = class extends CelError {
  constructor(message, node, cause) {
    super(normalizeArgs("EvaluationError", "evaluation_error", message, node, cause));
  }
};
var TypeError2 = class extends CelError {
  constructor(message, node, cause) {
    super(normalizeArgs("TypeError", "type_error", message, node, cause));
  }
};
function parseError(code, message, node) {
  if (typeof code === "object") return new ParseError(code);
  return new ParseError({ code, message, node });
}
function evaluationError(code, message, node) {
  if (typeof code === "object") return new EvaluationError(code);
  return new EvaluationError({ code, message, node });
}
function typeError(code, message, node) {
  if (typeof code === "object") return new TypeError2(code);
  return new TypeError2({ code, message, node });
}
function normalizeRange(node) {
  const start = node?.pos ?? node?.start;
  if (typeof start !== "number") return;
  const end = typeof node.end === "number" ? node.end : start;
  return { start, end };
}
function formatErrorWithHighlight(message, node, range) {
  const pos = node.pos ?? range?.start;
  if (typeof pos !== "number") return message;
  const input = node.input;
  let lineNum = 1;
  let currentPos = 0;
  let columnNum = 0;
  while (currentPos < pos) {
    if (input[currentPos] === "\n") {
      lineNum++;
      columnNum = 0;
    } else {
      columnNum++;
    }
    currentPos++;
  }
  let contextStart = pos;
  let contextEnd = pos;
  while (contextStart > 0 && input[contextStart - 1] !== "\n") contextStart--;
  while (contextEnd < input.length && input[contextEnd] !== "\n") contextEnd++;
  const line = input.slice(contextStart, contextEnd);
  const highlight = `> ${`${lineNum}`.padStart(4, " ")} | ${line}
${" ".repeat(9 + columnNum)}^`;
  return `${message}

${highlight}`;
}
function attachErrorAst(error, node) {
  if (error instanceof CelError) return error.withAst(node);
  return error;
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/optional.js
var Optional = class _Optional {
  #value;
  constructor(value) {
    this.#value = value;
  }
  static of(value) {
    if (value === void 0) return OPTIONAL_NONE;
    return new _Optional(value);
  }
  static none() {
    return OPTIONAL_NONE;
  }
  hasValue() {
    return this.#value !== void 0;
  }
  value() {
    if (this.#value === void 0) {
      throw evaluationError("optional_value_missing", "Optional value is not present");
    }
    return this.#value;
  }
  or(optional) {
    if (this.#value !== void 0) return this;
    if (optional instanceof _Optional) return optional;
    throw evaluationError(
      "invalid_optional_argument",
      "Optional.or must be called with an Optional argument"
    );
  }
  orValue(defaultValue) {
    return this.#value === void 0 ? defaultValue : this.#value;
  }
  get [Symbol.toStringTag]() {
    return "optional";
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return this.#value === void 0 ? `Optional { none }` : `Optional { value: ${JSON.stringify(this.#value)} }`;
  }
};
var OPTIONAL_NONE = Object.freeze(new Optional());
var OptionalNamespace = class {
};
var optionalNamespace = new OptionalNamespace();
function toggleOptionalTypes(registry, enable) {
  const optionalConstant = enable ? optionalNamespace : void 0;
  registry.deleteVariable("optional");
  registry.registerConstant("optional", "OptionalNamespace", optionalConstant);
}
function register(registry) {
  const sync = { async: false };
  const functionOverload = (sig, handler) => registry.registerFunctionOverload(sig, handler, sync);
  const optionalConstant = registry.enableOptionalTypes ? optionalNamespace : void 0;
  registry.registerType("OptionalNamespace", OptionalNamespace);
  registry.registerConstant("optional", "OptionalNamespace", optionalConstant);
  functionOverload("optional.hasValue(): bool", (v) => v.hasValue());
  functionOverload("optional<A>.value(): A", (v) => v.value());
  registry.registerFunctionOverload("OptionalNamespace.none(): optional<T>", () => Optional.none());
  functionOverload("OptionalNamespace.of(A): optional<A>", (_, value) => Optional.of(value));
  function ensureOptional(value, ast, description) {
    if (value instanceof Optional) return value;
    throw evaluationError("optional_expected", `${description} must be optional`, ast);
  }
  function evaluateOptional(ev, macro, ctx) {
    const v = ev.run(macro.receiver, ctx);
    if (v instanceof Promise) return v.then((_v) => handleOptionalResolved(_v, ev, macro, ctx));
    return handleOptionalResolved(v, ev, macro, ctx);
  }
  function handleOptionalResolved(value, ev, macro, ctx) {
    const optional = ensureOptional(value, macro.receiver, `${macro.functionDesc} receiver`);
    if (optional.hasValue()) return macro.onHasValue(optional);
    return macro.onEmpty(ev, macro, ctx);
  }
  function ensureOptionalType(checker, node, ctx, description) {
    const type = checker.check(node, ctx);
    if (type.kind === "optional") return type;
    if (type.kind === "dyn") return checker.getType("optional");
    throw checker.createError("optional_expected", `${description} must be optional, got '${type}'`, node);
  }
  function createOptionalMacro({ functionDesc, evaluate: evaluate2, typeCheck, onHasValue, onEmpty }) {
    return ({ ast, args, receiver }) => ({
      ast,
      functionDesc,
      receiver,
      arg: args[0],
      evaluate: evaluate2,
      typeCheck,
      onHasValue,
      onEmpty
    });
  }
  const invalidOrValueReceiver = "optional.orValue() receiver";
  const invalidOrReceiver = "optional.or(optional) receiver";
  const invalidOrArg = "optional.or(optional) argument";
  registry.registerFunctionOverload(
    "optional.or(ast): optional<dyn>",
    createOptionalMacro({
      functionDesc: "optional.or(optional)",
      evaluate: evaluateOptional,
      typeCheck(check2, macro, ctx) {
        const l = ensureOptionalType(check2, macro.receiver, ctx, invalidOrReceiver);
        const r = ensureOptionalType(check2, macro.arg, ctx, invalidOrArg);
        if (!(macro.receiver.maybeAsync || macro.arg.maybeAsync)) macro.ast.setMeta("async", false);
        const unified = l.unify(check2.registry, r);
        if (unified) return unified;
        throw check2.createError(
          "incompatible_argument_type",
          `${macro.functionDesc} argument must be compatible type, got '${l}' and '${r}'`,
          macro.arg
        );
      },
      onHasValue: (optional) => optional,
      onEmpty(ev, macro, ctx) {
        const ast = macro.arg;
        const v = ev.run(ast, ctx);
        if (v instanceof Promise) return v.then((_v) => ensureOptional(_v, ast, invalidOrArg));
        return ensureOptional(v, ast, invalidOrArg);
      }
    })
  );
  registry.registerFunctionOverload(
    "optional.orValue(ast): dyn",
    createOptionalMacro({
      functionDesc: "optional.orValue(value)",
      onHasValue: (optionalValue) => optionalValue.value(),
      onEmpty(ev, macro, ctx) {
        return ev.run(macro.arg, ctx);
      },
      evaluate: evaluateOptional,
      typeCheck(check2, macro, ctx) {
        const l = ensureOptionalType(check2, macro.receiver, ctx, invalidOrValueReceiver).valueType;
        const r = check2.check(macro.arg, ctx);
        if (!(macro.receiver.maybeAsync || macro.arg.maybeAsync)) macro.ast.setMeta("async", false);
        const unified = l.unify(check2.registry, r);
        if (unified) return unified;
        throw check2.createError(
          "incompatible_argument_type",
          `${macro.functionDesc} argument must be compatible type, got '${l}' and '${r}'`,
          macro.arg
        );
      }
    })
  );
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/globals.js
var hasOwn = Object.hasOwn;
var objKeys = Object.keys;
var objFreeze = Object.freeze;
var objEntries = Object.entries;
var isArray = Array.isArray;
var arrayFrom = Array.from;
var MIN_UINT = 0n;
var MAX_UINT = 18446744073709551615n;
var MAX_INT = 9223372036854775807n;
var MIN_INT = -9223372036854775808n;
function isAsync(fn, fallback) {
  if (fn?.[Symbol.toStringTag] === "AsyncFunction") return true;
  return typeof fallback === "boolean" ? fallback : true;
}
var RESERVED = /* @__PURE__ */ new Set([
  "as",
  "break",
  "const",
  "continue",
  "else",
  "for",
  "function",
  "if",
  "import",
  "let",
  "loop",
  "package",
  "namespace",
  "return",
  "var",
  "void",
  "while",
  "__proto__",
  "prototype"
]);

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/functions.js
var UnsignedInt = class {
  #value;
  constructor(value) {
    this.verify(typeof value === "bigint" ? value : BigInt(value));
  }
  get value() {
    return this.#value;
  }
  valueOf() {
    return this.#value;
  }
  toString() {
    return `${this.#value}`;
  }
  verify(v) {
    if (v < MIN_UINT || v > MAX_UINT) {
      throw evaluationError("numeric_overflow", "Unsigned integer overflow");
    }
    this.#value = v;
  }
  get [Symbol.toStringTag]() {
    return `value = ${this.#value}`;
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return `UnsignedInteger { value: ${this.#value} }`;
  }
};
var billion = 1e9;
var billionBigInt = 1000000000n;
var UNIT_NANOSECONDS = {
  h: 3600000000000n,
  m: 60000000000n,
  s: billionBigInt,
  ms: 1000000n,
  us: 1000n,
  \u00B5s: 1000n,
  ns: 1n
};
var Duration = class _Duration {
  #seconds;
  #nanos;
  constructor(seconds, nanos = 0) {
    this.#seconds = BigInt(seconds);
    this.#nanos = nanos;
  }
  get seconds() {
    return this.#seconds;
  }
  get nanos() {
    return this.#nanos;
  }
  valueOf() {
    return Number(this.#seconds) * 1e3 + this.#nanos / 1e6;
  }
  static fromMilliseconds(ms) {
    const totalNanos = BigInt(Math.trunc(ms * 1e6));
    const seconds = totalNanos / billionBigInt;
    const nanos = Number(totalNanos % billionBigInt);
    return new _Duration(seconds, nanos);
  }
  addDuration(other) {
    const nanos = this.#nanos + other.nanos;
    return new _Duration(
      this.#seconds + other.seconds + BigInt(Math.floor(nanos / billion)),
      nanos % billion
    );
  }
  subtractDuration(other) {
    const nanos = this.#nanos - other.nanos;
    return new _Duration(
      this.#seconds - other.seconds + BigInt(Math.floor(nanos / billion)),
      (nanos + billion) % billion
    );
  }
  extendTimestamp(ts) {
    return new Date(
      ts.getTime() + Number(this.#seconds) * 1e3 + Math.floor(this.#nanos / 1e6)
    );
  }
  subtractTimestamp(ts) {
    return new Date(
      ts.getTime() - Number(this.#seconds) * 1e3 - Math.floor(this.#nanos / 1e6)
    );
  }
  toString() {
    const nanos = this.#nanos ? (this.#nanos / billion).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 9 }).slice(1) : "";
    return `${this.#seconds}${nanos}s`;
  }
  getHours() {
    return this.#seconds / 3600n;
  }
  getMinutes() {
    return this.#seconds / 60n;
  }
  getSeconds() {
    return this.#seconds;
  }
  getMilliseconds() {
    return this.#seconds * 1000n + BigInt(Math.floor(this.#nanos / 1e6));
  }
  get [Symbol.toStringTag]() {
    return "google.protobuf.Duration";
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return `google.protobuf.Duration { seconds: ${this.#seconds}, nanos: ${this.#nanos} }`;
  }
};
function registerFunctions(registry) {
  const sync = { async: false };
  const functionOverload = (sig, handler) => registry.registerFunctionOverload(sig, handler, sync);
  const identity2 = (v) => v;
  functionOverload("dyn(dyn): dyn", identity2);
  for (const _t in TYPES) {
    const type = TYPES[_t];
    if (!(type instanceof Type)) continue;
    functionOverload(`type(${type.name}): type`, () => type);
  }
  functionOverload("bool(bool): bool", identity2);
  functionOverload("bool(string): bool", (v) => {
    switch (v) {
      case "1":
      case "t":
      case "true":
      case "TRUE":
      case "True":
        return true;
      case "0":
      case "f":
      case "false":
      case "FALSE":
      case "False":
        return false;
      default:
        throw evaluationError(
          "bool_conversion_error",
          `bool() conversion error: invalid string value "${v}"`
        );
    }
  });
  functionOverload("size(string): int", (v) => BigInt(stringSize(v)));
  functionOverload("size(bytes): int", (v) => BigInt(v.length));
  functionOverload("size(list): int", (v) => BigInt(v.length ?? v.size));
  functionOverload("size(map): int", (v) => BigInt(v instanceof Map ? v.size : objKeys(v).length));
  functionOverload("string.size(): int", (v) => BigInt(stringSize(v)));
  functionOverload("bytes.size(): int", (v) => BigInt(v.length));
  functionOverload("list.size(): int", (v) => BigInt(v.length ?? v.size));
  functionOverload("map.size(): int", (v) => BigInt(v instanceof Map ? v.size : objKeys(v).length));
  functionOverload("bytes(string): bytes", (v) => ByteOpts.fromString(v));
  functionOverload("bytes(bytes): bytes", identity2);
  functionOverload("double(double): double", identity2);
  functionOverload("double(int): double", (v) => Number(v));
  functionOverload("double(uint): double", (v) => Number(v));
  functionOverload("double(string): double", (v) => {
    if (!v || v !== v.trim())
      throw evaluationError(
        "double_conversion_error",
        "double() type error: cannot convert to double"
      );
    const s = v.toLowerCase();
    switch (s) {
      case "inf":
      case "+inf":
      case "infinity":
      case "+infinity":
        return Number.POSITIVE_INFINITY;
      case "-inf":
      case "-infinity":
        return Number.NEGATIVE_INFINITY;
      case "nan":
        return Number.NaN;
      default: {
        const parsed = Number(v);
        if (!Number.isNaN(parsed)) return parsed;
        throw evaluationError(
          "double_conversion_error",
          "double() type error: cannot convert to double"
        );
      }
    }
  });
  functionOverload("int(int): int", identity2);
  functionOverload("int(double): int", (v) => {
    if (Number.isFinite(v)) return BigInt(Math.trunc(v));
    throw evaluationError("numeric_overflow", "int() type error: integer overflow");
  });
  functionOverload("int(string): int", (v) => {
    if (v !== v.trim() || v.length > 20 || v.includes("0x")) {
      throw evaluationError("int_conversion_error", "int() type error: cannot convert to int");
    }
    try {
      const num = BigInt(v);
      if (num <= MAX_INT && num >= MIN_INT) return num;
    } catch (_e) {
    }
    throw evaluationError("int_conversion_error", "int() type error: cannot convert to int");
  });
  functionOverload("uint(uint): uint", identity2);
  functionOverload("uint(int): uint", (v) => {
    try {
      return new UnsignedInt(v);
    } catch (e) {
      throw evaluationError("uint_conversion_error", "uint() type error: cannot convert to uint");
    }
  });
  functionOverload("uint(double): uint", (v) => {
    try {
      return new UnsignedInt(Math.trunc(v));
    } catch (e) {
      throw evaluationError("numeric_overflow", "uint() type error: unsigned integer overflow");
    }
  });
  functionOverload("uint(string): uint", (v) => {
    if (v !== v.trim() || v.length > 20 || v.includes("0x")) {
      throw evaluationError("uint_conversion_error", "uint() type error: cannot convert to uint");
    }
    try {
      return new UnsignedInt(v);
    } catch (e) {
      throw evaluationError("uint_conversion_error", "uint() type error: cannot convert to uint");
    }
  });
  functionOverload("string(string): string", identity2);
  functionOverload("string(bool): string", (v) => `${v}`);
  functionOverload("string(int): string", (v) => `${v}`);
  functionOverload("string(uint): string", (v) => `${v}`);
  functionOverload("string(bytes): string", (v) => ByteOpts.toUtf8(v));
  functionOverload("string(double): string", (v) => {
    if (v === Infinity) return "+Inf";
    if (v === -Infinity) return "-Inf";
    return `${v}`;
  });
  functionOverload("string.startsWith(string): bool", (a, b) => a.startsWith(b));
  functionOverload("string.endsWith(string): bool", (a, b) => a.endsWith(b));
  functionOverload("string.contains(string): bool", (a, b) => a.includes(b));
  functionOverload("string.lowerAscii(): string", (a) => a.toLowerCase());
  functionOverload("string.upperAscii(): string", (a) => a.toUpperCase());
  functionOverload("string.trim(): string", (a) => a.trim());
  functionOverload(
    "string.indexOf(string): int",
    (string, search) => BigInt(string.indexOf(search))
  );
  functionOverload("string.indexOf(string, int): int", (string, search, fromIndex) => {
    if (search === "") return fromIndex;
    fromIndex = Number(fromIndex);
    if (fromIndex < 0 || fromIndex >= string.length) {
      throw evaluationError(
        "index_out_of_range",
        "string.indexOf(search, fromIndex): fromIndex out of range"
      );
    }
    return BigInt(string.indexOf(search, fromIndex));
  });
  functionOverload(
    "string.lastIndexOf(string): int",
    (string, search) => BigInt(string.lastIndexOf(search))
  );
  functionOverload("string.lastIndexOf(string, int): int", (string, search, fromIndex) => {
    if (search === "") return fromIndex;
    fromIndex = Number(fromIndex);
    if (fromIndex < 0 || fromIndex >= string.length) {
      throw evaluationError(
        "index_out_of_range",
        "string.lastIndexOf(search, fromIndex): fromIndex out of range"
      );
    }
    return BigInt(string.lastIndexOf(search, fromIndex));
  });
  functionOverload("string.substring(int): string", (string, start) => {
    start = Number(start);
    if (start < 0 || start > string.length) {
      throw evaluationError(
        "index_out_of_range",
        "string.substring(start, end): start index out of range"
      );
    }
    return string.substring(start);
  });
  functionOverload("string.substring(int, int): string", (string, start, end) => {
    start = Number(start);
    if (start < 0 || start > string.length) {
      throw evaluationError(
        "index_out_of_range",
        "string.substring(start, end): start index out of range"
      );
    }
    end = Number(end);
    if (end < start || end > string.length) {
      throw evaluationError(
        "index_out_of_range",
        "string.substring(start, end): end index out of range"
      );
    }
    return string.substring(start, end);
  });
  functionOverload("string.matches(string): bool", (a, b) => {
    try {
      return new RegExp(b).test(a);
    } catch (_err) {
      throw evaluationError("invalid_regular_expression", `Invalid regular expression: ${b}`);
    }
  });
  functionOverload("string.split(string): list<string>", (s, sep) => s.split(sep));
  functionOverload("string.split(string, int): list<string>", (s, sep, l) => {
    l = Number(l);
    if (l === 0) return [];
    const parts = s.split(sep);
    if (l < 0 || parts.length <= l) return parts;
    const limited = parts.slice(0, l - 1);
    limited.push(parts.slice(l - 1).join(sep));
    return limited;
  });
  functionOverload("list<string>.join(): string", (v) => {
    for (let i = 0; i < v.length; i++) {
      if (typeof v[i] !== "string") {
        throw evaluationError(
          "invalid_list_element_type",
          "string.join(): list must contain only strings"
        );
      }
    }
    return v.join("");
  });
  functionOverload("list<string>.join(string): string", (v, sep) => {
    for (let i = 0; i < v.length; i++) {
      if (typeof v[i] !== "string") {
        throw evaluationError(
          "invalid_list_element_type",
          "string.join(separator): list must contain only strings"
        );
      }
    }
    return v.join(sep);
  });
  const textEncoder = new TextEncoder("utf8");
  const textDecoder = new TextDecoder("utf8");
  const ByteOpts = typeof Buffer !== "undefined" ? {
    byteLength: (v) => Buffer.byteLength(v),
    fromString: (str) => Buffer.from(str, "utf8"),
    toHex: (b) => Buffer.prototype.hexSlice.call(b, 0, b.length),
    toBase64: (b) => Buffer.prototype.base64Slice.call(b, 0, b.length),
    toUtf8: (b) => Buffer.prototype.utf8Slice.call(b, 0, b.length),
    jsonParse: (b) => JSON.parse(b)
  } : {
    textEncoder: new TextEncoder("utf8"),
    byteLength: (v) => textEncoder.encode(v).length,
    fromString: (str) => textEncoder.encode(str),
    toHex: Uint8Array.prototype.toHex ? (b) => b.toHex() : (b) => arrayFrom(b, (i) => i.toString(16).padStart(2, "0")).join(""),
    toBase64: Uint8Array.prototype.toBase64 ? (b) => b.toBase64() : (b) => btoa(arrayFrom(b, (i) => String.fromCodePoint(i)).join("")),
    toUtf8: (b) => textDecoder.decode(b),
    jsonParse: (b) => JSON.parse(textEncoder.decode(b))
  };
  functionOverload("bytes.json(): map", ByteOpts.jsonParse);
  functionOverload("bytes.hex(): string", ByteOpts.toHex);
  functionOverload("bytes.string(): string", ByteOpts.toUtf8);
  functionOverload("bytes.base64(): string", ByteOpts.toBase64);
  functionOverload("bytes.at(int): int", (b, index) => {
    if (index < 0 || index >= b.length) {
      throw evaluationError("index_out_of_range", "Bytes index out of range");
    }
    return BigInt(b[index]);
  });
  const TS = "google.protobuf.Timestamp";
  const GPD = "google.protobuf.Duration";
  const TimestampType = registry.registerType(TS, Date).typeType;
  const DurationType = registry.registerType(GPD, Duration).typeType;
  registry.registerConstant("google", "map<string, map<string, type>>", {
    protobuf: { Duration: DurationType, Timestamp: TimestampType }
  });
  function tzDate(d, timeZone) {
    return new Date(d.toLocaleString("en-US", { timeZone }));
  }
  function getDayOfYear(d, tz) {
    const workingDate = tz ? tzDate(d, tz) : new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const start = new Date(workingDate.getFullYear(), 0, 0);
    return BigInt(Math.floor((workingDate - start) / 864e5) - 1);
  }
  functionOverload(`timestamp(string): ${TS}`, (v) => {
    if (v.length < 20 || v.length > 30) {
      throw evaluationError("invalid_timestamp", "timestamp() requires a string in ISO 8601 format");
    }
    const d = new Date(v);
    if (d <= 253402300799999 && d >= -621355968e5) return d;
    throw evaluationError("invalid_timestamp", "timestamp() requires a string in ISO 8601 format");
  });
  functionOverload(`timestamp(int): ${TS}`, (i) => {
    i = Number(i) * 1e3;
    if (i <= 253402300799999 && i >= -621355968e5) return new Date(i);
    throw evaluationError(
      "invalid_timestamp",
      "timestamp() requires a valid integer unix timestamp"
    );
  });
  functionOverload(`${TS}.getDate(): int`, (d) => BigInt(d.getUTCDate()));
  functionOverload(`${TS}.getDate(string): int`, (d, tz) => BigInt(tzDate(d, tz).getDate()));
  functionOverload(`${TS}.getDayOfMonth(): int`, (d) => BigInt(d.getUTCDate() - 1));
  functionOverload(
    `${TS}.getDayOfMonth(string): int`,
    (d, tz) => BigInt(tzDate(d, tz).getDate() - 1)
  );
  functionOverload(`${TS}.getDayOfWeek(): int`, (d) => BigInt(d.getUTCDay()));
  functionOverload(`${TS}.getDayOfWeek(string): int`, (d, tz) => BigInt(tzDate(d, tz).getDay()));
  functionOverload(`${TS}.getDayOfYear(): int`, getDayOfYear);
  functionOverload(`${TS}.getDayOfYear(string): int`, getDayOfYear);
  functionOverload(`${TS}.getFullYear(): int`, (d) => BigInt(d.getUTCFullYear()));
  functionOverload(`${TS}.getFullYear(string): int`, (d, tz) => BigInt(tzDate(d, tz).getFullYear()));
  functionOverload(`${TS}.getHours(): int`, (d) => BigInt(d.getUTCHours()));
  functionOverload(`${TS}.getHours(string): int`, (d, tz) => BigInt(tzDate(d, tz).getHours()));
  functionOverload(`${TS}.getMilliseconds(): int`, (d) => BigInt(d.getUTCMilliseconds()));
  functionOverload(`${TS}.getMilliseconds(string): int`, (d) => BigInt(d.getUTCMilliseconds()));
  functionOverload(`${TS}.getMinutes(): int`, (d) => BigInt(d.getUTCMinutes()));
  functionOverload(`${TS}.getMinutes(string): int`, (d, tz) => BigInt(tzDate(d, tz).getMinutes()));
  functionOverload(`${TS}.getMonth(): int`, (d) => BigInt(d.getUTCMonth()));
  functionOverload(`${TS}.getMonth(string): int`, (d, tz) => BigInt(tzDate(d, tz).getMonth()));
  functionOverload(`${TS}.getSeconds(): int`, (d) => BigInt(d.getUTCSeconds()));
  functionOverload(`${TS}.getSeconds(string): int`, (d, tz) => BigInt(tzDate(d, tz).getSeconds()));
  const parseDurationPattern = /(\d*\.?\d*)(ns|us|µs|ms|s|m|h)/;
  function parseDuration(string) {
    if (!string) throw evaluationError("invalid_duration", `Invalid duration string: ''`);
    const isNegative = string[0] === "-";
    if (string[0] === "-" || string[0] === "+") string = string.slice(1);
    let nanoseconds = BigInt(0);
    while (true) {
      const match = parseDurationPattern.exec(string);
      if (!match) throw evaluationError("invalid_duration", `Invalid duration string: ${string}`);
      if (match.index !== 0)
        throw evaluationError("invalid_duration", `Invalid duration string: ${string}`);
      string = string.slice(match[0].length);
      const unitNanos = UNIT_NANOSECONDS[match[2]];
      const [intPart = "0", fracPart = ""] = match[1].split(".");
      const intVal = BigInt(intPart) * unitNanos;
      const fracNanos = fracPart ? BigInt(fracPart.slice(0, 13).padEnd(13, "0")) * unitNanos / 10000000000000n : 0n;
      nanoseconds += intVal + fracNanos;
      if (string === "") break;
    }
    const seconds = nanoseconds >= billionBigInt ? nanoseconds / billionBigInt : 0n;
    const nanos = Number(nanoseconds % billionBigInt);
    if (isNegative) return new Duration(-seconds, -nanos);
    return new Duration(seconds, nanos);
  }
  functionOverload(`duration(string): google.protobuf.Duration`, (s) => parseDuration(s));
  functionOverload(`google.protobuf.Duration.getHours(): int`, (d) => d.getHours());
  functionOverload(`google.protobuf.Duration.getMinutes(): int`, (d) => d.getMinutes());
  functionOverload(`google.protobuf.Duration.getSeconds(): int`, (d) => d.getSeconds());
  functionOverload(`google.protobuf.Duration.getMilliseconds(): int`, (d) => d.getMilliseconds());
  register(registry);
}
function stringSize(str) {
  let count = 0;
  for (const c of str) count++;
  return count;
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/registry.js
var Type = class {
  #name;
  constructor(name) {
    this.#name = name;
    objFreeze(this);
  }
  get name() {
    return this.#name;
  }
  get [Symbol.toStringTag]() {
    return `Type<${this.#name}>`;
  }
  toString() {
    return `Type<${this.#name}>`;
  }
};
var TYPES = {
  string: new Type("string"),
  bool: new Type("bool"),
  int: new Type("int"),
  uint: new Type("uint"),
  double: new Type("double"),
  map: new Type("map"),
  list: new Type("list"),
  bytes: new Type("bytes"),
  null_type: new Type("null"),
  type: new Type("type")
};
var optionalType = new Type("optional");
var valueTypeMatchers = {
  dyn(v, ev) {
    switch (typeof v) {
      case "string":
      case "bigint":
      case "number":
      case "boolean":
        return true;
      case "object":
        switch (v ? v.constructor : v) {
          case null:
          case void 0:
          case Object:
          case Map:
          case Array:
          case Set:
            return true;
          default:
            if (ev.objectTypesByConstructor.get(v.constructor)) return true;
        }
    }
    return !!ev.debugType(v);
  },
  string(v) {
    return typeof v === "string";
  },
  int(v) {
    return typeof v === "bigint";
  },
  double(v) {
    return typeof v === "number";
  },
  bool(v) {
    return typeof v === "boolean";
  },
  null(v) {
    return v === null;
  },
  bytes(v) {
    return v instanceof Uint8Array;
  },
  uint(v) {
    return v instanceof UnsignedInt;
  },
  type(v) {
    return v instanceof Type;
  },
  list(v) {
    switch (v?.constructor) {
      case Array:
      case Set:
        return true;
      default:
        return false;
    }
  },
  map(v) {
    switch (typeof v === "object" && v ? v.constructor : null) {
      case void 0:
      case Object:
      case Map:
        return true;
      default:
        return false;
    }
  },
  optional(v) {
    return v instanceof Optional;
  },
  message(v, ev) {
    return this === ev.debugType(v);
  }
};
valueTypeMatchers.param = valueTypeMatchers.dyn;
var TypeDeclaration = class {
  #matchesCache = /* @__PURE__ */ new WeakMap();
  constructor({ kind, type, name, keyType, valueType }) {
    this.kind = kind;
    this.type = type;
    this.name = name;
    this.keyType = keyType;
    this.valueType = valueType;
    this.unwrappedType = kind === "dyn" && valueType ? valueType.unwrappedType : this;
    this.wrappedType = kind === "dyn" ? this : _createDynType(this.unwrappedType);
    this.hasDynType = this.kind === "dyn" || this.valueType?.hasDynType || this.keyType?.hasDynType || false;
    this.hasPlaceholderType = this.kind === "param" || this.keyType?.hasPlaceholderType || this.valueType?.hasPlaceholderType || false;
    if (kind === "list") this.fieldLazy = this.#getListField;
    else if (kind === "map") this.fieldLazy = this.#getMapField;
    else if (kind === "message") this.fieldLazy = this.#getMessageField;
    else if (kind === "optional") this.fieldLazy = this.#getOptionalField;
    this.matchesValueType = valueTypeMatchers[name] || valueTypeMatchers[kind];
    objFreeze(this);
  }
  isDynOrBool() {
    return this.type === "bool" || this.kind === "dyn";
  }
  isEmpty() {
    return this.valueType && this.valueType.kind === "param";
  }
  unify(r, t2) {
    const t1 = this;
    if (t1 === t2 || t1.kind === "dyn" || t2.kind === "param") return t1;
    if (t2.kind === "dyn" || t1.kind === "param") return t2;
    if (t1.kind !== t2.kind) return null;
    if (!(t1.hasPlaceholderType || t2.hasPlaceholderType || t1.hasDynType || t2.hasDynType))
      return null;
    const valueType = t1.valueType.unify(r, t2.valueType);
    if (!valueType) return null;
    switch (t1.kind) {
      case "optional":
        return r.getOptionalType(valueType);
      case "list":
        return r.getListType(valueType);
      case "map":
        const keyType = t1.keyType.unify(r, t2.keyType);
        return keyType ? r.getMapType(keyType, valueType) : null;
    }
  }
  templated(r, bind) {
    if (!this.hasPlaceholderType) return this;
    switch (this.kind) {
      case "dyn":
        return this.valueType.templated(r, bind);
      case "param":
        return bind?.get(this.name) || this;
      case "map":
        return r.getMapType(this.keyType.templated(r, bind), this.valueType.templated(r, bind));
      case "list":
        return r.getListType(this.valueType.templated(r, bind));
      case "optional":
        return r.getOptionalType(this.valueType.templated(r, bind));
      default:
        return this;
    }
  }
  toString() {
    return this.name;
  }
  #getOptionalField(obj, key, ast, ev) {
    obj = obj instanceof Optional ? obj.orValue() : obj;
    if (obj === void 0) return OPTIONAL_NONE;
    const type = ev.debugType(obj);
    try {
      return Optional.of(type.fieldLazy(obj, key, ast, ev));
    } catch (e) {
      if (e instanceof EvaluationError) return OPTIONAL_NONE;
      throw e;
    }
  }
  #getMessageField(obj, key, ast, ev) {
    const message = obj ? ev.objectTypesByConstructor.get(obj.constructor) : void 0;
    if (!message) return;
    const type = message.fields ? message.fields[key] : dynType;
    if (!type) return void 0;
    const value = obj instanceof Map ? obj.get(key) : obj[key];
    if (value === void 0) return;
    if (type.matchesValueType(value, ev)) return value;
    throw evaluationError(
      "field_type_mismatch",
      `Field '${key}' is not of type '${type}', got '${ev.debugType(value)}'`,
      ast
    );
  }
  #getMapField(obj, key, ast, ev) {
    const value = obj instanceof Map ? obj.get(key) : obj && hasOwn(obj, key) ? obj[key] : void 0;
    if (value === void 0) return;
    if (this.valueType.matchesValueType(value, ev)) return value;
    throw evaluationError(
      "field_type_mismatch",
      `Field '${key}' is not of type '${this.valueType}', got '${ev.debugType(value)}'`,
      ast
    );
  }
  #getListElementAtIndex(list, pos) {
    switch (list?.constructor) {
      case Array:
        return list[pos];
      case Set: {
        let i = 0;
        for (const item of list) {
          if (i++ !== pos) continue;
          return item;
        }
      }
    }
  }
  #getListField(obj, key, ast, ev) {
    if (typeof key === "bigint") key = Number(key);
    else if (typeof key !== "number") return;
    const value = this.#getListElementAtIndex(obj, key);
    if (value === void 0) {
      if (!obj) return;
      throw evaluationError(
        "index_out_of_bounds",
        `No such key: index out of bounds, index ${key} ${key < 0 ? "< 0" : `>= size ${obj.length || obj.size}`}`,
        ast
      );
    }
    if (this.valueType.matchesValueType(value, ev)) return value;
    throw evaluationError(
      "list_item_type_mismatch",
      `List item with index '${key}' is not of type '${this.valueType}', got '${ev.debugType(value)}'`,
      ast
    );
  }
  fieldLazy() {
  }
  field(obj, key, ast, ev) {
    const v = this.fieldLazy(obj, key, ast, ev);
    if (v !== void 0) return v;
    throw evaluationError("no_such_key", `No such key: ${key}`, ast);
  }
  matchesBoth(other) {
    return this.matches(other) && other.matches(this);
  }
  matches(o) {
    const s = this.unwrappedType;
    o = o.unwrappedType;
    if (s === o || s.kind === "dyn" || o.kind === "dyn" || o.kind === "param") return true;
    return this.#matchesCache.get(o) ?? this.#matchesCache.set(o, this.#matches(s, o)).get(o);
  }
  #matches(s, o) {
    switch (s.kind) {
      case "dyn":
      case "param":
        return true;
      case "list":
        return o.kind === "list" && s.valueType.matches(o.valueType);
      case "map":
        return o.kind === "map" && s.keyType.matches(o.keyType) && s.valueType.matches(o.valueType);
      case "optional":
        return o.kind === "optional" && s.valueType.matches(o.valueType);
      default:
        return s.name === o.name;
    }
  }
};
var macroEvaluateErr = `have a .callAst property or .evaluate(checker, macro, ctx) method.`;
var macroTypeCheckErr = `have a .callAst property or .typeCheck(checker, macro, ctx) method.`;
function wrapMacroExpander(name, handler) {
  const p = `Macro '${name}' must`;
  return function macroExpander(opts) {
    const macro = handler(opts);
    if (!macro || typeof macro !== "object") throw new Error(`${p} return an object.`);
    if (macro.callAst) return macro;
    if (!macro.evaluate) throw new Error(`${p} ${macroEvaluateErr}`);
    if (!macro.typeCheck) throw new Error(`${p} ${macroTypeCheckErr}`);
    return macro;
  };
}
var VariableDeclaration = class {
  constructor(name, type, description, value) {
    this.name = name;
    this.type = type;
    this.description = description ?? null;
    this.constant = value !== void 0;
    this.value = value;
    objFreeze(this);
  }
};
var FunctionDeclaration = class {
  constructor({ name, receiverType, returnType, handler, description, params, async }) {
    if (typeof name !== "string") throw new Error("name must be a string");
    if (typeof handler !== "function") throw new Error("handler must be a function");
    this.name = name;
    this.async = isAsync(handler, async);
    this.receiverType = receiverType ?? null;
    this.returnType = returnType;
    this.description = description ?? null;
    this.params = params;
    this.argTypes = params.map((p) => p.type);
    this.macro = this.argTypes.includes(astType);
    const receiverString = receiverType ? `${receiverType}.` : "";
    this.signature = `${receiverString}${name}(${this.argTypes.join(", ")}): ${returnType}`;
    this.handler = this.macro ? wrapMacroExpander(this.signature, handler) : handler;
    this.partitionKey = `${receiverType ? "rcall" : "call"}:${name}:${params.length}`;
    this.hasPlaceholderType = this.returnType.hasPlaceholderType || this.receiverType?.hasPlaceholderType || this.argTypes.some((t) => t.hasPlaceholderType) || false;
    objFreeze(this);
  }
  matchesArgs(argTypes) {
    return argTypes.length === this.argTypes.length && this.argTypes.every((t, i) => t.matches(argTypes[i])) ? this : null;
  }
};
var OperatorDeclaration = class {
  constructor({ op, leftType, rightType, handler, returnType, async }) {
    this.operator = op;
    this.leftType = leftType;
    this.rightType = rightType || null;
    this.handler = handler;
    this.async = isAsync(handler, async);
    this.returnType = returnType;
    if (rightType) this.signature = `${leftType} ${op} ${rightType}: ${returnType}`;
    else this.signature = `${op}${leftType}: ${returnType}`;
    this.hasPlaceholderType = this.leftType.hasPlaceholderType || this.rightType?.hasPlaceholderType || false;
    objFreeze(this);
  }
  equals(other) {
    return this.operator === other.operator && this.leftType === other.leftType && this.rightType === other.rightType;
  }
};
function _createListType(valueType) {
  return new TypeDeclaration({
    kind: "list",
    name: `list<${valueType}>`,
    type: "list",
    valueType
  });
}
function _createPrimitiveType(name) {
  return new TypeDeclaration({ kind: "primitive", name, type: name });
}
function _createMessageType(name) {
  return new TypeDeclaration({ kind: "message", name, type: name });
}
function _createDynType(valueType) {
  const name = valueType ? `dyn<${valueType}>` : "dyn";
  return new TypeDeclaration({ kind: "dyn", name, type: name, valueType });
}
function _createOptionalType(valueType) {
  const name = `optional<${valueType}>`;
  return new TypeDeclaration({ kind: "optional", name, type: "optional", valueType });
}
function _createMapType(keyType, valueType) {
  return new TypeDeclaration({
    kind: "map",
    name: `map<${keyType}, ${valueType}>`,
    type: "map",
    keyType,
    valueType
  });
}
function _createPlaceholderType(name) {
  return new TypeDeclaration({ kind: "param", name, type: name });
}
var dynType = _createDynType();
var astType = _createPrimitiveType("ast");
var listType = _createListType(dynType);
var mapType = _createMapType(dynType, dynType);
var celTypes = {
  string: _createPrimitiveType("string"),
  bool: _createPrimitiveType("bool"),
  int: _createPrimitiveType("int"),
  uint: _createPrimitiveType("uint"),
  double: _createPrimitiveType("double"),
  bytes: _createPrimitiveType("bytes"),
  dyn: dynType,
  null: _createPrimitiveType("null"),
  type: _createPrimitiveType("type"),
  optional: _createOptionalType(dynType),
  list: listType,
  "list<dyn>": listType,
  map: mapType,
  "map<dyn, dyn>": mapType
};
for (const t of [celTypes.string, celTypes.double, celTypes.int]) {
  const list = _createListType(t);
  const map = _createMapType(celTypes.string, t);
  celTypes[list.name] = list;
  celTypes[map.name] = map;
}
Object.freeze(celTypes);
var Candidates = class {
  returnType = null;
  async = false;
  macro = false;
  #matchCache = null;
  #checkCache = null;
  /** @type {Array<FunctionDeclaration>|Array<OperatorDeclaration>} */
  declarations = [];
  constructor(registry) {
    this.registry = registry;
  }
  [Symbol.iterator]() {
    return this.declarations[Symbol.iterator]();
  }
  add(decl) {
    this.returnType = (this.returnType || decl.returnType).unify(this.registry, decl.returnType) || dynType;
    if (decl.macro) this.macro = decl;
    if (decl.async && !this.async) this.async = true;
    this.declarations.push(decl);
    this.#matchCache?.clear();
    this.#checkCache?.clear();
  }
  findFunction(argTypes, receiverType = null) {
    for (let i = 0; i < this.declarations.length; i++) {
      const match = this.#matchesFunction(this.declarations[i], argTypes, receiverType);
      if (match) return match;
    }
    return null;
  }
  findUnaryOverload(left) {
    const cached = (this.#matchCache ??= /* @__PURE__ */ new Map()).get(left);
    if (cached !== void 0) return cached;
    let value = false;
    for (const decl of this.declarations) {
      if (decl.leftType !== left) continue;
      value = decl;
      break;
    }
    this.#matchCache.set(left, value);
    return value;
  }
  findBinaryOverload(left, right) {
    if (left.kind === "dyn" && left.valueType) right = right.wrappedType;
    else if (right.kind === "dyn" && right.valueType) left = left.wrappedType;
    return (this.#matchCache ??= /* @__PURE__ */ new Map()).get(left)?.get(right) ?? this.#cacheBinary(this.#matchCache, left, right, this.#findBinaryUncached(left, right));
  }
  checkBinaryOverload(left, right) {
    return (this.#checkCache ??= /* @__PURE__ */ new Map()).get(left)?.get(right) ?? this.#cacheBinary(this.#checkCache, left, right, this.#checkBinaryUncached(left, right));
  }
  #cacheBinary(c, l, r, v) {
    return (c.get(l) || c.set(l, /* @__PURE__ */ new Map()).get(l)).set(r, v), v;
  }
  #findBinaryUncached(left, right) {
    const ops = this.#findBinaryOverloads(left, right);
    if (ops.length === 0) return false;
    if (ops.length === 1) return ops[0];
    throw new Error(`Operator overload '${ops[0].signature}' overlaps with '${ops[1].signature}'.`);
  }
  #checkBinaryUncached(left, right) {
    const ops = this.#findBinaryOverloads(left, right);
    if (ops.length === 0) return false;
    let rt = ops[0].returnType;
    for (let i = 1; i < ops.length; i++) rt = rt.unify(this.registry, ops[i].returnType) || dynType;
    return rt;
  }
  #findBinaryOverloads(leftType, rightType) {
    const nonexactMatches = [];
    for (const decl of this.declarations) {
      if (decl.leftType === leftType && decl.rightType === rightType) return [decl];
      const secondary = this.#matchBinaryOverload(decl, leftType, rightType);
      if (secondary) nonexactMatches.push(secondary);
    }
    if (nonexactMatches.length === 0) {
      const op = this.declarations[0]?.operator;
      if ((op === "==" || op === "!=") && leftType.kind === "dyn") {
        return fallbackDynEqualityMatchers[op];
      }
    }
    return nonexactMatches;
  }
  #matchBinaryOverload(decl, actualLeft, actualRight) {
    const bindings = decl.hasPlaceholderType ? /* @__PURE__ */ new Map() : null;
    const leftType = this.#matchTypeWithPlaceholders(decl.leftType, actualLeft, bindings);
    if (!leftType) return;
    const rightType = this.#matchTypeWithPlaceholders(decl.rightType, actualRight, bindings);
    if (!rightType) return;
    if ((decl.operator === "==" || decl.operator === "!=") && decl.leftType.kind === "dyn" && decl.leftType.valueType && actualLeft.kind !== "dyn" && actualRight.kind !== "dyn")
      return false;
    return decl.hasPlaceholderType ? {
      async: decl.async,
      signature: decl.signature,
      handler: decl.handler,
      leftType,
      rightType,
      returnType: decl.returnType.templated(this.registry, bindings)
    } : decl;
  }
  #matchesFunction(fn, argTypes, receiverType) {
    if (fn.hasPlaceholderType) return this.#matchWithPlaceholders(fn, argTypes, receiverType);
    if (receiverType && fn.receiverType && !receiverType.matches(fn.receiverType)) return;
    return fn.matchesArgs(argTypes);
  }
  #matchWithPlaceholders(fn, argTypes, receiverType) {
    const bindings = /* @__PURE__ */ new Map();
    if (receiverType && fn.receiverType) {
      if (!this.#matchTypeWithPlaceholders(fn.receiverType, receiverType, bindings)) {
        return null;
      }
    }
    for (let i = 0; i < argTypes.length; i++) {
      if (!this.#matchTypeWithPlaceholders(fn.argTypes[i], argTypes[i], bindings)) {
        return null;
      }
    }
    return {
      async: fn.async,
      handler: fn.handler,
      signature: fn.signature,
      returnType: fn.returnType.templated(this.registry, bindings)
    };
  }
  #matchTypeWithPlaceholders(declared, actual, bindings) {
    if (!declared.hasPlaceholderType) return actual.matches(declared) ? actual : null;
    const treatAsDyn = actual.kind === "dyn";
    if (!this.#collectPlaceholderBindings(declared, actual, bindings, treatAsDyn)) return null;
    if (treatAsDyn) return actual;
    return actual.matches(declared.templated(this.registry, bindings)) ? actual : null;
  }
  #collectPlaceholderBindings(dec, act, bind, fromDyn = false) {
    if (!dec.hasPlaceholderType) return true;
    if (!act) return false;
    const asDyn = fromDyn || act.kind === "dyn";
    act = act.unwrappedType;
    switch (dec.kind) {
      case "param": {
        const type = asDyn ? dynType : act;
        const existing = bind.get(dec.name);
        if (!existing) return bind.set(dec.name, type) && true;
        return existing.kind === "dyn" || type.kind === "dyn" ? true : existing.matchesBoth(type);
      }
      case "list": {
        if (act.name === "dyn") act = dec;
        if (act.kind !== "list") return false;
        return this.#collectPlaceholderBindings(dec.valueType, act.valueType, bind, asDyn);
      }
      case "map": {
        if (act.name === "dyn") act = dec;
        if (act.kind !== "map") return false;
        return this.#collectPlaceholderBindings(dec.keyType, act.keyType, bind, asDyn) && this.#collectPlaceholderBindings(dec.valueType, act.valueType, bind, asDyn);
      }
      case "optional": {
        if (act.name === "dyn") act = dec;
        if (act.kind !== "optional") return false;
        return this.#collectPlaceholderBindings(dec.valueType, act.valueType, bind, asDyn);
      }
    }
    return true;
  }
};
function splitByComma(str) {
  const parts = [];
  let current = "";
  let depth = 0;
  for (const char of str) {
    if (char === "<") depth++;
    else if (char === ">") depth--;
    else if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  if (current) parts.push(current.trim());
  return parts;
}
var objTypesDecls = [
  [UnsignedInt, "uint", TYPES.uint, celTypes.uint],
  [Type, "type", TYPES.type, celTypes.type],
  [Optional, "optional", optionalType, celTypes.optional],
  [Uint8Array, "bytes", TYPES.bytes, celTypes.bytes],
  ...typeof Buffer !== "undefined" ? [[Buffer, "bytes", TYPES.bytes, celTypes.bytes]] : []
].map(([ctor, name, typeType, type]) => Object.freeze({ name, typeType, type, ctor }));
var objTypes = objTypesDecls.map((t) => [t.name, t]);
var objTypesCtor = objTypesDecls.map((t) => [t.ctor, t]);
var invalidVar = (postfix) => new Error(`Invalid variable declaration: ${postfix}`);
var invalidType = (postfix) => new Error(`Invalid type declaration: ${postfix}`);
var fallbackDynEqualityMatchers = {
  "==": [{ handler: (a, b) => a === b, returnType: celTypes.bool }],
  "!=": [{ handler: (a, b) => a !== b, returnType: celTypes.bool }]
};
var Registry = class _Registry {
  #parent = null;
  #typeDeclarations;
  #ownsVariables = true;
  #operators = null;
  #functions = null;
  #operatorsByOp = null;
  #functionsByKey = null;
  #listTypes = null;
  #mapTypes = null;
  #optionalTypes = null;
  #others = null;
  #locked = false;
  constructor(opts = {}) {
    this.enableOptionalTypes = opts.enableOptionalTypes ?? false;
    this.unlistedVariablesAreDyn = opts.unlistedVariablesAreDyn ?? false;
    const parent = opts.parent instanceof _Registry ? opts.parent : null;
    if (parent) {
      this.#parent = parent;
      let opParent = parent;
      while (opParent && !opParent.#operators) opParent = opParent.#parent;
      let fnParent = parent;
      while (fnParent && !fnParent.#functions) fnParent = fnParent.#parent;
      this.#operatorsByOp = parent.#operatorsByOp;
      this.#functionsByKey = parent.#functionsByKey;
      this.#others = { operators: opParent.#operators, functions: fnParent.#functions };
      this.objectTypes = new Map(parent.objectTypes);
      this.objectTypesByConstructor = new Map(parent.objectTypesByConstructor);
      this.variables = parent.variables;
      this.#ownsVariables = false;
      this.#typeDeclarations = parent.#typeDeclarations;
      this.#listTypes = parent.#listTypes;
      this.#mapTypes = parent.#mapTypes;
      this.#optionalTypes = parent.#optionalTypes;
      if (this.enableOptionalTypes !== parent.enableOptionalTypes || this.unlistedVariablesAreDyn !== parent.unlistedVariablesAreDyn) {
        toggleOptionalTypes(this, this.enableOptionalTypes);
      }
    } else {
      this.#operators = [];
      this.#functions = [];
      this.objectTypes = new Map(objTypes);
      this.objectTypesByConstructor = new Map(objTypesCtor);
      this.#typeDeclarations = new Map(objEntries(celTypes));
      this.#listTypes = /* @__PURE__ */ new Map();
      this.#mapTypes = /* @__PURE__ */ new Map();
      this.#optionalTypes = /* @__PURE__ */ new Map();
      this.variables = /* @__PURE__ */ new Map();
      this.variables.dyn = this.unlistedVariablesAreDyn;
      for (const n in TYPES) this.registerConstant(n, "type", TYPES[n]);
    }
  }
  #ensureOwnVariables() {
    if (this.#ownsVariables) return;
    this.variables = new Map(this.variables);
    this.variables.dyn = this.unlistedVariablesAreDyn;
    this.#ownsVariables = true;
  }
  // Used by toggleOptionalTypes in optional.js to clear a variable before re-registering it
  deleteVariable(name) {
    this.#ensureOwnVariables();
    this.variables.delete(name);
  }
  #pushOperator(decl) {
    if (!this.#operators) this.#operatorsByOp = null;
    this.operatorCandidates(decl.operator).add(decl);
    this.#operators.push(decl);
  }
  #pushFunction(decl) {
    if (!this.#functions) this.#functionsByKey = null;
    this.#functionCandidates(decl.partitionKey).add(decl);
    this.#functions.push(decl);
  }
  #ensureCandiate(c, key) {
    return c.get(key) || c.set(key, new Candidates(this)).get(key);
  }
  #getOperators() {
    if (this.#operators) return this.#operators;
    return this.#operators = [...this.#others.operators];
  }
  #getFunctions() {
    if (this.#functions) return this.#functions;
    return this.#functions = [...this.#others.functions];
  }
  operatorCandidates(op) {
    if (this.#operatorsByOp) return this.#ensureCandiate(this.#operatorsByOp, op);
    const c = this.#operatorsByOp = /* @__PURE__ */ new Map();
    for (const decl of this.#getOperators()) this.#ensureCandiate(c, decl.operator).add(decl);
    return this.#ensureCandiate(c, op);
  }
  functionCandidates(rec, name, argLen) {
    return this.#functionCandidates(`${rec ? "rcall" : "call"}:${name}:${argLen}`);
  }
  #functionCandidates(key) {
    if (this.#functionsByKey) return this.#ensureCandiate(this.#functionsByKey, key);
    const c = this.#functionsByKey = /* @__PURE__ */ new Map();
    for (const decl of this.#getFunctions()) this.#ensureCandiate(c, decl.partitionKey).add(decl);
    return this.#ensureCandiate(c, key);
  }
  registerVariable(name, type, opts) {
    if (this.#locked) throw new Error("Cannot modify frozen registry");
    let description = opts?.description;
    let value;
    if (typeof name === "string" && typeof type === "object" && !(type instanceof TypeDeclaration)) {
      description = type.description;
      value = type.value;
      if (type.schema) type = this.registerType({ name: `$${name}`, schema: type.schema }).type;
      else type = type.type;
    } else if (typeof name === "object") {
      if (name.schema) type = this.registerType({ name: `$${name.name}`, schema: name.schema }).type;
      else type = name.type;
      description = name.description;
      value = name.value;
      name = name.name;
    }
    if (typeof name !== "string" || !name) throw invalidVar(`name must be a string`);
    if (RESERVED.has(name)) throw invalidVar(`'${name}' is a reserved name`);
    if (this.variables.get(name) !== void 0) throw invalidVar(`'${name}' is already registered`);
    if (typeof type === "string") type = this.getType(type);
    else if (!(type instanceof TypeDeclaration)) throw invalidVar(`type is required`);
    this.#ensureOwnVariables();
    this.variables.set(name, new VariableDeclaration(name, type, description, value));
    return this;
  }
  #registerSchemaAsType(name, schema) {
    const fields = /* @__PURE__ */ Object.create(null);
    for (const key of objKeys(schema)) {
      const def = schema[key];
      if (typeof def === "object" && def) {
        fields[key] = this.registerType({ name: `${name}.${key}`, schema: def }).type.name;
      } else if (typeof def === "string") {
        fields[key] = def;
      } else {
        throw new Error(`Invalid field definition for '${name}.${key}'`);
      }
    }
    return fields;
  }
  registerConstant(name, type, value) {
    if (typeof name === "object") this.registerVariable(name);
    else this.registerVariable({ name, type, value });
    return this;
  }
  getType(typename) {
    return this.#parseTypeString(typename, true);
  }
  getListType(type) {
    return this.#listTypes.get(type) || this.#listTypes.set(type, this.#parseTypeString(`list<${type}>`, true)).get(type);
  }
  getMapType(a, b) {
    return this.#mapTypes.get(a)?.get(b) || (this.#mapTypes.get(a) || this.#mapTypes.set(a, /* @__PURE__ */ new Map()).get(a)).set(b, this.#parseTypeString(`map<${a}, ${b}>`, true)).get(b);
  }
  getOptionalType(type) {
    return this.#optionalTypes.get(type) || this.#optionalTypes.set(type, this.#parseTypeString(`optional<${type}>`, true)).get(type);
  }
  assertType(typename, type, signature) {
    try {
      return this.#parseTypeString(typename, true);
    } catch (e) {
      e.message = `Invalid ${type} '${e.unknownType || typename}' in '${signature}'`;
      throw e;
    }
  }
  getFunctionType(typename) {
    if (typename === "ast") return astType;
    const t = this.#parseTypeString(typename, true);
    if (t.kind === "dyn" && t.valueType) throw new Error(`type '${t.name}' is not supported`);
    return t;
  }
  registerType(name, _d) {
    if (this.#locked) throw new Error("Cannot modify frozen registry");
    if (typeof name === "object") _d = name, name = _d.fullName || _d.name || _d.ctor?.name;
    if (typeof name === "string" && name[0] === ".") name = name.slice(1);
    if (typeof name !== "string" || name.length < 2 || RESERVED.has(name)) {
      throw invalidType(`name '${name}' is not valid`);
    }
    if (this.objectTypes.has(name)) throw invalidType(`type '${name}' already registered`);
    const type = this.#parseTypeString(name, false);
    if (type.kind !== "message") throw invalidType(`type '${name}' is not valid`);
    const decl = {
      name,
      typeType: new Type(name),
      type,
      ctor: typeof _d === "function" ? _d : _d?.ctor,
      convert: typeof _d === "function" ? void 0 : _d?.convert,
      fields: typeof _d?.schema === "object" ? this.#normalizeFields(name, this.#registerSchemaAsType(name, _d.schema)) : this.#normalizeFields(name, typeof _d === "function" ? void 0 : _d?.fields)
    };
    if (typeof decl.ctor !== "function") {
      if (!decl.fields) throw invalidType(`type '${name}' requires a constructor or fields`);
      Object.assign(decl, this.#createDefaultConvert(name, decl.fields));
    }
    this.objectTypes.set(name, Object.freeze(decl));
    this.objectTypesByConstructor.set(decl.ctor, decl);
    this.registerFunctionOverload(`type(${name}): type`, () => decl.typeType, { async: false });
    return decl;
  }
  /** @returns {TypeDeclaration} */
  #parseTypeString(typeStr, requireKnownTypes = true) {
    let match = this.#typeDeclarations.get(typeStr);
    if (match) return match;
    if (typeof typeStr !== "string" || !typeStr.length) {
      throw new Error(`Invalid type: must be a string`);
    }
    match = typeStr.match(/^[A-Z]$/);
    if (match) return this.#createDeclaration(_createPlaceholderType, typeStr, typeStr);
    match = typeStr.match(/^(dyn|list|map|optional)<(.+)>$/);
    if (!match) {
      if (requireKnownTypes) {
        const err = new Error(`Unknown type: ${typeStr}`);
        err.unknownType = typeStr;
        throw err;
      }
      return this.#createDeclaration(_createMessageType, typeStr, typeStr);
    }
    const kind = match[1];
    const inner = match[2].trim();
    switch (kind) {
      case "dyn": {
        const type = this.#parseTypeString(inner, requireKnownTypes).wrappedType;
        this.#typeDeclarations.set(type.name, type);
        return type;
      }
      case "list": {
        const vType = this.#parseTypeString(inner, requireKnownTypes);
        return this.#createDeclaration(_createListType, `list<${vType}>`, vType);
      }
      case "map": {
        const parts = splitByComma(inner);
        if (parts.length !== 2) throw new Error(`Invalid map type: ${typeStr}`);
        const kType = this.#parseTypeString(parts[0], requireKnownTypes);
        const vType = this.#parseTypeString(parts[1], requireKnownTypes);
        return this.#createDeclaration(_createMapType, `map<${kType}, ${vType}>`, kType, vType);
      }
      case "optional": {
        const vType = this.#parseTypeString(inner, requireKnownTypes);
        return this.#createDeclaration(_createOptionalType, `optional<${vType}>`, vType);
      }
    }
  }
  #createDeclaration(creator, key, ...args) {
    return this.#typeDeclarations.get(key) || this.#typeDeclarations.set(key, creator(...args)).get(key);
  }
  findMacro(name, hasReceiver, argLen) {
    return this.functionCandidates(hasReceiver, name, argLen).macro;
  }
  findUnaryOverload(op, left) {
    return this.operatorCandidates(op).findUnaryOverload(left);
  }
  findBinaryOverload(op, left, right) {
    return this.operatorCandidates(op).findBinaryOverload(left, right);
  }
  #toCelFieldType(field) {
    if (typeof field === "string") return { type: field };
    if (field.id) return protobufjsFieldToCelType(field);
    return field;
  }
  #toCelFieldDeclaration(typename, fields, k, requireKnownTypes = false) {
    try {
      const field = this.#toCelFieldType(fields[k]);
      if (typeof field?.type !== "string") throw new Error(`unsupported declaration`);
      return this.#parseTypeString(field.type, requireKnownTypes);
    } catch (e) {
      e.message = `Field '${k}' in type '${typename}' has unsupported declaration: ${JSON.stringify(fields[k])}`;
      throw e;
    }
  }
  #normalizeFields(typename, fields) {
    if (!fields) return;
    const all = /* @__PURE__ */ Object.create(null);
    for (const k of objKeys(fields)) all[k] = this.#toCelFieldDeclaration(typename, fields, k);
    return all;
  }
  #createDefaultConvert(name, fields) {
    const keys = objKeys(fields);
    const conversions = /* @__PURE__ */ Object.create(null);
    for (const k of keys) {
      const type = fields[k];
      const decl = type.kind === "message" && this.objectTypes.get(type.name);
      if (decl === false) conversions[k] = false;
      else conversions[k] = decl.convert ? decl : false;
    }
    const Ctor = {
      [name]: class extends Map {
        #raw;
        constructor(v) {
          super();
          this.#raw = v;
        }
        [Symbol.iterator]() {
          if (this.size !== keys.length) for (const k of keys) this.get(k);
          return super[Symbol.iterator]();
        }
        get(field) {
          let v = super.get(field);
          if (v !== void 0 || this.has(field)) return v;
          const dec = conversions[field];
          if (dec === void 0) return;
          v = this.#raw instanceof Map ? this.#raw.get(field) : this.#raw?.[field];
          if (dec && v && typeof v === "object") {
            switch (v.constructor) {
              case void 0:
              case Object:
              case Map:
                v = dec.convert(v);
            }
          }
          return super.set(field, v), v;
        }
      }
    }[name];
    return {
      ctor: Ctor,
      convert(v) {
        if (!v) return;
        if (v.constructor === Ctor) return v;
        return new Ctor(v);
      }
    };
  }
  clone(opts) {
    this.#locked = true;
    return new _Registry({
      parent: this,
      unlistedVariablesAreDyn: opts.unlistedVariablesAreDyn,
      enableOptionalTypes: opts.enableOptionalTypes
    });
  }
  getDefinitions() {
    const variables = [];
    const functions = [];
    for (const [, varDecl] of this.variables) {
      if (!varDecl) continue;
      variables.push({
        name: varDecl.name,
        description: varDecl.description || null,
        type: varDecl.type.name
      });
    }
    for (const decl of this.#getFunctions()) {
      functions.push({
        signature: decl.signature,
        name: decl.name,
        description: decl.description,
        receiverType: decl.receiverType ? decl.receiverType.name : null,
        returnType: decl.returnType.name,
        params: decl.params.map((p) => ({
          name: p.name,
          type: p.type.name,
          description: p.description
        }))
      });
    }
    return { variables, functions };
  }
  #parseSignature(signature) {
    if (typeof signature !== "string") throw new Error("Invalid signature: must be a string");
    const match = signature.match(/^(?:([a-zA-Z0-9.<>]+)\.)?(\w+)\(([^)]*)\):(.*)$/);
    if (!match) throw new Error(`Invalid signature: ${signature}`);
    const returnType = match[4].trim();
    if (!returnType) throw new Error(`Invalid signature: ${signature}`);
    return {
      receiverType: match[1] || null,
      name: match[2],
      argTypes: splitByComma(match[3]),
      returnType
    };
  }
  /**
   * @param {FunctionDeclaration} a
   * @param {FunctionDeclaration} b
   */
  #functionSignatureOverlaps(a, b) {
    if (a.name !== b.name) return false;
    if (a.argTypes.length !== b.argTypes.length) return false;
    if ((a.receiverType || b.receiverType) && (!a.receiverType || !b.receiverType)) return false;
    const isDifferentReceiver = a.receiverType !== b.receiverType && a.receiverType !== dynType && b.receiverType !== dynType;
    return !isDifferentReceiver && (b.macro || a.macro || b.argTypes.every((t, i) => {
      const o = a.argTypes[i];
      return t === o || t === dynType || o === dynType;
    }));
  }
  /** @param {FunctionDeclaration} newDec */
  #checkOverlappingSignatures(newDec) {
    for (const decl of this.#functionCandidates(newDec.partitionKey)) {
      if (!this.#functionSignatureOverlaps(decl, newDec)) continue;
      throw new Error(
        `Function signature '${newDec.signature}' overlaps with existing overload '${decl.signature}'.`
      );
    }
  }
  #normalizeParam(i, aType, param) {
    if (!param) return { type: this.getFunctionType(aType), name: `arg${i}`, description: null };
    const type = param.type || aType;
    if (!type) throw new Error(`params[${i}].type is required`);
    if (aType && type !== aType) throw new Error(`params[${i}].type not equal to signature type`);
    return {
      name: param.name || `arg${i}`,
      type: this.getFunctionType(type),
      description: param.description ?? null
    };
  }
  registerFunctionOverload(s, handler, opts) {
    if (this.#locked) throw new Error("Cannot modify frozen registry");
    if (typeof s === "object") opts = s;
    else if (typeof handler === "object") opts = handler;
    else if (!opts) opts = {};
    const sig = typeof s === "string" ? s : opts.signature ?? void 0;
    const parsed = sig !== void 0 ? this.#parseSignature(sig) : void 0;
    const name = parsed?.name || opts.name;
    const receiverType = parsed?.receiverType || opts.receiverType;
    const argTypes = parsed?.argTypes;
    const returnType = parsed?.returnType || opts.returnType;
    const params = opts.params;
    handler = typeof handler === "function" ? handler : opts.handler;
    let dec;
    try {
      if (!name) throw new Error(`signature or name are required`);
      if (!returnType) throw new Error(`must have a returnType`);
      if (params) {
        if (argTypes && params.length !== argTypes.length) {
          throw new Error(`mismatched length in params and args in signature`);
        }
      } else if (!argTypes) throw new Error(`signature or params are required`);
      dec = new FunctionDeclaration({
        name,
        async: opts?.async,
        receiverType: receiverType ? this.getType(receiverType) : null,
        returnType: this.getType(returnType),
        handler,
        description: opts.description,
        params: (argTypes || params).map(
          (_, i) => this.#normalizeParam(i, argTypes?.[i], params?.[i])
        )
      });
    } catch (e) {
      if (typeof sig === "string") e.message = `Invalid function declaration '${sig}': ${e.message}`;
      else if (name) e.message = `Invalid function declaration '${name}': ${e.message}`;
      else e.message = `Invalid function declaration: ${e.message}`;
      throw e;
    }
    this.#checkOverlappingSignatures(dec);
    this.#pushFunction(dec);
  }
  registerOperatorOverload(string, handler, opts) {
    const unaryParts = string.match(/^([-!])([\w.<>]+)(?::\s*([\w.<>]+))?$/);
    if (unaryParts) {
      const [, op2, operandType, returnType2] = unaryParts;
      return this.unaryOverload(op2, operandType, handler, returnType2, opts?.async);
    }
    const parts = string.match(
      /^([\w.<>]+) ([-+*%/]|==|!=|<|<=|>|>=|in) ([\w.<>]+)(?::\s*([\w.<>]+))?$/
    );
    if (!parts) throw new Error(`Operator overload invalid: ${string}`);
    const [, leftType, op, rightType, returnType] = parts;
    return this.binaryOverload(leftType, op, rightType, handler, returnType);
  }
  unaryOverload(op, typeStr, handler, returnTypeStr, async) {
    if (this.#locked) throw new Error("Cannot modify frozen registry");
    const leftType = this.assertType(typeStr, "type", `${op}${typeStr}`);
    const returnType = this.assertType(
      returnTypeStr || typeStr,
      "return type",
      `${op}${typeStr}: ${returnTypeStr || typeStr}`
    );
    const d = new OperatorDeclaration({ op: `${op}_`, leftType, returnType, handler, async });
    this.#pushOperator(this.#assertOverload(d));
  }
  #hasOverload(d) {
    for (const o of this.operatorCandidates(d.operator)) if (d.equals(o)) return true;
    return false;
  }
  #assertOverload(decl) {
    if (!this.#hasOverload(decl)) return decl;
    throw new Error(`Operator overload already registered: ${decl.signature}`);
  }
  binaryOverload(leftTypeStr, op, rightTypeStr, handler, returnTypeStr, async) {
    if (this.#locked) throw new Error("Cannot modify frozen registry");
    returnTypeStr ??= isRelational.has(op) ? "bool" : leftTypeStr;
    const sig = `${leftTypeStr} ${op} ${rightTypeStr}: ${returnTypeStr}`;
    let leftType = this.assertType(leftTypeStr, "left type", sig);
    let rightType = this.assertType(rightTypeStr, "right type", sig);
    const returnType = this.assertType(returnTypeStr, "return type", sig);
    if (leftType.kind === "dyn" && leftType.valueType) rightType = rightType.wrappedType;
    else if (rightType.kind === "dyn" && rightType.valueType) leftType = leftType.wrappedType;
    if (isRelational.has(op) && returnType.type !== "bool") {
      throw new Error(`Comparison operator '${op}' must return 'bool', got '${returnType.type}'`);
    }
    const dec = new OperatorDeclaration({ op, leftType, rightType, returnType, handler, async });
    if (dec.hasPlaceholderType && !(rightType.hasPlaceholderType && leftType.hasPlaceholderType)) {
      throw new Error(
        `Operator overload with placeholders must use them in both left and right types: ${sig}`
      );
    }
    this.#assertOverload(dec);
    if (op === "==") {
      const declarations = [
        new OperatorDeclaration({
          op: "!=",
          leftType,
          rightType,
          handler(a, b, ast, ev) {
            return !handler(a, b, ast, ev);
          },
          returnType,
          async
        })
      ];
      if (leftType !== rightType) {
        declarations.push(
          new OperatorDeclaration({
            op: "==",
            leftType: rightType,
            rightType: leftType,
            handler(a, b, ast, ev) {
              return handler(b, a, ast, ev);
            },
            returnType,
            async
          }),
          new OperatorDeclaration({
            op: "!=",
            leftType: rightType,
            rightType: leftType,
            handler(a, b, ast, ev) {
              return !handler(b, a, ast, ev);
            },
            returnType,
            async
          })
        );
      }
      for (const decl of declarations) this.#assertOverload(decl);
      for (const decl of declarations) this.#pushOperator(decl);
    }
    this.#pushOperator(dec);
  }
};
var isRelational = /* @__PURE__ */ new Set(["<", "<=", ">", ">=", "==", "!=", "in"]);
function createRegistry(opts) {
  return new Registry(opts);
}
var RootContext = class {
  #vars;
  #contextObj;
  #contextMap;
  #convertCache;
  constructor(registry, context) {
    this.#vars = registry.variables;
    if (context === void 0 || context === null) return;
    if (typeof context !== "object") {
      throw evaluationError("invalid_context", "Context must be an object");
    }
    if (context instanceof Map) this.#contextMap = context;
    else this.#contextObj = context;
  }
  getValue(key) {
    return this.#convertCache?.get(key) || (this.#contextObj ? this.#contextObj[key] : this.#contextMap?.get(key));
  }
  getVariable(name) {
    return this.#vars.get(name) ?? (this.#vars.dyn && !RESERVED.has(name) ? new VariableDeclaration(name, dynType) : void 0);
  }
  getCheckedValue(ev, ast) {
    const v = this.getValue(ast.args);
    if (v === void 0) throw ev.createError("unknown_variable", `Unknown variable: ${ast.args}`, ast);
    if (ast.checkedType.matchesValueType(v, ev)) return v;
    const type = ast.checkedType;
    const valueType = ev.debugType(v);
    if (type.kind === "message" && valueType.kind === "map") {
      const c = ev.objectTypes.get(type.name)?.convert?.(v);
      if (c) return (this.#convertCache ??= /* @__PURE__ */ new Map()).set(ast.args, c), c;
    }
    throw ev.createError(
      "variable_type_mismatch",
      `Variable '${ast.args}' is not of type '${type}', got '${valueType}'`,
      ast
    );
  }
  forkWithVariable(iterVar, iterType) {
    return new OverlayContext(this, iterVar, iterType);
  }
};
var OverlayContext = class _OverlayContext {
  #parent;
  accuType;
  accuValue;
  iterValue;
  constructor(parent, iterVar, iterType) {
    this.#parent = parent;
    this.iterVar = iterVar;
    this.iterType = iterType;
  }
  forkWithVariable(iterVar, iterType) {
    return new _OverlayContext(this, iterVar, iterType);
  }
  reuse(parent) {
    if (!this.async) return this.#parent = parent, this;
    const ctx = new _OverlayContext(parent, this.iterVar, this.iterType);
    ctx.accuType = this.accuType;
    return ctx;
  }
  setIterValue(v, ev) {
    if (this.iterType.matchesValueType(v, ev)) return this.iterValue = v, this;
    const type = this.iterType;
    const valueType = ev.debugType(v);
    if (type.kind === "message" && valueType.kind === "map") {
      const c = ev.objectTypes.get(type.name)?.convert?.(v);
      if (c) return this.iterValue = c, this;
    }
    throw ev.createError(
      "variable_type_mismatch",
      `Variable '${this.iterVar}' is not of type '${type}', got '${valueType}'`
    );
  }
  setAccuType(type) {
    return this.accuType = type, this;
  }
  setAccuValue(v) {
    return this.accuValue = v, this;
  }
  getValue(key) {
    return this.iterVar === key ? this.iterValue : this.#parent.getValue(key);
  }
  getCheckedValue(ev, ast) {
    if (this.iterVar === ast.args) return this.iterValue;
    return this.#parent.getCheckedValue(ev, ast);
  }
  getVariable(name) {
    if (this.iterVar === name) return new VariableDeclaration(name, this.iterType);
    return this.#parent.getVariable(name);
  }
};
function protobufjsFieldToCelType(field) {
  let fieldType;
  if (field.map) {
    const keyType = protobufjsTypeToCelType(field.keyType, field.resolvedKeyType);
    const valueType = protobufjsTypeToCelType(field.type, field.resolvedType);
    fieldType = `map<${keyType}, ${valueType}>`;
  } else {
    fieldType = protobufjsTypeToCelType(field.type, field.resolvedType);
  }
  return { type: field.repeated ? `list<${fieldType}>` : fieldType };
}
function protobufjsTypeToCelType(protoType, resolvedType) {
  switch (protoType) {
    case "string":
      return "string";
    case "bytes":
      return "bytes";
    case "bool":
      return "bool";
    // protobufjs uses JavaScript numbers for all numeric types
    case "double":
    case "float":
    case "int32":
    case "int64":
    case "sint32":
    case "sint64":
    case "sfixed32":
    case "sfixed64":
    case "uint32":
    case "uint64":
    case "fixed32":
    case "fixed64":
      return "double";
    default:
      switch (resolvedType?.constructor.name) {
        case "Type":
          return resolvedType.fullName.slice(1);
        case "Enum":
          return "int";
      }
      if (protoType?.includes(".")) return protoType;
      return "dyn";
  }
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/operators.js
var dynType2 = celTypes.dyn;
var Base = class {
  dynType = celTypes.dyn;
  optionalType = celTypes.optional;
  stringType = celTypes.string;
  intType = celTypes.int;
  doubleType = celTypes.double;
  boolType = celTypes.bool;
  nullType = celTypes.null;
  listType = celTypes.list;
  mapType = celTypes.map;
  constructor(opts) {
    this.opts = opts.opts;
    this.registry = opts.registry;
    this.objectTypes = this.registry.objectTypes;
    this.objectTypesByConstructor = this.registry.objectTypesByConstructor;
  }
  /**
   * Get a TypeDeclaration instance for a type name
   * @param {string} typeName - The type name (e.g., 'string', 'int', 'dyn')
   * @returns {TypeDeclaration} The type declaration instance
   */
  getType(typeName2) {
    return this.registry.getType(typeName2);
  }
  debugType(v) {
    switch (typeof v) {
      case "string":
        return this.stringType;
      case "bigint":
        return this.intType;
      case "number":
        return this.doubleType;
      case "boolean":
        return this.boolType;
      case "object":
        if (v === null) return this.nullType;
        switch (v.constructor) {
          case void 0:
          case Object:
          case Map:
            return this.mapType;
          case Array:
          case Set:
            return this.listType;
          default:
            return this.objectTypesByConstructor.get(v.constructor)?.type || unsupportedType(this, v.constructor?.name || typeof v);
        }
      default:
        unsupportedType(this, typeof v);
    }
  }
};
function unsupportedType(self, type) {
  throw self.createError("unsupported_type", `Unsupported type: ${type}`);
}
var maybeAsyncArray = (a) => Array.isArray(a) ? a.some((n) => n.maybeAsync) : false;
function maybeAsync(l, r, h) {
  if (r === true || r && (r?.maybeAsync || maybeAsyncArray(r))) return maybeAsyncBoth(h);
  if (l === true || l && (l?.maybeAsync || maybeAsyncArray(l))) return maybeAsyncFirst(h);
  return h;
}
function maybeAsyncBoth(handler) {
  return handler.__asyncBoth ??= function handle(a, b, c, d) {
    if (!(a instanceof Promise || b instanceof Promise)) return handler(a, b, c, d);
    if (!(b instanceof Promise)) return a.then((_a) => handler(_a, b, c, d));
    if (!(a instanceof Promise)) return b.then((_b) => handler(a, _b, c, d));
    return Promise.all([a, b]).then((p) => handler(p[0], p[1], c, d));
  };
}
function maybeAsyncFirst(handler) {
  return handler.__asyncFirst ??= function handle(a, b, c, d) {
    if (a instanceof Promise) return a.then((_a) => handler(_a, b, c, d));
    return handler(a, b, c, d);
  };
}
function checkAccessNode(chk, ast, ctx) {
  ast.right = ast.args[1];
  const leftType = chk.check(ast.left = ast.args[0], ctx);
  if (ast.op === "[]") chk.check(ast.right, ctx);
  ast.handle = maybeAsync(
    ast.left,
    ast.op === "[]" ? ast.right : false,
    leftType !== dynType2 ? fieldAccessStatic : fieldAccess
  );
  if (leftType.kind !== "optional") return chk.checkAccessOnType(ast, ctx, leftType);
  return chk.registry.getOptionalType(chk.checkAccessOnType(ast, ctx, leftType.valueType, true));
}
function checkOptionalAccessNode(chk, ast, ctx) {
  ast.right = ast.args[1];
  const leftType = chk.check(ast.left = ast.args[0], ctx);
  if (ast.op === "[?]") chk.check(ast.right, ctx);
  ast.handle = maybeAsync(ast.left, ast.op === "[?]" ? ast.right : false, oFieldAccess);
  const actualType = leftType.kind === "optional" ? leftType.valueType : leftType;
  return chk.registry.getOptionalType(chk.checkAccessOnType(ast, ctx, actualType, true));
}
var HOMOGENEOUS_PREFIX = {
  heterogeneous_list_element: "List elements must have the same type,",
  heterogeneous_map_key: "Map key uses wrong type,",
  heterogeneous_map_value: "Map value uses wrong type,"
};
function checkElementHomogenous(chk, ctx, expected, el, code) {
  const type = chk.check(el, ctx);
  if (type === expected || expected.isEmpty()) return type;
  if (type.isEmpty()) return expected;
  throw chk.createError(
    code,
    `${HOMOGENEOUS_PREFIX[code]} expected type '${chk.formatType(expected)}' but found '${chk.formatType(type)}'`,
    el
  );
}
function checkElement(chk, ctx, expected, el) {
  return expected.unify(chk.registry, chk.check(el, ctx)) || dynType2;
}
function ternaryConditionError(ev, value, node) {
  const type = ev.debugRuntimeType(value);
  return ev.createError(
    "invalid_condition_type",
    `${node.meta.label || "Ternary condition must be bool"}, got '${type}'`,
    node
  );
}
function handleTernary(c, ev, ast, ctx) {
  if (c === true) return ev.run(ast.left, ctx);
  if (c === false) return ev.run(ast.right, ctx);
  throw ternaryConditionError(ev, c, ast.condition);
}
function logicalOperandError(ev, value, node) {
  const type = ev.debugRuntimeType(value);
  return ev.createError(
    "invalid_logical_operand",
    `Logical operator requires bool operands, got '${type}'`,
    node
  );
}
function logicalValueOrErr(ev, v, node) {
  if (v instanceof Error) return v;
  return logicalOperandError(ev, v, node);
}
function _logicalOp(exp, ev, ast, left, right) {
  if (right === exp) return exp;
  if (right === !exp) {
    if (left === right) return right;
    throw logicalValueOrErr(ev, left, ast.left);
  }
  if (right instanceof Promise) return right.then((r) => _logicalOpAsync(exp, ev, ast, left, r));
  throw logicalOperandError(ev, right, ast.left);
}
function _logicalOpAsync(exp, ev, ast, left, right) {
  if (right === exp) return exp;
  if (typeof right !== "boolean") throw logicalOperandError(ev, right, ast.right);
  if (typeof left !== "boolean") throw logicalValueOrErr(ev, left, ast.left);
  return !exp;
}
function checkLogicalOp(chk, ast, ctx) {
  const leftType = chk.check(ast.left = ast.args[0], ctx);
  const rightType = chk.check(ast.right = ast.args[1], ctx);
  if (!leftType.isDynOrBool()) {
    throw chk.createError(
      "invalid_logical_operand",
      `Logical operator requires bool operands, got '${chk.formatType(leftType)}'`,
      ast
    );
  }
  if (!rightType.isDynOrBool()) {
    throw chk.createError(
      "invalid_logical_operand",
      `Logical operator requires bool operands, got '${chk.formatType(rightType)}'`,
      ast
    );
  }
  return chk.boolType;
}
function checkUnary(chk, ast, ctx) {
  const op = ast.op;
  const right = chk.check(ast.args, ctx);
  ast.candidates = chk.registry.operatorCandidates(op);
  if (right.kind === "dyn") {
    ast.handle = maybeAsync(ast.args, false, handleUnary);
    return ast.candidates.returnType;
  }
  const overload = ast.candidates.findUnaryOverload(right);
  if (!overload) {
    throw chk.createError(
      "no_such_overload",
      `no such overload: ${op[0]}${chk.formatType(right)}`,
      ast
    );
  }
  ast.handle = maybeAsync(ast.args, false, overload.handler);
  return overload.returnType;
}
function handleUnary(left, ast, ev) {
  const leftType = ev.debugRuntimeType(left, ast.args.checkedType);
  const overload = ast.candidates.findUnaryOverload(leftType);
  if (overload) return overload.handler(left);
  throw ev.createError("no_such_overload", `no such overload: ${ast.op[0]}${leftType}`, ast);
}
function evaluateUnary(ev, ast, ctx) {
  return ast.handle(ev.run(ast.args, ctx), ast, ev);
}
function checkBinary(chk, ast, ctx) {
  const op = ast.op;
  const left = chk.check(ast.left = ast.args[0], ctx);
  const right = chk.check(ast.right = ast.args[1], ctx);
  ast.candidates = chk.registry.operatorCandidates(op);
  const overload = left.hasDynType || right.hasDynType ? void 0 : ast.candidates.findBinaryOverload(left, right);
  ast.handle = maybeAsync(ast.left, ast.right, overload?.handler || handleBinary);
  if (overload) return overload.returnType;
  const type = ast.candidates.checkBinaryOverload(left, right);
  if (!left.hasDynType) ast.leftStaticType = left;
  if (!right.hasDynType) ast.rightStaticType = right;
  if (type) return type;
  throw chk.createError(
    "no_such_overload",
    `no such overload: ${chk.formatType(left)} ${op} ${chk.formatType(right)}`,
    ast
  );
}
function evaluateBinary(ev, ast, ctx) {
  return ast.handle(ev.run(ast.left, ctx), ev.run(ast.right, ctx), ast, ev);
}
function evaluateBinaryFirst(ev, ast, ctx) {
  return ast.handle(ev.run(ast.left, ctx), ast.right, ast, ev);
}
function handleBinary(left, right, ast, ev) {
  const leftType = ast.leftStaticType || ev.debugTypeDeep(left).wrappedType;
  const rightType = ast.rightStaticType || ev.debugTypeDeep(right).wrappedType;
  const overload = ast.candidates.findBinaryOverload(leftType, rightType);
  if (overload) return overload.handler(left, right, ast, ev);
  throw ev.createError(
    "no_such_overload",
    `no such overload: ${leftType} ${ast.op} ${rightType}`,
    ast
  );
}
function callFunctionHandler(handler, ev, args, ast) {
  try {
    const result = handler.apply(ev, args);
    if (result instanceof Promise) {
      return result.catch((error) => {
        throw attachErrorAst(error, ast);
      });
    }
    return result;
  } catch (error) {
    throw attachErrorAst(error, ast);
  }
}
function callFn(args, ast, ev) {
  const argAst = ast.args[1];
  const types = ast.argTypes;
  let i = argAst.length;
  while (i--) types[i] = ev.debugRuntimeType(args[i], argAst[i].checkedType);
  const decl = ast.candidates.findFunction(types);
  if (decl) return callFunctionHandler(decl.handler, ev, args, ast);
  throw ev.createError(
    "no_matching_overload",
    `found no matching overload for '${ast.args[0]}(${types.map((t) => t.unwrappedType).join(", ")})'`,
    ast
  );
}
function callRecFn(args, ev, ast) {
  const [, receiverAst, argAst] = ast.args;
  const types = ast.argTypes;
  for (let i = 0; i < types.length; i++)
    types[i] = ev.debugRuntimeType(args[i + 1], argAst[i].checkedType);
  const receiverType = ev.debugRuntimeType(args[0], receiverAst.checkedType);
  const decl = ast.candidates.findFunction(types, receiverType);
  if (decl) return callFunctionHandler(decl.handler, ev, args, ast);
  throw ev.createError(
    "no_matching_overload",
    `found no matching overload for '${receiverType.type}.${ast.args[0]}(${types.map((t) => t.unwrappedType).join(", ")})'`,
    ast
  );
}
function resolveAstArray(ev, astArray, ctx, i = astArray.length) {
  if (i === 0) return [];
  let async;
  const results = new Array(i);
  while (i--) if ((results[i] = ev.run(astArray[i], ctx)) instanceof Promise) async ??= true;
  return async ? Promise.all(results) : results;
}
function safeFromEntries(entries) {
  const obj = {};
  for (let i = 0; i < entries.length; i++) {
    const [k, v] = entries[i];
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    obj[k] = v;
  }
  return obj;
}
function comprehensionElementType(chk, iterable, ctx) {
  const iterType = chk.check(iterable, ctx);
  if (iterType.kind === "dyn") return iterType;
  if (iterType.kind === "list") return iterType.valueType;
  if (iterType.kind === "map") return iterType.keyType;
  throw chk.createError(
    "invalid_comprehension_range",
    `Expression of type '${chk.formatType(
      iterType
    )}' cannot be range of a comprehension (must be list, map, or dynamic).`,
    iterable
  );
}
function toIterable(ev, args, coll) {
  if (coll instanceof Set) return [...coll];
  if (coll instanceof Map) return [...coll.keys()];
  if (coll && typeof coll === "object") return objKeys(coll);
  throw ev.createError(
    "invalid_comprehension_range",
    `Expression of type '${ev.debugType(
      coll
    )}' cannot be range of a comprehension (must be list, map, or dynamic).`,
    args.iterable
  );
}
function runQualifier(items, args, ev, ctx) {
  if (!isArray(items)) items = toIterable(ev, args, items);
  const accu = ev.run(args.init, ctx = args.iterCtx.reuse(ctx));
  ctx.accuValue = accu;
  if (ctx === args.iterCtx) return iterateQuantifier(ev, ctx, args, items, accu, 0);
  return continueQuantifier(ev, ctx, args, items, accu, 0);
}
function runComprehension(items, args, ev, ctx) {
  if (!isArray(items)) items = toIterable(ev, args, items);
  const accu = ev.run(args.init, ctx = args.iterCtx.reuse(ctx));
  ctx.accuValue = accu;
  if (ctx === args.iterCtx) return iterateLoop(ev, ctx, args, items, accu, 0);
  return continueLoop(ev, ctx, args, items, accu, 0);
}
function iterateLoop(ev, ctx, args, items, accu, i) {
  const condition = args.condition;
  const step = args.step;
  const len = items.length;
  while (i < len) {
    if (condition && !condition(accu)) break;
    accu = ev.run(step, ctx.setIterValue(items[i++], ev));
    if (accu instanceof Promise) return continueLoop(ev, ctx, args, items, accu, i);
  }
  return args.result(accu);
}
async function continueLoop(ev, ctx, args, items, accu, i) {
  if (ctx === args.iterCtx) ctx.async = true;
  const condition = args.condition;
  const step = args.step;
  const len = items.length;
  accu = await accu;
  while (i < len) {
    if (condition && !condition(accu)) return args.result(accu);
    accu = ev.run(step, ctx.setIterValue(items[i++], ev));
    if (accu instanceof Promise) accu = await accu;
  }
  return args.result(accu);
}
function iterateQuantifier(ev, ctx, args, items, accu, i, error, stp) {
  const condition = args.condition;
  const step = args.step;
  const len = items.length;
  while (i < len) {
    if (!condition(accu)) return args.result(accu);
    stp = ev.tryEval(step, ctx.setIterValue(items[i++], ev));
    if (stp instanceof Promise) return continueQuantifier(ev, ctx, args, items, accu, i, error, stp);
    if (stp instanceof Error && (error ??= stp)) continue;
    accu = stp;
  }
  if (error && condition(accu)) throw error;
  return args.result(accu);
}
async function continueQuantifier(ev, ctx, args, items, accu, i, error, stp) {
  if (ctx === args.iterCtx) ctx.async = true;
  const condition = args.condition;
  const step = args.step;
  const len = items.length;
  stp = await stp;
  if (stp instanceof Error) error ??= stp;
  else accu = stp;
  while (i < len) {
    if (!condition(accu)) return args.result(accu);
    stp = ev.tryEval(step, ctx.setIterValue(items[i++], ev));
    if (stp instanceof Promise) stp = await stp;
    if (stp instanceof Error && (error ??= stp)) continue;
    accu = stp;
  }
  if (error && condition(accu)) throw error;
  return args.result(accu);
}
function oFieldAccess(left, right, ast, ev) {
  return ev.optionalType.field(left, right, ast, ev);
}
function fieldAccessStatic(left, right, ast, ev) {
  return ast.left.checkedType.field(left, right, ast, ev);
}
var empty = /* @__PURE__ */ Object.create(null);
function fieldAccess(left, right, ast, ev) {
  switch (left?.constructor) {
    case void 0:
    case Object: {
      const v = hasOwn(left || empty, right) ? left[right] : void 0;
      if (v !== void 0) return ev.debugType(v), v;
      break;
    }
    case Map: {
      const v = left.get(right);
      if (v !== void 0) return ev.debugType(v), v;
      break;
    }
    case Array:
    case Set:
      return ev.listType.field(left, right, ast, ev);
    default:
      const t = ev.objectTypesByConstructor.get(left.constructor);
      if (t) return t.type.field(left, right, ast, ev);
      else if (typeof left === "object") unsupportedType(ev, left.constructor.name);
  }
  throw ev.createError("no_such_key", `No such key: ${right}`, ast);
}
var emptyList = () => [];
var emptyMap = () => ({});
var OPERATORS = {
  value: {
    check(chk, ast) {
      return chk.debugType(ast.args);
    },
    evaluate(_ev, ast) {
      return ast.args;
    }
  },
  id: {
    check(chk, ast, ctx) {
      const variable = ctx.getVariable(ast.args);
      if (!variable) throw chk.createError("unknown_variable", `Unknown variable: ${ast.args}`, ast);
      if (variable.constant) {
        const alternate = ast.clone(OPERATORS.value, variable.value);
        ast.setMeta("alternate", alternate);
        return chk.check(alternate, ctx);
      }
      return variable.type;
    },
    evaluate(ev, ast, ctx) {
      return ctx.getCheckedValue(ev, ast);
    }
  },
  ".": {
    alias: "fieldAccess",
    check: checkAccessNode,
    evaluate: evaluateBinaryFirst
  },
  ".?": {
    alias: "optionalFieldAccess",
    check: checkOptionalAccessNode,
    evaluate: evaluateBinaryFirst
  },
  "[]": {
    alias: "bracketAccess",
    check: checkAccessNode,
    evaluate: evaluateBinary
  },
  "[?]": {
    alias: "optionalBracketAccess",
    check: checkOptionalAccessNode,
    evaluate: evaluateBinary
  },
  call: {
    check(chk, ast, ctx) {
      const [functionName, args] = ast.args;
      const candidates = ast.candidates = chk.registry.functionCandidates(
        false,
        functionName,
        args.length
      );
      const argTypes = ast.argTypes = args.map((a) => chk.check(a, ctx));
      const decl = candidates.findFunction(argTypes);
      if (!decl) {
        throw chk.createError(
          "no_matching_overload",
          `found no matching overload for '${functionName}(${chk.formatTypeList(argTypes)})'`,
          ast
        );
      }
      const handle = argTypes.some((t) => t.hasDynType) ? callFn : decl.handler.__handle ??= (l, _ast, e) => callFunctionHandler(decl.handler, e, l, _ast);
      ast.handle = maybeAsync(args, false, handle);
      return decl.returnType;
    },
    evaluate(ev, ast, ctx) {
      return ast.handle(resolveAstArray(ev, ast.args[1], ctx), ast, ev);
    }
  },
  rcall: {
    check(chk, ast, ctx) {
      const [methodName, receiver, args] = ast.args;
      const receiverType = chk.check(receiver, ctx);
      const candidates = ast.candidates = chk.registry.functionCandidates(
        true,
        methodName,
        args.length
      );
      const argTypes = ast.argTypes = args.map((a) => chk.check(a, ctx));
      ast.receiverWithArgs = [receiver, ...args];
      ast.handle = maybeAsync(ast.receiverWithArgs, false, callRecFn);
      if (receiverType.kind === "dyn" && candidates.returnType) return candidates.returnType;
      const decl = candidates.findFunction(argTypes, receiverType);
      if (!decl) {
        throw chk.createError(
          "no_matching_overload",
          `found no matching overload for '${receiverType.type}.${methodName}(${chk.formatTypeList(
            argTypes
          )})'`,
          ast
        );
      }
      if (!receiverType.hasPlaceholderType && !argTypes.some((t) => t.hasDynType)) {
        const fn = decl.handler;
        const handle = fn.__handle ??= (a, ev, _ast) => callFunctionHandler(fn, ev, a, _ast);
        ast.handle = maybeAsync(ast.receiverWithArgs, false, handle);
      }
      return decl.returnType;
    },
    evaluate(ev, ast, ctx) {
      return ast.handle(resolveAstArray(ev, ast.receiverWithArgs, ctx), ev, ast);
    }
  },
  list: {
    check(chk, ast, ctx) {
      const arr = ast.args;
      const arrLen = arr.length;
      if (arrLen === 0) return ast.setMeta("evaluate", emptyList) && chk.getType("list<T>");
      let valueType = chk.check(arr[0], ctx);
      const check2 = chk.opts.homogeneousAggregateLiterals ? checkElementHomogenous : checkElement;
      for (let i = 1; i < arrLen; i++)
        valueType = check2(chk, ctx, valueType, arr[i], "heterogeneous_list_element");
      return chk.registry.getListType(valueType);
    },
    evaluate(ev, ast, ctx) {
      return resolveAstArray(ev, ast.args, ctx);
    }
  },
  map: {
    check(chk, ast, ctx) {
      const arr = ast.args;
      const arrLen = arr.length;
      if (arrLen === 0) return ast.setMeta("evaluate", emptyMap) && chk.getType("map<K, V>");
      const check2 = chk.opts.homogeneousAggregateLiterals ? checkElementHomogenous : checkElement;
      let keyType = chk.check(arr[0][0], ctx);
      let valueType = chk.check(arr[0][1], ctx);
      for (let i = 1; i < arrLen; i++) {
        const e = arr[i];
        keyType = check2(chk, ctx, keyType, e[0], "heterogeneous_map_key");
        valueType = check2(chk, ctx, valueType, e[1], "heterogeneous_map_value");
      }
      return chk.registry.getMapType(keyType, valueType);
    },
    evaluate(ev, ast, ctx) {
      const astEntries = ast.args;
      const len = astEntries.length;
      const results = new Array(len);
      let async;
      for (let i = 0; i < len; i++) {
        const e = astEntries[i];
        const k = ev.run(e[0], ctx);
        const v = ev.run(e[1], ctx);
        if (k instanceof Promise || v instanceof Promise) {
          results[i] = Promise.all([k, v]);
          async ??= true;
        } else {
          results[i] = [k, v];
        }
      }
      if (async) return Promise.all(results).then(safeFromEntries);
      return safeFromEntries(results);
    }
  },
  comprehension: {
    check(chk, ast, ctx) {
      const args = ast.args;
      args.iterCtx = ctx.forkWithVariable(args.iterVarName, comprehensionElementType(chk, args.iterable, ctx)).setAccuType(chk.check(args.init, ctx));
      const stepType = chk.check(args.step, args.iterCtx);
      const handler = args.errorsAreFatal ? runComprehension : runQualifier;
      ast.handle = maybeAsync(args.iterable, false, handler);
      if (args.kind === "quantifier") return chk.boolType;
      return stepType;
    },
    evaluate(ev, ast, ctx) {
      return ast.handle(ev.run(ast.args.iterable, ctx), ast.args, ev, ctx);
    }
  },
  accuValue: {
    check(_chk, _ast, ctx) {
      return ctx.accuType;
    },
    evaluate(_ev, _ast, ctx) {
      return ctx.accuValue;
    }
  },
  accuInc: {
    check(_chk, _ast, ctx) {
      return ctx.accuType;
    },
    evaluate(_ev, _ast, ctx) {
      return ctx.accuValue += 1;
    }
  },
  accuPush: {
    check(chk, ast, ctx) {
      const listType2 = ctx.accuType;
      const itemType = chk.check(ast.args, ctx);
      if (!ast.args.maybeAsync) ast.setMeta("evaluate", OPERATORS.accuPush.evaluateSync);
      if (listType2.kind === "list" && listType2.valueType.kind !== "param") return listType2;
      return chk.registry.getListType(itemType);
    },
    evaluateSync(ev, ast, ctx) {
      return ctx.accuValue.push(ev.run(ast.args, ctx)), ctx.accuValue;
    },
    evaluate(ev, ast, ctx) {
      const arr = ctx.accuValue;
      const el = ev.run(ast.args, ctx);
      if (el instanceof Promise) return el.then((_e) => arr.push(_e) && arr);
      arr.push(el);
      return arr;
    }
  },
  "?:": {
    alias: "ternary",
    check(chk, ast, ctx) {
      const condast = ast.condition = ast.args[0];
      const leftast = ast.left = ast.args[1];
      const rightast = ast.right = ast.args[2];
      const condType = chk.check(condast, ctx);
      if (!condType.isDynOrBool()) {
        throw chk.createError(
          "invalid_condition_type",
          `${condast.meta.label || "Ternary condition must be bool"}, got '${chk.formatType(condType)}'`,
          condast
        );
      }
      const leftType = chk.check(leftast, ctx);
      const rightType = chk.check(rightast, ctx);
      const unified = leftType.unify(chk.registry, rightType);
      ast.handle = maybeAsync(condast, false, handleTernary);
      if (unified) return unified;
      throw chk.createError(
        "incompatible_ternary_branches",
        `Ternary branches must have the same type, got '${chk.formatType(
          leftType
        )}' and '${chk.formatType(rightType)}'`,
        ast
      );
    },
    evaluate(ev, ast, ctx) {
      return ast.handle(ev.run(ast.condition, ctx), ev, ast, ctx);
    }
  },
  "||": {
    check: checkLogicalOp,
    evaluate(ev, ast, ctx) {
      const l = ev.tryEval(ast.left, ctx);
      if (l === true) return true;
      if (l === false) {
        const right = ev.run(ast.right, ctx);
        if (typeof right === "boolean") return right;
        return _logicalOp(true, ev, ast, l, right);
      }
      if (l instanceof Promise)
        return l.then(
          (_l) => _l === true ? _l : _logicalOp(true, ev, ast, _l, ev.run(ast.right, ctx))
        );
      return _logicalOp(true, ev, ast, l, ev.run(ast.right, ctx));
    }
  },
  "&&": {
    check: checkLogicalOp,
    evaluate(ev, ast, ctx) {
      const l = ev.tryEval(ast.left, ctx);
      if (l === false) return false;
      if (l === true) {
        const right = ev.run(ast.right, ctx);
        if (typeof right === "boolean") return right;
        return _logicalOp(false, ev, ast, l, right);
      }
      if (l instanceof Promise)
        return l.then(
          (_l) => _l === false ? _l : _logicalOp(false, ev, ast, _l, ev.run(ast.right, ctx))
        );
      return _logicalOp(false, ev, ast, l, ev.run(ast.right, ctx));
    }
  },
  "!_": { alias: "unaryNot", check: checkUnary, evaluate: evaluateUnary },
  "-_": { alias: "unaryMinus", check: checkUnary, evaluate: evaluateUnary }
};
var binaryOperators = ["!=", "==", "in", "+", "-", "*", "/", "%", "<", "<=", ">", ">="];
for (const op of binaryOperators) OPERATORS[op] = { check: checkBinary, evaluate: evaluateBinary };
for (const op of objKeys(OPERATORS)) {
  const obj = OPERATORS[op];
  obj.name = op;
  if (obj.alias) OPERATORS[obj.alias] = obj;
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/macros.js
var identity = (x) => x;
function assertIdentifier(node, message) {
  if (node.op === "id") return node.args;
  throw parseError("invalid_macro_argument", message, node);
}
function createMapExpander(hasFilter) {
  const functionDesc = hasFilter ? "map(var, filter, transform)" : "map(var, transform)";
  const invalidMsg = `${functionDesc} invalid predicate iteration variable`;
  const label = `${functionDesc} filter predicate must return bool`;
  return ({ args, receiver, ast: callAst }) => {
    const [iterVar, predicate, transform] = hasFilter ? args : [args[0], null, args[1]];
    let step = transform.clone(OPERATORS.accuPush, transform);
    if (predicate) {
      const accuValue = predicate.clone(OPERATORS.accuValue);
      step = predicate.clone(OPERATORS.ternary, [predicate.setMeta("label", label), step, accuValue]);
    }
    return {
      callAst: callAst.clone(OPERATORS.comprehension, {
        errorsAreFatal: true,
        iterable: receiver,
        iterVarName: assertIdentifier(iterVar, invalidMsg),
        init: callAst.clone(OPERATORS.list, []),
        step,
        result: identity
      })
    };
  };
}
function createFilterExpander() {
  const functionDesc = "filter(var, predicate)";
  const invalidMsg = `${functionDesc} invalid predicate iteration variable`;
  const label = `${functionDesc} predicate must return bool`;
  return ({ args, receiver, ast: callAst }) => {
    const iterVarName = assertIdentifier(args[0], invalidMsg);
    const accuValue = callAst.clone(OPERATORS.accuValue);
    const predicate = args[1].setMeta("label", label);
    const appendItem = callAst.clone(OPERATORS.accuPush, callAst.clone(OPERATORS.id, iterVarName));
    const step = predicate.clone(OPERATORS.ternary, [predicate, appendItem, accuValue]);
    return {
      callAst: callAst.clone(OPERATORS.comprehension, {
        errorsAreFatal: true,
        iterable: receiver,
        iterVarName,
        init: callAst.clone(OPERATORS.list, []),
        step,
        result: identity
      })
    };
  };
}
function createQuantifierExpander(opts) {
  const invalidMsg = `${opts.name}(var, predicate) invalid predicate iteration variable`;
  const label = `${opts.name}(var, predicate) predicate must return bool`;
  return ({ args, receiver, ast: callAst }) => {
    const predicate = args[1].setMeta("label", label);
    const transform = opts.transform({ args, ast: callAst, predicate, opts });
    return {
      callAst: callAst.clone(OPERATORS.comprehension, {
        kind: "quantifier",
        errorsAreFatal: opts.errorsAreFatal || false,
        iterable: receiver,
        iterVarName: assertIdentifier(args[0], invalidMsg),
        init: transform.init,
        condition: transform.condition,
        step: transform.step,
        result: transform.result || identity
      })
    };
  };
}
function createHasExpander() {
  const invalidHasArgument = "has() invalid argument";
  function evaluate2(ev, macro, ctx) {
    const nodes = macro.macroHasProps;
    let i = nodes.length;
    let obj = ev.run(nodes[--i], ctx);
    let inOptionalContext;
    while (i--) {
      const node = nodes[i];
      if (node.op === ".?") inOptionalContext ??= true;
      obj = ev.debugType(obj).fieldLazy(obj, node.args[1], node, ev);
      if (obj !== void 0) continue;
      if (!(!inOptionalContext && i && node.op === ".")) break;
      throw evaluationError("no_such_key", `No such key: ${node.args[1]}`, node);
    }
    return obj !== void 0;
  }
  function typeCheck(checker, macro, ctx) {
    let node = macro.args[0];
    if (node.op !== ".") throw checker.createError("invalid_macro_argument", invalidHasArgument, node);
    if (!macro.macroHasProps) {
      const props = [];
      while (node.op === "." || node.op === ".?") node = props.push(node) && node.args[0];
      if (node.op !== "id") throw checker.createError("invalid_macro_argument", invalidHasArgument, node);
      checker.check(node, ctx);
      props.push(node);
      macro.macroHasProps = props;
    }
    return checker.getType("bool");
  }
  return function({ args }) {
    return { args, evaluate: evaluate2, typeCheck, async: false };
  };
}
function registerMacros(registry) {
  const functionOverload = (sig, handler) => registry.registerFunctionOverload(sig, handler);
  functionOverload("has(ast): bool", createHasExpander());
  functionOverload(
    "list.all(ast, ast): bool",
    createQuantifierExpander({
      name: "all",
      transform({ ast: callAst, predicate, opts }) {
        return {
          init: callAst.clone(OPERATORS.value, true),
          condition: identity,
          step: predicate.clone(OPERATORS.ternary, [
            predicate,
            predicate.clone(OPERATORS.value, true),
            predicate.clone(OPERATORS.value, false)
          ])
        };
      }
    })
  );
  functionOverload(
    "list.exists(ast, ast): bool",
    createQuantifierExpander({
      name: "exists",
      condition(accu) {
        return !accu;
      },
      transform({ ast: callAst, predicate, opts }) {
        return {
          init: callAst.clone(OPERATORS.value, false),
          condition: opts.condition,
          step: predicate.clone(OPERATORS.ternary, [
            predicate,
            predicate.clone(OPERATORS.value, true),
            predicate.clone(OPERATORS.value, false)
          ])
        };
      }
    })
  );
  functionOverload(
    "list.exists_one(ast, ast): bool",
    createQuantifierExpander({
      name: "exists_one",
      errorsAreFatal: true,
      result(accu) {
        return accu === 1;
      },
      transform({ ast: callAst, predicate, opts }) {
        const accuValue = callAst.clone(OPERATORS.accuValue);
        return {
          init: callAst.clone(OPERATORS.value, 0),
          step: predicate.clone(OPERATORS.ternary, [predicate, callAst.clone(OPERATORS.accuInc), accuValue]),
          result: opts.result
        };
      }
    })
  );
  functionOverload("list.map(ast, ast): list<dyn>", createMapExpander(false));
  functionOverload("list.map(ast, ast, ast): list<dyn>", createMapExpander(true));
  functionOverload("list.filter(ast, ast): list<dyn>", createFilterExpander());
  class CelNamespace {
  }
  const celNamespace = new CelNamespace();
  registry.registerType("CelNamespace", CelNamespace);
  registry.registerConstant("cel", "CelNamespace", celNamespace);
  function bindTypeCheck(checker, m, ctx) {
    m.bindCtx = ctx.forkWithVariable(m.var, checker.check(m.val, ctx));
    const type = checker.check(m.exp, m.bindCtx);
    if (m.val.maybeAsync || m.exp.maybeAsync) return type;
    m.ast.setMeta("async", false);
    m.evaluate = bindEvaluateSync;
    return type;
  }
  function bindOptionalEvaluate(ev, exp, bindCtx, ctx, boundValue) {
    const res = ev.run(exp, ctx = bindCtx.reuse(ctx).setIterValue(boundValue, ev));
    if (res instanceof Promise && ctx === bindCtx) ctx.async = true;
    return res;
  }
  function bindEvaluate(ev, { val, exp, bindCtx }, ctx) {
    const v = ev.run(val, ctx);
    if (v instanceof Promise) return v.then((_v) => bindOptionalEvaluate(ev, exp, bindCtx, ctx, _v));
    return bindOptionalEvaluate(ev, exp, bindCtx, ctx, v);
  }
  function bindEvaluateSync(ev, { val, exp, bindCtx }, ctx) {
    return ev.run(exp, bindCtx.reuse(ctx).setIterValue(ev.run(val, ctx), ev));
  }
  functionOverload("CelNamespace.bind(ast, dyn, ast): dyn", ({ ast, args }) => {
    return {
      ast,
      var: assertIdentifier(args[0], "invalid variable argument"),
      val: args[1],
      exp: args[2],
      bindCtx: void 0,
      typeCheck: bindTypeCheck,
      evaluate: bindEvaluate
    };
  });
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/overloads.js
function registerOverloads(registry) {
  const unaryOverload = (op, t, h, ret) => registry.unaryOverload(op, t, h, ret, false);
  const binaryOverload = (l, op, r, h, ret) => registry.binaryOverload(l, op, r, h, ret, false);
  function verifyInteger(v, ast) {
    if (v <= MAX_INT && v >= MIN_INT) return v;
    throw evaluationError("numeric_overflow", `integer overflow: ${v}`, ast);
  }
  function throwDivisionByZero(ast) {
    throw evaluationError("division_by_zero", "division by zero", ast);
  }
  function throwModuloByZero(ast) {
    throw evaluationError("modulo_by_zero", "modulo by zero", ast);
  }
  unaryOverload("!", "bool", (a) => !a);
  unaryOverload("-", "int", (a) => -a);
  binaryOverload("dyn<int>", `==`, `double`, (a, b) => a == b);
  binaryOverload("dyn<int>", `==`, `uint`, (a, b) => a == b.valueOf());
  binaryOverload("int", "*", "int", (a, b, ast) => verifyInteger(a * b, ast));
  binaryOverload("int", "+", "int", (a, b, ast) => verifyInteger(a + b, ast));
  binaryOverload("int", "-", "int", (a, b, ast) => verifyInteger(a - b, ast));
  binaryOverload("int", "/", "int", (a, b, ast) => {
    if (b === MIN_UINT) return throwDivisionByZero(ast);
    return a / b;
  });
  binaryOverload("int", "%", "int", (a, b, ast) => {
    if (b === MIN_UINT) return throwModuloByZero(ast);
    return a % b;
  });
  unaryOverload("-", "double", (a) => -a);
  binaryOverload("double", "*", "double", (a, b) => a * b);
  binaryOverload("double", "+", "double", (a, b) => a + b);
  binaryOverload("double", "-", "double", (a, b) => a - b);
  binaryOverload("double", "/", "double", (a, b) => a / b);
  binaryOverload("string", "+", "string", (a, b) => a + b);
  binaryOverload("list<V>", "+", "list<V>", (a, b) => [...a, ...b]);
  binaryOverload("bytes", "+", "bytes", (a, b) => {
    if (!a.length) return b;
    if (!b.length) return a;
    const result = new Uint8Array(a.length + b.length);
    result.set(a, 0);
    result.set(b, a.length);
    return result;
  });
  const GPD = "google.protobuf.Duration";
  binaryOverload(GPD, "+", GPD, (a, b) => a.addDuration(b));
  binaryOverload(GPD, "-", GPD, (a, b) => a.subtractDuration(b));
  binaryOverload(GPD, "==", GPD, (a, b) => a.seconds === b.seconds && a.nanos === b.nanos);
  const GPT = "google.protobuf.Timestamp";
  binaryOverload(GPT, "==", GPT, (a, b) => a.getTime() === b.getTime());
  binaryOverload(GPT, "-", GPT, (a, b) => Duration.fromMilliseconds(a.getTime() - b.getTime()), GPD);
  binaryOverload(GPT, "-", GPD, (a, b) => b.subtractTimestamp(a));
  binaryOverload(GPT, "+", GPD, (a, b) => b.extendTimestamp(a));
  binaryOverload(GPD, "+", GPT, (a, b) => a.extendTimestamp(b));
  function listIncludes(value, list, ast, ev) {
    if (list instanceof Set && list.has(value)) return true;
    for (const v of list) if (isEqual(value, v, ast, ev)) return true;
    return false;
  }
  function mapIncludes(a, b) {
    if (b instanceof Map) return b.get(a) !== void 0;
    return hasOwn(b, a) ? b[a] !== void 0 : false;
  }
  function listMembership(value, list, ast, ev) {
    return listIncludes(value, list, ast, ev);
  }
  binaryOverload("V", "in", "list<V>", listMembership);
  binaryOverload("K", "in", "map<K, V>", mapIncludes);
  for (const t of ["type", "null", "bool", "string", "int", "double"]) {
    binaryOverload(t, "==", t, (a, b) => a === b);
  }
  binaryOverload("bytes", `==`, "bytes", (a, b) => {
    if (a === b) return true;
    let i = a.length;
    if (i !== b.length) return false;
    while (i--) if (a[i] !== b[i]) return false;
    return true;
  });
  binaryOverload("list<V>", `==`, "list<V>", (a, b, ast, ev) => {
    if (a === b) return true;
    if (isArray(a) && isArray(b)) {
      const length = a.length;
      if (length !== b.length) return false;
      for (let i = 0; i < length; i++) {
        if (!isEqual(a[i], b[i], ast, ev)) return false;
      }
      return true;
    }
    if (a instanceof Set && b instanceof Set) {
      if (a.size !== b.size) return false;
      for (const value of a) if (!b.has(value)) return false;
      return true;
    }
    const arr = a instanceof Set ? b : a;
    const set = a instanceof Set ? a : b;
    if (!isArray(arr)) return false;
    if (arr.length !== set?.size) return false;
    for (let i = 0; i < arr.length; i++) if (!set.has(arr[i])) return false;
    return true;
  });
  binaryOverload("map<K, V>", `==`, "map<K, V>", (a, b, ast, ev) => {
    if (a === b) return true;
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      for (const [key, value] of a)
        if (!(b.has(key) && isEqual(value, b.get(key), ast, ev))) return false;
      return true;
    }
    if (a instanceof Map || b instanceof Map) {
      const obj = a instanceof Map ? b : a;
      const map = a instanceof Map ? a : b;
      const keysObj = objKeys(obj);
      if (map.size !== keysObj.length) return false;
      for (const [key, value] of map) {
        if (!(key in obj && isEqual(value, obj[key], ast, ev))) return false;
      }
      return true;
    }
    const keysA = objKeys(a);
    const keysB = objKeys(b);
    if (keysA.length !== keysB.length) return false;
    for (let i = 0; i < keysA.length; i++) {
      const key = keysA[i];
      if (!(key in b && isEqual(a[key], b[key], ast, ev))) return false;
    }
    return true;
  });
  binaryOverload("uint", "==", "uint", (a, b) => a.valueOf() === b.valueOf());
  binaryOverload("dyn<uint>", `==`, `double`, (a, b) => a.valueOf() == b);
  binaryOverload("uint", "+", "uint", (a, b) => new UnsignedInt(a.valueOf() + b.valueOf()));
  binaryOverload("uint", "-", "uint", (a, b) => new UnsignedInt(a.valueOf() - b.valueOf()));
  binaryOverload("uint", "*", "uint", (a, b) => new UnsignedInt(a.valueOf() * b.valueOf()));
  binaryOverload("uint", "/", "uint", (a, b, ast) => {
    if (b.valueOf() === MIN_UINT) return throwDivisionByZero(ast);
    return new UnsignedInt(a.valueOf() / b.valueOf());
  });
  binaryOverload("uint", "%", "uint", (a, b, ast) => {
    if (b.valueOf() === MIN_UINT) return throwModuloByZero(ast);
    return new UnsignedInt(a.valueOf() % b.valueOf());
  });
  for (const [left, right] of [
    ["bool", "bool"],
    ["int", "int"],
    ["uint", "uint"],
    ["double", "double"],
    ["string", "string"],
    ["google.protobuf.Timestamp", "google.protobuf.Timestamp"],
    ["google.protobuf.Duration", "google.protobuf.Duration"],
    ["int", "uint"],
    ["int", "double"],
    ["double", "int"],
    ["double", "uint"],
    ["uint", "int"],
    ["uint", "double"]
  ]) {
    binaryOverload(left, "<", right, (a, b) => a < b);
    binaryOverload(left, "<=", right, (a, b) => a <= b);
    binaryOverload(left, ">", right, (a, b) => a > b);
    binaryOverload(left, ">=", right, (a, b) => a >= b);
  }
}
function isEqual(a, b, ast, ev) {
  if (a === b) return true;
  switch (typeof a) {
    case "undefined":
    case "string":
    case "boolean":
      return false;
    case "bigint":
      if (typeof b === "number") return a == b;
      return false;
    case "number":
      if (typeof b === "bigint") return a == b;
      return false;
    case "object":
      if (typeof b !== "object") return false;
      const leftType = ev.debugType(a);
      const rightType = ev.debugType(b);
      if (leftType !== rightType) return false;
      const overload = ev.registry.findBinaryOverload("==", leftType, rightType);
      if (!overload) return false;
      return overload.handler(a, b, ast, ev);
  }
  throw evaluationError("invalid_comparison_type", `Cannot compare values of type ${typeof a}`, ast);
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/type-checker.js
var toDynTypeBinding = (/* @__PURE__ */ new Map()).set("A", "dyn").set("T", "dyn").set("K", "dyn").set("V", "dyn");
var TypeChecker = class extends Base {
  constructor(opts, isEvaluating) {
    super(opts);
    this.createError = isEvaluating ? evaluationError : typeError;
  }
  /**
   * Check an expression and return its inferred type
   * @param {Array|any} ast - The AST node to check
   * @returns {Object} The inferred type declaration
   * @throws {TypeError} If type checking fails
   */
  check(ast, ctx) {
    try {
      return ast.checkedType ??= ast.check(this, ast, ctx);
    } catch (error) {
      throw attachErrorAst(error, ast);
    }
  }
  checkAccessOnType(ast, ctx, leftType, allowMissingField = false) {
    if (leftType === this.dynType) return leftType;
    const indexTypeName = (ast.op === "[]" || ast.op === "[?]" ? this.check(ast.args[1], ctx) : this.stringType).type;
    if (leftType.kind === "list") {
      if (indexTypeName === "int" || indexTypeName === "dyn") return leftType.valueType;
      throw this.createError("invalid_index_type", `List index must be int, got '${indexTypeName}'`, ast);
    }
    if (leftType.kind === "map") return leftType.valueType;
    const customType = this.objectTypes.get(leftType.name);
    if (customType) {
      if (!(indexTypeName === "string" || indexTypeName === "dyn")) {
        throw this.createError(
          "invalid_index_type",
          `Cannot index type '${leftType.name}' with type '${indexTypeName}'`,
          ast
        );
      }
      if (customType.fields) {
        let keyName;
        if (ast.op === "." || ast.op === ".?") keyName = ast.args[1];
        else if (ast.args[1].op === "value") keyName = ast.args[1].args;
        if (typeof keyName === "string") {
          const fieldType = customType.fields[keyName];
          if (fieldType) return fieldType;
          if (allowMissingField) return this.dynType;
          throw this.createError("no_such_key", `No such key: ${keyName}`, ast);
        }
      }
      return this.dynType;
    }
    throw this.createError("cannot_index_type", `Cannot index type '${this.formatType(leftType)}'`, ast);
  }
  formatType(type) {
    if (!type.hasPlaceholderType) return type.name;
    return type.templated(this.registry, toDynTypeBinding).name;
  }
  formatTypeList(types) {
    return types.map((t) => this.formatType(t)).join(", ");
  }
};

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/parser.js
var TOKEN = {
  EOF: 0,
  NUMBER: 1,
  STRING: 2,
  BOOLEAN: 3,
  NULL: 4,
  IDENTIFIER: 5,
  PLUS: 6,
  MINUS: 7,
  MULTIPLY: 8,
  DIVIDE: 9,
  MODULO: 10,
  EQ: 11,
  NE: 12,
  LT: 13,
  LE: 14,
  GT: 15,
  GE: 16,
  AND: 17,
  OR: 18,
  NOT: 19,
  IN: 20,
  LPAREN: 21,
  RPAREN: 22,
  LBRACKET: 23,
  RBRACKET: 24,
  LBRACE: 25,
  RBRACE: 26,
  DOT: 27,
  COMMA: 28,
  COLON: 29,
  QUESTION: 30,
  BYTES: 31
};
var OP_FOR_TOKEN = {
  [TOKEN.EQ]: OPERATORS["=="],
  [TOKEN.PLUS]: OPERATORS["+"],
  [TOKEN.MINUS]: OPERATORS["-"],
  [TOKEN.MULTIPLY]: OPERATORS["*"],
  [TOKEN.DIVIDE]: OPERATORS["/"],
  [TOKEN.MODULO]: OPERATORS["%"],
  [TOKEN.LE]: OPERATORS["<="],
  [TOKEN.LT]: OPERATORS["<"],
  [TOKEN.GE]: OPERATORS[">="],
  [TOKEN.GT]: OPERATORS[">"],
  [TOKEN.NE]: OPERATORS["!="],
  [TOKEN.IN]: OPERATORS["in"]
};
var TOKEN_BY_NUMBER = {};
for (const key in TOKEN) TOKEN_BY_NUMBER[TOKEN[key]] = key;
var HEX_CODES = new Uint8Array(128);
for (const ch of "0123456789abcdefABCDEF") HEX_CODES[ch.charCodeAt(0)] = 1;
var ESCAPE_ERRORS = {
  bytes_unicode_escape: (e) => `\\${e} not allowed in bytes literals`,
  invalid_unicode_escape: (e) => `Invalid Unicode escape: \\${e}`,
  invalid_unicode_surrogate: (e) => `Invalid Unicode surrogate: \\${e}`,
  invalid_hex_escape: (e) => `Invalid hex escape: \\${e}`,
  invalid_octal_escape: () => "Octal escape must be 3 digits",
  octal_escape_out_of_range: (e) => `Octal escape out of range: \\${e}`,
  invalid_escape_sequence: (e) => `Invalid escape sequence: \\${e}`
};
var STRING_ESCAPES = {
  "\\": "\\",
  "?": "?",
  '"': '"',
  "'": "'",
  "`": "`",
  a: "\x07",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	",
  v: "\v"
};
var ASTNode = class _ASTNode {
  #meta;
  #input;
  constructor(input, pos, start, end, op, args) {
    this.#meta = { check: op.check, evaluate: op.evaluate };
    this.#input = input;
    this.op = op.name;
    this.args = args;
    this.pos = pos;
    this.start = start;
    this.end = end;
  }
  clone(op, args) {
    return new _ASTNode(this.#input, this.pos, this.start, this.end, op, args);
  }
  get meta() {
    return this.#meta;
  }
  get input() {
    return this.#input;
  }
  #computeIsAsync() {
    const ast = this.#meta.alternate ?? this;
    switch (ast.op) {
      case "value":
      case "id":
      case "accuValue":
      case "accuInc":
        return false;
      case "accuPush":
        return ast.args.maybeAsync;
      case "!_":
      case "-_":
        if (ast.candidates?.async !== false) return true;
        return ast.args.maybeAsync;
      case "!=":
      case "==":
      case "in":
      case "+":
      case "-":
      case "*":
      case "/":
      case "%":
      case "<":
      case "<=":
      case ">":
      case ">=":
        if (ast.candidates?.async !== false) return true;
        return ast.args.some((a) => a.maybeAsync);
      case "call":
      case "rcall":
        if (ast.candidates?.async !== false) return true;
        return (ast.receiverWithArgs || ast.args[1]).some((a) => a.maybeAsync);
      case "comprehension":
        return ast.args.iterable.maybeAsync || ast.args.step.maybeAsync;
      case ".":
      case ".?":
        return ast.args[0].maybeAsync;
      case "?:":
      case "list":
      case "[]":
      case "[?]":
        return ast.args.some((a) => a.maybeAsync);
      case "||":
      case "&&":
        return ast.args.some((a) => a.maybeAsync);
      case "map":
        return ast.args.some((a) => a[0].maybeAsync || a[1].maybeAsync);
      default:
        return true;
    }
  }
  /**
   * Check whether we can optimize away async calling
   * If no ast members includes a function, we can optimize the call
   * for which we want to return true here.
   * @returns {boolean}
   */
  get maybeAsync() {
    return this.#meta.async ??= this.#computeIsAsync();
  }
  check(chk, ast, ctx) {
    const meta = this.#meta;
    if (meta.alternate) return chk.check(meta.alternate, ctx);
    else if (meta.macro) return meta.macro.typeCheck(chk, meta.macro, ctx);
    return meta.check(chk, ast, ctx);
  }
  evaluate(ev, ast, ctx) {
    const meta = this.#meta;
    if (meta.alternate) this.evaluate = this.#evaluateAlternate;
    else if (meta.macro) this.evaluate = this.#evaluateMacro;
    else this.evaluate = meta.evaluate;
    return this.evaluate(ev, ast, ctx);
  }
  #evaluateAlternate(ev, ast, ctx) {
    return (ast = this.#meta.alternate).evaluate(ev, ast, ctx);
  }
  #evaluateMacro(ev, ast, ctx) {
    return (ast = this.#meta.macro).evaluate(ev, ast, ctx);
  }
  setMeta(key, value) {
    return this.#meta[key] = value, this;
  }
  get range() {
    return { start: this.start, end: this.end };
  }
  toOldStructure() {
    const args = Array.isArray(this.args) ? this.args : [this.args];
    return [this.op, ...args.map((a) => a instanceof _ASTNode ? a.toOldStructure() : a)];
  }
};
var Lexer = class {
  input;
  pos;
  length;
  tokenPos;
  tokenType;
  tokenValue;
  reset(input) {
    this.pos = 0;
    this.input = input;
    this.length = input.length;
    return input;
  }
  token(pos, type, value) {
    this.tokenPos = pos;
    this.tokenType = type;
    this.tokenValue = value;
    return this;
  }
  // Read next token
  nextToken() {
    while (true) {
      const { pos, input, length } = this;
      if (pos >= length) return this.token(pos, TOKEN.EOF);
      const ch = input[pos];
      switch (ch) {
        // Whitespaces
        case " ":
        case "	":
        case "\n":
        case "\r":
          this.pos++;
          continue;
        // Operators
        case "=":
          if (input[pos + 1] !== "=") break;
          return this.token((this.pos += 2) - 2, TOKEN.EQ);
        case "&":
          if (input[pos + 1] !== "&") break;
          return this.token((this.pos += 2) - 2, TOKEN.AND);
        case "|":
          if (input[pos + 1] !== "|") break;
          return this.token((this.pos += 2) - 2, TOKEN.OR);
        case "+":
          return this.token(this.pos++, TOKEN.PLUS);
        case "-":
          return this.token(this.pos++, TOKEN.MINUS);
        case "*":
          return this.token(this.pos++, TOKEN.MULTIPLY);
        case "/":
          if (input[pos + 1] === "/") {
            while (this.pos < length && this.input[this.pos] !== "\n") this.pos++;
            continue;
          }
          return this.token(this.pos++, TOKEN.DIVIDE);
        case "%":
          return this.token(this.pos++, TOKEN.MODULO);
        case "<":
          if (input[pos + 1] === "=") return this.token((this.pos += 2) - 2, TOKEN.LE);
          return this.token(this.pos++, TOKEN.LT);
        case ">":
          if (input[pos + 1] === "=") return this.token((this.pos += 2) - 2, TOKEN.GE);
          return this.token(this.pos++, TOKEN.GT);
        case "!":
          if (input[pos + 1] === "=") return this.token((this.pos += 2) - 2, TOKEN.NE);
          return this.token(this.pos++, TOKEN.NOT);
        case "(":
          return this.token(this.pos++, TOKEN.LPAREN);
        case ")":
          return this.token(this.pos++, TOKEN.RPAREN);
        case "[":
          return this.token(this.pos++, TOKEN.LBRACKET);
        case "]":
          return this.token(this.pos++, TOKEN.RBRACKET);
        case "{":
          return this.token(this.pos++, TOKEN.LBRACE);
        case "}":
          return this.token(this.pos++, TOKEN.RBRACE);
        case ".":
          return this.token(this.pos++, TOKEN.DOT);
        case ",":
          return this.token(this.pos++, TOKEN.COMMA);
        case ":":
          return this.token(this.pos++, TOKEN.COLON);
        case "?":
          return this.token(this.pos++, TOKEN.QUESTION);
        case `"`:
        case `'`:
          return this.readString(ch);
        // Check for string prefixes (b, B, r, R followed by quote)
        case "b":
        case "B":
        case "r":
        case "R": {
          const next = input[pos + 1];
          if (next === '"' || next === "'") return ++this.pos && this.readString(next, ch);
          return this.readIdentifier();
        }
        default: {
          const code = ch.charCodeAt(0);
          if (code <= 57 && code >= 48) return this.readNumber();
          if (this._isIdentifierCharCode(code)) return this.readIdentifier();
        }
      }
      throw parseError("unexpected_character", `Unexpected character: ${ch}`, {
        pos,
        start: pos,
        end: pos + 1,
        input
      });
    }
  }
  // Characters: 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_
  _isIdentifierCharCode(c) {
    if (c < 48 || c > 122) return false;
    return c >= 97 || c >= 65 && c <= 90 || c <= 57 || c === 95;
  }
  _parseAsDouble(start, end) {
    const value = Number(this.input.substring(start, end));
    if (Number.isFinite(value)) return this.token(start, TOKEN.NUMBER, value);
    throw parseError("invalid_number", `Invalid number: ${value}`, {
      pos: start,
      start,
      end,
      input: this.input
    });
  }
  _parseAsBigInt(start, end, isHex, unsigned) {
    const string = this.input.substring(start, end);
    if (unsigned === "u" || unsigned === "U") {
      this.pos++;
      try {
        return this.token(start, TOKEN.NUMBER, new UnsignedInt(string));
      } catch (_err) {
      }
    } else {
      try {
        return this.token(start, TOKEN.NUMBER, BigInt(string));
      } catch (_err) {
      }
    }
    throw parseError(
      isHex ? "invalid_hex_integer" : "invalid_integer",
      isHex ? `Invalid hex integer: ${string}` : `Invalid integer: ${string}`,
      { pos: start, start, end: this.pos, input: this.input }
    );
  }
  _readDigits(input, length, pos, code) {
    while (pos < length && (code = input.charCodeAt(pos)) && !(code > 57 || code < 48)) pos++;
    return pos;
  }
  _readExponent(input, length, pos) {
    let ch = pos < length && input[pos];
    if (ch === "e" || ch === "E") {
      ch = ++pos < length && input[pos];
      if (ch === "-" || ch === "+") pos++;
      const start = pos;
      pos = this._readDigits(input, length, pos);
      if (start === pos)
        throw parseError("invalid_exponent", "Invalid exponent", {
          pos,
          start: pos,
          end: Math.min(pos + 1, input.length),
          input
        });
    }
    return pos;
  }
  readNumber() {
    const { input, length, pos: start } = this;
    let pos = start;
    if (input[pos] === "0" && (input[pos + 1] === "x" || input[pos + 1] === "X")) {
      pos += 2;
      while (pos < length && HEX_CODES[input[pos].charCodeAt(0)]) pos++;
      return this._parseAsBigInt(start, this.pos = pos, true, input[pos]);
    }
    pos = this._readDigits(input, length, pos);
    if (pos + 1 < length) {
      let isDouble = false;
      let afterpos = input[pos] === "." ? this._readDigits(input, length, pos + 1) : pos + 1;
      if (afterpos !== pos + 1) (isDouble = true) && (pos = afterpos);
      afterpos = this._readExponent(input, length, pos);
      if (afterpos !== pos) (isDouble = true) && (pos = afterpos);
      if (isDouble) return this._parseAsDouble(start, this.pos = pos);
    }
    return this._parseAsBigInt(start, this.pos = pos, false, input[pos]);
  }
  readString(del, prefix) {
    const { input: i, pos: s } = this;
    if (i[s + 1] === del && i[s + 2] === del) return this.readTripleQuotedString(del, prefix);
    return this.readSingleQuotedString(del, prefix);
  }
  _closeQuotedString(rawStart, rawValue, prefix, pos) {
    switch (prefix) {
      case "b":
      case "B": {
        const processed = this.processEscapes(rawStart, rawValue, true);
        const bytes = new Uint8Array(processed.length);
        for (let i = 0; i < processed.length; i++) bytes[i] = processed.charCodeAt(i) & 255;
        return this.token(pos - 1, TOKEN.BYTES, bytes);
      }
      case "r":
      case "R": {
        return this.token(pos - 1, TOKEN.STRING, rawValue);
      }
      default: {
        const value = this.processEscapes(rawStart, rawValue, false);
        return this.token(pos, TOKEN.STRING, value);
      }
    }
  }
  readSingleQuotedString(delimiter, prefix) {
    const { input, length, pos: start } = this;
    let ch;
    let pos = this.pos + 1;
    while (pos < length && (ch = input[pos])) {
      switch (ch) {
        case delimiter:
          const rawStart = start + 1;
          const rawValue = input.slice(rawStart, pos);
          this.pos = ++pos;
          return this._closeQuotedString(rawStart, rawValue, prefix, start);
        case "\n":
        case "\r":
          throw parseError("newline_in_string", "Newlines not allowed in single-quoted strings", {
            pos,
            start: pos,
            end: pos + 1,
            input
          });
        case "\\":
          pos++;
      }
      pos++;
    }
    throw parseError("unterminated_string", "Unterminated string", {
      pos: start,
      start,
      end: input.length,
      input
    });
  }
  readTripleQuotedString(delimiter, prefix) {
    const { input, length, pos: start } = this;
    let ch;
    let pos = this.pos + 3;
    while (pos < length && (ch = input[pos])) {
      switch (ch) {
        case delimiter:
          if (input[pos + 1] === delimiter && input[pos + 2] === delimiter) {
            const rawStart = start + 3;
            const rawValue = input.slice(rawStart, pos);
            this.pos = pos + 3;
            return this._closeQuotedString(rawStart, rawValue, prefix, start);
          }
          break;
        case "\\":
          pos++;
      }
      pos++;
    }
    throw parseError("unterminated_triple_quoted_string", "Unterminated triple-quoted string", {
      pos: start,
      start,
      end: input.length,
      input
    });
  }
  #escapeErr(code, offset, len, i, chars, extra) {
    const start = offset + i;
    return parseError(code, ESCAPE_ERRORS[code](extra), {
      input: this.input,
      pos: start,
      start,
      end: Math.min(start + chars, offset + len)
    });
  }
  processEscapes(offset, str, isBytes) {
    if (!str.includes("\\")) return str;
    const len = str.length;
    let result = "";
    let i = 0;
    while (i < len) {
      if (str[i] !== "\\" || i + 1 >= len) {
        result += str[i++];
        continue;
      }
      const next = str[i + 1];
      if (STRING_ESCAPES[next]) {
        result += STRING_ESCAPES[next];
        i += 2;
      } else if (next === "u" || next === "U") {
        if (isBytes) throw this.#escapeErr("bytes_unicode_escape", offset, len, i, 2, next);
        const hexLen = next === "u" ? 4 : 8;
        const hex = str.substring(i + 2, i + 2 + hexLen);
        const c = Number.parseInt(hex, 16);
        if (hex.length !== hexLen || !/^[0-9a-fA-F]+$/.test(hex) || c > 1114111)
          throw this.#escapeErr("invalid_unicode_escape", offset, len, i, 2 + hexLen, next + hex);
        if (c >= 55296 && c <= 57343)
          throw this.#escapeErr("invalid_unicode_surrogate", offset, len, i, 2 + hexLen, next + hex);
        result += String.fromCodePoint(c);
        i += 2 + hexLen;
      } else if (next === "x" || next === "X") {
        const h = str.substring(i + 2, i + 4);
        if (!/^[0-9a-fA-F]{2}$/.test(h))
          throw this.#escapeErr("invalid_hex_escape", offset, len, i, 4, next + h);
        result += String.fromCharCode(Number.parseInt(h, 16));
        i += 4;
      } else if (next >= "0" && next <= "7") {
        const o = str.substring(i + 1, i + 4);
        if (!/^[0-7]{3}$/.test(o)) throw this.#escapeErr("invalid_octal_escape", offset, len, i, 4);
        const value = Number.parseInt(o, 8);
        if (value > 255) throw this.#escapeErr("octal_escape_out_of_range", offset, len, i, 4, o);
        result += String.fromCharCode(value);
        i += 4;
      } else {
        throw this.#escapeErr("invalid_escape_sequence", offset, len, i, 2, next);
      }
    }
    return result;
  }
  readIdentifier() {
    const { pos, input, length } = this;
    let p = pos;
    while (p < length && this._isIdentifierCharCode(input[p].charCodeAt(0))) p++;
    const value = input.substring(pos, this.pos = p);
    switch (value) {
      case "true":
        return this.token(pos, TOKEN.BOOLEAN, true);
      case "false":
        return this.token(pos, TOKEN.BOOLEAN, false);
      case "null":
        return this.token(pos, TOKEN.NULL, null);
      case "in":
        return this.token(pos, TOKEN.IN);
      default:
        return this.token(pos, TOKEN.IDENTIFIER, value);
    }
  }
};
var globalLexer = new Lexer();
var Parser = class {
  lexer = globalLexer;
  input = null;
  maxDepthRemaining = null;
  astNodesRemaining = null;
  type = null;
  pos = null;
  constructor(limits, registry) {
    this.limits = limits;
    this.registry = registry;
  }
  #limitExceeded(limitKey, pos = this.pos) {
    throw parseError("limit_exceeded", `Exceeded ${limitKey} (${this.limits[limitKey]})`, {
      pos,
      start: pos,
      end: pos,
      input: this.input
    });
  }
  #node(start, end, op, args, pos = start) {
    const node = new ASTNode(this.input, pos, start, end, op, args);
    if (!this.astNodesRemaining--) this.#limitExceeded("maxAstNodes", pos);
    return node;
  }
  #infixNode(op, left, right) {
    return this.#node(left.start, right.end, op, [left, right]);
  }
  #ternaryNode(expression, consequent, alternate) {
    return this.#node(expression.start, alternate.end, OPERATORS.ternary, [
      expression,
      consequent,
      alternate
    ]);
  }
  #unaryNode(pos, op, arg) {
    return this.#node(pos, arg.end, op, arg);
  }
  #accessNode(op, left, right, end, pos = left.start) {
    return this.#node(left.start, end, op, [left, right], pos);
  }
  #advanceToken(returnValue = this.pos) {
    const l = this.lexer.nextToken();
    this.pos = l.tokenPos;
    this.type = l.tokenType;
    return returnValue;
  }
  // The value of the current token is accessed less regularly,
  // so we use a getter to reduce assignment overhead
  get value() {
    return this.lexer.tokenValue;
  }
  consume(expectedType) {
    if (this.type === expectedType) return this.#advanceToken();
    throw parseError(
      "expected_token",
      `Expected ${TOKEN_BY_NUMBER[expectedType]}, got ${TOKEN_BY_NUMBER[this.type]}`,
      { pos: this.pos, start: this.pos, end: this.lexer.pos, input: this.input }
    );
  }
  match(type) {
    return this.type === type;
  }
  // Parse entry point
  parse(input) {
    if (typeof input !== "string") {
      throw parseError("expression_must_be_string", "Expression must be a string");
    }
    this.input = this.lexer.reset(input);
    this.#advanceToken();
    this.maxDepthRemaining = this.limits.maxDepth;
    this.astNodesRemaining = this.limits.maxAstNodes;
    const result = this.parseExpression();
    if (this.match(TOKEN.EOF)) return result;
    throw parseError(
      "unexpected_character",
      `Unexpected character: '${this.input[this.lexer.pos - 1]}'`,
      {
        pos: this.pos,
        start: this.pos,
        end: this.lexer.pos,
        input: this.input
      }
    );
  }
  #expandMacro(start, end, op, args) {
    const methodName = args[0];
    const receiver = op === OPERATORS.rcall ? args[1] : null;
    const fnArgs = op === OPERATORS.rcall ? args[2] : args[1];
    const decl = this.registry.findMacro(methodName, !!receiver, fnArgs.length);
    const ast = this.#node(start, end, op, args);
    if (!decl) return ast;
    const macro = decl.handler({ ast, args: fnArgs, receiver, methodName, parser: this });
    if (macro.callAst) return ast.setMeta("alternate", macro.callAst);
    return ast.setMeta("macro", macro).setMeta("async", isAsync(macro.evaluate, macro.async));
  }
  // Expression ::= LogicalOr ('?' Expression ':' Expression)?
  parseExpression() {
    if (!this.maxDepthRemaining--) this.#limitExceeded("maxDepth");
    const expr = this.parseLogicalOr();
    if (!this.match(TOKEN.QUESTION)) return ++this.maxDepthRemaining && expr;
    this.#advanceToken();
    const consequent = this.parseExpression();
    this.consume(TOKEN.COLON);
    const alternate = this.parseExpression();
    this.maxDepthRemaining++;
    return this.#ternaryNode(expr, consequent, alternate);
  }
  // LogicalOr ::= LogicalAnd ('||' LogicalAnd)*
  parseLogicalOr() {
    let expr = this.parseLogicalAnd();
    while (this.match(TOKEN.OR)) {
      this.#advanceToken();
      expr = this.#infixNode(OPERATORS["||"], expr, this.parseLogicalAnd());
    }
    return expr;
  }
  // LogicalAnd ::= Equality ('&&' Equality)*
  parseLogicalAnd() {
    let expr = this.parseEquality();
    while (this.match(TOKEN.AND)) {
      this.#advanceToken();
      expr = this.#infixNode(OPERATORS["&&"], expr, this.parseEquality());
    }
    return expr;
  }
  // Equality ::= Relational (('==' | '!=') Relational)*
  parseEquality() {
    let expr = this.parseRelational();
    while (this.match(TOKEN.EQ) || this.match(TOKEN.NE)) {
      const op = OP_FOR_TOKEN[this.type];
      this.#advanceToken();
      expr = this.#infixNode(op, expr, this.parseRelational());
    }
    return expr;
  }
  // Relational ::= Additive (('<' | '<=' | '>' | '>=' | 'in') Additive)*
  parseRelational() {
    let expr = this.parseAdditive();
    while (this.match(TOKEN.LT) || this.match(TOKEN.LE) || this.match(TOKEN.GT) || this.match(TOKEN.GE) || this.match(TOKEN.IN)) {
      const op = OP_FOR_TOKEN[this.type];
      this.#advanceToken();
      expr = this.#infixNode(op, expr, this.parseAdditive());
    }
    return expr;
  }
  // Additive ::= Multiplicative (('+' | '-') Multiplicative)*
  parseAdditive() {
    let expr = this.parseMultiplicative();
    while (this.match(TOKEN.PLUS) || this.match(TOKEN.MINUS)) {
      const op = OP_FOR_TOKEN[this.type];
      this.#advanceToken();
      expr = this.#infixNode(op, expr, this.parseMultiplicative());
    }
    return expr;
  }
  // Multiplicative ::= Unary (('*' | '/' | '%') Unary)*
  parseMultiplicative() {
    let expr = this.parseUnary();
    while (this.match(TOKEN.MULTIPLY) || this.match(TOKEN.DIVIDE) || this.match(TOKEN.MODULO)) {
      const op = OP_FOR_TOKEN[this.type];
      this.#advanceToken();
      expr = this.#infixNode(op, expr, this.parseUnary());
    }
    return expr;
  }
  // Unary ::= ('!' | '-')* Postfix
  parseUnary() {
    if (this.type === TOKEN.NOT) {
      return this.#unaryNode(this.#advanceToken(), OPERATORS.unaryNot, this.parseUnary());
    }
    if (this.type === TOKEN.MINUS) {
      return this.#unaryNode(this.#advanceToken(), OPERATORS.unaryMinus, this.parseUnary());
    }
    return this.parsePostfix();
  }
  // Postfix ::= Primary (('.' IDENTIFIER ('(' ArgumentList ')')? | '[' Expression ']'))*
  parsePostfix() {
    let expr = this.parsePrimary();
    const depth = this.maxDepthRemaining;
    while (true) {
      if (this.match(TOKEN.DOT)) {
        const dot = this.#advanceToken();
        if (!this.maxDepthRemaining--) this.#limitExceeded("maxDepth", dot);
        const op = this.match(TOKEN.QUESTION) && this.registry.enableOptionalTypes && this.#advanceToken() ? OPERATORS.optionalFieldAccess : OPERATORS.fieldAccess;
        const propertyValue = this.value;
        const start = this.pos;
        const end = this.lexer.pos;
        this.consume(TOKEN.IDENTIFIER);
        if (op === OPERATORS.fieldAccess && this.match(TOKEN.LPAREN) && this.#advanceToken()) {
          const args = this.parseArgumentList();
          const closeEnd = this.lexer.pos;
          this.consume(TOKEN.RPAREN);
          expr = this.#expandMacro(expr.start, closeEnd, OPERATORS.rcall, [propertyValue, expr, args]);
        } else {
          expr = this.#accessNode(op, expr, propertyValue, end, start);
        }
        continue;
      }
      if (this.match(TOKEN.LBRACKET)) {
        const bracket = this.#advanceToken();
        if (!this.maxDepthRemaining--) this.#limitExceeded("maxDepth", bracket);
        const op = this.match(TOKEN.QUESTION) && this.registry.enableOptionalTypes && this.#advanceToken() ? OPERATORS.optionalBracketAccess : OPERATORS.bracketAccess;
        const index = this.parseExpression();
        const closeEnd = this.lexer.pos;
        this.consume(TOKEN.RBRACKET);
        expr = this.#accessNode(op, expr, index, closeEnd);
        continue;
      }
      break;
    }
    this.maxDepthRemaining = depth;
    return expr;
  }
  // Primary ::= NUMBER | STRING | BOOLEAN | NULL | IDENTIFIER | '(' Expression ')' | Array | Object
  parsePrimary() {
    switch (this.type) {
      case TOKEN.NUMBER:
      case TOKEN.STRING:
      case TOKEN.BYTES:
      case TOKEN.BOOLEAN:
      case TOKEN.NULL:
        return this.#consumeLiteral();
      case TOKEN.IDENTIFIER:
        return this.#parseIdentifierPrimary();
      case TOKEN.LPAREN:
        return this.#parseParenthesizedExpression();
      case TOKEN.LBRACKET:
        return this.parseList();
      case TOKEN.LBRACE:
        return this.parseMap();
    }
    throw parseError("unexpected_token", `Unexpected token: ${TOKEN_BY_NUMBER[this.type]}`, {
      pos: this.pos,
      start: this.pos,
      end: this.lexer.pos,
      input: this.input
    });
  }
  #consumeLiteral() {
    return this.#advanceToken(this.#node(this.pos, this.lexer.pos, OPERATORS.value, this.value));
  }
  #parseIdentifierPrimary() {
    const value = this.value;
    const end = this.lexer.pos;
    const start = this.consume(TOKEN.IDENTIFIER);
    if (RESERVED.has(value)) {
      throw parseError("reserved_identifier", `Reserved identifier: ${value}`, {
        pos: start,
        start,
        end,
        input: this.input
      });
    }
    if (!this.match(TOKEN.LPAREN)) return this.#node(start, end, OPERATORS.id, value);
    this.#advanceToken();
    const args = this.parseArgumentList();
    const closeEnd = this.lexer.pos;
    this.consume(TOKEN.RPAREN);
    return this.#expandMacro(start, closeEnd, OPERATORS.call, [value, args]);
  }
  #parseParenthesizedExpression() {
    this.consume(TOKEN.LPAREN);
    const expr = this.parseExpression();
    this.consume(TOKEN.RPAREN);
    return expr;
  }
  parseList() {
    const start = this.consume(TOKEN.LBRACKET);
    const elements = [];
    let remainingElements = this.limits.maxListElements;
    if (!this.match(TOKEN.RBRACKET)) {
      elements.push(this.parseExpression());
      if (!remainingElements--) this.#limitExceeded("maxListElements", elements.at(-1).pos);
      while (this.match(TOKEN.COMMA)) {
        this.#advanceToken();
        if (this.match(TOKEN.RBRACKET)) break;
        elements.push(this.parseExpression());
        if (!remainingElements--) this.#limitExceeded("maxListElements", elements.at(-1).pos);
      }
    }
    const closeEnd = this.lexer.pos;
    this.consume(TOKEN.RBRACKET);
    return this.#node(start, closeEnd, OPERATORS.list, elements);
  }
  parseMap() {
    const start = this.consume(TOKEN.LBRACE);
    const props = [];
    let remainingEntries = this.limits.maxMapEntries;
    if (!this.match(TOKEN.RBRACE)) {
      props.push(this.parseProperty());
      if (!remainingEntries--) this.#limitExceeded("maxMapEntries", props.at(-1)[0].pos);
      while (this.match(TOKEN.COMMA)) {
        this.#advanceToken();
        if (this.match(TOKEN.RBRACE)) break;
        props.push(this.parseProperty());
        if (!remainingEntries--) this.#limitExceeded("maxMapEntries", props.at(-1)[0].pos);
      }
    }
    const closeEnd = this.lexer.pos;
    this.consume(TOKEN.RBRACE);
    return this.#node(start, closeEnd, OPERATORS.map, props);
  }
  parseProperty() {
    return [this.parseExpression(), (this.consume(TOKEN.COLON), this.parseExpression())];
  }
  parseArgumentList() {
    const args = [];
    let remainingArgs = this.limits.maxCallArguments;
    if (!this.match(TOKEN.RPAREN)) {
      args.push(this.parseExpression());
      if (!remainingArgs--) this.#limitExceeded("maxCallArguments", args.at(-1).pos);
      while (this.match(TOKEN.COMMA)) {
        this.#advanceToken();
        if (this.match(TOKEN.RPAREN)) break;
        args.push(this.parseExpression());
        if (!remainingArgs--) this.#limitExceeded("maxCallArguments", args.at(-1).pos);
      }
    }
    return args;
  }
};

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/options.js
var DEFAULT_LIMITS = objFreeze({
  maxAstNodes: 1e5,
  maxDepth: 250,
  maxListElements: 1e3,
  maxMapEntries: 1e3,
  maxCallArguments: 32
});
var LIMIT_KEYS = new Set(objKeys(DEFAULT_LIMITS));
function createLimits(overrides, base2 = DEFAULT_LIMITS) {
  const keys = overrides ? objKeys(overrides) : void 0;
  if (!keys?.length) return base2;
  const merged = { ...base2 };
  for (const key of keys) {
    if (!LIMIT_KEYS.has(key)) throw new TypeError(`Unknown limits option: ${key}`);
    const value = overrides[key];
    if (typeof value !== "number") continue;
    merged[key] = value;
  }
  return objFreeze(merged);
}
var DEFAULT_OPTIONS = objFreeze({
  unlistedVariablesAreDyn: false,
  homogeneousAggregateLiterals: true,
  enableOptionalTypes: false,
  limits: DEFAULT_LIMITS
});
function bool(a, b, key) {
  const value = a?.[key] ?? b?.[key];
  if (typeof value !== "boolean") throw new TypeError(`Invalid option: ${key}`);
  return value;
}
function createOptions(opts, base2 = DEFAULT_OPTIONS) {
  if (!opts) return base2;
  return objFreeze({
    unlistedVariablesAreDyn: bool(opts, base2, "unlistedVariablesAreDyn"),
    homogeneousAggregateLiterals: bool(opts, base2, "homogeneousAggregateLiterals"),
    enableOptionalTypes: bool(opts, base2, "enableOptionalTypes"),
    limits: createLimits(opts.limits, base2.limits)
  });
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/node_modules/.pnpm/@marcbachmann+cel-js@8.0.1/node_modules/@marcbachmann/cel-js/lib/evaluator.js
var globalRegistry = createRegistry({ enableOptionalTypes: false });
registerFunctions(globalRegistry);
registerOverloads(globalRegistry);
registerMacros(globalRegistry);
var Environment = class _Environment {
  #registry;
  #evaluator;
  #typeChecker;
  #evalTypeChecker;
  #parser;
  constructor(opts, inherited) {
    this.opts = createOptions(opts, inherited?.opts);
    this.#registry = (inherited instanceof _Environment ? inherited.#registry : globalRegistry).clone(this.opts);
    const childOpts = { registry: this.#registry, opts: this.opts };
    this.#typeChecker = new TypeChecker(childOpts);
    this.#evalTypeChecker = new TypeChecker(childOpts, true);
    this.#evaluator = new Evaluator(childOpts);
    this.#parser = new Parser(this.opts.limits, this.#registry);
    Object.freeze(this);
  }
  clone(opts) {
    return new _Environment(opts, this);
  }
  registerFunction(signature, handler, opts) {
    this.#registry.registerFunctionOverload(signature, handler, opts);
    return this;
  }
  registerOperator(string, handler, opts) {
    this.#registry.registerOperatorOverload(string, handler, opts);
    return this;
  }
  registerType(typename, constructor) {
    this.#registry.registerType(typename, constructor);
    return this;
  }
  registerVariable(name, type, opts) {
    this.#registry.registerVariable(name, type, opts);
    return this;
  }
  registerConstant(name, type, value) {
    this.#registry.registerConstant(name, type, value);
    return this;
  }
  hasVariable(name) {
    return this.#registry.variables.has(name);
  }
  getDefinitions() {
    return this.#registry.getDefinitions();
  }
  check(expression) {
    try {
      return this.#checkAST(this.#parser.parse(expression));
    } catch (error) {
      return { valid: false, error };
    }
  }
  #checkAST(ast) {
    try {
      const typeDecl = this.#typeChecker.check(ast, new RootContext(this.#registry));
      return { valid: true, type: this.#formatTypeForCheck(typeDecl) };
    } catch (error) {
      return { valid: false, error };
    }
  }
  #formatTypeForCheck(typeDecl) {
    if (typeDecl.name === `list<dyn>`) return "list";
    if (typeDecl.name === `map<dyn, dyn>`) return "map";
    return typeDecl.name;
  }
  parse(expression) {
    const ast = this.#parser.parse(expression);
    const evaluateParsed = this.#evaluateAST.bind(this, ast);
    evaluateParsed.check = this.#checkAST.bind(this, ast);
    evaluateParsed.ast = ast;
    return evaluateParsed;
  }
  evaluate(expression, context) {
    return this.#evaluateAST(this.#parser.parse(expression), context);
  }
  #evaluateAST(ast, ctx) {
    if (ast.checkedType) {
      return ast.evaluate(this.#evaluator, ast, new RootContext(this.#registry, ctx));
    } else {
      this.#evalTypeChecker.check(ast, ctx = new RootContext(this.#registry, ctx));
      return ast.evaluate(this.#evaluator, ast, ctx);
    }
  }
};
var Evaluator = class extends Base {
  constructor(opts) {
    super(opts);
    this.createError = evaluationError;
  }
  #firstMapElement(coll) {
    if (coll instanceof Map) return coll.entries().next().value;
    for (const key in coll) return [key, coll[key]];
  }
  debugRuntimeType(value, checkedType) {
    return checkedType?.hasDynType === false ? checkedType : this.debugTypeDeep(value);
  }
  debugTypeDeep(value) {
    const runtimeType = this.debugType(value);
    switch (runtimeType.kind) {
      case "list": {
        const first = value instanceof Array ? value[0] : value.values().next().value;
        if (first === void 0) return runtimeType;
        return this.registry.getListType(this.debugTypeDeep(first));
      }
      case "map": {
        const first = this.#firstMapElement(value);
        if (!first) return runtimeType;
        return this.registry.getMapType(
          runtimeType.keyType.hasDynType ? this.debugTypeDeep(first[0]) : runtimeType.keyType,
          runtimeType.valueType.hasDynType ? this.debugTypeDeep(first[1]) : runtimeType.valueType
        );
      }
      default:
        return runtimeType;
    }
  }
  tryEval(ast, ctx) {
    try {
      const res = this.run(ast, ctx);
      if (res instanceof Promise) return res.catch((err) => err);
      return res;
    } catch (err) {
      return err;
    }
  }
  run(ast, ctx) {
    return ast.evaluate(this, ast, ctx);
  }
};
var globalEnvironment = new Environment({
  unlistedVariablesAreDyn: true
});

// ../claude-0/s/095379950585/scratchpad/frozen-v1/packages/fsm.process/src/definitions/data-keys.ts
function dataKey(kind, path = "") {
  if (kind === "clock") return "clock";
  if (kind === "file" || kind === "shared") return `${kind}:/${path.replace(/^\/+/, "")}`;
  return `${kind}:${path}`;
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/packages/fsm.process/src/definitions/path-patterns.ts
var WILDCARD = /[*?]/;
var normalized = (path) => path.replace(/^\.?\/+/, "");
function isPathPattern(path) {
  return WILDCARD.test(path);
}
var cache = /* @__PURE__ */ new Map();
function regexOf(pattern) {
  let re = cache.get(pattern);
  if (re) return re;
  const segments = normalized(pattern).split("/");
  let source = "";
  segments.forEach((segment, i) => {
    const last = i === segments.length - 1;
    if (segment === "**") {
      source += last ? ".*" : "(?:[^/]+/)*";
      return;
    }
    for (const ch of segment) {
      if (ch === "*") source += "[^/]*";
      else if (ch === "?") source += "[^/]";
      else source += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    if (!last) source += "/";
  });
  re = new RegExp(`^${source}$`);
  cache.set(pattern, re);
  return re;
}
function matchesPathPattern(pattern, path) {
  if (!isPathPattern(pattern)) return normalized(pattern) === normalized(path);
  return regexOf(pattern).test(normalized(path));
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/packages/fsm.process/src/definitions/event-tables.ts
var RULE_FIELDS = /* @__PURE__ */ new Set(["event", "when", "message", "reason", "set", "description"]);
var ROUNDS_FIELDS = /* @__PURE__ */ new Set(["max", "onExhausted", "event", "counter"]);
var DEFAULT_ROUNDS_EVENT = "revise";
var DEFAULT_REASK_EVENT = "reask";
var roundsCounterOf = (state, rounds) => rounds?.counter ?? `${state}_rounds`;
var FORM_VALUE = /\bforms\s*(?:\.\s*([A-Za-z_][\w-]*)|\[\s*(?:"([^"]+)"|'([^']+)')\s*\])\s*\.\s*value\b/g;
var FORM_READ = /\bforms\s*(?:\.\s*([A-Za-z_][\w-]*)|\[\s*(?:"([^"]+)"|'([^']+)')\s*\])/g;
var formsNamed = (text, pattern) => {
  const out = [];
  for (const m of text.matchAll(pattern)) {
    const id = m[1] ?? m[2] ?? m[3];
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
};
function reaskFormsOf(state) {
  if (!state.table?.length || !state.asks || state.agent !== void 0) return [];
  const asks = Object.keys(state.asks);
  const tested = new Set(state.table.flatMap((rule) => formsNamed(rule.when, FORM_VALUE)));
  return asks.filter((id) => tested.has(id));
}
function sendBackEventOf(state) {
  if (state.rounds?.event) return state.rounds.event;
  return reaskFormsOf(state).length ? DEFAULT_REASK_EVENT : DEFAULT_ROUNDS_EVENT;
}
function reaskReasonOf(table, form) {
  const testing = table.filter((rule) => formsNamed(rule.when, FORM_READ).includes(form));
  const told = testing.find((rule) => rule.message);
  if (told?.message) return told.message;
  const first = testing[0] ?? table[0];
  return `The answer did not satisfy: ${first?.when ?? "no rule"}`;
}
function tableEvents(table) {
  const out = [];
  for (const rule of table) if (!out.includes(rule.event)) out.push(rule.event);
  return out;
}
function normalizeEventTable(raw) {
  const table = [];
  const events = {};
  const problems = [];
  raw.forEach((entry, i) => {
    const where = `events[${i}]`;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      problems.push(`${where} must be an object { event, when, message?, reason?, set? }`);
      return;
    }
    const e = entry;
    const unknown = Object.keys(e).find((k) => !RULE_FIELDS.has(k));
    if (unknown) {
      problems.push(`${where} has an unknown field "${unknown}"`);
      return;
    }
    if (typeof e.event !== "string" || !e.event.trim()) {
      problems.push(`${where} has no event name`);
      return;
    }
    if (typeof e.when !== "string" || !e.when.trim()) {
      problems.push(`${where} ("${e.event}") has no "when" expression (write "true" for always)`);
      return;
    }
    for (const field of ["message", "reason", "description"]) {
      if (e[field] !== void 0 && typeof e[field] !== "string") {
        problems.push(`${where} ("${e.event}") has a "${field}" that is not a string`);
        return;
      }
    }
    if (e.set !== void 0) {
      const set = e.set;
      if (typeof set !== "object" || set === null || Array.isArray(set) || Object.entries(set).some(([k, v]) => !k || typeof v !== "string")) {
        problems.push(
          `${where} ("${e.event}") has a "set" that is not { <variable>: <expression> }`
        );
        return;
      }
    }
    const rule = { event: e.event, when: e.when };
    for (const field of ["message", "reason", "description"]) {
      if (typeof e[field] === "string") rule[field] = e[field];
    }
    if (e.set !== void 0) rule.set = { ...e.set };
    table.push(rule);
    if (!events[rule.event]) {
      events[rule.event] = {
        description: rule.description ?? `When ${rule.when}`,
        condition: rule.when
      };
    } else if (rule.description && events[rule.event].description.startsWith("When ")) {
      events[rule.event].description = rule.description;
    }
  });
  return { table, events, problems };
}
function normalizeRounds(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { problem: "'rounds' must be an object { max, onExhausted, event?, counter? }" };
  }
  const r = raw;
  const unknown = Object.keys(r).find((k) => !ROUNDS_FIELDS.has(k));
  if (unknown) return { problem: `'rounds' has an unknown field "${unknown}"` };
  if (typeof r.max !== "number" || !Number.isInteger(r.max) || r.max < 1) {
    return { problem: "'rounds.max' must be a whole number of at least 1" };
  }
  if (typeof r.onExhausted !== "string" || !r.onExhausted) {
    return { problem: "'rounds.onExhausted' must name an event" };
  }
  for (const field of ["event", "counter"]) {
    if (r[field] !== void 0 && (typeof r[field] !== "string" || !r[field])) {
      return { problem: `'rounds.${field}' must be a non-empty string` };
    }
  }
  return { rounds: { ...r } };
}
var SPAWN_FIELDS = /* @__PURE__ */ new Set(["forEach", "key", "process", "parameters", "skipIf", "into"]);
var WRITE_FIELDS = /* @__PURE__ */ new Set(["path", "content", "when", "shared"]);
var isStringMap = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && Object.entries(v).every(([k, x]) => !!k && typeof x === "string");
function normalizeTableSpawn(raw) {
  const shape = "'spawn' must be { forEach, key, process, parameters?, skipIf?, into? }";
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { problem: shape };
  const r = raw;
  const unknown = Object.keys(r).find((k) => !SPAWN_FIELDS.has(k));
  if (unknown) return { problem: `'spawn' has an unknown field "${unknown}"` };
  for (const field of ["forEach", "key", "process"]) {
    if (typeof r[field] !== "string" || !r[field].trim()) {
      return { problem: `'spawn.${field}' must be a non-empty string` };
    }
  }
  for (const field of ["skipIf", "into"]) {
    if (r[field] !== void 0 && (typeof r[field] !== "string" || !r[field].trim())) {
      return { problem: `'spawn.${field}' must be a non-empty string` };
    }
  }
  if (r.parameters !== void 0 && !isStringMap(r.parameters)) {
    return { problem: "'spawn.parameters' must be { <parameter>: <expression> }" };
  }
  const value = {
    forEach: r.forEach,
    key: r.key,
    process: r.process
  };
  if (r.parameters !== void 0)
    value.parameters = { ...r.parameters };
  if (r.skipIf !== void 0) value.skipIf = r.skipIf;
  if (r.into !== void 0) value.into = r.into;
  return { value };
}
function normalizeTableWrites(raw) {
  if (!Array.isArray(raw)) {
    return { problem: "'write' must be a list of { path, content, when?, shared? }" };
  }
  const value = [];
  for (const [i, entry] of raw.entries()) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      return { problem: `write[${i}] must be an object { path, content, when?, shared? }` };
    }
    const e = entry;
    const unknown = Object.keys(e).find((k) => !WRITE_FIELDS.has(k));
    if (unknown) return { problem: `write[${i}] has an unknown field "${unknown}"` };
    for (const field of ["path", "content"]) {
      if (typeof e[field] !== "string" || !e[field].trim()) {
        return { problem: `write[${i}].${field} must be a non-empty string (an expression)` };
      }
    }
    if (e.when !== void 0 && (typeof e.when !== "string" || !e.when.trim())) {
      return { problem: `write[${i}].when must be a non-empty string (an expression)` };
    }
    if (e.shared !== void 0 && typeof e.shared !== "boolean") {
      return { problem: `write[${i}].shared must be true or false` };
    }
    const w = { path: e.path, content: e.content };
    if (e.when !== void 0) w.when = e.when;
    if (e.shared === true) w.shared = true;
    value.push(w);
  }
  return { value };
}
function normalizeText(text) {
  return text.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, " ").trim();
}
function textLines(text) {
  return text.split(/\r?\n/);
}
function hasMarkdownHeading(text, heading) {
  const wanted = normalizeText(heading.replace(/^\s*#+\s*/, ""));
  for (const line of textLines(text)) {
    const m = /^ {0,3}#{1,6}[ \t]+(.*?)[ \t]*#*[ \t]*$/.exec(line);
    if (m && normalizeText(m[1]) === wanted) return true;
  }
  return false;
}
var TABLE_FUNCTIONS = {
  normalize: {
    signature: "normalize(string): string",
    description: "lower case, runs of whitespace and punctuation collapsed to one space, trimmed"
  },
  containsLoose: {
    signature: "containsLoose(string, string): bool",
    description: "whether normalize(a) contains normalize(b)"
  },
  parse: { signature: "parse(string): dyn", description: "the value of a JSON text" },
  lines: { signature: "lines(string): list<string>", description: "the lines of a text" },
  hasHeading: {
    signature: "hasHeading(string, string): bool",
    description: "whether a Markdown text has a heading of that text (any level, loosely)"
  },
  trim: {
    signature: "trim(string): string",
    description: "the text without leading and trailing whitespace"
  },
  join: {
    signature: "join(list<dyn>, string): string",
    description: "the items as text (numbers and booleans written out), the separator between"
  },
  slug: {
    signature: "slug(string): string",
    description: "normalize(s) with its spaces as hyphens: a name usable in a key or a path"
  },
  sortBy: {
    signature: "list<dyn>.sortBy(string): list<dyn>",
    description: 'the list sorted by the field its argument names (a dotted path; "" sorts the items themselves), stable, absent values last'
  }
};
function celText(value) {
  if (value === void 0 || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "bigint" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(fromCel(value));
}
function fieldOf(item, field) {
  if (!field) return item;
  let value = item;
  for (const part of field.split(".")) {
    if (value instanceof Map) value = value.get(part);
    else if (typeof value === "object" && value !== null) {
      value = value[part];
    } else return void 0;
  }
  return value;
}
function compareValues(a, b) {
  const absent = (v) => v === void 0 || v === null;
  if (absent(a) || absent(b)) return absent(a) ? absent(b) ? 0 : 1 : -1;
  const numeric = (v) => typeof v === "bigint" || typeof v === "number";
  if (numeric(a) && numeric(b)) {
    const x2 = Number(a);
    const y2 = Number(b);
    return x2 < y2 ? -1 : x2 > y2 ? 1 : 0;
  }
  const x = celText(a);
  const y = celText(b);
  return x < y ? -1 : x > y ? 1 : 0;
}
function sortListBy(list, field) {
  return list.map((item, i) => ({ item, i, key: fieldOf(item, field) })).sort((a, b) => compareValues(a.key, b.key) || a.i - b.i).map((e) => e.item);
}
var HANDLERS = {
  normalize: (s) => normalizeText(s),
  containsLoose: (a, b) => normalizeText(a).includes(normalizeText(b)),
  parse: (s) => JSON.parse(s),
  lines: (s) => textLines(s),
  hasHeading: (t, h) => hasMarkdownHeading(t, h),
  trim: (s) => s.trim(),
  join: (list, separator) => list.map(celText).join(separator),
  slug: (s) => normalizeText(s).replace(/ /g, "-"),
  sortBy: (list, field) => sortListBy(list, field)
};
var base;
function baseEnvironment() {
  if (base) return base;
  const env = new Environment({
    unlistedVariablesAreDyn: false,
    homogeneousAggregateLiterals: false,
    limits: { maxAstNodes: 4e3 }
  });
  for (const [name, f] of Object.entries(TABLE_FUNCTIONS)) {
    env.registerFunction(f.signature, HANDLERS[name], { description: f.description });
  }
  base = env;
  return env;
}
function celTypeOf(schema) {
  if (!schema || typeof schema !== "object") return "dyn";
  let type = schema.type;
  if (!type && Array.isArray(schema.enum) && schema.enum.length) {
    if (schema.enum.every((v) => typeof v === "string")) type = "string";
    else if (schema.enum.every((v) => typeof v === "boolean")) type = "boolean";
  }
  switch (type) {
    case "string":
      return "string";
    case "integer":
      return "int";
    case "number":
      return "double";
    case "boolean":
      return "bool";
    case "null":
      return "null";
    case "array": {
      const item = celTypeOf(schema.items);
      return typeof item === "string" ? `list<${item}>` : "list<map<string, dyn>>";
    }
    case "object": {
      const props = schema.properties;
      if (!props || !Object.keys(props).length) return "map<string, dyn>";
      const out = {};
      for (const [k, v] of Object.entries(props)) out[k] = celTypeOf(v);
      return out;
    }
    default:
      return "dyn";
  }
}
var typeName = (t) => typeof t === "string" ? t : "map<string, dyn>";
function assignable(actual, expected) {
  if (actual === "dyn" || expected === "dyn" || actual === expected) return true;
  if (expected === "double" && actual === "int") return true;
  if (actual === "null") return true;
  const head = (t) => t.startsWith("$") ? "map" : t.replace(/<.*$/, "");
  if (head(expected) === "list" && head(actual) === "list") return true;
  if (head(expected) === "map" && head(actual) === "map") return true;
  return false;
}
function toCel(value, schema) {
  if (value === void 0 || value === null) return value;
  if (typeof value === "number") {
    return schema?.type === "integer" && Number.isSafeInteger(value) ? BigInt(value) : value;
  }
  if (Array.isArray(value)) {
    return value.filter((v) => v !== void 0).map((v) => toCel(v, schema?.items));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === void 0) continue;
      out[k] = toCel(v, schema?.properties?.[k]);
    }
    return out;
  }
  return value;
}
function fromCel(value) {
  if (typeof value === "bigint") return Number(value);
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(fromCel);
  if (value instanceof Map) {
    const out2 = {};
    for (const [k, v] of value) out2[String(k)] = fromCel(v);
    return out2;
  }
  if (value instanceof Uint8Array) return Array.from(value);
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = fromCel(v);
  return out;
}
var errorText = (error) => {
  const text = error?.message ?? String(error);
  return text.trim();
};
var TABLE_ROOTS = [
  "vars",
  "params",
  "outputs",
  "files",
  "forms",
  "children",
  "state",
  "constants",
  "shared"
];
function emptyReads() {
  return {
    roots: /* @__PURE__ */ new Set(),
    vars: /* @__PURE__ */ new Set(),
    params: /* @__PURE__ */ new Set(),
    files: /* @__PURE__ */ new Set(),
    shared: /* @__PURE__ */ new Set()
  };
}
var isNode = (x) => typeof x === "object" && x !== null && typeof x.op === "string";
function collectReads(node, reads) {
  const rootOf = (n) => isNode(n) && n.op === "id" && TABLE_ROOTS.includes(n.args) ? n.args : void 0;
  const named = (root, name) => {
    reads.roots.add(root);
    const set = root === "vars" ? reads.vars : root === "params" ? reads.params : void 0;
    if (set) set.add(name ?? "*");
    if (root === "files" && name !== void 0) reads.files.add(name);
    if (root === "shared") reads.shared.add(name ?? "*");
  };
  const walk = (n) => {
    if (Array.isArray(n)) {
      for (const x of n) walk(x);
      return;
    }
    if (!isNode(n)) return;
    if (n.op === "id") {
      const root = rootOf(n);
      if (root) named(root, void 0);
      return;
    }
    if (n.op === "." || n.op === ".?") {
      const [target, field] = n.args;
      const root = rootOf(target);
      if (root) {
        named(root, root === "files" || root === "shared" ? void 0 : field);
        return;
      }
      walk(target);
      return;
    }
    if (n.op === "[]" || n.op === "[?]") {
      const [target, index] = n.args;
      const root = rootOf(target);
      if (root && isNode(index) && index.op === "value" && typeof index.args === "string") {
        named(root, index.args);
        return;
      }
      walk(target);
      walk(index);
      return;
    }
    if (n.op === "value") return;
    walk(n.args);
  };
  walk(node);
}
function computedSharedRead(node) {
  const isShared = (n) => isNode(n) && n.op === "id" && n.args === "shared";
  const literal = (n) => isNode(n) && n.op === "value" && typeof n.args === "string";
  const walk = (n) => {
    if (Array.isArray(n)) return n.some(walk);
    if (!isNode(n)) return false;
    if (n.op === "[]" || n.op === "[?]") {
      const [target, index] = n.args;
      if (isShared(target) && !literal(index)) return true;
    }
    if (n.op === "in") {
      const [left, right] = n.args;
      if (isShared(right) && !literal(left)) return true;
    }
    if (n.op === "value" || n.op === "id") return false;
    return walk(n.args);
  };
  return walk(node);
}
function hasInterpolation(text) {
  return /(^|[^$])\$\{/.test(text);
}
function parseTemplate(text) {
  const parts = [];
  let literal = "";
  let i = 0;
  while (i < text.length) {
    if (text.startsWith("$${", i)) {
      literal += "${";
      i += 3;
      continue;
    }
    if (!text.startsWith("${", i)) {
      literal += text[i++];
      continue;
    }
    let j = i + 2;
    let depth = 0;
    let quote;
    for (; j < text.length; j++) {
      const c = text[j];
      if (quote) {
        if (c === "\\") j++;
        else if (text.startsWith(quote, j)) {
          j += quote.length - 1;
          quote = void 0;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        quote = text.startsWith(c.repeat(3), j) ? c.repeat(3) : c;
        j += quote.length - 1;
      } else if (c === "{") depth++;
      else if (c === "}") {
        if (depth === 0) break;
        depth--;
      }
    }
    if (j >= text.length) return `the interpolation at ${i} has no closing }`;
    const expression = text.slice(i + 2, j).trim();
    if (!expression) return `the interpolation at ${i} is empty`;
    if (literal) parts.push(literal);
    literal = "";
    parts.push({ expression });
    i = j + 1;
  }
  if (literal) parts.push(literal);
  return parts;
}
function textual(type) {
  return !/^(list|map|bytes|\$)/.test(type);
}
function literalString(parsed) {
  const ast = parsed.ast;
  return ast.op === "value" && typeof ast.args === "string" ? ast.args : void 0;
}
function chartVariableSchemas(chart) {
  const out = {};
  const walk = (s) => {
    for (const side of [s.outputs, s.inputs]) {
      for (const v of side?.variables ?? []) {
        if (v?.schema && typeof v.schema === "object" && !(v.name in out)) out[v.name] = v.schema;
      }
    }
    for (const child of s.states ?? []) if (child && typeof child === "object") walk(child);
  };
  walk(chart);
  return out;
}
var stripSlash = (path) => path.replace(/^\/+/, "");
function compileTable(source) {
  const { state, agent } = source;
  const problems = [];
  const outputSpecs = (state.outputs?.variables ?? []).filter(
    (v) => typeof v?.name === "string"
  );
  const variables = { ...source.variables ?? {} };
  const paramSchemas = {
    ...source.parameters?.properties ?? {}
  };
  for (const [name, schema] of Object.entries(paramSchemas)) variables[name] ??= schema;
  const outputSchemas = {};
  for (const v of outputSpecs) {
    const schema = v.schema ?? variables[v.name];
    if (schema) {
      outputSchemas[v.name] = schema;
      variables[v.name] ??= schema;
    }
  }
  const files = [
    ...state.inputs?.files ?? [],
    ...state.outputs?.files ?? []
  ].map((f) => f?.path).filter((p) => typeof p === "string" && !isPathPattern(p)).map(stripSlash);
  const asks = state.asks ?? {};
  const formSchemas = {};
  for (const [id, ask] of Object.entries(asks)) formSchemas[id] = ask?.schema;
  const spawnTypes = {};
  const env = baseEnvironment().clone();
  const fields = (specs) => Object.keys(specs).length ? specs : void 0;
  const outputFields = {};
  for (const v of outputSpecs) outputFields[v.name] = celTypeOf(outputSchemas[v.name]);
  const paramFields = {};
  for (const [k, v] of Object.entries(paramSchemas)) paramFields[k] = celTypeOf(v);
  const formFields = {};
  for (const [id, schema] of Object.entries(formSchemas)) {
    formFields[id] = {
      status: "string",
      value: celTypeOf(schema ?? { type: "object" }),
      reason: "string"
    };
  }
  const register2 = (name, type, fallback) => {
    if (type && typeof type === "object") env.registerVariable({ name, schema: type });
    else env.registerVariable(name, type ?? fallback);
  };
  register2("vars", void 0, "map<string, dyn>");
  register2("params", fields(paramFields), "map<string, dyn>");
  register2("outputs", fields(outputFields) ?? { _: "dyn" }, "map<string, dyn>");
  register2("files", void 0, "map<string, string>");
  register2("forms", fields(formFields) ?? { _: "dyn" }, "map<string, dyn>");
  register2("children", void 0, "list<map<string, dyn>>");
  register2("state", { visit: "int", enteredAt: "int", key: "string", reason: "string" }, "");
  register2("constants", void 0, "map<string, dyn>");
  register2("shared", void 0, "map<string, string>");
  const reads = emptyReads();
  const entryReads = emptyReads();
  let unparsed = false;
  const compile = (where, src, expected, options = {}) => {
    let parsed;
    try {
      parsed = (options.env ?? env).parse(src);
    } catch (error) {
      problems.push({ where, message: errorText(error) });
      unparsed = true;
      return void 0;
    }
    const checked = parsed.check();
    if (!checked.valid) {
      problems.push({ where, message: errorText(checked.error) });
    } else if (expected && checked.type && !assignable(checked.type, expected)) {
      problems.push({ where, message: `is of type ${checked.type}, not ${expected}` });
    } else if (options.text && checked.type && !textual(checked.type)) {
      problems.push({
        where,
        message: `is of type ${checked.type}, which is not written as text (a string, a number, a bool)`
      });
    }
    collectReads(parsed.ast, options.into ?? reads);
    if (!options.into && computedSharedRead(parsed.ast)) {
      problems.push({
        where,
        message: "reads shared[...] by a computed path, which a rule cannot watch: read it in a write or a spawn (on entry), or name a literal path"
      });
    }
    return parsed;
  };
  const template = (where, text) => {
    const parts = parseTemplate(text);
    if (typeof parts === "string") {
      problems.push({ where, message: parts });
      return void 0;
    }
    const out = [];
    for (const part of parts) {
      if (typeof part === "string") out.push(part);
      else {
        const parsed = compile(where, part.expression, void 0, {
          into: entryReads,
          text: true
        });
        if (parsed) out.push(parsed);
      }
    }
    return out;
  };
  function compileEntry() {
    const out = { forms: [], writes: [], roots: entryReads.roots };
    for (const [id, ask] of Object.entries(asks)) {
      const spec = ask;
      const form = { id, fields: [], defaults: [] };
      if (typeof spec.message === "string" && hasInterpolation(spec.message)) {
        form.message = template(`asks.${id}.message`, spec.message);
      }
      const props = spec.schema?.properties ?? {};
      for (const [field, prop] of Object.entries(props)) {
        const description = prop?.description;
        if (typeof description === "string" && hasInterpolation(description)) {
          const t = template(`asks.${id}.schema.properties.${field}.description`, description);
          if (t) form.fields.push([field, t]);
        }
      }
      for (const [field, src] of Object.entries(spec.defaults ?? {})) {
        const where = `asks.${id}.defaults.${field}`;
        const prop = props[field];
        if (spec.schema?.properties && !prop) {
          problems.push({ where, message: `"${field}" is not a field of the form ${id}` });
          continue;
        }
        const expected = prop ? typeName(celTypeOf(prop)) : void 0;
        const parsed = compile(where, src, expected, { into: entryReads });
        if (parsed) form.defaults.push([field, parsed]);
      }
      if (form.message || form.fields.length || form.defaults.length) out.forms.push(form);
    }
    const spawn = state.spawn;
    if (spawn) {
      const itemEnv = env.clone();
      itemEnv.registerVariable("item", "dyn");
      itemEnv.registerVariable("index", "int");
      const opts = { env: itemEnv, into: entryReads };
      const forEach = compile("spawn.forEach", spawn.forEach, "list<dyn>", { into: entryReads });
      const key = compile("spawn.key", spawn.key, "string", opts);
      const skipIf = spawn.skipIf ? compile("spawn.skipIf", spawn.skipIf, "bool", opts) : void 0;
      const parameters = [];
      for (const [name, src] of Object.entries(spawn.parameters ?? {})) {
        const parsed = compile(`spawn.parameters.${name}`, src, void 0, opts);
        if (parsed) {
          parameters.push([name, parsed]);
          const checked = parsed.check();
          if (checked.valid && checked.type) spawnTypes[name] = checked.type;
        }
      }
      if (agent) {
        problems.push({
          where: "spawn",
          message: `"${state.key}" is an agent state: its agent does its work, not a declared spawn`
        });
      }
      if (!(state.spawns ?? []).some((s) => s.process === spawn.process)) {
        problems.push({
          where: "spawn.process",
          message: `"${spawn.process}" is not a process ${state.key} declares in its spawns (declared: ${(state.spawns ?? []).map((s) => s.process).join(", ") || "none"})`
        });
      }
      if (spawn.into !== void 0 && outputSpecs.some((v) => v.name === spawn.into) && agent) {
        problems.push({
          where: "spawn.into",
          message: `"${spawn.into}" is an output of the agent`
        });
      }
      if (forEach && key) {
        out.spawn = {
          forEach,
          key,
          process: spawn.process,
          parameters,
          ...skipIf ? { skipIf } : {},
          ...spawn.into ? { into: spawn.into } : {}
        };
      }
    }
    const outputFiles = (state.outputs?.files ?? []).map((f) => f?.path).filter((p) => typeof p === "string");
    const written = /* @__PURE__ */ new Set();
    (state.write ?? []).forEach((w, i) => {
      const path = compile(`write[${i}].path`, w.path, "string", { into: entryReads });
      const content = compile(`write[${i}].content`, w.content, "string", { into: entryReads });
      const when = w.when ? compile(`write[${i}].when`, w.when, "bool", { into: entryReads }) : void 0;
      const literal = path ? literalString(path) : void 0;
      if (!w.shared) {
        if (literal !== void 0) {
          if (!outputFiles.some((p) => matchesPathPattern(p, literal))) {
            problems.push({
              where: `write[${i}].path`,
              message: `"${literal}" is not a declared output file of ${state.key} (declared: ${outputFiles.join(", ") || "none"})`
            });
          }
          written.add(stripSlash(literal));
        } else if (!outputFiles.some(isPathPattern)) {
          problems.push({
            where: `write[${i}].path`,
            message: `a computed path needs a declared output pattern (outputs.files with a wildcard); ${state.key} declares ${outputFiles.join(", ") || "none"}`
          });
        }
      }
      if (path && content) {
        out.writes.push({ path, content, ...when ? { when } : {}, shared: !!w.shared });
      }
    });
    if (state.write) {
      if (agent) {
        problems.push({
          where: "write",
          message: `"${state.key}" is an agent state: its agent writes its outputs`
        });
      }
      for (const p of outputFiles) {
        if (isPathPattern(p) || written.has(stripSlash(p))) continue;
        problems.push({
          where: "write",
          message: `the declared output file "${p}" is not written: add a write with the path "${p}"`
        });
      }
    }
    return out;
  }
  const rules = [];
  (state.table ?? []).forEach((rule, i) => {
    const when = compile(`events[${i}].when`, rule.when, "bool");
    const set = [];
    for (const [name, src] of Object.entries(rule.set ?? {})) {
      const schema = variables[name];
      const expected = schema ? typeName(celTypeOf(schema)) : void 0;
      const parsed = compile(`events[${i}].set.${name}`, src, expected);
      if (parsed) set.push([name, parsed]);
    }
    const reason = rule.reason ? compile(`events[${i}].reason`, rule.reason, "string") : void 0;
    for (const path of reads.files) {
      if (!files.includes(stripSlash(path))) {
        problems.push({
          where: `events[${i}]`,
          message: `files[${JSON.stringify(path)}] is not a declared input or output file of ${state.key} (declared: ${files.join(", ") || "none"})`
        });
        reads.files.delete(path);
      }
    }
    if (when) {
      rules.push({
        event: rule.event,
        when,
        set,
        ...reason ? { reason } : {},
        ...rule.message ? { message: rule.message } : {}
      });
    }
  });
  const entry = compileEntry();
  for (const path of entryReads.files) {
    if (!files.includes(stripSlash(path))) {
      problems.push({
        where: "entry",
        message: `files[${JSON.stringify(path)}] is not a declared input or output file of ${state.key} (declared: ${files.join(", ") || "none"})`
      });
    }
  }
  if (unparsed) return { problems, spawnTypes };
  const rounds = state.rounds ? {
    max: state.rounds.max,
    onExhausted: state.rounds.onExhausted,
    event: sendBackEventOf(state),
    counter: roundsCounterOf(state.key, state.rounds)
  } : void 0;
  const reaskForms = agent ? [] : reaskFormsOf(state);
  const reask = reaskForms.length ? {
    event: sendBackEventOf(state),
    forms: reaskForms,
    reasons: Object.fromEntries(
      reaskForms.map((id) => [id, reaskReasonOf(state.table ?? [], id)])
    ),
    counter: roundsCounterOf(state.key, state.rounds)
  } : void 0;
  const watch = /* @__PURE__ */ new Set();
  const dynamicVars = reads.vars.has("*") || reads.params.has("*");
  const varKeys = new Set(outputSpecs.map((v) => v.name));
  for (const name of reads.vars) if (name !== "*") varKeys.add(name);
  if (reads.roots.has("params")) for (const name of Object.keys(paramSchemas)) varKeys.add(name);
  if (reads.roots.has("params") && !Object.keys(paramSchemas).length) reads.params.add("*");
  if (rounds) varKeys.add(rounds.counter);
  if (reask) varKeys.add(reask.counter);
  if (dynamicVars || reads.params.has("*")) watch.add(dataKey("var", "*"));
  else for (const name of varKeys) watch.add(dataKey("var", name));
  for (const id of Object.keys(asks)) watch.add(dataKey("form", id));
  if (reads.roots.has("files")) for (const path of files) watch.add(dataKey("file", path));
  if (reads.roots.has("children")) watch.add(dataKey("job", "*"));
  if (reads.roots.has("shared")) {
    if (reads.shared.has("*")) watch.add(dataKey("shared", "*"));
    else for (const path of reads.shared) watch.add(dataKey("shared", path));
  }
  return {
    table: {
      state: state.key,
      agent,
      rules,
      ...rounds ? { rounds } : {},
      ...reask ? { reask } : {},
      watch: [...watch],
      outputs: outputSpecs.map((v) => v.name),
      params: Object.keys(paramSchemas),
      files,
      asks: Object.keys(asks),
      roots: reads.roots,
      schemas: {
        vars: variables,
        outputs: outputSchemas,
        params: paramSchemas,
        forms: formSchemas
      },
      constants: source.constants ?? {},
      entry
    },
    problems,
    spawnTypes
  };
}
function tableContext(table, data) {
  const vars = {};
  for (const [name, value] of Object.entries(data.vars)) {
    if (value !== void 0) vars[name] = toCel(value, table.schemas.vars[name]);
  }
  const pick = (names, schemas) => {
    const out = {};
    for (const name of names) {
      const value = data.vars[name];
      if (value !== void 0) out[name] = toCel(value, schemas[name]);
    }
    return out;
  };
  const forms = {};
  for (const id of table.asks) {
    const form = data.forms[id] ?? { status: "none", value: {}, reason: "" };
    forms[id] = {
      status: form.status,
      value: toCel(form.value ?? {}, table.schemas.forms[id]),
      reason: form.reason ?? ""
    };
  }
  return {
    vars,
    params: pick(table.params, table.schemas.params),
    outputs: pick(table.outputs, table.schemas.outputs),
    files: { ...data.files },
    forms,
    children: data.children.map((c) => toCel(c)),
    state: {
      visit: BigInt(data.state.visit),
      enteredAt: BigInt(Math.trunc(data.state.enteredAt)),
      key: data.state.key,
      reason: data.state.reason ?? ""
    },
    constants: toCel(table.constants),
    shared: data.shared ?? {}
  };
}
function evaluateTable(table, data) {
  const ctx = tableContext(table, data);
  const errors = [];
  const counterName = table.rounds?.counter ?? table.reask?.counter;
  const counter = counterName ? Number(data.vars[counterName] ?? 0) || 0 : 0;
  for (const rule of table.rules) {
    let holds = false;
    try {
      const value = rule.when(ctx);
      if (typeof value === "boolean") holds = value;
      else errors.push(`${rule.event}: its condition gave ${String(fromCel(value))}, not a bool`);
    } catch (error) {
      errors.push(`${rule.event}: ${errorText(error)}`);
    }
    if (!holds) continue;
    const assign = {};
    let reason2;
    try {
      for (const [name, program] of rule.set) assign[name] = fromCel(program(ctx));
      if (rule.reason) reason2 = String(fromCel(rule.reason(ctx)));
    } catch (error) {
      errors.push(`${rule.event}: ${errorText(error)}`);
      continue;
    }
    if (counterName && counter !== 0 && !(counterName in assign)) assign[counterName] = 0;
    return {
      proposal: {
        event: rule.event,
        ...reason2 !== void 0 ? { facts: { reason: reason2 } } : {},
        ...Object.keys(assign).length ? { assign } : {}
      }
    };
  }
  if (!table.agent) return table.reask ? reaskOutcome(table, data, counter) : {};
  const claimed = ctx.outputs.event;
  const told = table.rules.find((r) => r.event === claimed && r.message) ?? table.rules.find((r) => r.message);
  const reason = [
    told?.message ?? `No event's condition held (${tableEvents(table.rules).join(", ")}).`,
    ...errors
  ].join("\n");
  if (!table.rounds) return { failure: reason };
  const sent = counter + 1;
  if (sent >= table.rounds.max) {
    return {
      proposal: {
        event: table.rounds.onExhausted,
        facts: { reason, rounds: table.rounds.max },
        assign: { [table.rounds.counter]: 0 }
      }
    };
  }
  return {
    proposal: {
      event: table.rounds.event,
      facts: { reason, round: sent + 1, rounds: table.rounds.max },
      assign: { [table.rounds.counter]: sent }
    }
  };
}
var REASKED = /* @__PURE__ */ new Set(["answered", "declined"]);
var PENDING = /* @__PURE__ */ new Set(["none", "open"]);
function reaskOutcome(table, data, counter) {
  const reask = table.reask;
  if (!reask) return {};
  const status = (id) => data.forms[id]?.status ?? "none";
  if (table.asks.some((id) => PENDING.has(status(id)))) return {};
  const form = reask.forms.find((id) => REASKED.has(status(id)));
  if (!form) return {};
  const reason = reask.reasons[form];
  const sent = counter + 1;
  if (table.rounds && sent >= table.rounds.max) {
    return {
      proposal: {
        event: table.rounds.onExhausted,
        facts: { reason, form, rounds: table.rounds.max },
        assign: { [reask.counter]: 0 }
      }
    };
  }
  return {
    proposal: {
      event: reask.event,
      facts: {
        reason,
        form,
        round: sent + 1,
        ...table.rounds ? { rounds: table.rounds.max } : {}
      },
      assign: { [reask.counter]: sent }
    }
  };
}

// ../claude-0/s/095379950585/scratchpad/frozen-v1/packages/fsm.process/src/definitions/chart.ts
var EVENT_FIELDS = /* @__PURE__ */ new Set(["description", "label", "source", "condition"]);
function normalizeEvent(event) {
  if (typeof event === "string") return { description: event };
  const out = { description: event.description };
  if (event.label !== void 0) out.label = event.label;
  if (event.source !== void 0) out.source = event.source;
  if (event.condition !== void 0) out.condition = event.condition;
  return out;
}
function eventProblem(event) {
  if (typeof event === "string") return event.trim() ? void 0 : "is an empty sentence";
  if (typeof event !== "object" || event === null || Array.isArray(event)) {
    return "must be a sentence or an object with a description";
  }
  const e = event;
  if (typeof e.description !== "string" || !e.description.trim()) {
    return "has no description";
  }
  for (const [key, value] of Object.entries(e)) {
    if (!EVENT_FIELDS.has(key)) return `has an unknown field "${key}"`;
    if (typeof value !== "string") return `has a "${key}" that is not a string`;
  }
  return void 0;
}
function normalizeSpawn(spawn) {
  if (typeof spawn === "string" && spawn) return { process: spawn };
  if (typeof spawn !== "object" || spawn === null || Array.isArray(spawn)) return void 0;
  const s = spawn;
  if (typeof s.process !== "string" || !s.process) return void 0;
  for (const key of Object.keys(s)) if (key !== "process" && key !== "parameters") return void 0;
  if (s.parameters === void 0) return { process: s.process };
  if (typeof s.parameters !== "object" || s.parameters === null || Array.isArray(s.parameters)) {
    return void 0;
  }
  return { process: s.process, parameters: s.parameters };
}
var DATA_SPEC_KEYS = { files: "path", variables: "name" };
function normalizeDataSpecs(side, raw) {
  const problems = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { specs: {}, problems: [`'${side}' must be an object with files and variables`] };
  }
  const specs = { ...raw };
  for (const [kind, key] of Object.entries(DATA_SPEC_KEYS)) {
    const list = raw[kind];
    if (list === void 0) continue;
    if (!Array.isArray(list)) {
      problems.push(`'${side}.${kind}' must be an array`);
      delete specs[kind];
      continue;
    }
    const kept = [];
    list.forEach((entry, i) => {
      const ok = typeof entry === "object" && entry !== null && !Array.isArray(entry) && typeof entry[key] === "string";
      if (ok) kept.push(entry);
      else {
        problems.push(
          `${side}.${kind}[${i}] must be an object with a string ${key}: ${JSON.stringify(entry)}`
        );
      }
    });
    specs[kind] = kept;
  }
  return { specs, problems };
}
function normalizeChart(raw) {
  const problems = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { problems: [{ path: [], message: "the chart must be an object" }] };
  }
  const walk = (state, path) => {
    const key = typeof state.key === "string" ? state.key : "";
    const here = [...path, key];
    const out = { ...state };
    if (Array.isArray(state.events)) {
      const normalized2 = normalizeEventTable(state.events);
      for (const message of normalized2.problems) problems.push({ path: here, message });
      out.table = normalized2.table;
      out.events = normalized2.events;
    } else if (state.events !== void 0) {
      const events = {};
      if (typeof state.events !== "object" || state.events === null || Array.isArray(state.events)) {
        problems.push({ path: here, message: "'events' must be an object" });
      } else {
        for (const [name, event] of Object.entries(state.events)) {
          const problem = eventProblem(event);
          if (problem) problems.push({ path: here, message: `event "${name}" ${problem}` });
          else events[name] = normalizeEvent(event);
        }
      }
      out.events = events;
    }
    if (state.spawns !== void 0) {
      const spawns = [];
      if (!Array.isArray(state.spawns)) {
        problems.push({ path: here, message: "'spawns' must be an array" });
      } else {
        state.spawns.forEach((entry, i) => {
          const spawn = normalizeSpawn(entry);
          if (spawn) spawns.push(spawn);
          else {
            problems.push({
              path: here,
              message: `spawn ${i} must be a process name or { process, parameters? }`
            });
          }
        });
      }
      out.spawns = spawns;
    }
    for (const side of ["inputs", "outputs", "cells"]) {
      if (state[side] === void 0) continue;
      if (side === "cells" && !Array.isArray(state.states)) {
        problems.push({
          path: here,
          message: "'cells' belong to a composite state or the root: what its substates share"
        });
        delete out.cells;
        continue;
      }
      const { specs, problems: found } = normalizeDataSpecs(side, state[side]);
      for (const message of found) problems.push({ path: here, message });
      out[side] = specs;
    }
    normalizeTableState(out, here, problems);
    if (Array.isArray(state.states)) {
      const states = [];
      state.states.forEach((child, i) => {
        if (typeof child === "object" && child !== null && !Array.isArray(child)) {
          states.push(walk(child, here));
        } else {
          problems.push({
            path: here,
            message: `states[${i}] must be a state object: ${JSON.stringify(child)}`
          });
        }
      });
      out.states = states;
    } else if (state.states !== void 0) {
      problems.push({ path: here, message: "'states' must be an array of state objects" });
      delete out.states;
    }
    if (state.transitions !== void 0) {
      if (!Array.isArray(state.transitions)) {
        problems.push({ path: here, message: "'transitions' must be an array" });
        delete out.transitions;
      } else {
        const transitions = [];
        state.transitions.forEach((t, i) => {
          if (Array.isArray(t) && t.length === 3 && t.every((p) => typeof p === "string")) {
            transitions.push(t);
          } else {
            problems.push({
              path: here,
              message: `transitions[${i}] must be [from, event, to], three strings: ${JSON.stringify(t)}`
            });
          }
        });
        out.transitions = transitions;
      }
    }
    addReaskTransitions(out);
    return out;
  };
  return { chart: walk(raw, []), problems };
}
function addReaskTransitions(parent) {
  for (const child of parent.states ?? []) {
    if (!reaskFormsOf(child).length) continue;
    const event = sendBackEventOf(child);
    const transitions = parent.transitions ?? [];
    if (transitions.some(([from, e]) => from === child.key && e === event)) continue;
    parent.transitions = [...transitions, [child.key, event, child.key]];
  }
}
function normalizeTableState(out, here, problems) {
  if (out.constants !== void 0) {
    if (here.length > 1) {
      problems.push({ path: here, message: "'constants' belong to the chart's root" });
      delete out.constants;
    } else if (typeof out.constants !== "object" || out.constants === null || Array.isArray(out.constants)) {
      problems.push({ path: here, message: "'constants' must be an object" });
      delete out.constants;
    }
  }
  if (out.rounds !== void 0) {
    const { rounds, problem } = normalizeRounds(out.rounds);
    if (!out.table) {
      problems.push({ path: here, message: "'rounds' needs an events table ('events' as a list)" });
      delete out.rounds;
    } else if (problem || !rounds) {
      problems.push({ path: here, message: problem ?? "'rounds' is malformed" });
      delete out.rounds;
    } else out.rounds = rounds;
  }
  for (const field of ["spawn", "write"]) {
    if (out[field] === void 0) continue;
    if (!out.table) {
      problems.push({
        path: here,
        message: `'${field}' needs an events table ('events' as a list)`
      });
      delete out[field];
      continue;
    }
    const normalized2 = field === "spawn" ? normalizeTableSpawn(out.spawn) : normalizeTableWrites(out.write);
    if (normalized2.problem) {
      problems.push({ path: here, message: normalized2.problem });
      delete out[field];
    } else out[field] = normalized2.value;
  }
  if (!out.table) return;
  out.events ??= {};
  const events = out.events;
  const reasks = reaskFormsOf(out).length > 0;
  if (reasks) {
    events[sendBackEventOf(out)] ??= {
      description: "An answer satisfied no event's condition: the form is asked again"
    };
  }
  if (out.rounds) {
    events[sendBackEventOf(out)] ??= {
      description: "Sent back to the agent: no event's condition held"
    };
    events[out.rounds.onExhausted] ??= {
      description: reasks ? `The form was asked ${out.rounds.max} times and no event's condition held` : `The agent's ${out.rounds.max} rounds were spent and no event's condition held`
    };
  }
  for (const timers of [out.after, out.at]) {
    if (typeof timers !== "object" || timers === null || Array.isArray(timers)) continue;
    for (const [when, event] of Object.entries(timers)) {
      if (typeof event === "string" && event) {
        events[event] ??= { description: `The timer ${when} fired` };
      }
    }
  }
  const outputs = out.outputs?.variables;
  const claim = outputs?.findIndex((v) => v.name === "event") ?? -1;
  if (outputs && claim >= 0) {
    const spec = outputs[claim];
    out.outputs = {
      ...out.outputs,
      variables: outputs.map(
        (v, i) => i === claim ? {
          ...spec,
          schema: {
            ...spec.schema ?? {},
            type: "string",
            enum: tableEvents(out.table ?? [])
          }
        } : v
      )
    };
  }
}
export {
  chartVariableSchemas,
  compileTable,
  evaluateTable,
  normalizeChart,
  tableContext
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vY2xhdWRlLTAvcy8wOTUzNzk5NTA1ODUvc2NyYXRjaHBhZC9mcm96ZW4tdjEvbm9kZV9tb2R1bGVzLy5wbnBtL0BtYXJjYmFjaG1hbm4rY2VsLWpzQDguMC4xL25vZGVfbW9kdWxlcy9AbWFyY2JhY2htYW5uL2NlbC1qcy9saWIvZXJyb3JzLmpzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL25vZGVfbW9kdWxlcy8ucG5wbS9AbWFyY2JhY2htYW5uK2NlbC1qc0A4LjAuMS9ub2RlX21vZHVsZXMvQG1hcmNiYWNobWFubi9jZWwtanMvbGliL29wdGlvbmFsLmpzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL25vZGVfbW9kdWxlcy8ucG5wbS9AbWFyY2JhY2htYW5uK2NlbC1qc0A4LjAuMS9ub2RlX21vZHVsZXMvQG1hcmNiYWNobWFubi9jZWwtanMvbGliL2dsb2JhbHMuanMiLCAiLi4vLi4vLi4vY2xhdWRlLTAvcy8wOTUzNzk5NTA1ODUvc2NyYXRjaHBhZC9mcm96ZW4tdjEvbm9kZV9tb2R1bGVzLy5wbnBtL0BtYXJjYmFjaG1hbm4rY2VsLWpzQDguMC4xL25vZGVfbW9kdWxlcy9AbWFyY2JhY2htYW5uL2NlbC1qcy9saWIvZnVuY3Rpb25zLmpzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL25vZGVfbW9kdWxlcy8ucG5wbS9AbWFyY2JhY2htYW5uK2NlbC1qc0A4LjAuMS9ub2RlX21vZHVsZXMvQG1hcmNiYWNobWFubi9jZWwtanMvbGliL3JlZ2lzdHJ5LmpzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL25vZGVfbW9kdWxlcy8ucG5wbS9AbWFyY2JhY2htYW5uK2NlbC1qc0A4LjAuMS9ub2RlX21vZHVsZXMvQG1hcmNiYWNobWFubi9jZWwtanMvbGliL29wZXJhdG9ycy5qcyIsICIuLi8uLi8uLi9jbGF1ZGUtMC9zLzA5NTM3OTk1MDU4NS9zY3JhdGNocGFkL2Zyb3plbi12MS9ub2RlX21vZHVsZXMvLnBucG0vQG1hcmNiYWNobWFubitjZWwtanNAOC4wLjEvbm9kZV9tb2R1bGVzL0BtYXJjYmFjaG1hbm4vY2VsLWpzL2xpYi9tYWNyb3MuanMiLCAiLi4vLi4vLi4vY2xhdWRlLTAvcy8wOTUzNzk5NTA1ODUvc2NyYXRjaHBhZC9mcm96ZW4tdjEvbm9kZV9tb2R1bGVzLy5wbnBtL0BtYXJjYmFjaG1hbm4rY2VsLWpzQDguMC4xL25vZGVfbW9kdWxlcy9AbWFyY2JhY2htYW5uL2NlbC1qcy9saWIvb3ZlcmxvYWRzLmpzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL25vZGVfbW9kdWxlcy8ucG5wbS9AbWFyY2JhY2htYW5uK2NlbC1qc0A4LjAuMS9ub2RlX21vZHVsZXMvQG1hcmNiYWNobWFubi9jZWwtanMvbGliL3R5cGUtY2hlY2tlci5qcyIsICIuLi8uLi8uLi9jbGF1ZGUtMC9zLzA5NTM3OTk1MDU4NS9zY3JhdGNocGFkL2Zyb3plbi12MS9ub2RlX21vZHVsZXMvLnBucG0vQG1hcmNiYWNobWFubitjZWwtanNAOC4wLjEvbm9kZV9tb2R1bGVzL0BtYXJjYmFjaG1hbm4vY2VsLWpzL2xpYi9wYXJzZXIuanMiLCAiLi4vLi4vLi4vY2xhdWRlLTAvcy8wOTUzNzk5NTA1ODUvc2NyYXRjaHBhZC9mcm96ZW4tdjEvbm9kZV9tb2R1bGVzLy5wbnBtL0BtYXJjYmFjaG1hbm4rY2VsLWpzQDguMC4xL25vZGVfbW9kdWxlcy9AbWFyY2JhY2htYW5uL2NlbC1qcy9saWIvb3B0aW9ucy5qcyIsICIuLi8uLi8uLi9jbGF1ZGUtMC9zLzA5NTM3OTk1MDU4NS9zY3JhdGNocGFkL2Zyb3plbi12MS9ub2RlX21vZHVsZXMvLnBucG0vQG1hcmNiYWNobWFubitjZWwtanNAOC4wLjEvbm9kZV9tb2R1bGVzL0BtYXJjYmFjaG1hbm4vY2VsLWpzL2xpYi9ldmFsdWF0b3IuanMiLCAiLi4vLi4vLi4vY2xhdWRlLTAvcy8wOTUzNzk5NTA1ODUvc2NyYXRjaHBhZC9mcm96ZW4tdjEvcGFja2FnZXMvZnNtLnByb2Nlc3Mvc3JjL2RlZmluaXRpb25zL2RhdGEta2V5cy50cyIsICIuLi8uLi8uLi9jbGF1ZGUtMC9zLzA5NTM3OTk1MDU4NS9zY3JhdGNocGFkL2Zyb3plbi12MS9wYWNrYWdlcy9mc20ucHJvY2Vzcy9zcmMvZGVmaW5pdGlvbnMvcGF0aC1wYXR0ZXJucy50cyIsICIuLi8uLi8uLi9jbGF1ZGUtMC9zLzA5NTM3OTk1MDU4NS9zY3JhdGNocGFkL2Zyb3plbi12MS9wYWNrYWdlcy9mc20ucHJvY2Vzcy9zcmMvZGVmaW5pdGlvbnMvZXZlbnQtdGFibGVzLnRzIiwgIi4uLy4uLy4uL2NsYXVkZS0wL3MvMDk1Mzc5OTUwNTg1L3NjcmF0Y2hwYWQvZnJvemVuLXYxL3BhY2thZ2VzL2ZzbS5wcm9jZXNzL3NyYy9kZWZpbml0aW9ucy9jaGFydC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiY2xhc3MgQ2VsRXJyb3IgZXh0ZW5kcyBFcnJvciB7XG4gICNub2RlXG4gICNjb2RlXG4gICNyYW5nZVxuICAjc3VtbWFyeVxuXG4gIGNvbnN0cnVjdG9yKHtuYW1lLCBjb2RlLCBtZXNzYWdlLCBub2RlLCBjYXVzZSwgcmFuZ2V9KSB7XG4gICAgc3VwZXIobWVzc2FnZSwgY2F1c2UgPyB7Y2F1c2V9IDogdW5kZWZpbmVkKVxuXG4gICAgdGhpcy5uYW1lID0gbmFtZVxuICAgIHRoaXMuI2NvZGUgPSBjb2RlXG5cbiAgICB0aGlzLiNzdW1tYXJ5ID0gbWVzc2FnZVxuICAgIHRoaXMuI25vZGUgPSBub2RlXG4gICAgdGhpcy4jcmFuZ2UgPSAocmFuZ2UgJiYgbm9ybWFsaXplUmFuZ2UocmFuZ2UpKSB8fCBub3JtYWxpemVSYW5nZShub2RlKVxuXG4gICAgaWYgKCFub2RlPy5pbnB1dCkgcmV0dXJuXG4gICAgdGhpcy5tZXNzYWdlID0gZm9ybWF0RXJyb3JXaXRoSGlnaGxpZ2h0KHRoaXMuI3N1bW1hcnksIG5vZGUsIHRoaXMuI3JhbmdlKVxuICB9XG5cbiAgZ2V0IG5vZGUoKSB7XG4gICAgcmV0dXJuIHRoaXMuI25vZGVcbiAgfVxuXG4gIGdldCBjb2RlKCkge1xuICAgIHJldHVybiB0aGlzLiNjb2RlXG4gIH1cblxuICBnZXQgcmFuZ2UoKSB7XG4gICAgcmV0dXJuIHRoaXMuI3JhbmdlXG4gIH1cblxuICBnZXQgc3VtbWFyeSgpIHtcbiAgICByZXR1cm4gdGhpcy4jc3VtbWFyeVxuICB9XG5cbiAgd2l0aEFzdChub2RlKSB7XG4gICAgaWYgKHRoaXMuI25vZGUgfHwgIW5vZGU/LmlucHV0KSByZXR1cm4gdGhpc1xuICAgIHRoaXMuI25vZGUgPSBub2RlXG4gICAgdGhpcy4jcmFuZ2UgPz89IG5vcm1hbGl6ZVJhbmdlKG5vZGUpXG4gICAgdGhpcy5tZXNzYWdlID0gZm9ybWF0RXJyb3JXaXRoSGlnaGxpZ2h0KHRoaXMuI3N1bW1hcnksIG5vZGUsIHRoaXMuI3JhbmdlKVxuICAgIHJldHVybiB0aGlzXG4gIH1cbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplQXJncyhuYW1lLCBkZWZhdWx0Q29kZSwgbWVzc2FnZSwgbm9kZSwgY2F1c2UpIHtcbiAgaWYgKHR5cGVvZiBtZXNzYWdlID09PSAnc3RyaW5nJykgcmV0dXJuIHtuYW1lLCBjb2RlOiBkZWZhdWx0Q29kZSwgbWVzc2FnZSwgbm9kZSwgY2F1c2V9XG5cbiAgY29uc3Qgb3B0cyA9IG1lc3NhZ2VcbiAgaWYgKHR5cGVvZiBvcHRzICE9PSAnb2JqZWN0JykgdGhyb3cgbmV3IEVycm9yKCdGaXJzdCBwYXJhbSB0byBlcnJvciBtdXN0IGJlIGEgc3RyaW5nIG9yIG9iamVjdCcpXG5cbiAgcmV0dXJuIHtcbiAgICBuYW1lLFxuICAgIGNvZGU6IG9wdHMuY29kZSB8fCBkZWZhdWx0Q29kZSxcbiAgICBtZXNzYWdlOiBvcHRzLm1lc3NhZ2UsXG4gICAgbm9kZTogb3B0cy5ub2RlLFxuICAgIGNhdXNlOiBvcHRzLmNhdXNlLFxuICAgIHJhbmdlOiBvcHRzLnJhbmdlXG4gIH1cbn1cblxuZXhwb3J0IGNsYXNzIFBhcnNlRXJyb3IgZXh0ZW5kcyBDZWxFcnJvciB7XG4gIGNvbnN0cnVjdG9yKG1lc3NhZ2UsIG5vZGUsIGNhdXNlKSB7XG4gICAgc3VwZXIobm9ybWFsaXplQXJncygnUGFyc2VFcnJvcicsICdwYXJzZV9lcnJvcicsIG1lc3NhZ2UsIG5vZGUsIGNhdXNlKSlcbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgRXZhbHVhdGlvbkVycm9yIGV4dGVuZHMgQ2VsRXJyb3Ige1xuICBjb25zdHJ1Y3RvcihtZXNzYWdlLCBub2RlLCBjYXVzZSkge1xuICAgIHN1cGVyKG5vcm1hbGl6ZUFyZ3MoJ0V2YWx1YXRpb25FcnJvcicsICdldmFsdWF0aW9uX2Vycm9yJywgbWVzc2FnZSwgbm9kZSwgY2F1c2UpKVxuICB9XG59XG5cbmV4cG9ydCBjbGFzcyBUeXBlRXJyb3IgZXh0ZW5kcyBDZWxFcnJvciB7XG4gIGNvbnN0cnVjdG9yKG1lc3NhZ2UsIG5vZGUsIGNhdXNlKSB7XG4gICAgc3VwZXIobm9ybWFsaXplQXJncygnVHlwZUVycm9yJywgJ3R5cGVfZXJyb3InLCBtZXNzYWdlLCBub2RlLCBjYXVzZSkpXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlRXJyb3IoY29kZSwgbWVzc2FnZSwgbm9kZSkge1xuICBpZiAodHlwZW9mIGNvZGUgPT09ICdvYmplY3QnKSByZXR1cm4gbmV3IFBhcnNlRXJyb3IoY29kZSlcbiAgcmV0dXJuIG5ldyBQYXJzZUVycm9yKHtjb2RlLCBtZXNzYWdlLCBub2RlfSlcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRpb25FcnJvcihjb2RlLCBtZXNzYWdlLCBub2RlKSB7XG4gIGlmICh0eXBlb2YgY29kZSA9PT0gJ29iamVjdCcpIHJldHVybiBuZXcgRXZhbHVhdGlvbkVycm9yKGNvZGUpXG4gIHJldHVybiBuZXcgRXZhbHVhdGlvbkVycm9yKHtjb2RlLCBtZXNzYWdlLCBub2RlfSlcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHR5cGVFcnJvcihjb2RlLCBtZXNzYWdlLCBub2RlKSB7XG4gIGlmICh0eXBlb2YgY29kZSA9PT0gJ29iamVjdCcpIHJldHVybiBuZXcgVHlwZUVycm9yKGNvZGUpXG4gIHJldHVybiBuZXcgVHlwZUVycm9yKHtjb2RlLCBtZXNzYWdlLCBub2RlfSlcbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplUmFuZ2Uobm9kZSkge1xuICBjb25zdCBzdGFydCA9IG5vZGU/LnBvcyA/PyBub2RlPy5zdGFydFxuICBpZiAodHlwZW9mIHN0YXJ0ICE9PSAnbnVtYmVyJykgcmV0dXJuXG4gIGNvbnN0IGVuZCA9IHR5cGVvZiBub2RlLmVuZCA9PT0gJ251bWJlcicgPyBub2RlLmVuZCA6IHN0YXJ0XG4gIHJldHVybiB7c3RhcnQsIGVuZH1cbn1cblxuZnVuY3Rpb24gZm9ybWF0RXJyb3JXaXRoSGlnaGxpZ2h0KG1lc3NhZ2UsIG5vZGUsIHJhbmdlKSB7XG4gIGNvbnN0IHBvcyA9IG5vZGUucG9zID8/IHJhbmdlPy5zdGFydFxuICBpZiAodHlwZW9mIHBvcyAhPT0gJ251bWJlcicpIHJldHVybiBtZXNzYWdlXG5cbiAgY29uc3QgaW5wdXQgPSBub2RlLmlucHV0XG5cbiAgbGV0IGxpbmVOdW0gPSAxXG4gIGxldCBjdXJyZW50UG9zID0gMFxuICBsZXQgY29sdW1uTnVtID0gMFxuICB3aGlsZSAoY3VycmVudFBvcyA8IHBvcykge1xuICAgIGlmIChpbnB1dFtjdXJyZW50UG9zXSA9PT0gJ1xcbicpIHtcbiAgICAgIGxpbmVOdW0rK1xuICAgICAgY29sdW1uTnVtID0gMFxuICAgIH0gZWxzZSB7XG4gICAgICBjb2x1bW5OdW0rK1xuICAgIH1cbiAgICBjdXJyZW50UG9zKytcbiAgfVxuXG4gIGxldCBjb250ZXh0U3RhcnQgPSBwb3NcbiAgbGV0IGNvbnRleHRFbmQgPSBwb3NcbiAgd2hpbGUgKGNvbnRleHRTdGFydCA+IDAgJiYgaW5wdXRbY29udGV4dFN0YXJ0IC0gMV0gIT09ICdcXG4nKSBjb250ZXh0U3RhcnQtLVxuICB3aGlsZSAoY29udGV4dEVuZCA8IGlucHV0Lmxlbmd0aCAmJiBpbnB1dFtjb250ZXh0RW5kXSAhPT0gJ1xcbicpIGNvbnRleHRFbmQrK1xuXG4gIGNvbnN0IGxpbmUgPSBpbnB1dC5zbGljZShjb250ZXh0U3RhcnQsIGNvbnRleHRFbmQpXG4gIGNvbnN0IGhpZ2hsaWdodCA9IGA+ICR7YCR7bGluZU51bX1gLnBhZFN0YXJ0KDQsICcgJyl9IHwgJHtsaW5lfVxcbiR7JyAnLnJlcGVhdCg5ICsgY29sdW1uTnVtKX1eYFxuXG4gIHJldHVybiBgJHttZXNzYWdlfVxcblxcbiR7aGlnaGxpZ2h0fWBcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGF0dGFjaEVycm9yQXN0KGVycm9yLCBub2RlKSB7XG4gIGlmIChlcnJvciBpbnN0YW5jZW9mIENlbEVycm9yKSByZXR1cm4gZXJyb3Iud2l0aEFzdChub2RlKVxuICByZXR1cm4gZXJyb3Jcbn1cbiIsICJpbXBvcnQge2V2YWx1YXRpb25FcnJvcn0gZnJvbSAnLi9lcnJvcnMuanMnXG5cbmV4cG9ydCBjbGFzcyBPcHRpb25hbCB7XG4gICN2YWx1ZVxuXG4gIGNvbnN0cnVjdG9yKHZhbHVlKSB7XG4gICAgdGhpcy4jdmFsdWUgPSB2YWx1ZVxuICB9XG5cbiAgc3RhdGljIG9mKHZhbHVlKSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHJldHVybiBPUFRJT05BTF9OT05FXG4gICAgcmV0dXJuIG5ldyBPcHRpb25hbCh2YWx1ZSlcbiAgfVxuXG4gIHN0YXRpYyBub25lKCkge1xuICAgIHJldHVybiBPUFRJT05BTF9OT05FXG4gIH1cblxuICBoYXNWYWx1ZSgpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsdWUgIT09IHVuZGVmaW5lZFxuICB9XG5cbiAgdmFsdWUoKSB7XG4gICAgaWYgKHRoaXMuI3ZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignb3B0aW9uYWxfdmFsdWVfbWlzc2luZycsICdPcHRpb25hbCB2YWx1ZSBpcyBub3QgcHJlc2VudCcpXG4gICAgfVxuICAgIHJldHVybiB0aGlzLiN2YWx1ZVxuICB9XG5cbiAgb3Iob3B0aW9uYWwpIHtcbiAgICBpZiAodGhpcy4jdmFsdWUgIT09IHVuZGVmaW5lZCkgcmV0dXJuIHRoaXNcbiAgICBpZiAob3B0aW9uYWwgaW5zdGFuY2VvZiBPcHRpb25hbCkgcmV0dXJuIG9wdGlvbmFsXG4gICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKFxuICAgICAgJ2ludmFsaWRfb3B0aW9uYWxfYXJndW1lbnQnLFxuICAgICAgJ09wdGlvbmFsLm9yIG11c3QgYmUgY2FsbGVkIHdpdGggYW4gT3B0aW9uYWwgYXJndW1lbnQnXG4gICAgKVxuICB9XG5cbiAgb3JWYWx1ZShkZWZhdWx0VmFsdWUpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHRoaXMuI3ZhbHVlXG4gIH1cblxuICBnZXQgW1N5bWJvbC50b1N0cmluZ1RhZ10oKSB7XG4gICAgcmV0dXJuICdvcHRpb25hbCdcbiAgfVxuXG4gIFtTeW1ib2wuZm9yKCdub2RlanMudXRpbC5pbnNwZWN0LmN1c3RvbScpXSgpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsdWUgPT09IHVuZGVmaW5lZFxuICAgICAgPyBgT3B0aW9uYWwgeyBub25lIH1gXG4gICAgICA6IGBPcHRpb25hbCB7IHZhbHVlOiAke0pTT04uc3RyaW5naWZ5KHRoaXMuI3ZhbHVlKX0gfWBcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgT1BUSU9OQUxfTk9ORSA9IE9iamVjdC5mcmVlemUobmV3IE9wdGlvbmFsKCkpXG5cbmNsYXNzIE9wdGlvbmFsTmFtZXNwYWNlIHt9XG5jb25zdCBvcHRpb25hbE5hbWVzcGFjZSA9IG5ldyBPcHRpb25hbE5hbWVzcGFjZSgpXG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVPcHRpb25hbFR5cGVzKHJlZ2lzdHJ5LCBlbmFibGUpIHtcbiAgY29uc3Qgb3B0aW9uYWxDb25zdGFudCA9IGVuYWJsZSA/IG9wdGlvbmFsTmFtZXNwYWNlIDogdW5kZWZpbmVkXG4gIHJlZ2lzdHJ5LmRlbGV0ZVZhcmlhYmxlKCdvcHRpb25hbCcpXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyQ29uc3RhbnQoJ29wdGlvbmFsJywgJ09wdGlvbmFsTmFtZXNwYWNlJywgb3B0aW9uYWxDb25zdGFudClcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyKHJlZ2lzdHJ5KSB7XG4gIGNvbnN0IHN5bmMgPSB7YXN5bmM6IGZhbHNlfVxuICBjb25zdCBmdW5jdGlvbk92ZXJsb2FkID0gKHNpZywgaGFuZGxlcikgPT4gcmVnaXN0cnkucmVnaXN0ZXJGdW5jdGlvbk92ZXJsb2FkKHNpZywgaGFuZGxlciwgc3luYylcblxuICBjb25zdCBvcHRpb25hbENvbnN0YW50ID0gcmVnaXN0cnkuZW5hYmxlT3B0aW9uYWxUeXBlcyA/IG9wdGlvbmFsTmFtZXNwYWNlIDogdW5kZWZpbmVkXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyVHlwZSgnT3B0aW9uYWxOYW1lc3BhY2UnLCBPcHRpb25hbE5hbWVzcGFjZSlcbiAgcmVnaXN0cnkucmVnaXN0ZXJDb25zdGFudCgnb3B0aW9uYWwnLCAnT3B0aW9uYWxOYW1lc3BhY2UnLCBvcHRpb25hbENvbnN0YW50KVxuICBmdW5jdGlvbk92ZXJsb2FkKCdvcHRpb25hbC5oYXNWYWx1ZSgpOiBib29sJywgKHYpID0+IHYuaGFzVmFsdWUoKSlcbiAgZnVuY3Rpb25PdmVybG9hZCgnb3B0aW9uYWw8QT4udmFsdWUoKTogQScsICh2KSA9PiB2LnZhbHVlKCkpXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyRnVuY3Rpb25PdmVybG9hZCgnT3B0aW9uYWxOYW1lc3BhY2Uubm9uZSgpOiBvcHRpb25hbDxUPicsICgpID0+IE9wdGlvbmFsLm5vbmUoKSlcbiAgZnVuY3Rpb25PdmVybG9hZCgnT3B0aW9uYWxOYW1lc3BhY2Uub2YoQSk6IG9wdGlvbmFsPEE+JywgKF8sIHZhbHVlKSA9PiBPcHRpb25hbC5vZih2YWx1ZSkpXG4gIGZ1bmN0aW9uIGVuc3VyZU9wdGlvbmFsKHZhbHVlLCBhc3QsIGRlc2NyaXB0aW9uKSB7XG4gICAgaWYgKHZhbHVlIGluc3RhbmNlb2YgT3B0aW9uYWwpIHJldHVybiB2YWx1ZVxuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignb3B0aW9uYWxfZXhwZWN0ZWQnLCBgJHtkZXNjcmlwdGlvbn0gbXVzdCBiZSBvcHRpb25hbGAsIGFzdClcbiAgfVxuXG4gIGZ1bmN0aW9uIGV2YWx1YXRlT3B0aW9uYWwoZXYsIG1hY3JvLCBjdHgpIHtcbiAgICBjb25zdCB2ID0gZXYucnVuKG1hY3JvLnJlY2VpdmVyLCBjdHgpXG4gICAgaWYgKHYgaW5zdGFuY2VvZiBQcm9taXNlKSByZXR1cm4gdi50aGVuKChfdikgPT4gaGFuZGxlT3B0aW9uYWxSZXNvbHZlZChfdiwgZXYsIG1hY3JvLCBjdHgpKVxuICAgIHJldHVybiBoYW5kbGVPcHRpb25hbFJlc29sdmVkKHYsIGV2LCBtYWNybywgY3R4KVxuICB9XG5cbiAgZnVuY3Rpb24gaGFuZGxlT3B0aW9uYWxSZXNvbHZlZCh2YWx1ZSwgZXYsIG1hY3JvLCBjdHgpIHtcbiAgICBjb25zdCBvcHRpb25hbCA9IGVuc3VyZU9wdGlvbmFsKHZhbHVlLCBtYWNyby5yZWNlaXZlciwgYCR7bWFjcm8uZnVuY3Rpb25EZXNjfSByZWNlaXZlcmApXG4gICAgaWYgKG9wdGlvbmFsLmhhc1ZhbHVlKCkpIHJldHVybiBtYWNyby5vbkhhc1ZhbHVlKG9wdGlvbmFsKVxuICAgIHJldHVybiBtYWNyby5vbkVtcHR5KGV2LCBtYWNybywgY3R4KVxuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlT3B0aW9uYWxUeXBlKGNoZWNrZXIsIG5vZGUsIGN0eCwgZGVzY3JpcHRpb24pIHtcbiAgICBjb25zdCB0eXBlID0gY2hlY2tlci5jaGVjayhub2RlLCBjdHgpXG4gICAgaWYgKHR5cGUua2luZCA9PT0gJ29wdGlvbmFsJykgcmV0dXJuIHR5cGVcbiAgICBpZiAodHlwZS5raW5kID09PSAnZHluJykgcmV0dXJuIGNoZWNrZXIuZ2V0VHlwZSgnb3B0aW9uYWwnKVxuICAgIHRocm93IGNoZWNrZXIuY3JlYXRlRXJyb3IoJ29wdGlvbmFsX2V4cGVjdGVkJywgYCR7ZGVzY3JpcHRpb259IG11c3QgYmUgb3B0aW9uYWwsIGdvdCAnJHt0eXBlfSdgLCBub2RlKVxuICB9XG5cbiAgZnVuY3Rpb24gY3JlYXRlT3B0aW9uYWxNYWNybyh7ZnVuY3Rpb25EZXNjLCBldmFsdWF0ZSwgdHlwZUNoZWNrLCBvbkhhc1ZhbHVlLCBvbkVtcHR5fSkge1xuICAgIHJldHVybiAoe2FzdCwgYXJncywgcmVjZWl2ZXJ9KSA9PiAoe1xuICAgICAgYXN0LFxuICAgICAgZnVuY3Rpb25EZXNjLFxuICAgICAgcmVjZWl2ZXIsXG4gICAgICBhcmc6IGFyZ3NbMF0sXG4gICAgICBldmFsdWF0ZSxcbiAgICAgIHR5cGVDaGVjayxcbiAgICAgIG9uSGFzVmFsdWUsXG4gICAgICBvbkVtcHR5XG4gICAgfSlcbiAgfVxuXG4gIGNvbnN0IGludmFsaWRPclZhbHVlUmVjZWl2ZXIgPSAnb3B0aW9uYWwub3JWYWx1ZSgpIHJlY2VpdmVyJ1xuICBjb25zdCBpbnZhbGlkT3JSZWNlaXZlciA9ICdvcHRpb25hbC5vcihvcHRpb25hbCkgcmVjZWl2ZXInXG4gIGNvbnN0IGludmFsaWRPckFyZyA9ICdvcHRpb25hbC5vcihvcHRpb25hbCkgYXJndW1lbnQnXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyRnVuY3Rpb25PdmVybG9hZChcbiAgICAnb3B0aW9uYWwub3IoYXN0KTogb3B0aW9uYWw8ZHluPicsXG4gICAgY3JlYXRlT3B0aW9uYWxNYWNybyh7XG4gICAgICBmdW5jdGlvbkRlc2M6ICdvcHRpb25hbC5vcihvcHRpb25hbCknLFxuICAgICAgZXZhbHVhdGU6IGV2YWx1YXRlT3B0aW9uYWwsXG4gICAgICB0eXBlQ2hlY2soY2hlY2ssIG1hY3JvLCBjdHgpIHtcbiAgICAgICAgY29uc3QgbCA9IGVuc3VyZU9wdGlvbmFsVHlwZShjaGVjaywgbWFjcm8ucmVjZWl2ZXIsIGN0eCwgaW52YWxpZE9yUmVjZWl2ZXIpXG4gICAgICAgIGNvbnN0IHIgPSBlbnN1cmVPcHRpb25hbFR5cGUoY2hlY2ssIG1hY3JvLmFyZywgY3R4LCBpbnZhbGlkT3JBcmcpXG4gICAgICAgIGlmICghKG1hY3JvLnJlY2VpdmVyLm1heWJlQXN5bmMgfHwgbWFjcm8uYXJnLm1heWJlQXN5bmMpKSBtYWNyby5hc3Quc2V0TWV0YSgnYXN5bmMnLCBmYWxzZSlcblxuICAgICAgICBjb25zdCB1bmlmaWVkID0gbC51bmlmeShjaGVjay5yZWdpc3RyeSwgcilcbiAgICAgICAgaWYgKHVuaWZpZWQpIHJldHVybiB1bmlmaWVkXG4gICAgICAgIHRocm93IGNoZWNrLmNyZWF0ZUVycm9yKFxuICAgICAgICAgICdpbmNvbXBhdGlibGVfYXJndW1lbnRfdHlwZScsXG4gICAgICAgICAgYCR7bWFjcm8uZnVuY3Rpb25EZXNjfSBhcmd1bWVudCBtdXN0IGJlIGNvbXBhdGlibGUgdHlwZSwgZ290ICcke2x9JyBhbmQgJyR7cn0nYCxcbiAgICAgICAgICBtYWNyby5hcmdcbiAgICAgICAgKVxuICAgICAgfSxcbiAgICAgIG9uSGFzVmFsdWU6IChvcHRpb25hbCkgPT4gb3B0aW9uYWwsXG4gICAgICBvbkVtcHR5KGV2LCBtYWNybywgY3R4KSB7XG4gICAgICAgIGNvbnN0IGFzdCA9IG1hY3JvLmFyZ1xuICAgICAgICBjb25zdCB2ID0gZXYucnVuKGFzdCwgY3R4KVxuICAgICAgICBpZiAodiBpbnN0YW5jZW9mIFByb21pc2UpIHJldHVybiB2LnRoZW4oKF92KSA9PiBlbnN1cmVPcHRpb25hbChfdiwgYXN0LCBpbnZhbGlkT3JBcmcpKVxuICAgICAgICByZXR1cm4gZW5zdXJlT3B0aW9uYWwodiwgYXN0LCBpbnZhbGlkT3JBcmcpXG4gICAgICB9XG4gICAgfSlcbiAgKVxuXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyRnVuY3Rpb25PdmVybG9hZChcbiAgICAnb3B0aW9uYWwub3JWYWx1ZShhc3QpOiBkeW4nLFxuICAgIGNyZWF0ZU9wdGlvbmFsTWFjcm8oe1xuICAgICAgZnVuY3Rpb25EZXNjOiAnb3B0aW9uYWwub3JWYWx1ZSh2YWx1ZSknLFxuICAgICAgb25IYXNWYWx1ZTogKG9wdGlvbmFsVmFsdWUpID0+IG9wdGlvbmFsVmFsdWUudmFsdWUoKSxcbiAgICAgIG9uRW1wdHkoZXYsIG1hY3JvLCBjdHgpIHtcbiAgICAgICAgcmV0dXJuIGV2LnJ1bihtYWNyby5hcmcsIGN0eClcbiAgICAgIH0sXG4gICAgICBldmFsdWF0ZTogZXZhbHVhdGVPcHRpb25hbCxcbiAgICAgIHR5cGVDaGVjayhjaGVjaywgbWFjcm8sIGN0eCkge1xuICAgICAgICBjb25zdCBsID0gZW5zdXJlT3B0aW9uYWxUeXBlKGNoZWNrLCBtYWNyby5yZWNlaXZlciwgY3R4LCBpbnZhbGlkT3JWYWx1ZVJlY2VpdmVyKS52YWx1ZVR5cGVcbiAgICAgICAgY29uc3QgciA9IGNoZWNrLmNoZWNrKG1hY3JvLmFyZywgY3R4KVxuICAgICAgICBpZiAoIShtYWNyby5yZWNlaXZlci5tYXliZUFzeW5jIHx8IG1hY3JvLmFyZy5tYXliZUFzeW5jKSkgbWFjcm8uYXN0LnNldE1ldGEoJ2FzeW5jJywgZmFsc2UpXG5cbiAgICAgICAgY29uc3QgdW5pZmllZCA9IGwudW5pZnkoY2hlY2sucmVnaXN0cnksIHIpXG4gICAgICAgIGlmICh1bmlmaWVkKSByZXR1cm4gdW5pZmllZFxuICAgICAgICB0aHJvdyBjaGVjay5jcmVhdGVFcnJvcihcbiAgICAgICAgICAnaW5jb21wYXRpYmxlX2FyZ3VtZW50X3R5cGUnLFxuICAgICAgICAgIGAke21hY3JvLmZ1bmN0aW9uRGVzY30gYXJndW1lbnQgbXVzdCBiZSBjb21wYXRpYmxlIHR5cGUsIGdvdCAnJHtsfScgYW5kICcke3J9J2AsXG4gICAgICAgICAgbWFjcm8uYXJnXG4gICAgICAgIClcbiAgICAgIH1cbiAgICB9KVxuICApXG59XG4iLCAiZXhwb3J0IGNvbnN0IGhhc093biA9IE9iamVjdC5oYXNPd25cbmV4cG9ydCBjb25zdCBvYmpLZXlzID0gT2JqZWN0LmtleXNcbmV4cG9ydCBjb25zdCBvYmpGcmVlemUgPSBPYmplY3QuZnJlZXplXG5leHBvcnQgY29uc3Qgb2JqRW50cmllcyA9IE9iamVjdC5lbnRyaWVzXG5leHBvcnQgY29uc3QgaXNBcnJheSA9IEFycmF5LmlzQXJyYXlcbmV4cG9ydCBjb25zdCBhcnJheUZyb20gPSBBcnJheS5mcm9tXG5cbmV4cG9ydCBjb25zdCBNSU5fVUlOVCA9IDBuXG5leHBvcnQgY29uc3QgTUFYX1VJTlQgPSAxODQ0Njc0NDA3MzcwOTU1MTYxNW5cblxuZXhwb3J0IGNvbnN0IE1BWF9JTlQgPSA5MjIzMzcyMDM2ODU0Nzc1ODA3blxuZXhwb3J0IGNvbnN0IE1JTl9JTlQgPSAtOTIyMzM3MjAzNjg1NDc3NTgwOG5cblxuZXhwb3J0IGZ1bmN0aW9uIGlzQXN5bmMoZm4sIGZhbGxiYWNrKSB7XG4gIGlmIChmbj8uW1N5bWJvbC50b1N0cmluZ1RhZ10gPT09ICdBc3luY0Z1bmN0aW9uJykgcmV0dXJuIHRydWVcbiAgcmV0dXJuIHR5cGVvZiBmYWxsYmFjayA9PT0gJ2Jvb2xlYW4nID8gZmFsbGJhY2sgOiB0cnVlXG59XG5cbmV4cG9ydCBjb25zdCBSRVNFUlZFRCA9IG5ldyBTZXQoW1xuICAnYXMnLFxuICAnYnJlYWsnLFxuICAnY29uc3QnLFxuICAnY29udGludWUnLFxuICAnZWxzZScsXG4gICdmb3InLFxuICAnZnVuY3Rpb24nLFxuICAnaWYnLFxuICAnaW1wb3J0JyxcbiAgJ2xldCcsXG4gICdsb29wJyxcbiAgJ3BhY2thZ2UnLFxuICAnbmFtZXNwYWNlJyxcbiAgJ3JldHVybicsXG4gICd2YXInLFxuICAndm9pZCcsXG4gICd3aGlsZScsXG4gICdfX3Byb3RvX18nLFxuICAncHJvdG90eXBlJ1xuXSlcbiIsICJpbXBvcnQge2V2YWx1YXRpb25FcnJvcn0gZnJvbSAnLi9lcnJvcnMuanMnXG5pbXBvcnQge1RZUEVTLCBUeXBlfSBmcm9tICcuL3JlZ2lzdHJ5LmpzJ1xuaW1wb3J0IHtyZWdpc3RlciBhcyByZWdpc3Rlck9wdGlvbmFsfSBmcm9tICcuL29wdGlvbmFsLmpzJ1xuaW1wb3J0IHtvYmpLZXlzLCBhcnJheUZyb20sIE1JTl9VSU5ULCBNQVhfVUlOVCwgTUlOX0lOVCwgTUFYX0lOVH0gZnJvbSAnLi9nbG9iYWxzLmpzJ1xuXG5leHBvcnQgY2xhc3MgVW5zaWduZWRJbnQge1xuICAjdmFsdWVcbiAgY29uc3RydWN0b3IodmFsdWUpIHtcbiAgICB0aGlzLnZlcmlmeSh0eXBlb2YgdmFsdWUgPT09ICdiaWdpbnQnID8gdmFsdWUgOiBCaWdJbnQodmFsdWUpKVxuICB9XG5cbiAgZ2V0IHZhbHVlKCkge1xuICAgIHJldHVybiB0aGlzLiN2YWx1ZVxuICB9XG5cbiAgdmFsdWVPZigpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsdWVcbiAgfVxuXG4gIHRvU3RyaW5nKCkge1xuICAgIHJldHVybiBgJHt0aGlzLiN2YWx1ZX1gXG4gIH1cblxuICB2ZXJpZnkodikge1xuICAgIGlmICh2IDwgTUlOX1VJTlQgfHwgdiA+IE1BWF9VSU5UKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ251bWVyaWNfb3ZlcmZsb3cnLCAnVW5zaWduZWQgaW50ZWdlciBvdmVyZmxvdycpXG4gICAgfVxuICAgIHRoaXMuI3ZhbHVlID0gdlxuICB9XG5cbiAgZ2V0IFtTeW1ib2wudG9TdHJpbmdUYWddKCkge1xuICAgIHJldHVybiBgdmFsdWUgPSAke3RoaXMuI3ZhbHVlfWBcbiAgfVxuXG4gIFtTeW1ib2wuZm9yKCdub2RlanMudXRpbC5pbnNwZWN0LmN1c3RvbScpXSgpIHtcbiAgICByZXR1cm4gYFVuc2lnbmVkSW50ZWdlciB7IHZhbHVlOiAke3RoaXMuI3ZhbHVlfSB9YFxuICB9XG59XG5cbmNvbnN0IGJpbGxpb24gPSAxXzAwMF8wMDBfMDAwXG5jb25zdCBiaWxsaW9uQmlnSW50ID0gMV8wMDBfMDAwXzAwMG5cblxuY29uc3QgVU5JVF9OQU5PU0VDT05EUyA9IHtcbiAgaDogM182MDBfMDAwXzAwMF8wMDBuLFxuICBtOiA2MF8wMDBfMDAwXzAwMG4sXG4gIHM6IGJpbGxpb25CaWdJbnQsXG4gIG1zOiAxXzAwMF8wMDBuLFxuICB1czogMV8wMDBuLFxuICBcdTAwQjVzOiAxXzAwMG4sXG4gIG5zOiAxblxufVxuXG5leHBvcnQgY2xhc3MgRHVyYXRpb24ge1xuICAjc2Vjb25kc1xuICAjbmFub3NcblxuICBjb25zdHJ1Y3RvcihzZWNvbmRzLCBuYW5vcyA9IDApIHtcbiAgICB0aGlzLiNzZWNvbmRzID0gQmlnSW50KHNlY29uZHMpXG4gICAgdGhpcy4jbmFub3MgPSBuYW5vc1xuICB9XG5cbiAgZ2V0IHNlY29uZHMoKSB7XG4gICAgcmV0dXJuIHRoaXMuI3NlY29uZHNcbiAgfVxuXG4gIGdldCBuYW5vcygpIHtcbiAgICByZXR1cm4gdGhpcy4jbmFub3NcbiAgfVxuXG4gIHZhbHVlT2YoKSB7XG4gICAgcmV0dXJuIE51bWJlcih0aGlzLiNzZWNvbmRzKSAqIDEwMDAgKyB0aGlzLiNuYW5vcyAvIDFfMDAwXzAwMFxuICB9XG5cbiAgc3RhdGljIGZyb21NaWxsaXNlY29uZHMobXMpIHtcbiAgICBjb25zdCB0b3RhbE5hbm9zID0gQmlnSW50KE1hdGgudHJ1bmMobXMgKiAxXzAwMF8wMDApKVxuICAgIGNvbnN0IHNlY29uZHMgPSB0b3RhbE5hbm9zIC8gYmlsbGlvbkJpZ0ludFxuICAgIGNvbnN0IG5hbm9zID0gTnVtYmVyKHRvdGFsTmFub3MgJSBiaWxsaW9uQmlnSW50KVxuICAgIHJldHVybiBuZXcgRHVyYXRpb24oc2Vjb25kcywgbmFub3MpXG4gIH1cblxuICBhZGREdXJhdGlvbihvdGhlcikge1xuICAgIGNvbnN0IG5hbm9zID0gdGhpcy4jbmFub3MgKyBvdGhlci5uYW5vc1xuICAgIHJldHVybiBuZXcgRHVyYXRpb24oXG4gICAgICB0aGlzLiNzZWNvbmRzICsgb3RoZXIuc2Vjb25kcyArIEJpZ0ludChNYXRoLmZsb29yKG5hbm9zIC8gYmlsbGlvbikpLFxuICAgICAgbmFub3MgJSBiaWxsaW9uXG4gICAgKVxuICB9XG5cbiAgc3VidHJhY3REdXJhdGlvbihvdGhlcikge1xuICAgIGNvbnN0IG5hbm9zID0gdGhpcy4jbmFub3MgLSBvdGhlci5uYW5vc1xuICAgIHJldHVybiBuZXcgRHVyYXRpb24oXG4gICAgICB0aGlzLiNzZWNvbmRzIC0gb3RoZXIuc2Vjb25kcyArIEJpZ0ludChNYXRoLmZsb29yKG5hbm9zIC8gYmlsbGlvbikpLFxuICAgICAgKG5hbm9zICsgYmlsbGlvbikgJSBiaWxsaW9uXG4gICAgKVxuICB9XG5cbiAgZXh0ZW5kVGltZXN0YW1wKHRzKSB7XG4gICAgcmV0dXJuIG5ldyBEYXRlKFxuICAgICAgdHMuZ2V0VGltZSgpICsgTnVtYmVyKHRoaXMuI3NlY29uZHMpICogMTAwMCArIE1hdGguZmxvb3IodGhpcy4jbmFub3MgLyAxXzAwMF8wMDApXG4gICAgKVxuICB9XG5cbiAgc3VidHJhY3RUaW1lc3RhbXAodHMpIHtcbiAgICByZXR1cm4gbmV3IERhdGUoXG4gICAgICB0cy5nZXRUaW1lKCkgLSBOdW1iZXIodGhpcy4jc2Vjb25kcykgKiAxMDAwIC0gTWF0aC5mbG9vcih0aGlzLiNuYW5vcyAvIDFfMDAwXzAwMClcbiAgICApXG4gIH1cblxuICB0b1N0cmluZygpIHtcbiAgICBjb25zdCBuYW5vcyA9IHRoaXMuI25hbm9zXG4gICAgICA/ICh0aGlzLiNuYW5vcyAvIGJpbGxpb24pXG4gICAgICAgICAgLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHt1c2VHcm91cGluZzogZmFsc2UsIG1heGltdW1GcmFjdGlvbkRpZ2l0czogOX0pXG4gICAgICAgICAgLnNsaWNlKDEpXG4gICAgICA6ICcnXG4gICAgcmV0dXJuIGAke3RoaXMuI3NlY29uZHN9JHtuYW5vc31zYFxuICB9XG5cbiAgZ2V0SG91cnMoKSB7XG4gICAgcmV0dXJuIHRoaXMuI3NlY29uZHMgLyAzNjAwblxuICB9XG5cbiAgZ2V0TWludXRlcygpIHtcbiAgICByZXR1cm4gdGhpcy4jc2Vjb25kcyAvIDYwblxuICB9XG5cbiAgZ2V0U2Vjb25kcygpIHtcbiAgICByZXR1cm4gdGhpcy4jc2Vjb25kc1xuICB9XG5cbiAgZ2V0TWlsbGlzZWNvbmRzKCkge1xuICAgIHJldHVybiB0aGlzLiNzZWNvbmRzICogMTAwMG4gKyBCaWdJbnQoTWF0aC5mbG9vcih0aGlzLiNuYW5vcyAvIDEwMDAwMDApKVxuICB9XG5cbiAgZ2V0IFtTeW1ib2wudG9TdHJpbmdUYWddKCkge1xuICAgIHJldHVybiAnZ29vZ2xlLnByb3RvYnVmLkR1cmF0aW9uJ1xuICB9XG5cbiAgW1N5bWJvbC5mb3IoJ25vZGVqcy51dGlsLmluc3BlY3QuY3VzdG9tJyldKCkge1xuICAgIHJldHVybiBgZ29vZ2xlLnByb3RvYnVmLkR1cmF0aW9uIHsgc2Vjb25kczogJHt0aGlzLiNzZWNvbmRzfSwgbmFub3M6ICR7dGhpcy4jbmFub3N9IH1gXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyRnVuY3Rpb25zKHJlZ2lzdHJ5KSB7XG4gIGNvbnN0IHN5bmMgPSB7YXN5bmM6IGZhbHNlfVxuICBjb25zdCBmdW5jdGlvbk92ZXJsb2FkID0gKHNpZywgaGFuZGxlcikgPT4gcmVnaXN0cnkucmVnaXN0ZXJGdW5jdGlvbk92ZXJsb2FkKHNpZywgaGFuZGxlciwgc3luYylcbiAgY29uc3QgaWRlbnRpdHkgPSAodikgPT4gdlxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2R5bihkeW4pOiBkeW4nLCBpZGVudGl0eSlcblxuICBmb3IgKGNvbnN0IF90IGluIFRZUEVTKSB7XG4gICAgY29uc3QgdHlwZSA9IFRZUEVTW190XVxuICAgIGlmICghKHR5cGUgaW5zdGFuY2VvZiBUeXBlKSkgY29udGludWVcbiAgICBmdW5jdGlvbk92ZXJsb2FkKGB0eXBlKCR7dHlwZS5uYW1lfSk6IHR5cGVgLCAoKSA9PiB0eXBlKVxuICB9XG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnYm9vbChib29sKTogYm9vbCcsIGlkZW50aXR5KVxuICBmdW5jdGlvbk92ZXJsb2FkKCdib29sKHN0cmluZyk6IGJvb2wnLCAodikgPT4ge1xuICAgIHN3aXRjaCAodikge1xuICAgICAgY2FzZSAnMSc6XG4gICAgICBjYXNlICd0JzpcbiAgICAgIGNhc2UgJ3RydWUnOlxuICAgICAgY2FzZSAnVFJVRSc6XG4gICAgICBjYXNlICdUcnVlJzpcbiAgICAgICAgcmV0dXJuIHRydWVcbiAgICAgIGNhc2UgJzAnOlxuICAgICAgY2FzZSAnZic6XG4gICAgICBjYXNlICdmYWxzZSc6XG4gICAgICBjYXNlICdGQUxTRSc6XG4gICAgICBjYXNlICdGYWxzZSc6XG4gICAgICAgIHJldHVybiBmYWxzZVxuICAgICAgZGVmYXVsdDpcbiAgICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKFxuICAgICAgICAgICdib29sX2NvbnZlcnNpb25fZXJyb3InLFxuICAgICAgICAgIGBib29sKCkgY29udmVyc2lvbiBlcnJvcjogaW52YWxpZCBzdHJpbmcgdmFsdWUgXCIke3Z9XCJgXG4gICAgICAgIClcbiAgICB9XG4gIH0pXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnc2l6ZShzdHJpbmcpOiBpbnQnLCAodikgPT4gQmlnSW50KHN0cmluZ1NpemUodikpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzaXplKGJ5dGVzKTogaW50JywgKHYpID0+IEJpZ0ludCh2Lmxlbmd0aCkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3NpemUobGlzdCk6IGludCcsICh2KSA9PiBCaWdJbnQodi5sZW5ndGggPz8gdi5zaXplKSlcbiAgZnVuY3Rpb25PdmVybG9hZCgnc2l6ZShtYXApOiBpbnQnLCAodikgPT4gQmlnSW50KHYgaW5zdGFuY2VvZiBNYXAgPyB2LnNpemUgOiBvYmpLZXlzKHYpLmxlbmd0aCkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5zaXplKCk6IGludCcsICh2KSA9PiBCaWdJbnQoc3RyaW5nU2l6ZSh2KSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2J5dGVzLnNpemUoKTogaW50JywgKHYpID0+IEJpZ0ludCh2Lmxlbmd0aCkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2xpc3Quc2l6ZSgpOiBpbnQnLCAodikgPT4gQmlnSW50KHYubGVuZ3RoID8/IHYuc2l6ZSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ21hcC5zaXplKCk6IGludCcsICh2KSA9PiBCaWdJbnQodiBpbnN0YW5jZW9mIE1hcCA/IHYuc2l6ZSA6IG9iaktleXModikubGVuZ3RoKSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCdieXRlcyhzdHJpbmcpOiBieXRlcycsICh2KSA9PiBCeXRlT3B0cy5mcm9tU3RyaW5nKHYpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdieXRlcyhieXRlcyk6IGJ5dGVzJywgaWRlbnRpdHkpXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnZG91YmxlKGRvdWJsZSk6IGRvdWJsZScsIGlkZW50aXR5KVxuICBmdW5jdGlvbk92ZXJsb2FkKCdkb3VibGUoaW50KTogZG91YmxlJywgKHYpID0+IE51bWJlcih2KSlcbiAgZnVuY3Rpb25PdmVybG9hZCgnZG91YmxlKHVpbnQpOiBkb3VibGUnLCAodikgPT4gTnVtYmVyKHYpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdkb3VibGUoc3RyaW5nKTogZG91YmxlJywgKHYpID0+IHtcbiAgICBpZiAoIXYgfHwgdiAhPT0gdi50cmltKCkpXG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAgICdkb3VibGVfY29udmVyc2lvbl9lcnJvcicsXG4gICAgICAgICdkb3VibGUoKSB0eXBlIGVycm9yOiBjYW5ub3QgY29udmVydCB0byBkb3VibGUnXG4gICAgICApXG5cbiAgICBjb25zdCBzID0gdi50b0xvd2VyQ2FzZSgpXG4gICAgc3dpdGNoIChzKSB7XG4gICAgICBjYXNlICdpbmYnOlxuICAgICAgY2FzZSAnK2luZic6XG4gICAgICBjYXNlICdpbmZpbml0eSc6XG4gICAgICBjYXNlICcraW5maW5pdHknOlxuICAgICAgICByZXR1cm4gTnVtYmVyLlBPU0lUSVZFX0lORklOSVRZXG4gICAgICBjYXNlICctaW5mJzpcbiAgICAgIGNhc2UgJy1pbmZpbml0eSc6XG4gICAgICAgIHJldHVybiBOdW1iZXIuTkVHQVRJVkVfSU5GSU5JVFlcbiAgICAgIGNhc2UgJ25hbic6XG4gICAgICAgIHJldHVybiBOdW1iZXIuTmFOXG4gICAgICBkZWZhdWx0OiB7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IE51bWJlcih2KVxuICAgICAgICBpZiAoIU51bWJlci5pc05hTihwYXJzZWQpKSByZXR1cm4gcGFyc2VkXG4gICAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcihcbiAgICAgICAgICAnZG91YmxlX2NvbnZlcnNpb25fZXJyb3InLFxuICAgICAgICAgICdkb3VibGUoKSB0eXBlIGVycm9yOiBjYW5ub3QgY29udmVydCB0byBkb3VibGUnXG4gICAgICAgIClcbiAgICAgIH1cbiAgICB9XG4gIH0pXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnaW50KGludCk6IGludCcsIGlkZW50aXR5KVxuICBmdW5jdGlvbk92ZXJsb2FkKCdpbnQoZG91YmxlKTogaW50JywgKHYpID0+IHtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHYpKSByZXR1cm4gQmlnSW50KE1hdGgudHJ1bmModikpXG4gICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdudW1lcmljX292ZXJmbG93JywgJ2ludCgpIHR5cGUgZXJyb3I6IGludGVnZXIgb3ZlcmZsb3cnKVxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2ludChzdHJpbmcpOiBpbnQnLCAodikgPT4ge1xuICAgIGlmICh2ICE9PSB2LnRyaW0oKSB8fCB2Lmxlbmd0aCA+IDIwIHx8IHYuaW5jbHVkZXMoJzB4JykpIHtcbiAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignaW50X2NvbnZlcnNpb25fZXJyb3InLCAnaW50KCkgdHlwZSBlcnJvcjogY2Fubm90IGNvbnZlcnQgdG8gaW50JylcbiAgICB9XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgbnVtID0gQmlnSW50KHYpXG4gICAgICBpZiAobnVtIDw9IE1BWF9JTlQgJiYgbnVtID49IE1JTl9JTlQpIHJldHVybiBudW1cbiAgICB9IGNhdGNoIChfZSkge31cblxuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignaW50X2NvbnZlcnNpb25fZXJyb3InLCAnaW50KCkgdHlwZSBlcnJvcjogY2Fubm90IGNvbnZlcnQgdG8gaW50JylcbiAgfSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCd1aW50KHVpbnQpOiB1aW50JywgaWRlbnRpdHkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3VpbnQoaW50KTogdWludCcsICh2KSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBuZXcgVW5zaWduZWRJbnQodilcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ3VpbnRfY29udmVyc2lvbl9lcnJvcicsICd1aW50KCkgdHlwZSBlcnJvcjogY2Fubm90IGNvbnZlcnQgdG8gdWludCcpXG4gICAgfVxuICB9KVxuICBmdW5jdGlvbk92ZXJsb2FkKCd1aW50KGRvdWJsZSk6IHVpbnQnLCAodikgPT4ge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gbmV3IFVuc2lnbmVkSW50KE1hdGgudHJ1bmModikpXG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdudW1lcmljX292ZXJmbG93JywgJ3VpbnQoKSB0eXBlIGVycm9yOiB1bnNpZ25lZCBpbnRlZ2VyIG92ZXJmbG93JylcbiAgICB9XG4gIH0pXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgndWludChzdHJpbmcpOiB1aW50JywgKHYpID0+IHtcbiAgICBpZiAodiAhPT0gdi50cmltKCkgfHwgdi5sZW5ndGggPiAyMCB8fCB2LmluY2x1ZGVzKCcweCcpKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ3VpbnRfY29udmVyc2lvbl9lcnJvcicsICd1aW50KCkgdHlwZSBlcnJvcjogY2Fubm90IGNvbnZlcnQgdG8gdWludCcpXG4gICAgfVxuXG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBuZXcgVW5zaWduZWRJbnQodilcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ3VpbnRfY29udmVyc2lvbl9lcnJvcicsICd1aW50KCkgdHlwZSBlcnJvcjogY2Fubm90IGNvbnZlcnQgdG8gdWludCcpXG4gICAgfVxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZyhzdHJpbmcpOiBzdHJpbmcnLCBpZGVudGl0eSlcbiAgZnVuY3Rpb25PdmVybG9hZCgnc3RyaW5nKGJvb2wpOiBzdHJpbmcnLCAodikgPT4gYCR7dn1gKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcoaW50KTogc3RyaW5nJywgKHYpID0+IGAke3Z9YClcbiAgZnVuY3Rpb25PdmVybG9hZCgnc3RyaW5nKHVpbnQpOiBzdHJpbmcnLCAodikgPT4gYCR7dn1gKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcoYnl0ZXMpOiBzdHJpbmcnLCAodikgPT4gQnl0ZU9wdHMudG9VdGY4KHYpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcoZG91YmxlKTogc3RyaW5nJywgKHYpID0+IHtcbiAgICBpZiAodiA9PT0gSW5maW5pdHkpIHJldHVybiAnK0luZidcbiAgICBpZiAodiA9PT0gLUluZmluaXR5KSByZXR1cm4gJy1JbmYnXG4gICAgcmV0dXJuIGAke3Z9YFxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5zdGFydHNXaXRoKHN0cmluZyk6IGJvb2wnLCAoYSwgYikgPT4gYS5zdGFydHNXaXRoKGIpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcuZW5kc1dpdGgoc3RyaW5nKTogYm9vbCcsIChhLCBiKSA9PiBhLmVuZHNXaXRoKGIpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcuY29udGFpbnMoc3RyaW5nKTogYm9vbCcsIChhLCBiKSA9PiBhLmluY2x1ZGVzKGIpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcubG93ZXJBc2NpaSgpOiBzdHJpbmcnLCAoYSkgPT4gYS50b0xvd2VyQ2FzZSgpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcudXBwZXJBc2NpaSgpOiBzdHJpbmcnLCAoYSkgPT4gYS50b1VwcGVyQ2FzZSgpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcudHJpbSgpOiBzdHJpbmcnLCAoYSkgPT4gYS50cmltKCkpXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnc3RyaW5nLmluZGV4T2Yoc3RyaW5nKTogaW50JywgKHN0cmluZywgc2VhcmNoKSA9PlxuICAgIEJpZ0ludChzdHJpbmcuaW5kZXhPZihzZWFyY2gpKVxuICApXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5pbmRleE9mKHN0cmluZywgaW50KTogaW50JywgKHN0cmluZywgc2VhcmNoLCBmcm9tSW5kZXgpID0+IHtcbiAgICBpZiAoc2VhcmNoID09PSAnJykgcmV0dXJuIGZyb21JbmRleFxuXG4gICAgZnJvbUluZGV4ID0gTnVtYmVyKGZyb21JbmRleClcbiAgICBpZiAoZnJvbUluZGV4IDwgMCB8fCBmcm9tSW5kZXggPj0gc3RyaW5nLmxlbmd0aCkge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKFxuICAgICAgICAnaW5kZXhfb3V0X29mX3JhbmdlJyxcbiAgICAgICAgJ3N0cmluZy5pbmRleE9mKHNlYXJjaCwgZnJvbUluZGV4KTogZnJvbUluZGV4IG91dCBvZiByYW5nZSdcbiAgICAgIClcbiAgICB9XG5cbiAgICByZXR1cm4gQmlnSW50KHN0cmluZy5pbmRleE9mKHNlYXJjaCwgZnJvbUluZGV4KSlcbiAgfSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcubGFzdEluZGV4T2Yoc3RyaW5nKTogaW50JywgKHN0cmluZywgc2VhcmNoKSA9PlxuICAgIEJpZ0ludChzdHJpbmcubGFzdEluZGV4T2Yoc2VhcmNoKSlcbiAgKVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5sYXN0SW5kZXhPZihzdHJpbmcsIGludCk6IGludCcsIChzdHJpbmcsIHNlYXJjaCwgZnJvbUluZGV4KSA9PiB7XG4gICAgaWYgKHNlYXJjaCA9PT0gJycpIHJldHVybiBmcm9tSW5kZXhcblxuICAgIGZyb21JbmRleCA9IE51bWJlcihmcm9tSW5kZXgpXG4gICAgaWYgKGZyb21JbmRleCA8IDAgfHwgZnJvbUluZGV4ID49IHN0cmluZy5sZW5ndGgpIHtcbiAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcihcbiAgICAgICAgJ2luZGV4X291dF9vZl9yYW5nZScsXG4gICAgICAgICdzdHJpbmcubGFzdEluZGV4T2Yoc2VhcmNoLCBmcm9tSW5kZXgpOiBmcm9tSW5kZXggb3V0IG9mIHJhbmdlJ1xuICAgICAgKVxuICAgIH1cblxuICAgIHJldHVybiBCaWdJbnQoc3RyaW5nLmxhc3RJbmRleE9mKHNlYXJjaCwgZnJvbUluZGV4KSlcbiAgfSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCdzdHJpbmcuc3Vic3RyaW5nKGludCk6IHN0cmluZycsIChzdHJpbmcsIHN0YXJ0KSA9PiB7XG4gICAgc3RhcnQgPSBOdW1iZXIoc3RhcnQpXG4gICAgaWYgKHN0YXJ0IDwgMCB8fCBzdGFydCA+IHN0cmluZy5sZW5ndGgpIHtcbiAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcihcbiAgICAgICAgJ2luZGV4X291dF9vZl9yYW5nZScsXG4gICAgICAgICdzdHJpbmcuc3Vic3RyaW5nKHN0YXJ0LCBlbmQpOiBzdGFydCBpbmRleCBvdXQgb2YgcmFuZ2UnXG4gICAgICApXG4gICAgfVxuXG4gICAgcmV0dXJuIHN0cmluZy5zdWJzdHJpbmcoc3RhcnQpXG4gIH0pXG5cbiAgZnVuY3Rpb25PdmVybG9hZCgnc3RyaW5nLnN1YnN0cmluZyhpbnQsIGludCk6IHN0cmluZycsIChzdHJpbmcsIHN0YXJ0LCBlbmQpID0+IHtcbiAgICBzdGFydCA9IE51bWJlcihzdGFydClcbiAgICBpZiAoc3RhcnQgPCAwIHx8IHN0YXJ0ID4gc3RyaW5nLmxlbmd0aCkge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKFxuICAgICAgICAnaW5kZXhfb3V0X29mX3JhbmdlJyxcbiAgICAgICAgJ3N0cmluZy5zdWJzdHJpbmcoc3RhcnQsIGVuZCk6IHN0YXJ0IGluZGV4IG91dCBvZiByYW5nZSdcbiAgICAgIClcbiAgICB9XG5cbiAgICBlbmQgPSBOdW1iZXIoZW5kKVxuICAgIGlmIChlbmQgPCBzdGFydCB8fCBlbmQgPiBzdHJpbmcubGVuZ3RoKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAgICdpbmRleF9vdXRfb2ZfcmFuZ2UnLFxuICAgICAgICAnc3RyaW5nLnN1YnN0cmluZyhzdGFydCwgZW5kKTogZW5kIGluZGV4IG91dCBvZiByYW5nZSdcbiAgICAgIClcbiAgICB9XG5cbiAgICByZXR1cm4gc3RyaW5nLnN1YnN0cmluZyhzdGFydCwgZW5kKVxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5tYXRjaGVzKHN0cmluZyk6IGJvb2wnLCAoYSwgYikgPT4ge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gbmV3IFJlZ0V4cChiKS50ZXN0KGEpXG4gICAgfSBjYXRjaCAoX2Vycikge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdpbnZhbGlkX3JlZ3VsYXJfZXhwcmVzc2lvbicsIGBJbnZhbGlkIHJlZ3VsYXIgZXhwcmVzc2lvbjogJHtifWApXG4gICAgfVxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5zcGxpdChzdHJpbmcpOiBsaXN0PHN0cmluZz4nLCAocywgc2VwKSA9PiBzLnNwbGl0KHNlcCkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ3N0cmluZy5zcGxpdChzdHJpbmcsIGludCk6IGxpc3Q8c3RyaW5nPicsIChzLCBzZXAsIGwpID0+IHtcbiAgICBsID0gTnVtYmVyKGwpXG4gICAgaWYgKGwgPT09IDApIHJldHVybiBbXVxuICAgIGNvbnN0IHBhcnRzID0gcy5zcGxpdChzZXApXG4gICAgaWYgKGwgPCAwIHx8IHBhcnRzLmxlbmd0aCA8PSBsKSByZXR1cm4gcGFydHNcbiAgICBjb25zdCBsaW1pdGVkID0gcGFydHMuc2xpY2UoMCwgbCAtIDEpXG4gICAgbGltaXRlZC5wdXNoKHBhcnRzLnNsaWNlKGwgLSAxKS5qb2luKHNlcCkpXG4gICAgcmV0dXJuIGxpbWl0ZWRcbiAgfSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCdsaXN0PHN0cmluZz4uam9pbigpOiBzdHJpbmcnLCAodikgPT4ge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdi5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHR5cGVvZiB2W2ldICE9PSAnc3RyaW5nJykge1xuICAgICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAgICAgJ2ludmFsaWRfbGlzdF9lbGVtZW50X3R5cGUnLFxuICAgICAgICAgICdzdHJpbmcuam9pbigpOiBsaXN0IG11c3QgY29udGFpbiBvbmx5IHN0cmluZ3MnXG4gICAgICAgIClcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHYuam9pbignJylcbiAgfSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKCdsaXN0PHN0cmluZz4uam9pbihzdHJpbmcpOiBzdHJpbmcnLCAodiwgc2VwKSA9PiB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB2Lmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAodHlwZW9mIHZbaV0gIT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHRocm93IGV2YWx1YXRpb25FcnJvcihcbiAgICAgICAgICAnaW52YWxpZF9saXN0X2VsZW1lbnRfdHlwZScsXG4gICAgICAgICAgJ3N0cmluZy5qb2luKHNlcGFyYXRvcik6IGxpc3QgbXVzdCBjb250YWluIG9ubHkgc3RyaW5ncydcbiAgICAgICAgKVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdi5qb2luKHNlcClcbiAgfSlcblxuICBjb25zdCB0ZXh0RW5jb2RlciA9IG5ldyBUZXh0RW5jb2RlcigndXRmOCcpXG4gIGNvbnN0IHRleHREZWNvZGVyID0gbmV3IFRleHREZWNvZGVyKCd1dGY4JylcbiAgY29uc3QgQnl0ZU9wdHMgPVxuICAgIHR5cGVvZiBCdWZmZXIgIT09ICd1bmRlZmluZWQnXG4gICAgICA/IHtcbiAgICAgICAgICBieXRlTGVuZ3RoOiAodikgPT4gQnVmZmVyLmJ5dGVMZW5ndGgodiksXG4gICAgICAgICAgZnJvbVN0cmluZzogKHN0cikgPT4gQnVmZmVyLmZyb20oc3RyLCAndXRmOCcpLFxuICAgICAgICAgIHRvSGV4OiAoYikgPT4gQnVmZmVyLnByb3RvdHlwZS5oZXhTbGljZS5jYWxsKGIsIDAsIGIubGVuZ3RoKSxcbiAgICAgICAgICB0b0Jhc2U2NDogKGIpID0+IEJ1ZmZlci5wcm90b3R5cGUuYmFzZTY0U2xpY2UuY2FsbChiLCAwLCBiLmxlbmd0aCksXG4gICAgICAgICAgdG9VdGY4OiAoYikgPT4gQnVmZmVyLnByb3RvdHlwZS51dGY4U2xpY2UuY2FsbChiLCAwLCBiLmxlbmd0aCksXG4gICAgICAgICAganNvblBhcnNlOiAoYikgPT4gSlNPTi5wYXJzZShiKVxuICAgICAgICB9XG4gICAgICA6IHtcbiAgICAgICAgICB0ZXh0RW5jb2RlcjogbmV3IFRleHRFbmNvZGVyKCd1dGY4JyksXG4gICAgICAgICAgYnl0ZUxlbmd0aDogKHYpID0+IHRleHRFbmNvZGVyLmVuY29kZSh2KS5sZW5ndGgsXG4gICAgICAgICAgZnJvbVN0cmluZzogKHN0cikgPT4gdGV4dEVuY29kZXIuZW5jb2RlKHN0ciksXG4gICAgICAgICAgdG9IZXg6IFVpbnQ4QXJyYXkucHJvdG90eXBlLnRvSGV4XG4gICAgICAgICAgICA/IChiKSA9PiBiLnRvSGV4KClcbiAgICAgICAgICAgIDogKGIpID0+IGFycmF5RnJvbShiLCAoaSkgPT4gaS50b1N0cmluZygxNikucGFkU3RhcnQoMiwgJzAnKSkuam9pbignJyksXG4gICAgICAgICAgdG9CYXNlNjQ6IFVpbnQ4QXJyYXkucHJvdG90eXBlLnRvQmFzZTY0XG4gICAgICAgICAgICA/IChiKSA9PiBiLnRvQmFzZTY0KClcbiAgICAgICAgICAgIDogKGIpID0+IGJ0b2EoYXJyYXlGcm9tKGIsIChpKSA9PiBTdHJpbmcuZnJvbUNvZGVQb2ludChpKSkuam9pbignJykpLFxuICAgICAgICAgIHRvVXRmODogKGIpID0+IHRleHREZWNvZGVyLmRlY29kZShiKSxcbiAgICAgICAgICBqc29uUGFyc2U6IChiKSA9PiBKU09OLnBhcnNlKHRleHRFbmNvZGVyLmRlY29kZShiKSlcbiAgICAgICAgfVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2J5dGVzLmpzb24oKTogbWFwJywgQnl0ZU9wdHMuanNvblBhcnNlKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdieXRlcy5oZXgoKTogc3RyaW5nJywgQnl0ZU9wdHMudG9IZXgpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2J5dGVzLnN0cmluZygpOiBzdHJpbmcnLCBCeXRlT3B0cy50b1V0ZjgpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2J5dGVzLmJhc2U2NCgpOiBzdHJpbmcnLCBCeXRlT3B0cy50b0Jhc2U2NClcbiAgZnVuY3Rpb25PdmVybG9hZCgnYnl0ZXMuYXQoaW50KTogaW50JywgKGIsIGluZGV4KSA9PiB7XG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+PSBiLmxlbmd0aCkge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdpbmRleF9vdXRfb2ZfcmFuZ2UnLCAnQnl0ZXMgaW5kZXggb3V0IG9mIHJhbmdlJylcbiAgICB9XG4gICAgcmV0dXJuIEJpZ0ludChiW2luZGV4XSlcbiAgfSlcblxuICBjb25zdCBUUyA9ICdnb29nbGUucHJvdG9idWYuVGltZXN0YW1wJ1xuICBjb25zdCBHUEQgPSAnZ29vZ2xlLnByb3RvYnVmLkR1cmF0aW9uJ1xuICBjb25zdCBUaW1lc3RhbXBUeXBlID0gcmVnaXN0cnkucmVnaXN0ZXJUeXBlKFRTLCBEYXRlKS50eXBlVHlwZVxuICBjb25zdCBEdXJhdGlvblR5cGUgPSByZWdpc3RyeS5yZWdpc3RlclR5cGUoR1BELCBEdXJhdGlvbikudHlwZVR5cGVcbiAgcmVnaXN0cnkucmVnaXN0ZXJDb25zdGFudCgnZ29vZ2xlJywgJ21hcDxzdHJpbmcsIG1hcDxzdHJpbmcsIHR5cGU+PicsIHtcbiAgICBwcm90b2J1Zjoge0R1cmF0aW9uOiBEdXJhdGlvblR5cGUsIFRpbWVzdGFtcDogVGltZXN0YW1wVHlwZX1cbiAgfSlcblxuICBmdW5jdGlvbiB0ekRhdGUoZCwgdGltZVpvbmUpIHtcbiAgICByZXR1cm4gbmV3IERhdGUoZC50b0xvY2FsZVN0cmluZygnZW4tVVMnLCB7dGltZVpvbmV9KSlcbiAgfVxuXG4gIGZ1bmN0aW9uIGdldERheU9mWWVhcihkLCB0eikge1xuICAgIGNvbnN0IHdvcmtpbmdEYXRlID0gdHpcbiAgICAgID8gdHpEYXRlKGQsIHR6KVxuICAgICAgOiBuZXcgRGF0ZShkLmdldFVUQ0Z1bGxZZWFyKCksIGQuZ2V0VVRDTW9udGgoKSwgZC5nZXRVVENEYXRlKCkpXG5cbiAgICBjb25zdCBzdGFydCA9IG5ldyBEYXRlKHdvcmtpbmdEYXRlLmdldEZ1bGxZZWFyKCksIDAsIDApXG4gICAgcmV0dXJuIEJpZ0ludChNYXRoLmZsb29yKCh3b3JraW5nRGF0ZSAtIHN0YXJ0KSAvIDg2XzQwMF8wMDApIC0gMSlcbiAgfVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYHRpbWVzdGFtcChzdHJpbmcpOiAke1RTfWAsICh2KSA9PiB7XG4gICAgaWYgKHYubGVuZ3RoIDwgMjAgfHwgdi5sZW5ndGggPiAzMCkge1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdpbnZhbGlkX3RpbWVzdGFtcCcsICd0aW1lc3RhbXAoKSByZXF1aXJlcyBhIHN0cmluZyBpbiBJU08gODYwMSBmb3JtYXQnKVxuICAgIH1cblxuICAgIGNvbnN0IGQgPSBuZXcgRGF0ZSh2KVxuICAgIGlmIChkIDw9IDI1MzQwMjMwMDc5OTk5OSAmJiBkID49IC02MjEzNTU5NjgwMDAwMCkgcmV0dXJuIGRcbiAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ2ludmFsaWRfdGltZXN0YW1wJywgJ3RpbWVzdGFtcCgpIHJlcXVpcmVzIGEgc3RyaW5nIGluIElTTyA4NjAxIGZvcm1hdCcpXG4gIH0pXG5cbiAgZnVuY3Rpb25PdmVybG9hZChgdGltZXN0YW1wKGludCk6ICR7VFN9YCwgKGkpID0+IHtcbiAgICBpID0gTnVtYmVyKGkpICogMTAwMFxuICAgIGlmIChpIDw9IDI1MzQwMjMwMDc5OTk5OSAmJiBpID49IC02MjEzNTU5NjgwMDAwMCkgcmV0dXJuIG5ldyBEYXRlKGkpXG4gICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKFxuICAgICAgJ2ludmFsaWRfdGltZXN0YW1wJyxcbiAgICAgICd0aW1lc3RhbXAoKSByZXF1aXJlcyBhIHZhbGlkIGludGVnZXIgdW5peCB0aW1lc3RhbXAnXG4gICAgKVxuICB9KVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYCR7VFN9LmdldERhdGUoKTogaW50YCwgKGQpID0+IEJpZ0ludChkLmdldFVUQ0RhdGUoKSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYCR7VFN9LmdldERhdGUoc3RyaW5nKTogaW50YCwgKGQsIHR6KSA9PiBCaWdJbnQodHpEYXRlKGQsIHR6KS5nZXREYXRlKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXREYXlPZk1vbnRoKCk6IGludGAsIChkKSA9PiBCaWdJbnQoZC5nZXRVVENEYXRlKCkgLSAxKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgJHtUU30uZ2V0RGF5T2ZNb250aChzdHJpbmcpOiBpbnRgLCAoZCwgdHopID0+XG4gICAgQmlnSW50KHR6RGF0ZShkLCB0eikuZ2V0RGF0ZSgpIC0gMSlcbiAgKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXREYXlPZldlZWsoKTogaW50YCwgKGQpID0+IEJpZ0ludChkLmdldFVUQ0RheSgpKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgJHtUU30uZ2V0RGF5T2ZXZWVrKHN0cmluZyk6IGludGAsIChkLCB0eikgPT4gQmlnSW50KHR6RGF0ZShkLCB0eikuZ2V0RGF5KCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXREYXlPZlllYXIoKTogaW50YCwgZ2V0RGF5T2ZZZWFyKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXREYXlPZlllYXIoc3RyaW5nKTogaW50YCwgZ2V0RGF5T2ZZZWFyKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRGdWxsWWVhcigpOiBpbnRgLCAoZCkgPT4gQmlnSW50KGQuZ2V0VVRDRnVsbFllYXIoKSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYCR7VFN9LmdldEZ1bGxZZWFyKHN0cmluZyk6IGludGAsIChkLCB0eikgPT4gQmlnSW50KHR6RGF0ZShkLCB0eikuZ2V0RnVsbFllYXIoKSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYCR7VFN9LmdldEhvdXJzKCk6IGludGAsIChkKSA9PiBCaWdJbnQoZC5nZXRVVENIb3VycygpKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgJHtUU30uZ2V0SG91cnMoc3RyaW5nKTogaW50YCwgKGQsIHR6KSA9PiBCaWdJbnQodHpEYXRlKGQsIHR6KS5nZXRIb3VycygpKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgJHtUU30uZ2V0TWlsbGlzZWNvbmRzKCk6IGludGAsIChkKSA9PiBCaWdJbnQoZC5nZXRVVENNaWxsaXNlY29uZHMoKSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYCR7VFN9LmdldE1pbGxpc2Vjb25kcyhzdHJpbmcpOiBpbnRgLCAoZCkgPT4gQmlnSW50KGQuZ2V0VVRDTWlsbGlzZWNvbmRzKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRNaW51dGVzKCk6IGludGAsIChkKSA9PiBCaWdJbnQoZC5nZXRVVENNaW51dGVzKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRNaW51dGVzKHN0cmluZyk6IGludGAsIChkLCB0eikgPT4gQmlnSW50KHR6RGF0ZShkLCB0eikuZ2V0TWludXRlcygpKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgJHtUU30uZ2V0TW9udGgoKTogaW50YCwgKGQpID0+IEJpZ0ludChkLmdldFVUQ01vbnRoKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRNb250aChzdHJpbmcpOiBpbnRgLCAoZCwgdHopID0+IEJpZ0ludCh0ekRhdGUoZCwgdHopLmdldE1vbnRoKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRTZWNvbmRzKCk6IGludGAsIChkKSA9PiBCaWdJbnQoZC5nZXRVVENTZWNvbmRzKCkpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGAke1RTfS5nZXRTZWNvbmRzKHN0cmluZyk6IGludGAsIChkLCB0eikgPT4gQmlnSW50KHR6RGF0ZShkLCB0eikuZ2V0U2Vjb25kcygpKSlcblxuICBjb25zdCBwYXJzZUR1cmF0aW9uUGF0dGVybiA9IC8oXFxkKlxcLj9cXGQqKShuc3x1c3xcdTAwQjVzfG1zfHN8bXxoKS9cblxuICAvLyBwYXJzZUR1cmF0aW9uIHBhcnNlcyBhIGdvbGFuZy1zdHlsZSBkdXJhdGlvbiBzdHJpbmcuXG4gIC8vIEEgZHVyYXRpb24gc3RyaW5nIGlzIGEgcG9zc2libHkgc2lnbmVkIHNlcXVlbmNlIG9mIGRlY2ltYWwgbnVtYmVycyxcbiAgLy8gZWFjaCB3aXRoIG9wdGlvbmFsIGZyYWN0aW9uIGFuZCBhIHVuaXQgc3VmZml4LFxuICAvLyBzdWNoIGFzIFwiMzAwbXNcIiwgXCItMS41aFwiIG9yIFwiMmg0NW1cIi4gVmFsaWQgdGltZSB1bml0cyBhcmUgXCJuc1wiLCBcInVzXCIgKG9yIFwiXHUwMEI1c1wiKSwgXCJtc1wiLCBcInNcIiwgXCJtXCIsIFwiaFwiLlxuICAvLyBodHRwczovL3BrZy5nby5kZXYvdGltZSNQYXJzZUR1cmF0aW9uXG4gIGZ1bmN0aW9uIHBhcnNlRHVyYXRpb24oLyoqIEB0eXBlIHtzdHJpbmd9ICovIHN0cmluZykge1xuICAgIGlmICghc3RyaW5nKSB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ2ludmFsaWRfZHVyYXRpb24nLCBgSW52YWxpZCBkdXJhdGlvbiBzdHJpbmc6ICcnYClcblxuICAgIGNvbnN0IGlzTmVnYXRpdmUgPSBzdHJpbmdbMF0gPT09ICctJ1xuICAgIGlmIChzdHJpbmdbMF0gPT09ICctJyB8fCBzdHJpbmdbMF0gPT09ICcrJykgc3RyaW5nID0gc3RyaW5nLnNsaWNlKDEpXG5cbiAgICBsZXQgbmFub3NlY29uZHMgPSBCaWdJbnQoMClcbiAgICB3aGlsZSAodHJ1ZSkge1xuICAgICAgY29uc3QgbWF0Y2ggPSBwYXJzZUR1cmF0aW9uUGF0dGVybi5leGVjKHN0cmluZylcbiAgICAgIGlmICghbWF0Y2gpIHRocm93IGV2YWx1YXRpb25FcnJvcignaW52YWxpZF9kdXJhdGlvbicsIGBJbnZhbGlkIGR1cmF0aW9uIHN0cmluZzogJHtzdHJpbmd9YClcblxuICAgICAgaWYgKG1hdGNoLmluZGV4ICE9PSAwKVxuICAgICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ2ludmFsaWRfZHVyYXRpb24nLCBgSW52YWxpZCBkdXJhdGlvbiBzdHJpbmc6ICR7c3RyaW5nfWApXG4gICAgICBzdHJpbmcgPSBzdHJpbmcuc2xpY2UobWF0Y2hbMF0ubGVuZ3RoKVxuXG4gICAgICBjb25zdCB1bml0TmFub3MgPSBVTklUX05BTk9TRUNPTkRTW21hdGNoWzJdXVxuICAgICAgY29uc3QgW2ludFBhcnQgPSAnMCcsIGZyYWNQYXJ0ID0gJyddID0gbWF0Y2hbMV0uc3BsaXQoJy4nKVxuICAgICAgY29uc3QgaW50VmFsID0gQmlnSW50KGludFBhcnQpICogdW5pdE5hbm9zXG4gICAgICBjb25zdCBmcmFjTmFub3MgPSBmcmFjUGFydFxuICAgICAgICA/IChCaWdJbnQoZnJhY1BhcnQuc2xpY2UoMCwgMTMpLnBhZEVuZCgxMywgJzAnKSkgKiB1bml0TmFub3MpIC8gMTBfMDAwXzAwMF8wMDBfMDAwblxuICAgICAgICA6IDBuXG5cbiAgICAgIG5hbm9zZWNvbmRzICs9IGludFZhbCArIGZyYWNOYW5vc1xuICAgICAgaWYgKHN0cmluZyA9PT0gJycpIGJyZWFrXG4gICAgfVxuXG4gICAgY29uc3Qgc2Vjb25kcyA9IG5hbm9zZWNvbmRzID49IGJpbGxpb25CaWdJbnQgPyBuYW5vc2Vjb25kcyAvIGJpbGxpb25CaWdJbnQgOiAwblxuICAgIGNvbnN0IG5hbm9zID0gTnVtYmVyKG5hbm9zZWNvbmRzICUgYmlsbGlvbkJpZ0ludClcblxuICAgIGlmIChpc05lZ2F0aXZlKSByZXR1cm4gbmV3IER1cmF0aW9uKC1zZWNvbmRzLCAtbmFub3MpXG4gICAgcmV0dXJuIG5ldyBEdXJhdGlvbihzZWNvbmRzLCBuYW5vcylcbiAgfVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYGR1cmF0aW9uKHN0cmluZyk6IGdvb2dsZS5wcm90b2J1Zi5EdXJhdGlvbmAsIChzKSA9PiBwYXJzZUR1cmF0aW9uKHMpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGBnb29nbGUucHJvdG9idWYuRHVyYXRpb24uZ2V0SG91cnMoKTogaW50YCwgKGQpID0+IGQuZ2V0SG91cnMoKSlcbiAgZnVuY3Rpb25PdmVybG9hZChgZ29vZ2xlLnByb3RvYnVmLkR1cmF0aW9uLmdldE1pbnV0ZXMoKTogaW50YCwgKGQpID0+IGQuZ2V0TWludXRlcygpKVxuICBmdW5jdGlvbk92ZXJsb2FkKGBnb29nbGUucHJvdG9idWYuRHVyYXRpb24uZ2V0U2Vjb25kcygpOiBpbnRgLCAoZCkgPT4gZC5nZXRTZWNvbmRzKCkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoYGdvb2dsZS5wcm90b2J1Zi5EdXJhdGlvbi5nZXRNaWxsaXNlY29uZHMoKTogaW50YCwgKGQpID0+IGQuZ2V0TWlsbGlzZWNvbmRzKCkpXG4gIHJlZ2lzdGVyT3B0aW9uYWwocmVnaXN0cnkpXG59XG5cbmZ1bmN0aW9uIHN0cmluZ1NpemUoc3RyKSB7XG4gIGxldCBjb3VudCA9IDBcbiAgZm9yIChjb25zdCBjIG9mIHN0cikgY291bnQrKyAvLyBlc2xpbnQtZGlzYWJsZS1saW5lIG5vLXVudXNlZC12YXJzXG4gIHJldHVybiBjb3VudFxufVxuIiwgImltcG9ydCB7RXZhbHVhdGlvbkVycm9yLCBldmFsdWF0aW9uRXJyb3J9IGZyb20gJy4vZXJyb3JzLmpzJ1xuaW1wb3J0IHtVbnNpZ25lZEludH0gZnJvbSAnLi9mdW5jdGlvbnMuanMnXG5pbXBvcnQge09wdGlvbmFsLCBPUFRJT05BTF9OT05FLCB0b2dnbGVPcHRpb25hbFR5cGVzfSBmcm9tICcuL29wdGlvbmFsLmpzJ1xuaW1wb3J0IHtpc0FzeW5jLCBoYXNPd24sIG9iakZyZWV6ZSwgb2JqS2V5cywgb2JqRW50cmllcywgUkVTRVJWRUR9IGZyb20gJy4vZ2xvYmFscy5qcydcblxuZXhwb3J0IGNsYXNzIFR5cGUge1xuICAjbmFtZVxuICBjb25zdHJ1Y3RvcihuYW1lKSB7XG4gICAgdGhpcy4jbmFtZSA9IG5hbWVcbiAgICBvYmpGcmVlemUodGhpcylcbiAgfVxuXG4gIGdldCBuYW1lKCkge1xuICAgIHJldHVybiB0aGlzLiNuYW1lXG4gIH1cblxuICBnZXQgW1N5bWJvbC50b1N0cmluZ1RhZ10oKSB7XG4gICAgcmV0dXJuIGBUeXBlPCR7dGhpcy4jbmFtZX0+YFxuICB9XG5cbiAgdG9TdHJpbmcoKSB7XG4gICAgcmV0dXJuIGBUeXBlPCR7dGhpcy4jbmFtZX0+YFxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBUWVBFUyA9IHtcbiAgc3RyaW5nOiBuZXcgVHlwZSgnc3RyaW5nJyksXG4gIGJvb2w6IG5ldyBUeXBlKCdib29sJyksXG4gIGludDogbmV3IFR5cGUoJ2ludCcpLFxuICB1aW50OiBuZXcgVHlwZSgndWludCcpLFxuICBkb3VibGU6IG5ldyBUeXBlKCdkb3VibGUnKSxcbiAgbWFwOiBuZXcgVHlwZSgnbWFwJyksXG4gIGxpc3Q6IG5ldyBUeXBlKCdsaXN0JyksXG4gIGJ5dGVzOiBuZXcgVHlwZSgnYnl0ZXMnKSxcbiAgbnVsbF90eXBlOiBuZXcgVHlwZSgnbnVsbCcpLFxuICB0eXBlOiBuZXcgVHlwZSgndHlwZScpXG59XG5cbi8vIG5vdCBleHBvc2VkIHRvIGNlbCBleHByZXNzaW9uXG5jb25zdCBvcHRpb25hbFR5cGUgPSBuZXcgVHlwZSgnb3B0aW9uYWwnKVxuXG4vLyBwcmV0dGllci1pZ25vcmVcbmNvbnN0IHZhbHVlVHlwZU1hdGNoZXJzID0ge1xuICBkeW4gKHYsIGV2KSB7XG4gICAgLy8gcHJldHRpZXItaWdub3JlXG4gICAgc3dpdGNoICh0eXBlb2Ygdikge1xuICAgICAgY2FzZSAnc3RyaW5nJzogY2FzZSAnYmlnaW50JzogY2FzZSAnbnVtYmVyJzogY2FzZSAnYm9vbGVhbic6IHJldHVybiB0cnVlXG4gICAgICBjYXNlICdvYmplY3QnOlxuICAgICAgICBzd2l0Y2ggKHYgPyB2LmNvbnN0cnVjdG9yIDogdikge1xuICAgICAgICAgIGNhc2UgbnVsbDogY2FzZSB1bmRlZmluZWQ6IGNhc2UgT2JqZWN0OiBjYXNlIE1hcDogY2FzZSBBcnJheTogY2FzZSBTZXQ6IHJldHVybiB0cnVlXG4gICAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICAgIGlmIChldi5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3IuZ2V0KHYuY29uc3RydWN0b3IpKSByZXR1cm4gdHJ1ZVxuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiAhIWV2LmRlYnVnVHlwZSh2KVxuICB9LFxuICBzdHJpbmcgKHYpIHsgcmV0dXJuIHR5cGVvZiB2ID09PSAnc3RyaW5nJyB9LFxuICBpbnQgKHYpIHsgcmV0dXJuIHR5cGVvZiB2ID09PSAnYmlnaW50JyB9LFxuICBkb3VibGUgKHYpIHsgcmV0dXJuIHR5cGVvZiB2ID09PSAnbnVtYmVyJyB9LFxuICBib29sICh2KSB7IHJldHVybiB0eXBlb2YgdiA9PT0gJ2Jvb2xlYW4nIH0sXG4gIG51bGwgKHYpIHsgcmV0dXJuIHYgPT09IG51bGwgfSxcbiAgYnl0ZXMgKHYpIHsgcmV0dXJuIHYgaW5zdGFuY2VvZiBVaW50OEFycmF5IH0sXG4gIHVpbnQgKHYpIHsgcmV0dXJuIHYgaW5zdGFuY2VvZiBVbnNpZ25lZEludCB9LFxuICB0eXBlICh2KSB7IHJldHVybiB2IGluc3RhbmNlb2YgVHlwZSB9LFxuICBsaXN0ICh2KSB7XG4gICAgc3dpdGNoICh2Py5jb25zdHJ1Y3Rvcikge1xuICAgICAgY2FzZSBBcnJheTogY2FzZSBTZXQ6IHJldHVybiB0cnVlXG4gICAgICBkZWZhdWx0OiByZXR1cm4gZmFsc2VcbiAgICB9XG4gIH0sXG4gIG1hcCAodikge1xuICAgIHN3aXRjaCAodHlwZW9mIHYgPT09ICdvYmplY3QnICYmIHYgPyB2LmNvbnN0cnVjdG9yIDogbnVsbCkge1xuICAgICAgY2FzZSB1bmRlZmluZWQ6IGNhc2UgT2JqZWN0OiBjYXNlIE1hcDogcmV0dXJuIHRydWVcbiAgICAgIGRlZmF1bHQ6IHJldHVybiBmYWxzZVxuICAgIH1cbiAgfSxcbiAgb3B0aW9uYWwgKHYpIHsgcmV0dXJuIHYgaW5zdGFuY2VvZiBPcHRpb25hbCB9LFxuICBtZXNzYWdlICh2LCBldikgeyByZXR1cm4gdGhpcyA9PT0gZXYuZGVidWdUeXBlKHYpIH1cbn1cblxudmFsdWVUeXBlTWF0Y2hlcnMucGFyYW0gPSB2YWx1ZVR5cGVNYXRjaGVycy5keW5cblxuZXhwb3J0IGNsYXNzIFR5cGVEZWNsYXJhdGlvbiB7XG4gICNtYXRjaGVzQ2FjaGUgPSBuZXcgV2Vha01hcCgpXG4gIGNvbnN0cnVjdG9yKHtraW5kLCB0eXBlLCBuYW1lLCBrZXlUeXBlLCB2YWx1ZVR5cGV9KSB7XG4gICAgdGhpcy5raW5kID0ga2luZFxuICAgIHRoaXMudHlwZSA9IHR5cGVcbiAgICB0aGlzLm5hbWUgPSBuYW1lXG4gICAgdGhpcy5rZXlUeXBlID0ga2V5VHlwZVxuICAgIHRoaXMudmFsdWVUeXBlID0gdmFsdWVUeXBlXG5cbiAgICB0aGlzLnVud3JhcHBlZFR5cGUgPSBraW5kID09PSAnZHluJyAmJiB2YWx1ZVR5cGUgPyB2YWx1ZVR5cGUudW53cmFwcGVkVHlwZSA6IHRoaXNcbiAgICB0aGlzLndyYXBwZWRUeXBlID0ga2luZCA9PT0gJ2R5bicgPyB0aGlzIDogX2NyZWF0ZUR5blR5cGUodGhpcy51bndyYXBwZWRUeXBlKVxuXG4gICAgdGhpcy5oYXNEeW5UeXBlID1cbiAgICAgIHRoaXMua2luZCA9PT0gJ2R5bicgfHwgdGhpcy52YWx1ZVR5cGU/Lmhhc0R5blR5cGUgfHwgdGhpcy5rZXlUeXBlPy5oYXNEeW5UeXBlIHx8IGZhbHNlXG5cbiAgICB0aGlzLmhhc1BsYWNlaG9sZGVyVHlwZSA9XG4gICAgICB0aGlzLmtpbmQgPT09ICdwYXJhbScgfHxcbiAgICAgIHRoaXMua2V5VHlwZT8uaGFzUGxhY2Vob2xkZXJUeXBlIHx8XG4gICAgICB0aGlzLnZhbHVlVHlwZT8uaGFzUGxhY2Vob2xkZXJUeXBlIHx8XG4gICAgICBmYWxzZVxuXG4gICAgaWYgKGtpbmQgPT09ICdsaXN0JykgdGhpcy5maWVsZExhenkgPSB0aGlzLiNnZXRMaXN0RmllbGRcbiAgICBlbHNlIGlmIChraW5kID09PSAnbWFwJykgdGhpcy5maWVsZExhenkgPSB0aGlzLiNnZXRNYXBGaWVsZFxuICAgIGVsc2UgaWYgKGtpbmQgPT09ICdtZXNzYWdlJykgdGhpcy5maWVsZExhenkgPSB0aGlzLiNnZXRNZXNzYWdlRmllbGRcbiAgICBlbHNlIGlmIChraW5kID09PSAnb3B0aW9uYWwnKSB0aGlzLmZpZWxkTGF6eSA9IHRoaXMuI2dldE9wdGlvbmFsRmllbGRcblxuICAgIHRoaXMubWF0Y2hlc1ZhbHVlVHlwZSA9IHZhbHVlVHlwZU1hdGNoZXJzW25hbWVdIHx8IHZhbHVlVHlwZU1hdGNoZXJzW2tpbmRdXG4gICAgb2JqRnJlZXplKHRoaXMpXG4gIH1cblxuICBpc0R5bk9yQm9vbCgpIHtcbiAgICByZXR1cm4gdGhpcy50eXBlID09PSAnYm9vbCcgfHwgdGhpcy5raW5kID09PSAnZHluJ1xuICB9XG5cbiAgaXNFbXB0eSgpIHtcbiAgICByZXR1cm4gdGhpcy52YWx1ZVR5cGUgJiYgdGhpcy52YWx1ZVR5cGUua2luZCA9PT0gJ3BhcmFtJ1xuICB9XG5cbiAgdW5pZnkociwgdDIpIHtcbiAgICBjb25zdCB0MSA9IHRoaXNcbiAgICBpZiAodDEgPT09IHQyIHx8IHQxLmtpbmQgPT09ICdkeW4nIHx8IHQyLmtpbmQgPT09ICdwYXJhbScpIHJldHVybiB0MVxuICAgIGlmICh0Mi5raW5kID09PSAnZHluJyB8fCB0MS5raW5kID09PSAncGFyYW0nKSByZXR1cm4gdDJcbiAgICBpZiAodDEua2luZCAhPT0gdDIua2luZCkgcmV0dXJuIG51bGxcbiAgICBpZiAoISh0MS5oYXNQbGFjZWhvbGRlclR5cGUgfHwgdDIuaGFzUGxhY2Vob2xkZXJUeXBlIHx8IHQxLmhhc0R5blR5cGUgfHwgdDIuaGFzRHluVHlwZSkpXG4gICAgICByZXR1cm4gbnVsbFxuXG4gICAgY29uc3QgdmFsdWVUeXBlID0gdDEudmFsdWVUeXBlLnVuaWZ5KHIsIHQyLnZhbHVlVHlwZSlcbiAgICBpZiAoIXZhbHVlVHlwZSkgcmV0dXJuIG51bGxcbiAgICBzd2l0Y2ggKHQxLmtpbmQpIHtcbiAgICAgIGNhc2UgJ29wdGlvbmFsJzpcbiAgICAgICAgcmV0dXJuIHIuZ2V0T3B0aW9uYWxUeXBlKHZhbHVlVHlwZSlcbiAgICAgIGNhc2UgJ2xpc3QnOlxuICAgICAgICByZXR1cm4gci5nZXRMaXN0VHlwZSh2YWx1ZVR5cGUpXG4gICAgICBjYXNlICdtYXAnOlxuICAgICAgICBjb25zdCBrZXlUeXBlID0gdDEua2V5VHlwZS51bmlmeShyLCB0Mi5rZXlUeXBlKVxuICAgICAgICByZXR1cm4ga2V5VHlwZSA/IHIuZ2V0TWFwVHlwZShrZXlUeXBlLCB2YWx1ZVR5cGUpIDogbnVsbFxuICAgIH1cbiAgfVxuXG4gIHRlbXBsYXRlZChyLCBiaW5kKSB7XG4gICAgaWYgKCF0aGlzLmhhc1BsYWNlaG9sZGVyVHlwZSkgcmV0dXJuIHRoaXNcblxuICAgIHN3aXRjaCAodGhpcy5raW5kKSB7XG4gICAgICBjYXNlICdkeW4nOlxuICAgICAgICByZXR1cm4gdGhpcy52YWx1ZVR5cGUudGVtcGxhdGVkKHIsIGJpbmQpXG4gICAgICBjYXNlICdwYXJhbSc6XG4gICAgICAgIHJldHVybiBiaW5kPy5nZXQodGhpcy5uYW1lKSB8fCB0aGlzXG4gICAgICBjYXNlICdtYXAnOlxuICAgICAgICByZXR1cm4gci5nZXRNYXBUeXBlKHRoaXMua2V5VHlwZS50ZW1wbGF0ZWQociwgYmluZCksIHRoaXMudmFsdWVUeXBlLnRlbXBsYXRlZChyLCBiaW5kKSlcbiAgICAgIGNhc2UgJ2xpc3QnOlxuICAgICAgICByZXR1cm4gci5nZXRMaXN0VHlwZSh0aGlzLnZhbHVlVHlwZS50ZW1wbGF0ZWQociwgYmluZCkpXG4gICAgICBjYXNlICdvcHRpb25hbCc6XG4gICAgICAgIHJldHVybiByLmdldE9wdGlvbmFsVHlwZSh0aGlzLnZhbHVlVHlwZS50ZW1wbGF0ZWQociwgYmluZCkpXG4gICAgICBkZWZhdWx0OlxuICAgICAgICByZXR1cm4gdGhpc1xuICAgIH1cbiAgfVxuXG4gIHRvU3RyaW5nKCkge1xuICAgIHJldHVybiB0aGlzLm5hbWVcbiAgfVxuXG4gICNnZXRPcHRpb25hbEZpZWxkKG9iaiwga2V5LCBhc3QsIGV2KSB7XG4gICAgb2JqID0gb2JqIGluc3RhbmNlb2YgT3B0aW9uYWwgPyBvYmoub3JWYWx1ZSgpIDogb2JqXG4gICAgaWYgKG9iaiA9PT0gdW5kZWZpbmVkKSByZXR1cm4gT1BUSU9OQUxfTk9ORVxuXG4gICAgY29uc3QgdHlwZSA9IGV2LmRlYnVnVHlwZShvYmopXG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBPcHRpb25hbC5vZih0eXBlLmZpZWxkTGF6eShvYmosIGtleSwgYXN0LCBldikpXG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgaWYgKGUgaW5zdGFuY2VvZiBFdmFsdWF0aW9uRXJyb3IpIHJldHVybiBPUFRJT05BTF9OT05FXG4gICAgICB0aHJvdyBlXG4gICAgfVxuICB9XG5cbiAgI2dldE1lc3NhZ2VGaWVsZChvYmosIGtleSwgYXN0LCBldikge1xuICAgIGNvbnN0IG1lc3NhZ2UgPSBvYmogPyBldi5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3IuZ2V0KG9iai5jb25zdHJ1Y3RvcikgOiB1bmRlZmluZWRcbiAgICBpZiAoIW1lc3NhZ2UpIHJldHVyblxuXG4gICAgY29uc3QgdHlwZSA9IG1lc3NhZ2UuZmllbGRzID8gbWVzc2FnZS5maWVsZHNba2V5XSA6IGR5blR5cGVcbiAgICBpZiAoIXR5cGUpIHJldHVybiB1bmRlZmluZWRcblxuICAgIGNvbnN0IHZhbHVlID0gb2JqIGluc3RhbmNlb2YgTWFwID8gb2JqLmdldChrZXkpIDogb2JqW2tleV1cbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkgcmV0dXJuXG4gICAgaWYgKHR5cGUubWF0Y2hlc1ZhbHVlVHlwZSh2YWx1ZSwgZXYpKSByZXR1cm4gdmFsdWVcbiAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAnZmllbGRfdHlwZV9taXNtYXRjaCcsXG4gICAgICBgRmllbGQgJyR7a2V5fScgaXMgbm90IG9mIHR5cGUgJyR7dHlwZX0nLCBnb3QgJyR7ZXYuZGVidWdUeXBlKHZhbHVlKX0nYCxcbiAgICAgIGFzdFxuICAgIClcbiAgfVxuXG4gICNnZXRNYXBGaWVsZChvYmosIGtleSwgYXN0LCBldikge1xuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBuby1uZXN0ZWQtdGVybmFyeVxuICAgIGNvbnN0IHZhbHVlID0gb2JqIGluc3RhbmNlb2YgTWFwID8gb2JqLmdldChrZXkpIDogb2JqICYmIGhhc093bihvYmosIGtleSkgPyBvYmpba2V5XSA6IHVuZGVmaW5lZFxuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSByZXR1cm5cbiAgICBpZiAodGhpcy52YWx1ZVR5cGUubWF0Y2hlc1ZhbHVlVHlwZSh2YWx1ZSwgZXYpKSByZXR1cm4gdmFsdWVcblxuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcihcbiAgICAgICdmaWVsZF90eXBlX21pc21hdGNoJyxcbiAgICAgIGBGaWVsZCAnJHtrZXl9JyBpcyBub3Qgb2YgdHlwZSAnJHt0aGlzLnZhbHVlVHlwZX0nLCBnb3QgJyR7ZXYuZGVidWdUeXBlKHZhbHVlKX0nYCxcbiAgICAgIGFzdFxuICAgIClcbiAgfVxuXG4gICNnZXRMaXN0RWxlbWVudEF0SW5kZXgobGlzdCwgcG9zKSB7XG4gICAgc3dpdGNoIChsaXN0Py5jb25zdHJ1Y3Rvcikge1xuICAgICAgY2FzZSBBcnJheTpcbiAgICAgICAgcmV0dXJuIGxpc3RbcG9zXVxuICAgICAgY2FzZSBTZXQ6IHtcbiAgICAgICAgbGV0IGkgPSAwXG4gICAgICAgIGZvciAoY29uc3QgaXRlbSBvZiBsaXN0KSB7XG4gICAgICAgICAgaWYgKGkrKyAhPT0gcG9zKSBjb250aW51ZVxuICAgICAgICAgIHJldHVybiBpdGVtXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAjZ2V0TGlzdEZpZWxkKG9iaiwga2V5LCBhc3QsIGV2KSB7XG4gICAgaWYgKHR5cGVvZiBrZXkgPT09ICdiaWdpbnQnKSBrZXkgPSBOdW1iZXIoa2V5KVxuICAgIGVsc2UgaWYgKHR5cGVvZiBrZXkgIT09ICdudW1iZXInKSByZXR1cm5cblxuICAgIGNvbnN0IHZhbHVlID0gdGhpcy4jZ2V0TGlzdEVsZW1lbnRBdEluZGV4KG9iaiwga2V5KVxuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBpZiAoIW9iaikgcmV0dXJuXG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAgICdpbmRleF9vdXRfb2ZfYm91bmRzJyxcbiAgICAgICAgYE5vIHN1Y2gga2V5OiBpbmRleCBvdXQgb2YgYm91bmRzLCBpbmRleCAke2tleX0gJHtcbiAgICAgICAgICBrZXkgPCAwID8gJzwgMCcgOiBgPj0gc2l6ZSAke29iai5sZW5ndGggfHwgb2JqLnNpemV9YFxuICAgICAgICB9YCxcbiAgICAgICAgYXN0XG4gICAgICApXG4gICAgfVxuXG4gICAgaWYgKHRoaXMudmFsdWVUeXBlLm1hdGNoZXNWYWx1ZVR5cGUodmFsdWUsIGV2KSkgcmV0dXJuIHZhbHVlXG5cbiAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoXG4gICAgICAnbGlzdF9pdGVtX3R5cGVfbWlzbWF0Y2gnLFxuICAgICAgYExpc3QgaXRlbSB3aXRoIGluZGV4ICcke2tleX0nIGlzIG5vdCBvZiB0eXBlICcke3RoaXMudmFsdWVUeXBlfScsIGdvdCAnJHtldi5kZWJ1Z1R5cGUodmFsdWUpfSdgLFxuICAgICAgYXN0XG4gICAgKVxuICB9XG5cbiAgZmllbGRMYXp5KCkge31cblxuICBmaWVsZChvYmosIGtleSwgYXN0LCBldikge1xuICAgIGNvbnN0IHYgPSB0aGlzLmZpZWxkTGF6eShvYmosIGtleSwgYXN0LCBldilcbiAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSByZXR1cm4gdlxuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignbm9fc3VjaF9rZXknLCBgTm8gc3VjaCBrZXk6ICR7a2V5fWAsIGFzdClcbiAgfVxuXG4gIG1hdGNoZXNCb3RoKG90aGVyKSB7XG4gICAgcmV0dXJuIHRoaXMubWF0Y2hlcyhvdGhlcikgJiYgb3RoZXIubWF0Y2hlcyh0aGlzKVxuICB9XG5cbiAgbWF0Y2hlcyhvKSB7XG4gICAgY29uc3QgcyA9IHRoaXMudW53cmFwcGVkVHlwZVxuICAgIG8gPSBvLnVud3JhcHBlZFR5cGVcbiAgICBpZiAocyA9PT0gbyB8fCBzLmtpbmQgPT09ICdkeW4nIHx8IG8ua2luZCA9PT0gJ2R5bicgfHwgby5raW5kID09PSAncGFyYW0nKSByZXR1cm4gdHJ1ZVxuICAgIHJldHVybiB0aGlzLiNtYXRjaGVzQ2FjaGUuZ2V0KG8pID8/IHRoaXMuI21hdGNoZXNDYWNoZS5zZXQobywgdGhpcy4jbWF0Y2hlcyhzLCBvKSkuZ2V0KG8pXG4gIH1cblxuICAjbWF0Y2hlcyhzLCBvKSB7XG4gICAgc3dpdGNoIChzLmtpbmQpIHtcbiAgICAgIGNhc2UgJ2R5bic6XG4gICAgICBjYXNlICdwYXJhbSc6XG4gICAgICAgIHJldHVybiB0cnVlXG4gICAgICBjYXNlICdsaXN0JzpcbiAgICAgICAgcmV0dXJuIG8ua2luZCA9PT0gJ2xpc3QnICYmIHMudmFsdWVUeXBlLm1hdGNoZXMoby52YWx1ZVR5cGUpXG4gICAgICBjYXNlICdtYXAnOlxuICAgICAgICByZXR1cm4gby5raW5kID09PSAnbWFwJyAmJiBzLmtleVR5cGUubWF0Y2hlcyhvLmtleVR5cGUpICYmIHMudmFsdWVUeXBlLm1hdGNoZXMoby52YWx1ZVR5cGUpXG4gICAgICBjYXNlICdvcHRpb25hbCc6XG4gICAgICAgIHJldHVybiBvLmtpbmQgPT09ICdvcHRpb25hbCcgJiYgcy52YWx1ZVR5cGUubWF0Y2hlcyhvLnZhbHVlVHlwZSlcbiAgICAgIGRlZmF1bHQ6XG4gICAgICAgIHJldHVybiBzLm5hbWUgPT09IG8ubmFtZVxuICAgIH1cbiAgfVxufVxuXG5jb25zdCBtYWNyb0V2YWx1YXRlRXJyID0gYGhhdmUgYSAuY2FsbEFzdCBwcm9wZXJ0eSBvciAuZXZhbHVhdGUoY2hlY2tlciwgbWFjcm8sIGN0eCkgbWV0aG9kLmBcbmNvbnN0IG1hY3JvVHlwZUNoZWNrRXJyID0gYGhhdmUgYSAuY2FsbEFzdCBwcm9wZXJ0eSBvciAudHlwZUNoZWNrKGNoZWNrZXIsIG1hY3JvLCBjdHgpIG1ldGhvZC5gXG5mdW5jdGlvbiB3cmFwTWFjcm9FeHBhbmRlcihuYW1lLCBoYW5kbGVyKSB7XG4gIGNvbnN0IHAgPSBgTWFjcm8gJyR7bmFtZX0nIG11c3RgXG4gIHJldHVybiBmdW5jdGlvbiBtYWNyb0V4cGFuZGVyKG9wdHMpIHtcbiAgICBjb25zdCBtYWNybyA9IGhhbmRsZXIob3B0cylcbiAgICBpZiAoIW1hY3JvIHx8IHR5cGVvZiBtYWNybyAhPT0gJ29iamVjdCcpIHRocm93IG5ldyBFcnJvcihgJHtwfSByZXR1cm4gYW4gb2JqZWN0LmApXG4gICAgaWYgKG1hY3JvLmNhbGxBc3QpIHJldHVybiBtYWNyb1xuICAgIGlmICghbWFjcm8uZXZhbHVhdGUpIHRocm93IG5ldyBFcnJvcihgJHtwfSAke21hY3JvRXZhbHVhdGVFcnJ9YClcbiAgICBpZiAoIW1hY3JvLnR5cGVDaGVjaykgdGhyb3cgbmV3IEVycm9yKGAke3B9ICR7bWFjcm9UeXBlQ2hlY2tFcnJ9YClcbiAgICByZXR1cm4gbWFjcm9cbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgVmFyaWFibGVEZWNsYXJhdGlvbiB7XG4gIGNvbnN0cnVjdG9yKG5hbWUsIHR5cGUsIGRlc2NyaXB0aW9uLCB2YWx1ZSkge1xuICAgIHRoaXMubmFtZSA9IG5hbWVcbiAgICB0aGlzLnR5cGUgPSB0eXBlXG4gICAgdGhpcy5kZXNjcmlwdGlvbiA9IGRlc2NyaXB0aW9uID8/IG51bGxcbiAgICB0aGlzLmNvbnN0YW50ID0gdmFsdWUgIT09IHVuZGVmaW5lZFxuICAgIHRoaXMudmFsdWUgPSB2YWx1ZVxuICAgIG9iakZyZWV6ZSh0aGlzKVxuICB9XG59XG5cbmV4cG9ydCBjbGFzcyBGdW5jdGlvbkRlY2xhcmF0aW9uIHtcbiAgY29uc3RydWN0b3Ioe25hbWUsIHJlY2VpdmVyVHlwZSwgcmV0dXJuVHlwZSwgaGFuZGxlciwgZGVzY3JpcHRpb24sIHBhcmFtcywgYXN5bmN9KSB7XG4gICAgaWYgKHR5cGVvZiBuYW1lICE9PSAnc3RyaW5nJykgdGhyb3cgbmV3IEVycm9yKCduYW1lIG11c3QgYmUgYSBzdHJpbmcnKVxuICAgIGlmICh0eXBlb2YgaGFuZGxlciAhPT0gJ2Z1bmN0aW9uJykgdGhyb3cgbmV3IEVycm9yKCdoYW5kbGVyIG11c3QgYmUgYSBmdW5jdGlvbicpXG5cbiAgICB0aGlzLm5hbWUgPSBuYW1lXG4gICAgdGhpcy5hc3luYyA9IGlzQXN5bmMoaGFuZGxlciwgYXN5bmMpXG4gICAgdGhpcy5yZWNlaXZlclR5cGUgPSByZWNlaXZlclR5cGUgPz8gbnVsbFxuICAgIHRoaXMucmV0dXJuVHlwZSA9IHJldHVyblR5cGVcbiAgICB0aGlzLmRlc2NyaXB0aW9uID0gZGVzY3JpcHRpb24gPz8gbnVsbFxuICAgIHRoaXMucGFyYW1zID0gcGFyYW1zXG4gICAgdGhpcy5hcmdUeXBlcyA9IHBhcmFtcy5tYXAoKHApID0+IHAudHlwZSlcbiAgICB0aGlzLm1hY3JvID0gdGhpcy5hcmdUeXBlcy5pbmNsdWRlcyhhc3RUeXBlKVxuXG4gICAgY29uc3QgcmVjZWl2ZXJTdHJpbmcgPSByZWNlaXZlclR5cGUgPyBgJHtyZWNlaXZlclR5cGV9LmAgOiAnJ1xuICAgIHRoaXMuc2lnbmF0dXJlID0gYCR7cmVjZWl2ZXJTdHJpbmd9JHtuYW1lfSgke3RoaXMuYXJnVHlwZXMuam9pbignLCAnKX0pOiAke3JldHVyblR5cGV9YFxuICAgIHRoaXMuaGFuZGxlciA9IHRoaXMubWFjcm8gPyB3cmFwTWFjcm9FeHBhbmRlcih0aGlzLnNpZ25hdHVyZSwgaGFuZGxlcikgOiBoYW5kbGVyXG4gICAgdGhpcy5wYXJ0aXRpb25LZXkgPSBgJHtyZWNlaXZlclR5cGUgPyAncmNhbGwnIDogJ2NhbGwnfToke25hbWV9OiR7cGFyYW1zLmxlbmd0aH1gXG5cbiAgICB0aGlzLmhhc1BsYWNlaG9sZGVyVHlwZSA9XG4gICAgICB0aGlzLnJldHVyblR5cGUuaGFzUGxhY2Vob2xkZXJUeXBlIHx8XG4gICAgICB0aGlzLnJlY2VpdmVyVHlwZT8uaGFzUGxhY2Vob2xkZXJUeXBlIHx8XG4gICAgICB0aGlzLmFyZ1R5cGVzLnNvbWUoKHQpID0+IHQuaGFzUGxhY2Vob2xkZXJUeXBlKSB8fFxuICAgICAgZmFsc2VcblxuICAgIG9iakZyZWV6ZSh0aGlzKVxuICB9XG5cbiAgbWF0Y2hlc0FyZ3MoYXJnVHlwZXMpIHtcbiAgICByZXR1cm4gYXJnVHlwZXMubGVuZ3RoID09PSB0aGlzLmFyZ1R5cGVzLmxlbmd0aCAmJlxuICAgICAgdGhpcy5hcmdUeXBlcy5ldmVyeSgodCwgaSkgPT4gdC5tYXRjaGVzKGFyZ1R5cGVzW2ldKSlcbiAgICAgID8gdGhpc1xuICAgICAgOiBudWxsXG4gIH1cbn1cblxuZXhwb3J0IGNsYXNzIE9wZXJhdG9yRGVjbGFyYXRpb24ge1xuICBjb25zdHJ1Y3Rvcih7b3AsIGxlZnRUeXBlLCByaWdodFR5cGUsIGhhbmRsZXIsIHJldHVyblR5cGUsIGFzeW5jfSkge1xuICAgIHRoaXMub3BlcmF0b3IgPSBvcFxuICAgIHRoaXMubGVmdFR5cGUgPSBsZWZ0VHlwZVxuICAgIHRoaXMucmlnaHRUeXBlID0gcmlnaHRUeXBlIHx8IG51bGxcbiAgICB0aGlzLmhhbmRsZXIgPSBoYW5kbGVyXG4gICAgdGhpcy5hc3luYyA9IGlzQXN5bmMoaGFuZGxlciwgYXN5bmMpXG4gICAgdGhpcy5yZXR1cm5UeXBlID0gcmV0dXJuVHlwZVxuXG4gICAgaWYgKHJpZ2h0VHlwZSkgdGhpcy5zaWduYXR1cmUgPSBgJHtsZWZ0VHlwZX0gJHtvcH0gJHtyaWdodFR5cGV9OiAke3JldHVyblR5cGV9YFxuICAgIGVsc2UgdGhpcy5zaWduYXR1cmUgPSBgJHtvcH0ke2xlZnRUeXBlfTogJHtyZXR1cm5UeXBlfWBcblxuICAgIHRoaXMuaGFzUGxhY2Vob2xkZXJUeXBlID1cbiAgICAgIHRoaXMubGVmdFR5cGUuaGFzUGxhY2Vob2xkZXJUeXBlIHx8IHRoaXMucmlnaHRUeXBlPy5oYXNQbGFjZWhvbGRlclR5cGUgfHwgZmFsc2VcblxuICAgIG9iakZyZWV6ZSh0aGlzKVxuICB9XG5cbiAgZXF1YWxzKG90aGVyKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMub3BlcmF0b3IgPT09IG90aGVyLm9wZXJhdG9yICYmXG4gICAgICB0aGlzLmxlZnRUeXBlID09PSBvdGhlci5sZWZ0VHlwZSAmJlxuICAgICAgdGhpcy5yaWdodFR5cGUgPT09IG90aGVyLnJpZ2h0VHlwZVxuICAgIClcbiAgfVxufVxuXG5mdW5jdGlvbiBfY3JlYXRlTGlzdFR5cGUodmFsdWVUeXBlKSB7XG4gIHJldHVybiBuZXcgVHlwZURlY2xhcmF0aW9uKHtcbiAgICBraW5kOiAnbGlzdCcsXG4gICAgbmFtZTogYGxpc3Q8JHt2YWx1ZVR5cGV9PmAsXG4gICAgdHlwZTogJ2xpc3QnLFxuICAgIHZhbHVlVHlwZVxuICB9KVxufVxuXG5mdW5jdGlvbiBfY3JlYXRlUHJpbWl0aXZlVHlwZShuYW1lKSB7XG4gIHJldHVybiBuZXcgVHlwZURlY2xhcmF0aW9uKHtraW5kOiAncHJpbWl0aXZlJywgbmFtZSwgdHlwZTogbmFtZX0pXG59XG5cbmZ1bmN0aW9uIF9jcmVhdGVNZXNzYWdlVHlwZShuYW1lKSB7XG4gIHJldHVybiBuZXcgVHlwZURlY2xhcmF0aW9uKHtraW5kOiAnbWVzc2FnZScsIG5hbWUsIHR5cGU6IG5hbWV9KVxufVxuXG5mdW5jdGlvbiBfY3JlYXRlRHluVHlwZSh2YWx1ZVR5cGUpIHtcbiAgY29uc3QgbmFtZSA9IHZhbHVlVHlwZSA/IGBkeW48JHt2YWx1ZVR5cGV9PmAgOiAnZHluJ1xuICByZXR1cm4gbmV3IFR5cGVEZWNsYXJhdGlvbih7a2luZDogJ2R5bicsIG5hbWUsIHR5cGU6IG5hbWUsIHZhbHVlVHlwZX0pXG59XG5cbmZ1bmN0aW9uIF9jcmVhdGVPcHRpb25hbFR5cGUodmFsdWVUeXBlKSB7XG4gIGNvbnN0IG5hbWUgPSBgb3B0aW9uYWw8JHt2YWx1ZVR5cGV9PmBcbiAgcmV0dXJuIG5ldyBUeXBlRGVjbGFyYXRpb24oe2tpbmQ6ICdvcHRpb25hbCcsIG5hbWUsIHR5cGU6ICdvcHRpb25hbCcsIHZhbHVlVHlwZX0pXG59XG5cbmZ1bmN0aW9uIF9jcmVhdGVNYXBUeXBlKGtleVR5cGUsIHZhbHVlVHlwZSkge1xuICByZXR1cm4gbmV3IFR5cGVEZWNsYXJhdGlvbih7XG4gICAga2luZDogJ21hcCcsXG4gICAgbmFtZTogYG1hcDwke2tleVR5cGV9LCAke3ZhbHVlVHlwZX0+YCxcbiAgICB0eXBlOiAnbWFwJyxcbiAgICBrZXlUeXBlOiBrZXlUeXBlLFxuICAgIHZhbHVlVHlwZTogdmFsdWVUeXBlXG4gIH0pXG59XG5cbmZ1bmN0aW9uIF9jcmVhdGVQbGFjZWhvbGRlclR5cGUobmFtZSkge1xuICByZXR1cm4gbmV3IFR5cGVEZWNsYXJhdGlvbih7a2luZDogJ3BhcmFtJywgbmFtZSwgdHlwZTogbmFtZX0pXG59XG5cbi8vIEdsb2JhbCBpbW11dGFibGUgY2FjaGUgZm9yIGJ1aWx0LWluIHByaW1pdGl2ZSB0eXBlcyAoc2hhcmVkIGFjcm9zcyBhbGwgcmVnaXN0cmllcylcbmNvbnN0IGR5blR5cGUgPSBfY3JlYXRlRHluVHlwZSgpXG5jb25zdCBhc3RUeXBlID0gX2NyZWF0ZVByaW1pdGl2ZVR5cGUoJ2FzdCcpXG5jb25zdCBsaXN0VHlwZSA9IF9jcmVhdGVMaXN0VHlwZShkeW5UeXBlKVxuY29uc3QgbWFwVHlwZSA9IF9jcmVhdGVNYXBUeXBlKGR5blR5cGUsIGR5blR5cGUpXG5leHBvcnQgY29uc3QgY2VsVHlwZXMgPSB7XG4gIHN0cmluZzogX2NyZWF0ZVByaW1pdGl2ZVR5cGUoJ3N0cmluZycpLFxuICBib29sOiBfY3JlYXRlUHJpbWl0aXZlVHlwZSgnYm9vbCcpLFxuICBpbnQ6IF9jcmVhdGVQcmltaXRpdmVUeXBlKCdpbnQnKSxcbiAgdWludDogX2NyZWF0ZVByaW1pdGl2ZVR5cGUoJ3VpbnQnKSxcbiAgZG91YmxlOiBfY3JlYXRlUHJpbWl0aXZlVHlwZSgnZG91YmxlJyksXG4gIGJ5dGVzOiBfY3JlYXRlUHJpbWl0aXZlVHlwZSgnYnl0ZXMnKSxcbiAgZHluOiBkeW5UeXBlLFxuICBudWxsOiBfY3JlYXRlUHJpbWl0aXZlVHlwZSgnbnVsbCcpLFxuICB0eXBlOiBfY3JlYXRlUHJpbWl0aXZlVHlwZSgndHlwZScpLFxuICBvcHRpb25hbDogX2NyZWF0ZU9wdGlvbmFsVHlwZShkeW5UeXBlKSxcbiAgbGlzdDogbGlzdFR5cGUsXG4gICdsaXN0PGR5bj4nOiBsaXN0VHlwZSxcbiAgbWFwOiBtYXBUeXBlLFxuICAnbWFwPGR5biwgZHluPic6IG1hcFR5cGVcbn1cblxuZm9yIChjb25zdCB0IG9mIFtjZWxUeXBlcy5zdHJpbmcsIGNlbFR5cGVzLmRvdWJsZSwgY2VsVHlwZXMuaW50XSkge1xuICBjb25zdCBsaXN0ID0gX2NyZWF0ZUxpc3RUeXBlKHQpXG4gIGNvbnN0IG1hcCA9IF9jcmVhdGVNYXBUeXBlKGNlbFR5cGVzLnN0cmluZywgdClcbiAgY2VsVHlwZXNbbGlzdC5uYW1lXSA9IGxpc3RcbiAgY2VsVHlwZXNbbWFwLm5hbWVdID0gbWFwXG59XG5cbk9iamVjdC5mcmVlemUoY2VsVHlwZXMpXG5cbmNsYXNzIENhbmRpZGF0ZXMge1xuICByZXR1cm5UeXBlID0gbnVsbFxuICBhc3luYyA9IGZhbHNlXG4gIG1hY3JvID0gZmFsc2VcbiAgI21hdGNoQ2FjaGUgPSBudWxsXG4gICNjaGVja0NhY2hlID0gbnVsbFxuICAvKiogQHR5cGUge0FycmF5PEZ1bmN0aW9uRGVjbGFyYXRpb24+fEFycmF5PE9wZXJhdG9yRGVjbGFyYXRpb24+fSAqL1xuICBkZWNsYXJhdGlvbnMgPSBbXVxuICBjb25zdHJ1Y3RvcihyZWdpc3RyeSkge1xuICAgIHRoaXMucmVnaXN0cnkgPSByZWdpc3RyeVxuICB9XG5cbiAgW1N5bWJvbC5pdGVyYXRvcl0oKSB7XG4gICAgcmV0dXJuIHRoaXMuZGVjbGFyYXRpb25zW1N5bWJvbC5pdGVyYXRvcl0oKVxuICB9XG5cbiAgYWRkKGRlY2wpIHtcbiAgICB0aGlzLnJldHVyblR5cGUgPVxuICAgICAgKHRoaXMucmV0dXJuVHlwZSB8fCBkZWNsLnJldHVyblR5cGUpLnVuaWZ5KHRoaXMucmVnaXN0cnksIGRlY2wucmV0dXJuVHlwZSkgfHwgZHluVHlwZVxuXG4gICAgaWYgKGRlY2wubWFjcm8pIHRoaXMubWFjcm8gPSBkZWNsXG4gICAgaWYgKGRlY2wuYXN5bmMgJiYgIXRoaXMuYXN5bmMpIHRoaXMuYXN5bmMgPSB0cnVlXG4gICAgdGhpcy5kZWNsYXJhdGlvbnMucHVzaChkZWNsKVxuICAgIHRoaXMuI21hdGNoQ2FjaGU/LmNsZWFyKClcbiAgICB0aGlzLiNjaGVja0NhY2hlPy5jbGVhcigpXG4gIH1cblxuICBmaW5kRnVuY3Rpb24oYXJnVHlwZXMsIHJlY2VpdmVyVHlwZSA9IG51bGwpIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZGVjbGFyYXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBtYXRjaCA9IHRoaXMuI21hdGNoZXNGdW5jdGlvbih0aGlzLmRlY2xhcmF0aW9uc1tpXSwgYXJnVHlwZXMsIHJlY2VpdmVyVHlwZSlcbiAgICAgIGlmIChtYXRjaCkgcmV0dXJuIG1hdGNoXG4gICAgfVxuICAgIHJldHVybiBudWxsXG4gIH1cblxuICBmaW5kVW5hcnlPdmVybG9hZChsZWZ0KSB7XG4gICAgY29uc3QgY2FjaGVkID0gKHRoaXMuI21hdGNoQ2FjaGUgPz89IG5ldyBNYXAoKSkuZ2V0KGxlZnQpXG4gICAgaWYgKGNhY2hlZCAhPT0gdW5kZWZpbmVkKSByZXR1cm4gY2FjaGVkXG5cbiAgICBsZXQgdmFsdWUgPSBmYWxzZVxuICAgIGZvciAoY29uc3QgZGVjbCBvZiB0aGlzLmRlY2xhcmF0aW9ucykge1xuICAgICAgaWYgKGRlY2wubGVmdFR5cGUgIT09IGxlZnQpIGNvbnRpbnVlXG4gICAgICB2YWx1ZSA9IGRlY2xcbiAgICAgIGJyZWFrXG4gICAgfVxuXG4gICAgdGhpcy4jbWF0Y2hDYWNoZS5zZXQobGVmdCwgdmFsdWUpXG4gICAgcmV0dXJuIHZhbHVlXG4gIH1cblxuICBmaW5kQmluYXJ5T3ZlcmxvYWQobGVmdCwgcmlnaHQpIHtcbiAgICBpZiAobGVmdC5raW5kID09PSAnZHluJyAmJiBsZWZ0LnZhbHVlVHlwZSkgcmlnaHQgPSByaWdodC53cmFwcGVkVHlwZVxuICAgIGVsc2UgaWYgKHJpZ2h0LmtpbmQgPT09ICdkeW4nICYmIHJpZ2h0LnZhbHVlVHlwZSkgbGVmdCA9IGxlZnQud3JhcHBlZFR5cGVcbiAgICByZXR1cm4gKFxuICAgICAgKHRoaXMuI21hdGNoQ2FjaGUgPz89IG5ldyBNYXAoKSkuZ2V0KGxlZnQpPy5nZXQocmlnaHQpID8/XG4gICAgICB0aGlzLiNjYWNoZUJpbmFyeSh0aGlzLiNtYXRjaENhY2hlLCBsZWZ0LCByaWdodCwgdGhpcy4jZmluZEJpbmFyeVVuY2FjaGVkKGxlZnQsIHJpZ2h0KSlcbiAgICApXG4gIH1cblxuICBjaGVja0JpbmFyeU92ZXJsb2FkKGxlZnQsIHJpZ2h0KSB7XG4gICAgcmV0dXJuIChcbiAgICAgICh0aGlzLiNjaGVja0NhY2hlID8/PSBuZXcgTWFwKCkpLmdldChsZWZ0KT8uZ2V0KHJpZ2h0KSA/P1xuICAgICAgdGhpcy4jY2FjaGVCaW5hcnkodGhpcy4jY2hlY2tDYWNoZSwgbGVmdCwgcmlnaHQsIHRoaXMuI2NoZWNrQmluYXJ5VW5jYWNoZWQobGVmdCwgcmlnaHQpKVxuICAgIClcbiAgfVxuXG4gICNjYWNoZUJpbmFyeShjLCBsLCByLCB2KSB7XG4gICAgcmV0dXJuICgoYy5nZXQobCkgfHwgYy5zZXQobCwgbmV3IE1hcCgpKS5nZXQobCkpLnNldChyLCB2KSwgdilcbiAgfVxuXG4gICNmaW5kQmluYXJ5VW5jYWNoZWQobGVmdCwgcmlnaHQpIHtcbiAgICBjb25zdCBvcHMgPSB0aGlzLiNmaW5kQmluYXJ5T3ZlcmxvYWRzKGxlZnQsIHJpZ2h0KVxuICAgIGlmIChvcHMubGVuZ3RoID09PSAwKSByZXR1cm4gZmFsc2VcbiAgICBpZiAob3BzLmxlbmd0aCA9PT0gMSkgcmV0dXJuIG9wc1swXVxuICAgIHRocm93IG5ldyBFcnJvcihgT3BlcmF0b3Igb3ZlcmxvYWQgJyR7b3BzWzBdLnNpZ25hdHVyZX0nIG92ZXJsYXBzIHdpdGggJyR7b3BzWzFdLnNpZ25hdHVyZX0nLmApXG4gIH1cblxuICAjY2hlY2tCaW5hcnlVbmNhY2hlZChsZWZ0LCByaWdodCkge1xuICAgIGNvbnN0IG9wcyA9IHRoaXMuI2ZpbmRCaW5hcnlPdmVybG9hZHMobGVmdCwgcmlnaHQpXG4gICAgaWYgKG9wcy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZVxuICAgIGxldCBydCA9IG9wc1swXS5yZXR1cm5UeXBlXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBvcHMubGVuZ3RoOyBpKyspIHJ0ID0gcnQudW5pZnkodGhpcy5yZWdpc3RyeSwgb3BzW2ldLnJldHVyblR5cGUpIHx8IGR5blR5cGVcbiAgICByZXR1cm4gcnRcbiAgfVxuXG4gICNmaW5kQmluYXJ5T3ZlcmxvYWRzKGxlZnRUeXBlLCByaWdodFR5cGUpIHtcbiAgICBjb25zdCBub25leGFjdE1hdGNoZXMgPSBbXVxuICAgIGZvciAoY29uc3QgZGVjbCBvZiB0aGlzLmRlY2xhcmF0aW9ucykge1xuICAgICAgaWYgKGRlY2wubGVmdFR5cGUgPT09IGxlZnRUeXBlICYmIGRlY2wucmlnaHRUeXBlID09PSByaWdodFR5cGUpIHJldHVybiBbZGVjbF1cbiAgICAgIGNvbnN0IHNlY29uZGFyeSA9IHRoaXMuI21hdGNoQmluYXJ5T3ZlcmxvYWQoZGVjbCwgbGVmdFR5cGUsIHJpZ2h0VHlwZSlcbiAgICAgIGlmIChzZWNvbmRhcnkpIG5vbmV4YWN0TWF0Y2hlcy5wdXNoKHNlY29uZGFyeSlcbiAgICB9XG5cbiAgICBpZiAobm9uZXhhY3RNYXRjaGVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3Qgb3AgPSB0aGlzLmRlY2xhcmF0aW9uc1swXT8ub3BlcmF0b3JcbiAgICAgIGlmICgob3AgPT09ICc9PScgfHwgb3AgPT09ICchPScpICYmIGxlZnRUeXBlLmtpbmQgPT09ICdkeW4nKSB7XG4gICAgICAgIHJldHVybiBmYWxsYmFja0R5bkVxdWFsaXR5TWF0Y2hlcnNbb3BdXG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIG5vbmV4YWN0TWF0Y2hlc1xuICB9XG5cbiAgI21hdGNoQmluYXJ5T3ZlcmxvYWQoZGVjbCwgYWN0dWFsTGVmdCwgYWN0dWFsUmlnaHQpIHtcbiAgICBjb25zdCBiaW5kaW5ncyA9IGRlY2wuaGFzUGxhY2Vob2xkZXJUeXBlID8gbmV3IE1hcCgpIDogbnVsbFxuICAgIGNvbnN0IGxlZnRUeXBlID0gdGhpcy4jbWF0Y2hUeXBlV2l0aFBsYWNlaG9sZGVycyhkZWNsLmxlZnRUeXBlLCBhY3R1YWxMZWZ0LCBiaW5kaW5ncylcbiAgICBpZiAoIWxlZnRUeXBlKSByZXR1cm5cbiAgICBjb25zdCByaWdodFR5cGUgPSB0aGlzLiNtYXRjaFR5cGVXaXRoUGxhY2Vob2xkZXJzKGRlY2wucmlnaHRUeXBlLCBhY3R1YWxSaWdodCwgYmluZGluZ3MpXG4gICAgaWYgKCFyaWdodFR5cGUpIHJldHVyblxuXG4gICAgaWYgKFxuICAgICAgKGRlY2wub3BlcmF0b3IgPT09ICc9PScgfHwgZGVjbC5vcGVyYXRvciA9PT0gJyE9JykgJiZcbiAgICAgIGRlY2wubGVmdFR5cGUua2luZCA9PT0gJ2R5bicgJiZcbiAgICAgIGRlY2wubGVmdFR5cGUudmFsdWVUeXBlICYmXG4gICAgICBhY3R1YWxMZWZ0LmtpbmQgIT09ICdkeW4nICYmXG4gICAgICBhY3R1YWxSaWdodC5raW5kICE9PSAnZHluJ1xuICAgIClcbiAgICAgIHJldHVybiBmYWxzZVxuXG4gICAgcmV0dXJuIGRlY2wuaGFzUGxhY2Vob2xkZXJUeXBlXG4gICAgICA/IHtcbiAgICAgICAgICBhc3luYzogZGVjbC5hc3luYyxcbiAgICAgICAgICBzaWduYXR1cmU6IGRlY2wuc2lnbmF0dXJlLFxuICAgICAgICAgIGhhbmRsZXI6IGRlY2wuaGFuZGxlcixcbiAgICAgICAgICBsZWZ0VHlwZSxcbiAgICAgICAgICByaWdodFR5cGUsXG4gICAgICAgICAgcmV0dXJuVHlwZTogZGVjbC5yZXR1cm5UeXBlLnRlbXBsYXRlZCh0aGlzLnJlZ2lzdHJ5LCBiaW5kaW5ncylcbiAgICAgICAgfVxuICAgICAgOiBkZWNsXG4gIH1cblxuICAjbWF0Y2hlc0Z1bmN0aW9uKGZuLCBhcmdUeXBlcywgcmVjZWl2ZXJUeXBlKSB7XG4gICAgaWYgKGZuLmhhc1BsYWNlaG9sZGVyVHlwZSkgcmV0dXJuIHRoaXMuI21hdGNoV2l0aFBsYWNlaG9sZGVycyhmbiwgYXJnVHlwZXMsIHJlY2VpdmVyVHlwZSlcbiAgICBpZiAocmVjZWl2ZXJUeXBlICYmIGZuLnJlY2VpdmVyVHlwZSAmJiAhcmVjZWl2ZXJUeXBlLm1hdGNoZXMoZm4ucmVjZWl2ZXJUeXBlKSkgcmV0dXJuXG4gICAgcmV0dXJuIGZuLm1hdGNoZXNBcmdzKGFyZ1R5cGVzKVxuICB9XG5cbiAgI21hdGNoV2l0aFBsYWNlaG9sZGVycyhmbiwgYXJnVHlwZXMsIHJlY2VpdmVyVHlwZSkge1xuICAgIGNvbnN0IGJpbmRpbmdzID0gbmV3IE1hcCgpXG4gICAgaWYgKHJlY2VpdmVyVHlwZSAmJiBmbi5yZWNlaXZlclR5cGUpIHtcbiAgICAgIGlmICghdGhpcy4jbWF0Y2hUeXBlV2l0aFBsYWNlaG9sZGVycyhmbi5yZWNlaXZlclR5cGUsIHJlY2VpdmVyVHlwZSwgYmluZGluZ3MpKSB7XG4gICAgICAgIHJldHVybiBudWxsXG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhcmdUeXBlcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKCF0aGlzLiNtYXRjaFR5cGVXaXRoUGxhY2Vob2xkZXJzKGZuLmFyZ1R5cGVzW2ldLCBhcmdUeXBlc1tpXSwgYmluZGluZ3MpKSB7XG4gICAgICAgIHJldHVybiBudWxsXG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGFzeW5jOiBmbi5hc3luYyxcbiAgICAgIGhhbmRsZXI6IGZuLmhhbmRsZXIsXG4gICAgICBzaWduYXR1cmU6IGZuLnNpZ25hdHVyZSxcbiAgICAgIHJldHVyblR5cGU6IGZuLnJldHVyblR5cGUudGVtcGxhdGVkKHRoaXMucmVnaXN0cnksIGJpbmRpbmdzKVxuICAgIH1cbiAgfVxuXG4gICNtYXRjaFR5cGVXaXRoUGxhY2Vob2xkZXJzKGRlY2xhcmVkLCBhY3R1YWwsIGJpbmRpbmdzKSB7XG4gICAgaWYgKCFkZWNsYXJlZC5oYXNQbGFjZWhvbGRlclR5cGUpIHJldHVybiBhY3R1YWwubWF0Y2hlcyhkZWNsYXJlZCkgPyBhY3R1YWwgOiBudWxsXG5cbiAgICBjb25zdCB0cmVhdEFzRHluID0gYWN0dWFsLmtpbmQgPT09ICdkeW4nXG4gICAgaWYgKCF0aGlzLiNjb2xsZWN0UGxhY2Vob2xkZXJCaW5kaW5ncyhkZWNsYXJlZCwgYWN0dWFsLCBiaW5kaW5ncywgdHJlYXRBc0R5bikpIHJldHVybiBudWxsXG4gICAgaWYgKHRyZWF0QXNEeW4pIHJldHVybiBhY3R1YWxcbiAgICByZXR1cm4gYWN0dWFsLm1hdGNoZXMoZGVjbGFyZWQudGVtcGxhdGVkKHRoaXMucmVnaXN0cnksIGJpbmRpbmdzKSkgPyBhY3R1YWwgOiBudWxsXG4gIH1cblxuICAjY29sbGVjdFBsYWNlaG9sZGVyQmluZGluZ3MoZGVjLCBhY3QsIGJpbmQsIGZyb21EeW4gPSBmYWxzZSkge1xuICAgIGlmICghZGVjLmhhc1BsYWNlaG9sZGVyVHlwZSkgcmV0dXJuIHRydWVcbiAgICBpZiAoIWFjdCkgcmV0dXJuIGZhbHNlXG5cbiAgICBjb25zdCBhc0R5biA9IGZyb21EeW4gfHwgYWN0LmtpbmQgPT09ICdkeW4nXG4gICAgYWN0ID0gYWN0LnVud3JhcHBlZFR5cGVcblxuICAgIHN3aXRjaCAoZGVjLmtpbmQpIHtcbiAgICAgIGNhc2UgJ3BhcmFtJzoge1xuICAgICAgICBjb25zdCB0eXBlID0gYXNEeW4gPyBkeW5UeXBlIDogYWN0XG4gICAgICAgIGNvbnN0IGV4aXN0aW5nID0gYmluZC5nZXQoZGVjLm5hbWUpXG4gICAgICAgIGlmICghZXhpc3RpbmcpIHJldHVybiBiaW5kLnNldChkZWMubmFtZSwgdHlwZSkgJiYgdHJ1ZVxuICAgICAgICByZXR1cm4gZXhpc3Rpbmcua2luZCA9PT0gJ2R5bicgfHwgdHlwZS5raW5kID09PSAnZHluJyA/IHRydWUgOiBleGlzdGluZy5tYXRjaGVzQm90aCh0eXBlKVxuICAgICAgfVxuICAgICAgY2FzZSAnbGlzdCc6IHtcbiAgICAgICAgaWYgKGFjdC5uYW1lID09PSAnZHluJykgYWN0ID0gZGVjXG4gICAgICAgIGlmIChhY3Qua2luZCAhPT0gJ2xpc3QnKSByZXR1cm4gZmFsc2VcbiAgICAgICAgcmV0dXJuIHRoaXMuI2NvbGxlY3RQbGFjZWhvbGRlckJpbmRpbmdzKGRlYy52YWx1ZVR5cGUsIGFjdC52YWx1ZVR5cGUsIGJpbmQsIGFzRHluKVxuICAgICAgfVxuICAgICAgY2FzZSAnbWFwJzoge1xuICAgICAgICBpZiAoYWN0Lm5hbWUgPT09ICdkeW4nKSBhY3QgPSBkZWNcbiAgICAgICAgaWYgKGFjdC5raW5kICE9PSAnbWFwJykgcmV0dXJuIGZhbHNlXG4gICAgICAgIHJldHVybiAoXG4gICAgICAgICAgdGhpcy4jY29sbGVjdFBsYWNlaG9sZGVyQmluZGluZ3MoZGVjLmtleVR5cGUsIGFjdC5rZXlUeXBlLCBiaW5kLCBhc0R5bikgJiZcbiAgICAgICAgICB0aGlzLiNjb2xsZWN0UGxhY2Vob2xkZXJCaW5kaW5ncyhkZWMudmFsdWVUeXBlLCBhY3QudmFsdWVUeXBlLCBiaW5kLCBhc0R5bilcbiAgICAgICAgKVxuICAgICAgfVxuICAgICAgY2FzZSAnb3B0aW9uYWwnOiB7XG4gICAgICAgIGlmIChhY3QubmFtZSA9PT0gJ2R5bicpIGFjdCA9IGRlY1xuICAgICAgICBpZiAoYWN0LmtpbmQgIT09ICdvcHRpb25hbCcpIHJldHVybiBmYWxzZVxuICAgICAgICByZXR1cm4gdGhpcy4jY29sbGVjdFBsYWNlaG9sZGVyQmluZGluZ3MoZGVjLnZhbHVlVHlwZSwgYWN0LnZhbHVlVHlwZSwgYmluZCwgYXNEeW4pXG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB0cnVlXG4gIH1cbn1cblxuLy8gSGVscGVyIGZ1bmN0aW9uIGZvciBzcGxpdHRpbmcgbWFwIHR5cGUgcGFyYW1ldGVyc1xuZnVuY3Rpb24gc3BsaXRCeUNvbW1hKHN0cikge1xuICBjb25zdCBwYXJ0cyA9IFtdXG4gIGxldCBjdXJyZW50ID0gJydcbiAgbGV0IGRlcHRoID0gMFxuXG4gIGZvciAoY29uc3QgY2hhciBvZiBzdHIpIHtcbiAgICBpZiAoY2hhciA9PT0gJzwnKSBkZXB0aCsrXG4gICAgZWxzZSBpZiAoY2hhciA9PT0gJz4nKSBkZXB0aC0tXG4gICAgZWxzZSBpZiAoY2hhciA9PT0gJywnICYmIGRlcHRoID09PSAwKSB7XG4gICAgICBwYXJ0cy5wdXNoKGN1cnJlbnQudHJpbSgpKVxuICAgICAgY3VycmVudCA9ICcnXG4gICAgICBjb250aW51ZVxuICAgIH1cbiAgICBjdXJyZW50ICs9IGNoYXJcbiAgfVxuXG4gIGlmIChjdXJyZW50KSBwYXJ0cy5wdXNoKGN1cnJlbnQudHJpbSgpKVxuICByZXR1cm4gcGFydHNcbn1cblxuY29uc3Qgb2JqVHlwZXNEZWNscyA9IFtcbiAgW1Vuc2lnbmVkSW50LCAndWludCcsIFRZUEVTLnVpbnQsIGNlbFR5cGVzLnVpbnRdLFxuICBbVHlwZSwgJ3R5cGUnLCBUWVBFUy50eXBlLCBjZWxUeXBlcy50eXBlXSxcbiAgW09wdGlvbmFsLCAnb3B0aW9uYWwnLCBvcHRpb25hbFR5cGUsIGNlbFR5cGVzLm9wdGlvbmFsXSxcbiAgW1VpbnQ4QXJyYXksICdieXRlcycsIFRZUEVTLmJ5dGVzLCBjZWxUeXBlcy5ieXRlc10sXG4gIC4uLih0eXBlb2YgQnVmZmVyICE9PSAndW5kZWZpbmVkJyA/IFtbQnVmZmVyLCAnYnl0ZXMnLCBUWVBFUy5ieXRlcywgY2VsVHlwZXMuYnl0ZXNdXSA6IFtdKVxuXS5tYXAoKFtjdG9yLCBuYW1lLCB0eXBlVHlwZSwgdHlwZV0pID0+IE9iamVjdC5mcmVlemUoe25hbWUsIHR5cGVUeXBlLCB0eXBlLCBjdG9yfSkpXG5cbmNvbnN0IG9ialR5cGVzID0gb2JqVHlwZXNEZWNscy5tYXAoKHQpID0+IFt0Lm5hbWUsIHRdKVxuY29uc3Qgb2JqVHlwZXNDdG9yID0gb2JqVHlwZXNEZWNscy5tYXAoKHQpID0+IFt0LmN0b3IsIHRdKVxuXG5jb25zdCBpbnZhbGlkVmFyID0gKHBvc3RmaXgpID0+IG5ldyBFcnJvcihgSW52YWxpZCB2YXJpYWJsZSBkZWNsYXJhdGlvbjogJHtwb3N0Zml4fWApXG5jb25zdCBpbnZhbGlkVHlwZSA9IChwb3N0Zml4KSA9PiBuZXcgRXJyb3IoYEludmFsaWQgdHlwZSBkZWNsYXJhdGlvbjogJHtwb3N0Zml4fWApXG5cbmNvbnN0IGZhbGxiYWNrRHluRXF1YWxpdHlNYXRjaGVycyA9IHtcbiAgJz09JzogW3toYW5kbGVyOiAoYSwgYikgPT4gYSA9PT0gYiwgcmV0dXJuVHlwZTogY2VsVHlwZXMuYm9vbH1dLFxuICAnIT0nOiBbe2hhbmRsZXI6IChhLCBiKSA9PiBhICE9PSBiLCByZXR1cm5UeXBlOiBjZWxUeXBlcy5ib29sfV1cbn1cblxuZXhwb3J0IGNsYXNzIFJlZ2lzdHJ5IHtcbiAgI3BhcmVudCA9IG51bGxcbiAgI3R5cGVEZWNsYXJhdGlvbnNcblxuICAjb3duc1ZhcmlhYmxlcyA9IHRydWVcbiAgI29wZXJhdG9ycyA9IG51bGxcbiAgI2Z1bmN0aW9ucyA9IG51bGxcbiAgI29wZXJhdG9yc0J5T3AgPSBudWxsXG4gICNmdW5jdGlvbnNCeUtleSA9IG51bGxcbiAgI2xpc3RUeXBlcyA9IG51bGxcbiAgI21hcFR5cGVzID0gbnVsbFxuICAjb3B0aW9uYWxUeXBlcyA9IG51bGxcbiAgI290aGVycyA9IG51bGxcblxuICAjbG9ja2VkID0gZmFsc2VcblxuICBjb25zdHJ1Y3RvcihvcHRzID0ge30pIHtcbiAgICB0aGlzLmVuYWJsZU9wdGlvbmFsVHlwZXMgPSBvcHRzLmVuYWJsZU9wdGlvbmFsVHlwZXMgPz8gZmFsc2VcbiAgICB0aGlzLnVubGlzdGVkVmFyaWFibGVzQXJlRHluID0gb3B0cy51bmxpc3RlZFZhcmlhYmxlc0FyZUR5biA/PyBmYWxzZVxuXG4gICAgY29uc3QgcGFyZW50ID0gb3B0cy5wYXJlbnQgaW5zdGFuY2VvZiBSZWdpc3RyeSA/IG9wdHMucGFyZW50IDogbnVsbFxuICAgIGlmIChwYXJlbnQpIHtcbiAgICAgIHRoaXMuI3BhcmVudCA9IHBhcmVudFxuXG4gICAgICBsZXQgb3BQYXJlbnQgPSBwYXJlbnRcbiAgICAgIHdoaWxlIChvcFBhcmVudCAmJiAhb3BQYXJlbnQuI29wZXJhdG9ycykgb3BQYXJlbnQgPSBvcFBhcmVudC4jcGFyZW50XG5cbiAgICAgIGxldCBmblBhcmVudCA9IHBhcmVudFxuICAgICAgd2hpbGUgKGZuUGFyZW50ICYmICFmblBhcmVudC4jZnVuY3Rpb25zKSBmblBhcmVudCA9IGZuUGFyZW50LiNwYXJlbnRcblxuICAgICAgdGhpcy4jb3BlcmF0b3JzQnlPcCA9IHBhcmVudC4jb3BlcmF0b3JzQnlPcFxuICAgICAgdGhpcy4jZnVuY3Rpb25zQnlLZXkgPSBwYXJlbnQuI2Z1bmN0aW9uc0J5S2V5XG4gICAgICB0aGlzLiNvdGhlcnMgPSB7b3BlcmF0b3JzOiBvcFBhcmVudC4jb3BlcmF0b3JzLCBmdW5jdGlvbnM6IGZuUGFyZW50LiNmdW5jdGlvbnN9XG5cbiAgICAgIHRoaXMub2JqZWN0VHlwZXMgPSBuZXcgTWFwKHBhcmVudC5vYmplY3RUeXBlcylcbiAgICAgIHRoaXMub2JqZWN0VHlwZXNCeUNvbnN0cnVjdG9yID0gbmV3IE1hcChwYXJlbnQub2JqZWN0VHlwZXNCeUNvbnN0cnVjdG9yKVxuICAgICAgdGhpcy52YXJpYWJsZXMgPSBwYXJlbnQudmFyaWFibGVzXG4gICAgICB0aGlzLiNvd25zVmFyaWFibGVzID0gZmFsc2VcbiAgICAgIHRoaXMuI3R5cGVEZWNsYXJhdGlvbnMgPSBwYXJlbnQuI3R5cGVEZWNsYXJhdGlvbnNcbiAgICAgIHRoaXMuI2xpc3RUeXBlcyA9IHBhcmVudC4jbGlzdFR5cGVzXG4gICAgICB0aGlzLiNtYXBUeXBlcyA9IHBhcmVudC4jbWFwVHlwZXNcbiAgICAgIHRoaXMuI29wdGlvbmFsVHlwZXMgPSBwYXJlbnQuI29wdGlvbmFsVHlwZXNcblxuICAgICAgaWYgKFxuICAgICAgICB0aGlzLmVuYWJsZU9wdGlvbmFsVHlwZXMgIT09IHBhcmVudC5lbmFibGVPcHRpb25hbFR5cGVzIHx8XG4gICAgICAgIHRoaXMudW5saXN0ZWRWYXJpYWJsZXNBcmVEeW4gIT09IHBhcmVudC51bmxpc3RlZFZhcmlhYmxlc0FyZUR5blxuICAgICAgKSB7XG4gICAgICAgIHRvZ2dsZU9wdGlvbmFsVHlwZXModGhpcywgdGhpcy5lbmFibGVPcHRpb25hbFR5cGVzKVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLiNvcGVyYXRvcnMgPSBbXVxuICAgICAgdGhpcy4jZnVuY3Rpb25zID0gW11cbiAgICAgIHRoaXMub2JqZWN0VHlwZXMgPSBuZXcgTWFwKG9ialR5cGVzKVxuICAgICAgdGhpcy5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3IgPSBuZXcgTWFwKG9ialR5cGVzQ3RvcilcbiAgICAgIHRoaXMuI3R5cGVEZWNsYXJhdGlvbnMgPSBuZXcgTWFwKG9iakVudHJpZXMoY2VsVHlwZXMpKVxuICAgICAgdGhpcy4jbGlzdFR5cGVzID0gbmV3IE1hcCgpXG4gICAgICB0aGlzLiNtYXBUeXBlcyA9IG5ldyBNYXAoKVxuICAgICAgdGhpcy4jb3B0aW9uYWxUeXBlcyA9IG5ldyBNYXAoKVxuICAgICAgdGhpcy52YXJpYWJsZXMgPSBuZXcgTWFwKClcbiAgICAgIHRoaXMudmFyaWFibGVzLmR5biA9IHRoaXMudW5saXN0ZWRWYXJpYWJsZXNBcmVEeW5cbiAgICAgIGZvciAoY29uc3QgbiBpbiBUWVBFUykgdGhpcy5yZWdpc3RlckNvbnN0YW50KG4sICd0eXBlJywgVFlQRVNbbl0pXG4gICAgfVxuICB9XG5cbiAgI2Vuc3VyZU93blZhcmlhYmxlcygpIHtcbiAgICBpZiAodGhpcy4jb3duc1ZhcmlhYmxlcykgcmV0dXJuXG4gICAgdGhpcy52YXJpYWJsZXMgPSBuZXcgTWFwKHRoaXMudmFyaWFibGVzKVxuICAgIHRoaXMudmFyaWFibGVzLmR5biA9IHRoaXMudW5saXN0ZWRWYXJpYWJsZXNBcmVEeW5cbiAgICB0aGlzLiNvd25zVmFyaWFibGVzID0gdHJ1ZVxuICB9XG5cbiAgLy8gVXNlZCBieSB0b2dnbGVPcHRpb25hbFR5cGVzIGluIG9wdGlvbmFsLmpzIHRvIGNsZWFyIGEgdmFyaWFibGUgYmVmb3JlIHJlLXJlZ2lzdGVyaW5nIGl0XG4gIGRlbGV0ZVZhcmlhYmxlKG5hbWUpIHtcbiAgICB0aGlzLiNlbnN1cmVPd25WYXJpYWJsZXMoKVxuICAgIHRoaXMudmFyaWFibGVzLmRlbGV0ZShuYW1lKVxuICB9XG5cbiAgI3B1c2hPcGVyYXRvcihkZWNsKSB7XG4gICAgaWYgKCF0aGlzLiNvcGVyYXRvcnMpIHRoaXMuI29wZXJhdG9yc0J5T3AgPSBudWxsXG4gICAgdGhpcy5vcGVyYXRvckNhbmRpZGF0ZXMoZGVjbC5vcGVyYXRvcikuYWRkKGRlY2wpXG4gICAgdGhpcy4jb3BlcmF0b3JzLnB1c2goZGVjbClcbiAgfVxuXG4gICNwdXNoRnVuY3Rpb24oZGVjbCkge1xuICAgIGlmICghdGhpcy4jZnVuY3Rpb25zKSB0aGlzLiNmdW5jdGlvbnNCeUtleSA9IG51bGxcbiAgICB0aGlzLiNmdW5jdGlvbkNhbmRpZGF0ZXMoZGVjbC5wYXJ0aXRpb25LZXkpLmFkZChkZWNsKVxuICAgIHRoaXMuI2Z1bmN0aW9ucy5wdXNoKGRlY2wpXG4gIH1cblxuICAjZW5zdXJlQ2FuZGlhdGUoYywga2V5KSB7XG4gICAgcmV0dXJuIGMuZ2V0KGtleSkgfHwgYy5zZXQoa2V5LCBuZXcgQ2FuZGlkYXRlcyh0aGlzKSkuZ2V0KGtleSlcbiAgfVxuXG4gICNnZXRPcGVyYXRvcnMoKSB7XG4gICAgaWYgKHRoaXMuI29wZXJhdG9ycykgcmV0dXJuIHRoaXMuI29wZXJhdG9yc1xuICAgIHJldHVybiAodGhpcy4jb3BlcmF0b3JzID0gWy4uLnRoaXMuI290aGVycy5vcGVyYXRvcnNdKVxuICB9XG5cbiAgI2dldEZ1bmN0aW9ucygpIHtcbiAgICBpZiAodGhpcy4jZnVuY3Rpb25zKSByZXR1cm4gdGhpcy4jZnVuY3Rpb25zXG4gICAgcmV0dXJuICh0aGlzLiNmdW5jdGlvbnMgPSBbLi4udGhpcy4jb3RoZXJzLmZ1bmN0aW9uc10pXG4gIH1cblxuICBvcGVyYXRvckNhbmRpZGF0ZXMob3ApIHtcbiAgICBpZiAodGhpcy4jb3BlcmF0b3JzQnlPcCkgcmV0dXJuIHRoaXMuI2Vuc3VyZUNhbmRpYXRlKHRoaXMuI29wZXJhdG9yc0J5T3AsIG9wKVxuICAgIGNvbnN0IGMgPSAodGhpcy4jb3BlcmF0b3JzQnlPcCA9IG5ldyBNYXAoKSlcbiAgICBmb3IgKGNvbnN0IGRlY2wgb2YgdGhpcy4jZ2V0T3BlcmF0b3JzKCkpIHRoaXMuI2Vuc3VyZUNhbmRpYXRlKGMsIGRlY2wub3BlcmF0b3IpLmFkZChkZWNsKVxuICAgIHJldHVybiB0aGlzLiNlbnN1cmVDYW5kaWF0ZShjLCBvcClcbiAgfVxuXG4gIGZ1bmN0aW9uQ2FuZGlkYXRlcyhyZWMsIG5hbWUsIGFyZ0xlbikge1xuICAgIHJldHVybiB0aGlzLiNmdW5jdGlvbkNhbmRpZGF0ZXMoYCR7cmVjID8gJ3JjYWxsJyA6ICdjYWxsJ306JHtuYW1lfToke2FyZ0xlbn1gKVxuICB9XG5cbiAgI2Z1bmN0aW9uQ2FuZGlkYXRlcyhrZXkpIHtcbiAgICBpZiAodGhpcy4jZnVuY3Rpb25zQnlLZXkpIHJldHVybiB0aGlzLiNlbnN1cmVDYW5kaWF0ZSh0aGlzLiNmdW5jdGlvbnNCeUtleSwga2V5KVxuICAgIGNvbnN0IGMgPSAodGhpcy4jZnVuY3Rpb25zQnlLZXkgPSBuZXcgTWFwKCkpXG4gICAgZm9yIChjb25zdCBkZWNsIG9mIHRoaXMuI2dldEZ1bmN0aW9ucygpKSB0aGlzLiNlbnN1cmVDYW5kaWF0ZShjLCBkZWNsLnBhcnRpdGlvbktleSkuYWRkKGRlY2wpXG4gICAgcmV0dXJuIHRoaXMuI2Vuc3VyZUNhbmRpYXRlKGMsIGtleSlcbiAgfVxuXG4gIHJlZ2lzdGVyVmFyaWFibGUobmFtZSwgdHlwZSwgb3B0cykge1xuICAgIGlmICh0aGlzLiNsb2NrZWQpIHRocm93IG5ldyBFcnJvcignQ2Fubm90IG1vZGlmeSBmcm96ZW4gcmVnaXN0cnknKVxuICAgIGxldCBkZXNjcmlwdGlvbiA9IG9wdHM/LmRlc2NyaXB0aW9uXG4gICAgbGV0IHZhbHVlXG4gICAgaWYgKFxuICAgICAgdHlwZW9mIG5hbWUgPT09ICdzdHJpbmcnICYmXG4gICAgICB0eXBlb2YgdHlwZSA9PT0gJ29iamVjdCcgJiZcbiAgICAgICEodHlwZSBpbnN0YW5jZW9mIFR5cGVEZWNsYXJhdGlvbilcbiAgICApIHtcbiAgICAgIGRlc2NyaXB0aW9uID0gdHlwZS5kZXNjcmlwdGlvblxuICAgICAgdmFsdWUgPSB0eXBlLnZhbHVlXG4gICAgICBpZiAodHlwZS5zY2hlbWEpIHR5cGUgPSB0aGlzLnJlZ2lzdGVyVHlwZSh7bmFtZTogYCQke25hbWV9YCwgc2NoZW1hOiB0eXBlLnNjaGVtYX0pLnR5cGVcbiAgICAgIGVsc2UgdHlwZSA9IHR5cGUudHlwZVxuICAgIH0gZWxzZSBpZiAodHlwZW9mIG5hbWUgPT09ICdvYmplY3QnKSB7XG4gICAgICBpZiAobmFtZS5zY2hlbWEpIHR5cGUgPSB0aGlzLnJlZ2lzdGVyVHlwZSh7bmFtZTogYCQke25hbWUubmFtZX1gLCBzY2hlbWE6IG5hbWUuc2NoZW1hfSkudHlwZVxuICAgICAgZWxzZSB0eXBlID0gbmFtZS50eXBlXG4gICAgICBkZXNjcmlwdGlvbiA9IG5hbWUuZGVzY3JpcHRpb25cbiAgICAgIHZhbHVlID0gbmFtZS52YWx1ZVxuICAgICAgbmFtZSA9IG5hbWUubmFtZVxuICAgIH1cblxuICAgIGlmICh0eXBlb2YgbmFtZSAhPT0gJ3N0cmluZycgfHwgIW5hbWUpIHRocm93IGludmFsaWRWYXIoYG5hbWUgbXVzdCBiZSBhIHN0cmluZ2ApXG4gICAgaWYgKFJFU0VSVkVELmhhcyhuYW1lKSkgdGhyb3cgaW52YWxpZFZhcihgJyR7bmFtZX0nIGlzIGEgcmVzZXJ2ZWQgbmFtZWApXG4gICAgaWYgKHRoaXMudmFyaWFibGVzLmdldChuYW1lKSAhPT0gdW5kZWZpbmVkKSB0aHJvdyBpbnZhbGlkVmFyKGAnJHtuYW1lfScgaXMgYWxyZWFkeSByZWdpc3RlcmVkYClcblxuICAgIGlmICh0eXBlb2YgdHlwZSA9PT0gJ3N0cmluZycpIHR5cGUgPSB0aGlzLmdldFR5cGUodHlwZSlcbiAgICBlbHNlIGlmICghKHR5cGUgaW5zdGFuY2VvZiBUeXBlRGVjbGFyYXRpb24pKSB0aHJvdyBpbnZhbGlkVmFyKGB0eXBlIGlzIHJlcXVpcmVkYClcblxuICAgIHRoaXMuI2Vuc3VyZU93blZhcmlhYmxlcygpXG4gICAgdGhpcy52YXJpYWJsZXMuc2V0KG5hbWUsIG5ldyBWYXJpYWJsZURlY2xhcmF0aW9uKG5hbWUsIHR5cGUsIGRlc2NyaXB0aW9uLCB2YWx1ZSkpXG4gICAgcmV0dXJuIHRoaXNcbiAgfVxuXG4gICNyZWdpc3RlclNjaGVtYUFzVHlwZShuYW1lLCBzY2hlbWEpIHtcbiAgICBjb25zdCBmaWVsZHMgPSBPYmplY3QuY3JlYXRlKG51bGwpXG4gICAgZm9yIChjb25zdCBrZXkgb2Ygb2JqS2V5cyhzY2hlbWEpKSB7XG4gICAgICBjb25zdCBkZWYgPSBzY2hlbWFba2V5XVxuICAgICAgaWYgKHR5cGVvZiBkZWYgPT09ICdvYmplY3QnICYmIGRlZikge1xuICAgICAgICBmaWVsZHNba2V5XSA9IHRoaXMucmVnaXN0ZXJUeXBlKHtuYW1lOiBgJHtuYW1lfS4ke2tleX1gLCBzY2hlbWE6IGRlZn0pLnR5cGUubmFtZVxuICAgICAgfSBlbHNlIGlmICh0eXBlb2YgZGVmID09PSAnc3RyaW5nJykge1xuICAgICAgICBmaWVsZHNba2V5XSA9IGRlZlxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBJbnZhbGlkIGZpZWxkIGRlZmluaXRpb24gZm9yICcke25hbWV9LiR7a2V5fSdgKVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmllbGRzXG4gIH1cblxuICByZWdpc3RlckNvbnN0YW50KG5hbWUsIHR5cGUsIHZhbHVlKSB7XG4gICAgaWYgKHR5cGVvZiBuYW1lID09PSAnb2JqZWN0JykgdGhpcy5yZWdpc3RlclZhcmlhYmxlKG5hbWUpXG4gICAgZWxzZSB0aGlzLnJlZ2lzdGVyVmFyaWFibGUoe25hbWUsIHR5cGUsIHZhbHVlfSlcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgZ2V0VHlwZSh0eXBlbmFtZSkge1xuICAgIHJldHVybiB0aGlzLiNwYXJzZVR5cGVTdHJpbmcodHlwZW5hbWUsIHRydWUpXG4gIH1cblxuICBnZXRMaXN0VHlwZSh0eXBlKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMuI2xpc3RUeXBlcy5nZXQodHlwZSkgfHxcbiAgICAgIHRoaXMuI2xpc3RUeXBlcy5zZXQodHlwZSwgdGhpcy4jcGFyc2VUeXBlU3RyaW5nKGBsaXN0PCR7dHlwZX0+YCwgdHJ1ZSkpLmdldCh0eXBlKVxuICAgIClcbiAgfVxuXG4gIGdldE1hcFR5cGUoYSwgYikge1xuICAgIHJldHVybiAoXG4gICAgICB0aGlzLiNtYXBUeXBlcy5nZXQoYSk/LmdldChiKSB8fFxuICAgICAgKHRoaXMuI21hcFR5cGVzLmdldChhKSB8fCB0aGlzLiNtYXBUeXBlcy5zZXQoYSwgbmV3IE1hcCgpKS5nZXQoYSkpXG4gICAgICAgIC5zZXQoYiwgdGhpcy4jcGFyc2VUeXBlU3RyaW5nKGBtYXA8JHthfSwgJHtifT5gLCB0cnVlKSlcbiAgICAgICAgLmdldChiKVxuICAgIClcbiAgfVxuXG4gIGdldE9wdGlvbmFsVHlwZSh0eXBlKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMuI29wdGlvbmFsVHlwZXMuZ2V0KHR5cGUpIHx8XG4gICAgICB0aGlzLiNvcHRpb25hbFR5cGVzLnNldCh0eXBlLCB0aGlzLiNwYXJzZVR5cGVTdHJpbmcoYG9wdGlvbmFsPCR7dHlwZX0+YCwgdHJ1ZSkpLmdldCh0eXBlKVxuICAgIClcbiAgfVxuXG4gIGFzc2VydFR5cGUodHlwZW5hbWUsIHR5cGUsIHNpZ25hdHVyZSkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gdGhpcy4jcGFyc2VUeXBlU3RyaW5nKHR5cGVuYW1lLCB0cnVlKVxuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIGUubWVzc2FnZSA9IGBJbnZhbGlkICR7dHlwZX0gJyR7ZS51bmtub3duVHlwZSB8fCB0eXBlbmFtZX0nIGluICcke3NpZ25hdHVyZX0nYFxuICAgICAgdGhyb3cgZVxuICAgIH1cbiAgfVxuXG4gIGdldEZ1bmN0aW9uVHlwZSh0eXBlbmFtZSkge1xuICAgIGlmICh0eXBlbmFtZSA9PT0gJ2FzdCcpIHJldHVybiBhc3RUeXBlXG4gICAgY29uc3QgdCA9IHRoaXMuI3BhcnNlVHlwZVN0cmluZyh0eXBlbmFtZSwgdHJ1ZSlcbiAgICBpZiAodC5raW5kID09PSAnZHluJyAmJiB0LnZhbHVlVHlwZSkgdGhyb3cgbmV3IEVycm9yKGB0eXBlICcke3QubmFtZX0nIGlzIG5vdCBzdXBwb3J0ZWRgKVxuICAgIHJldHVybiB0XG4gIH1cblxuICByZWdpc3RlclR5cGUobmFtZSwgX2QpIHtcbiAgICBpZiAodGhpcy4jbG9ja2VkKSB0aHJvdyBuZXcgRXJyb3IoJ0Nhbm5vdCBtb2RpZnkgZnJvemVuIHJlZ2lzdHJ5JylcbiAgICBpZiAodHlwZW9mIG5hbWUgPT09ICdvYmplY3QnKSAoKF9kID0gbmFtZSksIChuYW1lID0gX2QuZnVsbE5hbWUgfHwgX2QubmFtZSB8fCBfZC5jdG9yPy5uYW1lKSlcbiAgICBpZiAodHlwZW9mIG5hbWUgPT09ICdzdHJpbmcnICYmIG5hbWVbMF0gPT09ICcuJykgbmFtZSA9IG5hbWUuc2xpY2UoMSlcbiAgICBpZiAodHlwZW9mIG5hbWUgIT09ICdzdHJpbmcnIHx8IG5hbWUubGVuZ3RoIDwgMiB8fCBSRVNFUlZFRC5oYXMobmFtZSkpIHtcbiAgICAgIHRocm93IGludmFsaWRUeXBlKGBuYW1lICcke25hbWV9JyBpcyBub3QgdmFsaWRgKVxuICAgIH1cblxuICAgIGlmICh0aGlzLm9iamVjdFR5cGVzLmhhcyhuYW1lKSkgdGhyb3cgaW52YWxpZFR5cGUoYHR5cGUgJyR7bmFtZX0nIGFscmVhZHkgcmVnaXN0ZXJlZGApXG5cbiAgICBjb25zdCB0eXBlID0gdGhpcy4jcGFyc2VUeXBlU3RyaW5nKG5hbWUsIGZhbHNlKVxuICAgIGlmICh0eXBlLmtpbmQgIT09ICdtZXNzYWdlJykgdGhyb3cgaW52YWxpZFR5cGUoYHR5cGUgJyR7bmFtZX0nIGlzIG5vdCB2YWxpZGApXG5cbiAgICBjb25zdCBkZWNsID0ge1xuICAgICAgbmFtZSxcbiAgICAgIHR5cGVUeXBlOiBuZXcgVHlwZShuYW1lKSxcbiAgICAgIHR5cGUsXG4gICAgICBjdG9yOiB0eXBlb2YgX2QgPT09ICdmdW5jdGlvbicgPyBfZCA6IF9kPy5jdG9yLFxuICAgICAgY29udmVydDogdHlwZW9mIF9kID09PSAnZnVuY3Rpb24nID8gdW5kZWZpbmVkIDogX2Q/LmNvbnZlcnQsXG4gICAgICBmaWVsZHM6XG4gICAgICAgIHR5cGVvZiBfZD8uc2NoZW1hID09PSAnb2JqZWN0J1xuICAgICAgICAgID8gdGhpcy4jbm9ybWFsaXplRmllbGRzKG5hbWUsIHRoaXMuI3JlZ2lzdGVyU2NoZW1hQXNUeXBlKG5hbWUsIF9kLnNjaGVtYSkpXG4gICAgICAgICAgOiB0aGlzLiNub3JtYWxpemVGaWVsZHMobmFtZSwgdHlwZW9mIF9kID09PSAnZnVuY3Rpb24nID8gdW5kZWZpbmVkIDogX2Q/LmZpZWxkcylcbiAgICB9XG5cbiAgICBpZiAodHlwZW9mIGRlY2wuY3RvciAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgaWYgKCFkZWNsLmZpZWxkcykgdGhyb3cgaW52YWxpZFR5cGUoYHR5cGUgJyR7bmFtZX0nIHJlcXVpcmVzIGEgY29uc3RydWN0b3Igb3IgZmllbGRzYClcbiAgICAgIE9iamVjdC5hc3NpZ24oZGVjbCwgdGhpcy4jY3JlYXRlRGVmYXVsdENvbnZlcnQobmFtZSwgZGVjbC5maWVsZHMpKVxuICAgIH1cblxuICAgIHRoaXMub2JqZWN0VHlwZXMuc2V0KG5hbWUsIE9iamVjdC5mcmVlemUoZGVjbCkpXG4gICAgdGhpcy5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3Iuc2V0KGRlY2wuY3RvciwgZGVjbClcbiAgICB0aGlzLnJlZ2lzdGVyRnVuY3Rpb25PdmVybG9hZChgdHlwZSgke25hbWV9KTogdHlwZWAsICgpID0+IGRlY2wudHlwZVR5cGUsIHthc3luYzogZmFsc2V9KVxuICAgIHJldHVybiBkZWNsXG4gIH1cblxuICAvKiogQHJldHVybnMge1R5cGVEZWNsYXJhdGlvbn0gKi9cbiAgI3BhcnNlVHlwZVN0cmluZyh0eXBlU3RyLCByZXF1aXJlS25vd25UeXBlcyA9IHRydWUpIHtcbiAgICBsZXQgbWF0Y2ggPSB0aGlzLiN0eXBlRGVjbGFyYXRpb25zLmdldCh0eXBlU3RyKVxuICAgIGlmIChtYXRjaCkgcmV0dXJuIG1hdGNoXG5cbiAgICBpZiAodHlwZW9mIHR5cGVTdHIgIT09ICdzdHJpbmcnIHx8ICF0eXBlU3RyLmxlbmd0aCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKGBJbnZhbGlkIHR5cGU6IG11c3QgYmUgYSBzdHJpbmdgKVxuICAgIH1cblxuICAgIG1hdGNoID0gdHlwZVN0ci5tYXRjaCgvXltBLVpdJC8pXG4gICAgaWYgKG1hdGNoKSByZXR1cm4gdGhpcy4jY3JlYXRlRGVjbGFyYXRpb24oX2NyZWF0ZVBsYWNlaG9sZGVyVHlwZSwgdHlwZVN0ciwgdHlwZVN0cilcblxuICAgIG1hdGNoID0gdHlwZVN0ci5tYXRjaCgvXihkeW58bGlzdHxtYXB8b3B0aW9uYWwpPCguKyk+JC8pXG4gICAgaWYgKCFtYXRjaCkge1xuICAgICAgaWYgKHJlcXVpcmVLbm93blR5cGVzKSB7XG4gICAgICAgIGNvbnN0IGVyciA9IG5ldyBFcnJvcihgVW5rbm93biB0eXBlOiAke3R5cGVTdHJ9YClcbiAgICAgICAgZXJyLnVua25vd25UeXBlID0gdHlwZVN0clxuICAgICAgICB0aHJvdyBlcnJcbiAgICAgIH1cbiAgICAgIHJldHVybiB0aGlzLiNjcmVhdGVEZWNsYXJhdGlvbihfY3JlYXRlTWVzc2FnZVR5cGUsIHR5cGVTdHIsIHR5cGVTdHIpXG4gICAgfVxuXG4gICAgY29uc3Qga2luZCA9IG1hdGNoWzFdXG4gICAgY29uc3QgaW5uZXIgPSBtYXRjaFsyXS50cmltKClcbiAgICBzd2l0Y2ggKGtpbmQpIHtcbiAgICAgIGNhc2UgJ2R5bic6IHtcbiAgICAgICAgY29uc3QgdHlwZSA9IHRoaXMuI3BhcnNlVHlwZVN0cmluZyhpbm5lciwgcmVxdWlyZUtub3duVHlwZXMpLndyYXBwZWRUeXBlXG4gICAgICAgIHRoaXMuI3R5cGVEZWNsYXJhdGlvbnMuc2V0KHR5cGUubmFtZSwgdHlwZSlcbiAgICAgICAgcmV0dXJuIHR5cGVcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2xpc3QnOiB7XG4gICAgICAgIGNvbnN0IHZUeXBlID0gdGhpcy4jcGFyc2VUeXBlU3RyaW5nKGlubmVyLCByZXF1aXJlS25vd25UeXBlcylcbiAgICAgICAgcmV0dXJuIHRoaXMuI2NyZWF0ZURlY2xhcmF0aW9uKF9jcmVhdGVMaXN0VHlwZSwgYGxpc3Q8JHt2VHlwZX0+YCwgdlR5cGUpXG4gICAgICB9XG4gICAgICBjYXNlICdtYXAnOiB7XG4gICAgICAgIGNvbnN0IHBhcnRzID0gc3BsaXRCeUNvbW1hKGlubmVyKVxuICAgICAgICBpZiAocGFydHMubGVuZ3RoICE9PSAyKSB0aHJvdyBuZXcgRXJyb3IoYEludmFsaWQgbWFwIHR5cGU6ICR7dHlwZVN0cn1gKVxuICAgICAgICBjb25zdCBrVHlwZSA9IHRoaXMuI3BhcnNlVHlwZVN0cmluZyhwYXJ0c1swXSwgcmVxdWlyZUtub3duVHlwZXMpXG4gICAgICAgIGNvbnN0IHZUeXBlID0gdGhpcy4jcGFyc2VUeXBlU3RyaW5nKHBhcnRzWzFdLCByZXF1aXJlS25vd25UeXBlcylcbiAgICAgICAgcmV0dXJuIHRoaXMuI2NyZWF0ZURlY2xhcmF0aW9uKF9jcmVhdGVNYXBUeXBlLCBgbWFwPCR7a1R5cGV9LCAke3ZUeXBlfT5gLCBrVHlwZSwgdlR5cGUpXG4gICAgICB9XG4gICAgICBjYXNlICdvcHRpb25hbCc6IHtcbiAgICAgICAgY29uc3QgdlR5cGUgPSB0aGlzLiNwYXJzZVR5cGVTdHJpbmcoaW5uZXIsIHJlcXVpcmVLbm93blR5cGVzKVxuICAgICAgICByZXR1cm4gdGhpcy4jY3JlYXRlRGVjbGFyYXRpb24oX2NyZWF0ZU9wdGlvbmFsVHlwZSwgYG9wdGlvbmFsPCR7dlR5cGV9PmAsIHZUeXBlKVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gICNjcmVhdGVEZWNsYXJhdGlvbihjcmVhdG9yLCBrZXksIC4uLmFyZ3MpIHtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy4jdHlwZURlY2xhcmF0aW9ucy5nZXQoa2V5KSB8fCB0aGlzLiN0eXBlRGVjbGFyYXRpb25zLnNldChrZXksIGNyZWF0b3IoLi4uYXJncykpLmdldChrZXkpXG4gICAgKVxuICB9XG5cbiAgZmluZE1hY3JvKG5hbWUsIGhhc1JlY2VpdmVyLCBhcmdMZW4pIHtcbiAgICByZXR1cm4gdGhpcy5mdW5jdGlvbkNhbmRpZGF0ZXMoaGFzUmVjZWl2ZXIsIG5hbWUsIGFyZ0xlbikubWFjcm9cbiAgfVxuXG4gIGZpbmRVbmFyeU92ZXJsb2FkKG9wLCBsZWZ0KSB7XG4gICAgcmV0dXJuIHRoaXMub3BlcmF0b3JDYW5kaWRhdGVzKG9wKS5maW5kVW5hcnlPdmVybG9hZChsZWZ0KVxuICB9XG5cbiAgZmluZEJpbmFyeU92ZXJsb2FkKG9wLCBsZWZ0LCByaWdodCkge1xuICAgIHJldHVybiB0aGlzLm9wZXJhdG9yQ2FuZGlkYXRlcyhvcCkuZmluZEJpbmFyeU92ZXJsb2FkKGxlZnQsIHJpZ2h0KVxuICB9XG5cbiAgI3RvQ2VsRmllbGRUeXBlKGZpZWxkKSB7XG4gICAgaWYgKHR5cGVvZiBmaWVsZCA9PT0gJ3N0cmluZycpIHJldHVybiB7dHlwZTogZmllbGR9XG4gICAgaWYgKGZpZWxkLmlkKSByZXR1cm4gcHJvdG9idWZqc0ZpZWxkVG9DZWxUeXBlKGZpZWxkKVxuICAgIHJldHVybiBmaWVsZFxuICB9XG5cbiAgI3RvQ2VsRmllbGREZWNsYXJhdGlvbih0eXBlbmFtZSwgZmllbGRzLCBrLCByZXF1aXJlS25vd25UeXBlcyA9IGZhbHNlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGZpZWxkID0gdGhpcy4jdG9DZWxGaWVsZFR5cGUoZmllbGRzW2tdKVxuICAgICAgaWYgKHR5cGVvZiBmaWVsZD8udHlwZSAhPT0gJ3N0cmluZycpIHRocm93IG5ldyBFcnJvcihgdW5zdXBwb3J0ZWQgZGVjbGFyYXRpb25gKVxuICAgICAgcmV0dXJuIHRoaXMuI3BhcnNlVHlwZVN0cmluZyhmaWVsZC50eXBlLCByZXF1aXJlS25vd25UeXBlcylcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICBlLm1lc3NhZ2UgPVxuICAgICAgICBgRmllbGQgJyR7a30nIGluIHR5cGUgJyR7dHlwZW5hbWV9JyBoYXMgdW5zdXBwb3J0ZWQgZGVjbGFyYXRpb246IGAgK1xuICAgICAgICBgJHtKU09OLnN0cmluZ2lmeShmaWVsZHNba10pfWBcbiAgICAgIHRocm93IGVcbiAgICB9XG4gIH1cblxuICAjbm9ybWFsaXplRmllbGRzKHR5cGVuYW1lLCBmaWVsZHMpIHtcbiAgICBpZiAoIWZpZWxkcykgcmV0dXJuXG4gICAgY29uc3QgYWxsID0gT2JqZWN0LmNyZWF0ZShudWxsKVxuICAgIGZvciAoY29uc3QgayBvZiBvYmpLZXlzKGZpZWxkcykpIGFsbFtrXSA9IHRoaXMuI3RvQ2VsRmllbGREZWNsYXJhdGlvbih0eXBlbmFtZSwgZmllbGRzLCBrKVxuICAgIHJldHVybiBhbGxcbiAgfVxuXG4gICNjcmVhdGVEZWZhdWx0Q29udmVydChuYW1lLCBmaWVsZHMpIHtcbiAgICBjb25zdCBrZXlzID0gb2JqS2V5cyhmaWVsZHMpXG5cbiAgICBjb25zdCBjb252ZXJzaW9ucyA9IE9iamVjdC5jcmVhdGUobnVsbClcbiAgICBmb3IgKGNvbnN0IGsgb2Yga2V5cykge1xuICAgICAgY29uc3QgdHlwZSA9IGZpZWxkc1trXVxuICAgICAgY29uc3QgZGVjbCA9IHR5cGUua2luZCA9PT0gJ21lc3NhZ2UnICYmIHRoaXMub2JqZWN0VHlwZXMuZ2V0KHR5cGUubmFtZSlcbiAgICAgIGlmIChkZWNsID09PSBmYWxzZSkgY29udmVyc2lvbnNba10gPSBmYWxzZVxuICAgICAgZWxzZSBjb252ZXJzaW9uc1trXSA9IGRlY2wuY29udmVydCA/IGRlY2wgOiBmYWxzZVxuICAgIH1cblxuICAgIGNvbnN0IEN0b3IgPSB7XG4gICAgICBbbmFtZV06IGNsYXNzIGV4dGVuZHMgTWFwIHtcbiAgICAgICAgI3Jhd1xuICAgICAgICBjb25zdHJ1Y3Rvcih2KSB7XG4gICAgICAgICAgc3VwZXIoKVxuICAgICAgICAgIHRoaXMuI3JhdyA9IHZcbiAgICAgICAgfVxuXG4gICAgICAgIFtTeW1ib2wuaXRlcmF0b3JdKCkge1xuICAgICAgICAgIGlmICh0aGlzLnNpemUgIT09IGtleXMubGVuZ3RoKSBmb3IgKGNvbnN0IGsgb2Yga2V5cykgdGhpcy5nZXQoaylcbiAgICAgICAgICByZXR1cm4gc3VwZXJbU3ltYm9sLml0ZXJhdG9yXSgpXG4gICAgICAgIH1cblxuICAgICAgICBnZXQoZmllbGQpIHtcbiAgICAgICAgICBsZXQgdiA9IHN1cGVyLmdldChmaWVsZClcbiAgICAgICAgICBpZiAodiAhPT0gdW5kZWZpbmVkIHx8IHRoaXMuaGFzKGZpZWxkKSkgcmV0dXJuIHZcblxuICAgICAgICAgIGNvbnN0IGRlYyA9IGNvbnZlcnNpb25zW2ZpZWxkXVxuICAgICAgICAgIGlmIChkZWMgPT09IHVuZGVmaW5lZCkgcmV0dXJuXG5cbiAgICAgICAgICB2ID0gdGhpcy4jcmF3IGluc3RhbmNlb2YgTWFwID8gdGhpcy4jcmF3LmdldChmaWVsZCkgOiB0aGlzLiNyYXc/LltmaWVsZF1cbiAgICAgICAgICBpZiAoZGVjICYmIHYgJiYgdHlwZW9mIHYgPT09ICdvYmplY3QnKSB7XG4gICAgICAgICAgICBzd2l0Y2ggKHYuY29uc3RydWN0b3IpIHtcbiAgICAgICAgICAgICAgY2FzZSB1bmRlZmluZWQ6XG4gICAgICAgICAgICAgIGNhc2UgT2JqZWN0OlxuICAgICAgICAgICAgICBjYXNlIE1hcDpcbiAgICAgICAgICAgICAgICB2ID0gZGVjLmNvbnZlcnQodilcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgcmV0dXJuIChzdXBlci5zZXQoZmllbGQsIHYpLCB2KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVtuYW1lXVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGN0b3I6IEN0b3IsXG4gICAgICBjb252ZXJ0KHYpIHtcbiAgICAgICAgaWYgKCF2KSByZXR1cm5cbiAgICAgICAgaWYgKHYuY29uc3RydWN0b3IgPT09IEN0b3IpIHJldHVybiB2XG4gICAgICAgIHJldHVybiBuZXcgQ3Rvcih2KVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNsb25lKG9wdHMpIHtcbiAgICB0aGlzLiNsb2NrZWQgPSB0cnVlXG4gICAgcmV0dXJuIG5ldyBSZWdpc3RyeSh7XG4gICAgICBwYXJlbnQ6IHRoaXMsXG4gICAgICB1bmxpc3RlZFZhcmlhYmxlc0FyZUR5bjogb3B0cy51bmxpc3RlZFZhcmlhYmxlc0FyZUR5bixcbiAgICAgIGVuYWJsZU9wdGlvbmFsVHlwZXM6IG9wdHMuZW5hYmxlT3B0aW9uYWxUeXBlc1xuICAgIH0pXG4gIH1cblxuICBnZXREZWZpbml0aW9ucygpIHtcbiAgICBjb25zdCB2YXJpYWJsZXMgPSBbXVxuICAgIGNvbnN0IGZ1bmN0aW9ucyA9IFtdXG4gICAgZm9yIChjb25zdCBbLCB2YXJEZWNsXSBvZiB0aGlzLnZhcmlhYmxlcykge1xuICAgICAgaWYgKCF2YXJEZWNsKSBjb250aW51ZVxuICAgICAgdmFyaWFibGVzLnB1c2goe1xuICAgICAgICBuYW1lOiB2YXJEZWNsLm5hbWUsXG4gICAgICAgIGRlc2NyaXB0aW9uOiB2YXJEZWNsLmRlc2NyaXB0aW9uIHx8IG51bGwsXG4gICAgICAgIHR5cGU6IHZhckRlY2wudHlwZS5uYW1lXG4gICAgICB9KVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgZGVjbCBvZiB0aGlzLiNnZXRGdW5jdGlvbnMoKSkge1xuICAgICAgZnVuY3Rpb25zLnB1c2goe1xuICAgICAgICBzaWduYXR1cmU6IGRlY2wuc2lnbmF0dXJlLFxuICAgICAgICBuYW1lOiBkZWNsLm5hbWUsXG4gICAgICAgIGRlc2NyaXB0aW9uOiBkZWNsLmRlc2NyaXB0aW9uLFxuICAgICAgICByZWNlaXZlclR5cGU6IGRlY2wucmVjZWl2ZXJUeXBlID8gZGVjbC5yZWNlaXZlclR5cGUubmFtZSA6IG51bGwsXG4gICAgICAgIHJldHVyblR5cGU6IGRlY2wucmV0dXJuVHlwZS5uYW1lLFxuICAgICAgICBwYXJhbXM6IGRlY2wucGFyYW1zLm1hcCgocCkgPT4gKHtcbiAgICAgICAgICBuYW1lOiBwLm5hbWUsXG4gICAgICAgICAgdHlwZTogcC50eXBlLm5hbWUsXG4gICAgICAgICAgZGVzY3JpcHRpb246IHAuZGVzY3JpcHRpb25cbiAgICAgICAgfSkpXG4gICAgICB9KVxuICAgIH1cblxuICAgIHJldHVybiB7dmFyaWFibGVzLCBmdW5jdGlvbnN9XG4gIH1cblxuICAjcGFyc2VTaWduYXR1cmUoc2lnbmF0dXJlKSB7XG4gICAgaWYgKHR5cGVvZiBzaWduYXR1cmUgIT09ICdzdHJpbmcnKSB0aHJvdyBuZXcgRXJyb3IoJ0ludmFsaWQgc2lnbmF0dXJlOiBtdXN0IGJlIGEgc3RyaW5nJylcbiAgICBjb25zdCBtYXRjaCA9IHNpZ25hdHVyZS5tYXRjaCgvXig/OihbYS16QS1aMC05Ljw+XSspXFwuKT8oXFx3KylcXCgoW14pXSopXFwpOiguKikkLylcbiAgICBpZiAoIW1hdGNoKSB0aHJvdyBuZXcgRXJyb3IoYEludmFsaWQgc2lnbmF0dXJlOiAke3NpZ25hdHVyZX1gKVxuICAgIGNvbnN0IHJldHVyblR5cGUgPSBtYXRjaFs0XS50cmltKClcbiAgICBpZiAoIXJldHVyblR5cGUpIHRocm93IG5ldyBFcnJvcihgSW52YWxpZCBzaWduYXR1cmU6ICR7c2lnbmF0dXJlfWApXG4gICAgcmV0dXJuIHtcbiAgICAgIHJlY2VpdmVyVHlwZTogbWF0Y2hbMV0gfHwgbnVsbCxcbiAgICAgIG5hbWU6IG1hdGNoWzJdLFxuICAgICAgYXJnVHlwZXM6IHNwbGl0QnlDb21tYShtYXRjaFszXSksXG4gICAgICByZXR1cm5UeXBlXG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEBwYXJhbSB7RnVuY3Rpb25EZWNsYXJhdGlvbn0gYVxuICAgKiBAcGFyYW0ge0Z1bmN0aW9uRGVjbGFyYXRpb259IGJcbiAgICovXG4gICNmdW5jdGlvblNpZ25hdHVyZU92ZXJsYXBzKGEsIGIpIHtcbiAgICBpZiAoYS5uYW1lICE9PSBiLm5hbWUpIHJldHVybiBmYWxzZVxuICAgIGlmIChhLmFyZ1R5cGVzLmxlbmd0aCAhPT0gYi5hcmdUeXBlcy5sZW5ndGgpIHJldHVybiBmYWxzZVxuICAgIGlmICgoYS5yZWNlaXZlclR5cGUgfHwgYi5yZWNlaXZlclR5cGUpICYmICghYS5yZWNlaXZlclR5cGUgfHwgIWIucmVjZWl2ZXJUeXBlKSkgcmV0dXJuIGZhbHNlXG5cbiAgICBjb25zdCBpc0RpZmZlcmVudFJlY2VpdmVyID1cbiAgICAgIGEucmVjZWl2ZXJUeXBlICE9PSBiLnJlY2VpdmVyVHlwZSAmJiBhLnJlY2VpdmVyVHlwZSAhPT0gZHluVHlwZSAmJiBiLnJlY2VpdmVyVHlwZSAhPT0gZHluVHlwZVxuXG4gICAgcmV0dXJuIChcbiAgICAgICFpc0RpZmZlcmVudFJlY2VpdmVyICYmXG4gICAgICAoYi5tYWNybyB8fFxuICAgICAgICBhLm1hY3JvIHx8XG4gICAgICAgIGIuYXJnVHlwZXMuZXZlcnkoKHQsIGkpID0+IHtcbiAgICAgICAgICBjb25zdCBvID0gYS5hcmdUeXBlc1tpXVxuICAgICAgICAgIHJldHVybiB0ID09PSBvIHx8IHQgPT09IGR5blR5cGUgfHwgbyA9PT0gZHluVHlwZVxuICAgICAgICB9KSlcbiAgICApXG4gIH1cblxuICAvKiogQHBhcmFtIHtGdW5jdGlvbkRlY2xhcmF0aW9ufSBuZXdEZWMgKi9cbiAgI2NoZWNrT3ZlcmxhcHBpbmdTaWduYXR1cmVzKG5ld0RlYykge1xuICAgIGZvciAoY29uc3QgZGVjbCBvZiB0aGlzLiNmdW5jdGlvbkNhbmRpZGF0ZXMobmV3RGVjLnBhcnRpdGlvbktleSkpIHtcbiAgICAgIGlmICghdGhpcy4jZnVuY3Rpb25TaWduYXR1cmVPdmVybGFwcyhkZWNsLCBuZXdEZWMpKSBjb250aW51ZVxuICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICBgRnVuY3Rpb24gc2lnbmF0dXJlICcke25ld0RlYy5zaWduYXR1cmV9JyBvdmVybGFwcyB3aXRoIGV4aXN0aW5nIG92ZXJsb2FkICcke2RlY2wuc2lnbmF0dXJlfScuYFxuICAgICAgKVxuICAgIH1cbiAgfVxuXG4gICNub3JtYWxpemVQYXJhbShpLCBhVHlwZSwgcGFyYW0pIHtcbiAgICBpZiAoIXBhcmFtKSByZXR1cm4ge3R5cGU6IHRoaXMuZ2V0RnVuY3Rpb25UeXBlKGFUeXBlKSwgbmFtZTogYGFyZyR7aX1gLCBkZXNjcmlwdGlvbjogbnVsbH1cblxuICAgIGNvbnN0IHR5cGUgPSBwYXJhbS50eXBlIHx8IGFUeXBlXG4gICAgaWYgKCF0eXBlKSB0aHJvdyBuZXcgRXJyb3IoYHBhcmFtc1ske2l9XS50eXBlIGlzIHJlcXVpcmVkYClcbiAgICBpZiAoYVR5cGUgJiYgdHlwZSAhPT0gYVR5cGUpIHRocm93IG5ldyBFcnJvcihgcGFyYW1zWyR7aX1dLnR5cGUgbm90IGVxdWFsIHRvIHNpZ25hdHVyZSB0eXBlYClcbiAgICByZXR1cm4ge1xuICAgICAgbmFtZTogcGFyYW0ubmFtZSB8fCBgYXJnJHtpfWAsXG4gICAgICB0eXBlOiB0aGlzLmdldEZ1bmN0aW9uVHlwZSh0eXBlKSxcbiAgICAgIGRlc2NyaXB0aW9uOiBwYXJhbS5kZXNjcmlwdGlvbiA/PyBudWxsXG4gICAgfVxuICB9XG5cbiAgcmVnaXN0ZXJGdW5jdGlvbk92ZXJsb2FkKHMsIGhhbmRsZXIsIG9wdHMpIHtcbiAgICBpZiAodGhpcy4jbG9ja2VkKSB0aHJvdyBuZXcgRXJyb3IoJ0Nhbm5vdCBtb2RpZnkgZnJvemVuIHJlZ2lzdHJ5JylcbiAgICBpZiAodHlwZW9mIHMgPT09ICdvYmplY3QnKSBvcHRzID0gc1xuICAgIGVsc2UgaWYgKHR5cGVvZiBoYW5kbGVyID09PSAnb2JqZWN0Jykgb3B0cyA9IGhhbmRsZXJcbiAgICBlbHNlIGlmICghb3B0cykgb3B0cyA9IHt9XG5cbiAgICBjb25zdCBzaWcgPSB0eXBlb2YgcyA9PT0gJ3N0cmluZycgPyBzIDogKG9wdHMuc2lnbmF0dXJlID8/IHVuZGVmaW5lZClcbiAgICBjb25zdCBwYXJzZWQgPSBzaWcgIT09IHVuZGVmaW5lZCA/IHRoaXMuI3BhcnNlU2lnbmF0dXJlKHNpZykgOiB1bmRlZmluZWRcbiAgICBjb25zdCBuYW1lID0gcGFyc2VkPy5uYW1lIHx8IG9wdHMubmFtZVxuICAgIGNvbnN0IHJlY2VpdmVyVHlwZSA9IHBhcnNlZD8ucmVjZWl2ZXJUeXBlIHx8IG9wdHMucmVjZWl2ZXJUeXBlXG4gICAgY29uc3QgYXJnVHlwZXMgPSBwYXJzZWQ/LmFyZ1R5cGVzXG4gICAgY29uc3QgcmV0dXJuVHlwZSA9IHBhcnNlZD8ucmV0dXJuVHlwZSB8fCBvcHRzLnJldHVyblR5cGVcbiAgICBjb25zdCBwYXJhbXMgPSBvcHRzLnBhcmFtc1xuICAgIGhhbmRsZXIgPSB0eXBlb2YgaGFuZGxlciA9PT0gJ2Z1bmN0aW9uJyA/IGhhbmRsZXIgOiBvcHRzLmhhbmRsZXJcblxuICAgIGxldCBkZWNcbiAgICB0cnkge1xuICAgICAgaWYgKCFuYW1lKSB0aHJvdyBuZXcgRXJyb3IoYHNpZ25hdHVyZSBvciBuYW1lIGFyZSByZXF1aXJlZGApXG4gICAgICBpZiAoIXJldHVyblR5cGUpIHRocm93IG5ldyBFcnJvcihgbXVzdCBoYXZlIGEgcmV0dXJuVHlwZWApXG5cbiAgICAgIGlmIChwYXJhbXMpIHtcbiAgICAgICAgaWYgKGFyZ1R5cGVzICYmIHBhcmFtcy5sZW5ndGggIT09IGFyZ1R5cGVzLmxlbmd0aCkge1xuICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgbWlzbWF0Y2hlZCBsZW5ndGggaW4gcGFyYW1zIGFuZCBhcmdzIGluIHNpZ25hdHVyZWApXG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoIWFyZ1R5cGVzKSB0aHJvdyBuZXcgRXJyb3IoYHNpZ25hdHVyZSBvciBwYXJhbXMgYXJlIHJlcXVpcmVkYClcblxuICAgICAgZGVjID0gbmV3IEZ1bmN0aW9uRGVjbGFyYXRpb24oe1xuICAgICAgICBuYW1lLFxuICAgICAgICBhc3luYzogb3B0cz8uYXN5bmMsXG4gICAgICAgIHJlY2VpdmVyVHlwZTogcmVjZWl2ZXJUeXBlID8gdGhpcy5nZXRUeXBlKHJlY2VpdmVyVHlwZSkgOiBudWxsLFxuICAgICAgICByZXR1cm5UeXBlOiB0aGlzLmdldFR5cGUocmV0dXJuVHlwZSksXG4gICAgICAgIGhhbmRsZXIsXG4gICAgICAgIGRlc2NyaXB0aW9uOiBvcHRzLmRlc2NyaXB0aW9uLFxuICAgICAgICBwYXJhbXM6IChhcmdUeXBlcyB8fCBwYXJhbXMpLm1hcCgoXywgaSkgPT5cbiAgICAgICAgICB0aGlzLiNub3JtYWxpemVQYXJhbShpLCBhcmdUeXBlcz8uW2ldLCBwYXJhbXM/LltpXSlcbiAgICAgICAgKVxuICAgICAgfSlcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICBpZiAodHlwZW9mIHNpZyA9PT0gJ3N0cmluZycpIGUubWVzc2FnZSA9IGBJbnZhbGlkIGZ1bmN0aW9uIGRlY2xhcmF0aW9uICcke3NpZ30nOiAke2UubWVzc2FnZX1gXG4gICAgICBlbHNlIGlmIChuYW1lKSBlLm1lc3NhZ2UgPSBgSW52YWxpZCBmdW5jdGlvbiBkZWNsYXJhdGlvbiAnJHtuYW1lfSc6ICR7ZS5tZXNzYWdlfWBcbiAgICAgIGVsc2UgZS5tZXNzYWdlID0gYEludmFsaWQgZnVuY3Rpb24gZGVjbGFyYXRpb246ICR7ZS5tZXNzYWdlfWBcbiAgICAgIHRocm93IGVcbiAgICB9XG5cbiAgICB0aGlzLiNjaGVja092ZXJsYXBwaW5nU2lnbmF0dXJlcyhkZWMpXG4gICAgdGhpcy4jcHVzaEZ1bmN0aW9uKGRlYylcbiAgfVxuXG4gIHJlZ2lzdGVyT3BlcmF0b3JPdmVybG9hZChzdHJpbmcsIGhhbmRsZXIsIG9wdHMpIHtcbiAgICAvLyBQYXJzZSB3aXRoIG9wdGlvbmFsIHJldHVybiB0eXBlOiBcIlZlY3RvciArIFZlY3RvcjogVmVjdG9yXCIgb3IgXCJWZWN0b3IgKyBWZWN0b3JcIlxuICAgIGNvbnN0IHVuYXJ5UGFydHMgPSBzdHJpbmcubWF0Y2goL14oWy0hXSkoW1xcdy48Pl0rKSg/OjpcXHMqKFtcXHcuPD5dKykpPyQvKVxuICAgIGlmICh1bmFyeVBhcnRzKSB7XG4gICAgICBjb25zdCBbLCBvcCwgb3BlcmFuZFR5cGUsIHJldHVyblR5cGVdID0gdW5hcnlQYXJ0c1xuICAgICAgcmV0dXJuIHRoaXMudW5hcnlPdmVybG9hZChvcCwgb3BlcmFuZFR5cGUsIGhhbmRsZXIsIHJldHVyblR5cGUsIG9wdHM/LmFzeW5jKVxuICAgIH1cblxuICAgIGNvbnN0IHBhcnRzID0gc3RyaW5nLm1hdGNoKFxuICAgICAgL14oW1xcdy48Pl0rKSAoWy0rKiUvXXw9PXwhPXw8fDw9fD58Pj18aW4pIChbXFx3Ljw+XSspKD86OlxccyooW1xcdy48Pl0rKSk/JC9cbiAgICApXG4gICAgaWYgKCFwYXJ0cykgdGhyb3cgbmV3IEVycm9yKGBPcGVyYXRvciBvdmVybG9hZCBpbnZhbGlkOiAke3N0cmluZ31gKVxuICAgIGNvbnN0IFssIGxlZnRUeXBlLCBvcCwgcmlnaHRUeXBlLCByZXR1cm5UeXBlXSA9IHBhcnRzXG4gICAgcmV0dXJuIHRoaXMuYmluYXJ5T3ZlcmxvYWQobGVmdFR5cGUsIG9wLCByaWdodFR5cGUsIGhhbmRsZXIsIHJldHVyblR5cGUpXG4gIH1cblxuICB1bmFyeU92ZXJsb2FkKG9wLCB0eXBlU3RyLCBoYW5kbGVyLCByZXR1cm5UeXBlU3RyLCBhc3luYykge1xuICAgIGlmICh0aGlzLiNsb2NrZWQpIHRocm93IG5ldyBFcnJvcignQ2Fubm90IG1vZGlmeSBmcm96ZW4gcmVnaXN0cnknKVxuICAgIGNvbnN0IGxlZnRUeXBlID0gdGhpcy5hc3NlcnRUeXBlKHR5cGVTdHIsICd0eXBlJywgYCR7b3B9JHt0eXBlU3RyfWApXG4gICAgY29uc3QgcmV0dXJuVHlwZSA9IHRoaXMuYXNzZXJ0VHlwZShcbiAgICAgIHJldHVyblR5cGVTdHIgfHwgdHlwZVN0cixcbiAgICAgICdyZXR1cm4gdHlwZScsXG4gICAgICBgJHtvcH0ke3R5cGVTdHJ9OiAke3JldHVyblR5cGVTdHIgfHwgdHlwZVN0cn1gXG4gICAgKVxuXG4gICAgY29uc3QgZCA9IG5ldyBPcGVyYXRvckRlY2xhcmF0aW9uKHtvcDogYCR7b3B9X2AsIGxlZnRUeXBlLCByZXR1cm5UeXBlLCBoYW5kbGVyLCBhc3luY30pXG4gICAgdGhpcy4jcHVzaE9wZXJhdG9yKHRoaXMuI2Fzc2VydE92ZXJsb2FkKGQpKVxuICB9XG5cbiAgI2hhc092ZXJsb2FkKGQpIHtcbiAgICBmb3IgKGNvbnN0IG8gb2YgdGhpcy5vcGVyYXRvckNhbmRpZGF0ZXMoZC5vcGVyYXRvcikpIGlmIChkLmVxdWFscyhvKSkgcmV0dXJuIHRydWVcbiAgICByZXR1cm4gZmFsc2VcbiAgfVxuXG4gICNhc3NlcnRPdmVybG9hZChkZWNsKSB7XG4gICAgaWYgKCF0aGlzLiNoYXNPdmVybG9hZChkZWNsKSkgcmV0dXJuIGRlY2xcbiAgICB0aHJvdyBuZXcgRXJyb3IoYE9wZXJhdG9yIG92ZXJsb2FkIGFscmVhZHkgcmVnaXN0ZXJlZDogJHtkZWNsLnNpZ25hdHVyZX1gKVxuICB9XG5cbiAgYmluYXJ5T3ZlcmxvYWQobGVmdFR5cGVTdHIsIG9wLCByaWdodFR5cGVTdHIsIGhhbmRsZXIsIHJldHVyblR5cGVTdHIsIGFzeW5jKSB7XG4gICAgaWYgKHRoaXMuI2xvY2tlZCkgdGhyb3cgbmV3IEVycm9yKCdDYW5ub3QgbW9kaWZ5IGZyb3plbiByZWdpc3RyeScpXG4gICAgcmV0dXJuVHlwZVN0ciA/Pz0gaXNSZWxhdGlvbmFsLmhhcyhvcCkgPyAnYm9vbCcgOiBsZWZ0VHlwZVN0clxuXG4gICAgY29uc3Qgc2lnID0gYCR7bGVmdFR5cGVTdHJ9ICR7b3B9ICR7cmlnaHRUeXBlU3RyfTogJHtyZXR1cm5UeXBlU3RyfWBcbiAgICBsZXQgbGVmdFR5cGUgPSB0aGlzLmFzc2VydFR5cGUobGVmdFR5cGVTdHIsICdsZWZ0IHR5cGUnLCBzaWcpXG4gICAgbGV0IHJpZ2h0VHlwZSA9IHRoaXMuYXNzZXJ0VHlwZShyaWdodFR5cGVTdHIsICdyaWdodCB0eXBlJywgc2lnKVxuICAgIGNvbnN0IHJldHVyblR5cGUgPSB0aGlzLmFzc2VydFR5cGUocmV0dXJuVHlwZVN0ciwgJ3JldHVybiB0eXBlJywgc2lnKVxuXG4gICAgLy8gUmVnaXN0ZXIgYm90aCB0eXBlcyBhcyB3cmFwcGVkIHdpdGggZHluPD4gaWYgb25lIG9mIHRoZW0gaXMgd3JhcHBlZFxuICAgIGlmIChsZWZ0VHlwZS5raW5kID09PSAnZHluJyAmJiBsZWZ0VHlwZS52YWx1ZVR5cGUpIHJpZ2h0VHlwZSA9IHJpZ2h0VHlwZS53cmFwcGVkVHlwZVxuICAgIGVsc2UgaWYgKHJpZ2h0VHlwZS5raW5kID09PSAnZHluJyAmJiByaWdodFR5cGUudmFsdWVUeXBlKSBsZWZ0VHlwZSA9IGxlZnRUeXBlLndyYXBwZWRUeXBlXG5cbiAgICBpZiAoaXNSZWxhdGlvbmFsLmhhcyhvcCkgJiYgcmV0dXJuVHlwZS50eXBlICE9PSAnYm9vbCcpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihgQ29tcGFyaXNvbiBvcGVyYXRvciAnJHtvcH0nIG11c3QgcmV0dXJuICdib29sJywgZ290ICcke3JldHVyblR5cGUudHlwZX0nYClcbiAgICB9XG5cbiAgICBjb25zdCBkZWMgPSBuZXcgT3BlcmF0b3JEZWNsYXJhdGlvbih7b3AsIGxlZnRUeXBlLCByaWdodFR5cGUsIHJldHVyblR5cGUsIGhhbmRsZXIsIGFzeW5jfSlcbiAgICBpZiAoZGVjLmhhc1BsYWNlaG9sZGVyVHlwZSAmJiAhKHJpZ2h0VHlwZS5oYXNQbGFjZWhvbGRlclR5cGUgJiYgbGVmdFR5cGUuaGFzUGxhY2Vob2xkZXJUeXBlKSkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICBgT3BlcmF0b3Igb3ZlcmxvYWQgd2l0aCBwbGFjZWhvbGRlcnMgbXVzdCB1c2UgdGhlbSBpbiBib3RoIGxlZnQgYW5kIHJpZ2h0IHR5cGVzOiAke3NpZ31gXG4gICAgICApXG4gICAgfVxuXG4gICAgdGhpcy4jYXNzZXJ0T3ZlcmxvYWQoZGVjKVxuICAgIGlmIChvcCA9PT0gJz09Jykge1xuICAgICAgY29uc3QgZGVjbGFyYXRpb25zID0gW1xuICAgICAgICBuZXcgT3BlcmF0b3JEZWNsYXJhdGlvbih7XG4gICAgICAgICAgb3A6ICchPScsXG4gICAgICAgICAgbGVmdFR5cGUsXG4gICAgICAgICAgcmlnaHRUeXBlLFxuICAgICAgICAgIGhhbmRsZXIoYSwgYiwgYXN0LCBldikge1xuICAgICAgICAgICAgcmV0dXJuICFoYW5kbGVyKGEsIGIsIGFzdCwgZXYpXG4gICAgICAgICAgfSxcbiAgICAgICAgICByZXR1cm5UeXBlLFxuICAgICAgICAgIGFzeW5jXG4gICAgICAgIH0pXG4gICAgICBdXG5cbiAgICAgIGlmIChsZWZ0VHlwZSAhPT0gcmlnaHRUeXBlKSB7XG4gICAgICAgIGRlY2xhcmF0aW9ucy5wdXNoKFxuICAgICAgICAgIG5ldyBPcGVyYXRvckRlY2xhcmF0aW9uKHtcbiAgICAgICAgICAgIG9wOiAnPT0nLFxuICAgICAgICAgICAgbGVmdFR5cGU6IHJpZ2h0VHlwZSxcbiAgICAgICAgICAgIHJpZ2h0VHlwZTogbGVmdFR5cGUsXG4gICAgICAgICAgICBoYW5kbGVyKGEsIGIsIGFzdCwgZXYpIHtcbiAgICAgICAgICAgICAgcmV0dXJuIGhhbmRsZXIoYiwgYSwgYXN0LCBldilcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICByZXR1cm5UeXBlLFxuICAgICAgICAgICAgYXN5bmNcbiAgICAgICAgICB9KSxcbiAgICAgICAgICBuZXcgT3BlcmF0b3JEZWNsYXJhdGlvbih7XG4gICAgICAgICAgICBvcDogJyE9JyxcbiAgICAgICAgICAgIGxlZnRUeXBlOiByaWdodFR5cGUsXG4gICAgICAgICAgICByaWdodFR5cGU6IGxlZnRUeXBlLFxuICAgICAgICAgICAgaGFuZGxlcihhLCBiLCBhc3QsIGV2KSB7XG4gICAgICAgICAgICAgIHJldHVybiAhaGFuZGxlcihiLCBhLCBhc3QsIGV2KVxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHJldHVyblR5cGUsXG4gICAgICAgICAgICBhc3luY1xuICAgICAgICAgIH0pXG4gICAgICAgIClcbiAgICAgIH1cblxuICAgICAgZm9yIChjb25zdCBkZWNsIG9mIGRlY2xhcmF0aW9ucykgdGhpcy4jYXNzZXJ0T3ZlcmxvYWQoZGVjbClcbiAgICAgIGZvciAoY29uc3QgZGVjbCBvZiBkZWNsYXJhdGlvbnMpIHRoaXMuI3B1c2hPcGVyYXRvcihkZWNsKVxuICAgIH1cblxuICAgIHRoaXMuI3B1c2hPcGVyYXRvcihkZWMpXG4gIH1cbn1cblxuY29uc3QgaXNSZWxhdGlvbmFsID0gbmV3IFNldChbJzwnLCAnPD0nLCAnPicsICc+PScsICc9PScsICchPScsICdpbiddKVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlUmVnaXN0cnkob3B0cykge1xuICByZXR1cm4gbmV3IFJlZ2lzdHJ5KG9wdHMpXG59XG5cbmV4cG9ydCBjbGFzcyBSb290Q29udGV4dCB7XG4gICN2YXJzXG4gICNjb250ZXh0T2JqXG4gICNjb250ZXh0TWFwXG4gICNjb252ZXJ0Q2FjaGVcbiAgY29uc3RydWN0b3IocmVnaXN0cnksIGNvbnRleHQpIHtcbiAgICB0aGlzLiN2YXJzID0gcmVnaXN0cnkudmFyaWFibGVzXG4gICAgaWYgKGNvbnRleHQgPT09IHVuZGVmaW5lZCB8fCBjb250ZXh0ID09PSBudWxsKSByZXR1cm5cbiAgICBpZiAodHlwZW9mIGNvbnRleHQgIT09ICdvYmplY3QnKSB7XG4gICAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ2ludmFsaWRfY29udGV4dCcsICdDb250ZXh0IG11c3QgYmUgYW4gb2JqZWN0JylcbiAgICB9XG4gICAgaWYgKGNvbnRleHQgaW5zdGFuY2VvZiBNYXApIHRoaXMuI2NvbnRleHRNYXAgPSBjb250ZXh0XG4gICAgZWxzZSB0aGlzLiNjb250ZXh0T2JqID0gY29udGV4dFxuICB9XG5cbiAgZ2V0VmFsdWUoa2V5KSB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMuI2NvbnZlcnRDYWNoZT8uZ2V0KGtleSkgfHxcbiAgICAgICh0aGlzLiNjb250ZXh0T2JqID8gdGhpcy4jY29udGV4dE9ialtrZXldIDogdGhpcy4jY29udGV4dE1hcD8uZ2V0KGtleSkpXG4gICAgKVxuICB9XG5cbiAgZ2V0VmFyaWFibGUobmFtZSkge1xuICAgIHJldHVybiAoXG4gICAgICB0aGlzLiN2YXJzLmdldChuYW1lKSA/P1xuICAgICAgKHRoaXMuI3ZhcnMuZHluICYmICFSRVNFUlZFRC5oYXMobmFtZSkgPyBuZXcgVmFyaWFibGVEZWNsYXJhdGlvbihuYW1lLCBkeW5UeXBlKSA6IHVuZGVmaW5lZClcbiAgICApXG4gIH1cblxuICBnZXRDaGVja2VkVmFsdWUoZXYsIGFzdCkge1xuICAgIGNvbnN0IHYgPSB0aGlzLmdldFZhbHVlKGFzdC5hcmdzKVxuICAgIGlmICh2ID09PSB1bmRlZmluZWQpIHRocm93IGV2LmNyZWF0ZUVycm9yKCd1bmtub3duX3ZhcmlhYmxlJywgYFVua25vd24gdmFyaWFibGU6ICR7YXN0LmFyZ3N9YCwgYXN0KVxuICAgIGlmIChhc3QuY2hlY2tlZFR5cGUubWF0Y2hlc1ZhbHVlVHlwZSh2LCBldikpIHJldHVybiB2XG5cbiAgICBjb25zdCB0eXBlID0gYXN0LmNoZWNrZWRUeXBlXG4gICAgY29uc3QgdmFsdWVUeXBlID0gZXYuZGVidWdUeXBlKHYpXG4gICAgLy8gQ29udmVydCBwbGFpbiBvYmplY3RzIHRvIHR5cGVkIGluc3RhbmNlcyB3aGVuIGEgY29udmVydCBmdW5jdGlvbiBpcyByZWdpc3RlcmVkXG4gICAgaWYgKHR5cGUua2luZCA9PT0gJ21lc3NhZ2UnICYmIHZhbHVlVHlwZS5raW5kID09PSAnbWFwJykge1xuICAgICAgY29uc3QgYyA9IGV2Lm9iamVjdFR5cGVzLmdldCh0eXBlLm5hbWUpPy5jb252ZXJ0Py4odilcbiAgICAgIGlmIChjKSByZXR1cm4gKCh0aGlzLiNjb252ZXJ0Q2FjaGUgPz89IG5ldyBNYXAoKSkuc2V0KGFzdC5hcmdzLCBjKSwgYylcbiAgICB9XG5cbiAgICB0aHJvdyBldi5jcmVhdGVFcnJvcihcbiAgICAgICd2YXJpYWJsZV90eXBlX21pc21hdGNoJyxcbiAgICAgIGBWYXJpYWJsZSAnJHthc3QuYXJnc30nIGlzIG5vdCBvZiB0eXBlICcke3R5cGV9JywgZ290ICcke3ZhbHVlVHlwZX0nYCxcbiAgICAgIGFzdFxuICAgIClcbiAgfVxuXG4gIGZvcmtXaXRoVmFyaWFibGUoaXRlclZhciwgaXRlclR5cGUpIHtcbiAgICByZXR1cm4gbmV3IE92ZXJsYXlDb250ZXh0KHRoaXMsIGl0ZXJWYXIsIGl0ZXJUeXBlKVxuICB9XG59XG5cbmNsYXNzIE92ZXJsYXlDb250ZXh0IHtcbiAgI3BhcmVudFxuICBhY2N1VHlwZVxuICBhY2N1VmFsdWVcbiAgaXRlclZhbHVlXG4gIGNvbnN0cnVjdG9yKHBhcmVudCwgaXRlclZhciwgaXRlclR5cGUpIHtcbiAgICB0aGlzLiNwYXJlbnQgPSBwYXJlbnRcbiAgICB0aGlzLml0ZXJWYXIgPSBpdGVyVmFyXG4gICAgdGhpcy5pdGVyVHlwZSA9IGl0ZXJUeXBlXG4gIH1cblxuICBmb3JrV2l0aFZhcmlhYmxlKGl0ZXJWYXIsIGl0ZXJUeXBlKSB7XG4gICAgcmV0dXJuIG5ldyBPdmVybGF5Q29udGV4dCh0aGlzLCBpdGVyVmFyLCBpdGVyVHlwZSlcbiAgfVxuXG4gIHJldXNlKHBhcmVudCkge1xuICAgIGlmICghdGhpcy5hc3luYykgcmV0dXJuICgodGhpcy4jcGFyZW50ID0gcGFyZW50KSwgdGhpcylcbiAgICBjb25zdCBjdHggPSBuZXcgT3ZlcmxheUNvbnRleHQocGFyZW50LCB0aGlzLml0ZXJWYXIsIHRoaXMuaXRlclR5cGUpXG4gICAgY3R4LmFjY3VUeXBlID0gdGhpcy5hY2N1VHlwZVxuICAgIHJldHVybiBjdHhcbiAgfVxuXG4gIHNldEl0ZXJWYWx1ZSh2LCBldikge1xuICAgIGlmICh0aGlzLml0ZXJUeXBlLm1hdGNoZXNWYWx1ZVR5cGUodiwgZXYpKSByZXR1cm4gKCh0aGlzLml0ZXJWYWx1ZSA9IHYpLCB0aGlzKVxuXG4gICAgY29uc3QgdHlwZSA9IHRoaXMuaXRlclR5cGVcbiAgICBjb25zdCB2YWx1ZVR5cGUgPSBldi5kZWJ1Z1R5cGUodilcbiAgICAvLyBDb252ZXJ0IHBsYWluIG9iamVjdHMgdG8gdHlwZWQgaW5zdGFuY2VzIHdoZW4gYSBjb252ZXJ0IGZ1bmN0aW9uIGlzIHJlZ2lzdGVyZWRcbiAgICBpZiAodHlwZS5raW5kID09PSAnbWVzc2FnZScgJiYgdmFsdWVUeXBlLmtpbmQgPT09ICdtYXAnKSB7XG4gICAgICBjb25zdCBjID0gZXYub2JqZWN0VHlwZXMuZ2V0KHR5cGUubmFtZSk/LmNvbnZlcnQ/Lih2KVxuICAgICAgaWYgKGMpIHJldHVybiAoKHRoaXMuaXRlclZhbHVlID0gYyksIHRoaXMpXG4gICAgfVxuXG4gICAgdGhyb3cgZXYuY3JlYXRlRXJyb3IoXG4gICAgICAndmFyaWFibGVfdHlwZV9taXNtYXRjaCcsXG4gICAgICBgVmFyaWFibGUgJyR7dGhpcy5pdGVyVmFyfScgaXMgbm90IG9mIHR5cGUgJyR7dHlwZX0nLCBnb3QgJyR7dmFsdWVUeXBlfSdgXG4gICAgKVxuICB9XG5cbiAgc2V0QWNjdVR5cGUodHlwZSkge1xuICAgIHJldHVybiAoKHRoaXMuYWNjdVR5cGUgPSB0eXBlKSwgdGhpcylcbiAgfVxuXG4gIHNldEFjY3VWYWx1ZSh2KSB7XG4gICAgcmV0dXJuICgodGhpcy5hY2N1VmFsdWUgPSB2KSwgdGhpcylcbiAgfVxuXG4gIGdldFZhbHVlKGtleSkge1xuICAgIHJldHVybiB0aGlzLml0ZXJWYXIgPT09IGtleSA/IHRoaXMuaXRlclZhbHVlIDogdGhpcy4jcGFyZW50LmdldFZhbHVlKGtleSlcbiAgfVxuXG4gIGdldENoZWNrZWRWYWx1ZShldiwgYXN0KSB7XG4gICAgaWYgKHRoaXMuaXRlclZhciA9PT0gYXN0LmFyZ3MpIHJldHVybiB0aGlzLml0ZXJWYWx1ZVxuICAgIHJldHVybiB0aGlzLiNwYXJlbnQuZ2V0Q2hlY2tlZFZhbHVlKGV2LCBhc3QpXG4gIH1cblxuICBnZXRWYXJpYWJsZShuYW1lKSB7XG4gICAgaWYgKHRoaXMuaXRlclZhciA9PT0gbmFtZSkgcmV0dXJuIG5ldyBWYXJpYWJsZURlY2xhcmF0aW9uKG5hbWUsIHRoaXMuaXRlclR5cGUpXG4gICAgcmV0dXJuIHRoaXMuI3BhcmVudC5nZXRWYXJpYWJsZShuYW1lKVxuICB9XG59XG5cbi8qKlxuICogRXh0cmFjdCBDRUwgZmllbGQgZGVjbGFyYXRpb25zIGZyb20gYSBwcm90b2J1ZmpzIG1lc3NhZ2UgdHlwZS5cbiAqIE1hcHMgcHJvdG9idWYgdHlwZXMgdG8gQ0VMIHR5cGVzLlxuICogQHBhcmFtIHtwcm90b2J1Zi5UeXBlfSBtZXNzYWdlVHlwZSAtIFRoZSBwcm90b2J1ZmpzIG1lc3NhZ2UgdHlwZVxuICogQHJldHVybnMge09iamVjdH0gRmllbGQgZGVjbGFyYXRpb25zIGluIENFTCBmb3JtYXQge2ZpZWxkTmFtZTogJ2NlbFR5cGUnfVxuICovXG5mdW5jdGlvbiBwcm90b2J1ZmpzRmllbGRUb0NlbFR5cGUoZmllbGQpIHtcbiAgbGV0IGZpZWxkVHlwZVxuICBpZiAoZmllbGQubWFwKSB7XG4gICAgY29uc3Qga2V5VHlwZSA9IHByb3RvYnVmanNUeXBlVG9DZWxUeXBlKGZpZWxkLmtleVR5cGUsIGZpZWxkLnJlc29sdmVkS2V5VHlwZSlcbiAgICBjb25zdCB2YWx1ZVR5cGUgPSBwcm90b2J1ZmpzVHlwZVRvQ2VsVHlwZShmaWVsZC50eXBlLCBmaWVsZC5yZXNvbHZlZFR5cGUpXG4gICAgZmllbGRUeXBlID0gYG1hcDwke2tleVR5cGV9LCAke3ZhbHVlVHlwZX0+YFxuICB9IGVsc2Uge1xuICAgIGZpZWxkVHlwZSA9IHByb3RvYnVmanNUeXBlVG9DZWxUeXBlKGZpZWxkLnR5cGUsIGZpZWxkLnJlc29sdmVkVHlwZSlcbiAgfVxuICByZXR1cm4ge3R5cGU6IGZpZWxkLnJlcGVhdGVkID8gYGxpc3Q8JHtmaWVsZFR5cGV9PmAgOiBmaWVsZFR5cGV9XG59XG5cbi8qKlxuICogTWFwIHByb3RvYnVmIHR5cGUgbmFtZXMgdG8gQ0VMIHR5cGUgbmFtZXMuXG4gKiBAcGFyYW0ge3N0cmluZ30gcHJvdG9UeXBlIC0gVGhlIHByb3RvYnVmIHR5cGUgbmFtZVxuICogQHBhcmFtIHtwcm90b2J1Zi5UeXBlfG51bGx9IHJlc29sdmVkVHlwZSAtIFRoZSByZXNvbHZlZCB0eXBlIGZvciBtZXNzYWdlL2VudW0gZmllbGRzXG4gKiBAcmV0dXJucyB7c3RyaW5nfSBUaGUgQ0VMIHR5cGUgbmFtZVxuICovXG5mdW5jdGlvbiBwcm90b2J1ZmpzVHlwZVRvQ2VsVHlwZShwcm90b1R5cGUsIHJlc29sdmVkVHlwZSkge1xuICBzd2l0Y2ggKHByb3RvVHlwZSkge1xuICAgIGNhc2UgJ3N0cmluZyc6XG4gICAgICByZXR1cm4gJ3N0cmluZydcbiAgICBjYXNlICdieXRlcyc6XG4gICAgICByZXR1cm4gJ2J5dGVzJ1xuICAgIGNhc2UgJ2Jvb2wnOlxuICAgICAgcmV0dXJuICdib29sJ1xuICAgIC8vIHByb3RvYnVmanMgdXNlcyBKYXZhU2NyaXB0IG51bWJlcnMgZm9yIGFsbCBudW1lcmljIHR5cGVzXG4gICAgY2FzZSAnZG91YmxlJzpcbiAgICBjYXNlICdmbG9hdCc6XG4gICAgY2FzZSAnaW50MzInOlxuICAgIGNhc2UgJ2ludDY0JzpcbiAgICBjYXNlICdzaW50MzInOlxuICAgIGNhc2UgJ3NpbnQ2NCc6XG4gICAgY2FzZSAnc2ZpeGVkMzInOlxuICAgIGNhc2UgJ3NmaXhlZDY0JzpcbiAgICBjYXNlICd1aW50MzInOlxuICAgIGNhc2UgJ3VpbnQ2NCc6XG4gICAgY2FzZSAnZml4ZWQzMic6XG4gICAgY2FzZSAnZml4ZWQ2NCc6XG4gICAgICByZXR1cm4gJ2RvdWJsZSdcbiAgICBkZWZhdWx0OlxuICAgICAgc3dpdGNoIChyZXNvbHZlZFR5cGU/LmNvbnN0cnVjdG9yLm5hbWUpIHtcbiAgICAgICAgY2FzZSAnVHlwZSc6XG4gICAgICAgICAgcmV0dXJuIHJlc29sdmVkVHlwZS5mdWxsTmFtZS5zbGljZSgxKVxuICAgICAgICBjYXNlICdFbnVtJzpcbiAgICAgICAgICByZXR1cm4gJ2ludCdcbiAgICAgIH1cblxuICAgICAgaWYgKHByb3RvVHlwZT8uaW5jbHVkZXMoJy4nKSkgcmV0dXJuIHByb3RvVHlwZVxuXG4gICAgICAvLyBVbmtub3duIHR5cGUsIHRyZWF0IGFzIGR5blxuICAgICAgcmV0dXJuICdkeW4nXG4gIH1cbn1cbiIsICJpbXBvcnQge2NlbFR5cGVzfSBmcm9tICcuL3JlZ2lzdHJ5LmpzJ1xuaW1wb3J0IHtvYmpLZXlzLCBpc0FycmF5LCBoYXNPd259IGZyb20gJy4vZ2xvYmFscy5qcydcbmltcG9ydCB7YXR0YWNoRXJyb3JBc3R9IGZyb20gJy4vZXJyb3JzLmpzJ1xuY29uc3QgZHluVHlwZSA9IGNlbFR5cGVzLmR5blxuXG5leHBvcnQgY2xhc3MgQmFzZSB7XG4gIGR5blR5cGUgPSBjZWxUeXBlcy5keW5cbiAgb3B0aW9uYWxUeXBlID0gY2VsVHlwZXMub3B0aW9uYWxcbiAgc3RyaW5nVHlwZSA9IGNlbFR5cGVzLnN0cmluZ1xuICBpbnRUeXBlID0gY2VsVHlwZXMuaW50XG4gIGRvdWJsZVR5cGUgPSBjZWxUeXBlcy5kb3VibGVcbiAgYm9vbFR5cGUgPSBjZWxUeXBlcy5ib29sXG4gIG51bGxUeXBlID0gY2VsVHlwZXMubnVsbFxuICBsaXN0VHlwZSA9IGNlbFR5cGVzLmxpc3RcbiAgbWFwVHlwZSA9IGNlbFR5cGVzLm1hcFxuXG4gIGNvbnN0cnVjdG9yKG9wdHMpIHtcbiAgICB0aGlzLm9wdHMgPSBvcHRzLm9wdHNcbiAgICB0aGlzLnJlZ2lzdHJ5ID0gb3B0cy5yZWdpc3RyeVxuICAgIHRoaXMub2JqZWN0VHlwZXMgPSB0aGlzLnJlZ2lzdHJ5Lm9iamVjdFR5cGVzXG4gICAgdGhpcy5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3IgPSB0aGlzLnJlZ2lzdHJ5Lm9iamVjdFR5cGVzQnlDb25zdHJ1Y3RvclxuICB9XG5cbiAgLyoqXG4gICAqIEdldCBhIFR5cGVEZWNsYXJhdGlvbiBpbnN0YW5jZSBmb3IgYSB0eXBlIG5hbWVcbiAgICogQHBhcmFtIHtzdHJpbmd9IHR5cGVOYW1lIC0gVGhlIHR5cGUgbmFtZSAoZS5nLiwgJ3N0cmluZycsICdpbnQnLCAnZHluJylcbiAgICogQHJldHVybnMge1R5cGVEZWNsYXJhdGlvbn0gVGhlIHR5cGUgZGVjbGFyYXRpb24gaW5zdGFuY2VcbiAgICovXG4gIGdldFR5cGUodHlwZU5hbWUpIHtcbiAgICByZXR1cm4gdGhpcy5yZWdpc3RyeS5nZXRUeXBlKHR5cGVOYW1lKVxuICB9XG5cbiAgZGVidWdUeXBlKHYpIHtcbiAgICBzd2l0Y2ggKHR5cGVvZiB2KSB7XG4gICAgICBjYXNlICdzdHJpbmcnOlxuICAgICAgICByZXR1cm4gdGhpcy5zdHJpbmdUeXBlXG4gICAgICBjYXNlICdiaWdpbnQnOlxuICAgICAgICByZXR1cm4gdGhpcy5pbnRUeXBlXG4gICAgICBjYXNlICdudW1iZXInOlxuICAgICAgICByZXR1cm4gdGhpcy5kb3VibGVUeXBlXG4gICAgICBjYXNlICdib29sZWFuJzpcbiAgICAgICAgcmV0dXJuIHRoaXMuYm9vbFR5cGVcbiAgICAgIGNhc2UgJ29iamVjdCc6XG4gICAgICAgIGlmICh2ID09PSBudWxsKSByZXR1cm4gdGhpcy5udWxsVHlwZVxuICAgICAgICBzd2l0Y2ggKHYuY29uc3RydWN0b3IpIHtcbiAgICAgICAgICBjYXNlIHVuZGVmaW5lZDpcbiAgICAgICAgICBjYXNlIE9iamVjdDpcbiAgICAgICAgICBjYXNlIE1hcDpcbiAgICAgICAgICAgIHJldHVybiB0aGlzLm1hcFR5cGVcbiAgICAgICAgICBjYXNlIEFycmF5OlxuICAgICAgICAgIGNhc2UgU2V0OlxuICAgICAgICAgICAgcmV0dXJuIHRoaXMubGlzdFR5cGVcbiAgICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgICAgcmV0dXJuIChcbiAgICAgICAgICAgICAgdGhpcy5vYmplY3RUeXBlc0J5Q29uc3RydWN0b3IuZ2V0KHYuY29uc3RydWN0b3IpPy50eXBlIHx8XG4gICAgICAgICAgICAgIHVuc3VwcG9ydGVkVHlwZSh0aGlzLCB2LmNvbnN0cnVjdG9yPy5uYW1lIHx8IHR5cGVvZiB2KVxuICAgICAgICAgICAgKVxuICAgICAgICB9XG4gICAgICBkZWZhdWx0OlxuICAgICAgICB1bnN1cHBvcnRlZFR5cGUodGhpcywgdHlwZW9mIHYpXG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIHVuc3VwcG9ydGVkVHlwZShzZWxmLCB0eXBlKSB7XG4gIHRocm93IHNlbGYuY3JlYXRlRXJyb3IoJ3Vuc3VwcG9ydGVkX3R5cGUnLCBgVW5zdXBwb3J0ZWQgdHlwZTogJHt0eXBlfWApXG59XG5cbmNvbnN0IG1heWJlQXN5bmNBcnJheSA9IChhKSA9PiAoQXJyYXkuaXNBcnJheShhKSA/IGEuc29tZSgobikgPT4gbi5tYXliZUFzeW5jKSA6IGZhbHNlKVxuXG5mdW5jdGlvbiBtYXliZUFzeW5jKGwsIHIsIGgpIHtcbiAgaWYgKHIgPT09IHRydWUgfHwgKHIgJiYgKHI/Lm1heWJlQXN5bmMgfHwgbWF5YmVBc3luY0FycmF5KHIpKSkpIHJldHVybiBtYXliZUFzeW5jQm90aChoKVxuICBpZiAobCA9PT0gdHJ1ZSB8fCAobCAmJiAobD8ubWF5YmVBc3luYyB8fCBtYXliZUFzeW5jQXJyYXkobCkpKSkgcmV0dXJuIG1heWJlQXN5bmNGaXJzdChoKVxuICByZXR1cm4gaFxufVxuXG5mdW5jdGlvbiBtYXliZUFzeW5jQm90aChoYW5kbGVyKSB7XG4gIHJldHVybiAoaGFuZGxlci5fX2FzeW5jQm90aCA/Pz0gZnVuY3Rpb24gaGFuZGxlKGEsIGIsIGMsIGQpIHtcbiAgICBpZiAoIShhIGluc3RhbmNlb2YgUHJvbWlzZSB8fCBiIGluc3RhbmNlb2YgUHJvbWlzZSkpIHJldHVybiBoYW5kbGVyKGEsIGIsIGMsIGQpXG4gICAgaWYgKCEoYiBpbnN0YW5jZW9mIFByb21pc2UpKSByZXR1cm4gYS50aGVuKChfYSkgPT4gaGFuZGxlcihfYSwgYiwgYywgZCkpXG4gICAgaWYgKCEoYSBpbnN0YW5jZW9mIFByb21pc2UpKSByZXR1cm4gYi50aGVuKChfYikgPT4gaGFuZGxlcihhLCBfYiwgYywgZCkpXG4gICAgcmV0dXJuIFByb21pc2UuYWxsKFthLCBiXSkudGhlbigocCkgPT4gaGFuZGxlcihwWzBdLCBwWzFdLCBjLCBkKSlcbiAgfSlcbn1cblxuZnVuY3Rpb24gbWF5YmVBc3luY0ZpcnN0KGhhbmRsZXIpIHtcbiAgcmV0dXJuIChoYW5kbGVyLl9fYXN5bmNGaXJzdCA/Pz0gZnVuY3Rpb24gaGFuZGxlKGEsIGIsIGMsIGQpIHtcbiAgICBpZiAoYSBpbnN0YW5jZW9mIFByb21pc2UpIHJldHVybiBhLnRoZW4oKF9hKSA9PiBoYW5kbGVyKF9hLCBiLCBjLCBkKSlcbiAgICByZXR1cm4gaGFuZGxlcihhLCBiLCBjLCBkKVxuICB9KVxufVxuXG5mdW5jdGlvbiBjaGVja0FjY2Vzc05vZGUoY2hrLCBhc3QsIGN0eCkge1xuICBhc3QucmlnaHQgPSBhc3QuYXJnc1sxXVxuICBjb25zdCBsZWZ0VHlwZSA9IGNoay5jaGVjaygoYXN0LmxlZnQgPSBhc3QuYXJnc1swXSksIGN0eClcbiAgaWYgKGFzdC5vcCA9PT0gJ1tdJykgY2hrLmNoZWNrKGFzdC5yaWdodCwgY3R4KVxuXG4gIGFzdC5oYW5kbGUgPSBtYXliZUFzeW5jKFxuICAgIGFzdC5sZWZ0LFxuICAgIGFzdC5vcCA9PT0gJ1tdJyA/IGFzdC5yaWdodCA6IGZhbHNlLFxuICAgIGxlZnRUeXBlICE9PSBkeW5UeXBlID8gZmllbGRBY2Nlc3NTdGF0aWMgOiBmaWVsZEFjY2Vzc1xuICApXG5cbiAgaWYgKGxlZnRUeXBlLmtpbmQgIT09ICdvcHRpb25hbCcpIHJldHVybiBjaGsuY2hlY2tBY2Nlc3NPblR5cGUoYXN0LCBjdHgsIGxlZnRUeXBlKVxuICByZXR1cm4gY2hrLnJlZ2lzdHJ5LmdldE9wdGlvbmFsVHlwZShjaGsuY2hlY2tBY2Nlc3NPblR5cGUoYXN0LCBjdHgsIGxlZnRUeXBlLnZhbHVlVHlwZSwgdHJ1ZSkpXG59XG5cbmZ1bmN0aW9uIGNoZWNrT3B0aW9uYWxBY2Nlc3NOb2RlKGNoaywgYXN0LCBjdHgpIHtcbiAgYXN0LnJpZ2h0ID0gYXN0LmFyZ3NbMV1cbiAgY29uc3QgbGVmdFR5cGUgPSBjaGsuY2hlY2soKGFzdC5sZWZ0ID0gYXN0LmFyZ3NbMF0pLCBjdHgpXG4gIGlmIChhc3Qub3AgPT09ICdbP10nKSBjaGsuY2hlY2soYXN0LnJpZ2h0LCBjdHgpXG5cbiAgYXN0LmhhbmRsZSA9IG1heWJlQXN5bmMoYXN0LmxlZnQsIGFzdC5vcCA9PT0gJ1s/XScgPyBhc3QucmlnaHQgOiBmYWxzZSwgb0ZpZWxkQWNjZXNzKVxuXG4gIGNvbnN0IGFjdHVhbFR5cGUgPSBsZWZ0VHlwZS5raW5kID09PSAnb3B0aW9uYWwnID8gbGVmdFR5cGUudmFsdWVUeXBlIDogbGVmdFR5cGVcbiAgcmV0dXJuIGNoay5yZWdpc3RyeS5nZXRPcHRpb25hbFR5cGUoY2hrLmNoZWNrQWNjZXNzT25UeXBlKGFzdCwgY3R4LCBhY3R1YWxUeXBlLCB0cnVlKSlcbn1cblxuY29uc3QgSE9NT0dFTkVPVVNfUFJFRklYID0ge1xuICBoZXRlcm9nZW5lb3VzX2xpc3RfZWxlbWVudDogJ0xpc3QgZWxlbWVudHMgbXVzdCBoYXZlIHRoZSBzYW1lIHR5cGUsJyxcbiAgaGV0ZXJvZ2VuZW91c19tYXBfa2V5OiAnTWFwIGtleSB1c2VzIHdyb25nIHR5cGUsJyxcbiAgaGV0ZXJvZ2VuZW91c19tYXBfdmFsdWU6ICdNYXAgdmFsdWUgdXNlcyB3cm9uZyB0eXBlLCdcbn1cblxuZnVuY3Rpb24gY2hlY2tFbGVtZW50SG9tb2dlbm91cyhjaGssIGN0eCwgZXhwZWN0ZWQsIGVsLCBjb2RlKSB7XG4gIGNvbnN0IHR5cGUgPSBjaGsuY2hlY2soZWwsIGN0eClcbiAgaWYgKHR5cGUgPT09IGV4cGVjdGVkIHx8IGV4cGVjdGVkLmlzRW1wdHkoKSkgcmV0dXJuIHR5cGVcbiAgaWYgKHR5cGUuaXNFbXB0eSgpKSByZXR1cm4gZXhwZWN0ZWRcbiAgdGhyb3cgY2hrLmNyZWF0ZUVycm9yKFxuICAgIGNvZGUsXG4gICAgYCR7SE9NT0dFTkVPVVNfUFJFRklYW2NvZGVdfSBleHBlY3RlZCB0eXBlICcke2Noay5mb3JtYXRUeXBlKGV4cGVjdGVkKX0nIGJ1dCBmb3VuZCAnJHtjaGsuZm9ybWF0VHlwZSh0eXBlKX0nYCxcbiAgICBlbFxuICApXG59XG5cbmZ1bmN0aW9uIGNoZWNrRWxlbWVudChjaGssIGN0eCwgZXhwZWN0ZWQsIGVsKSB7XG4gIHJldHVybiBleHBlY3RlZC51bmlmeShjaGsucmVnaXN0cnksIGNoay5jaGVjayhlbCwgY3R4KSkgfHwgZHluVHlwZVxufVxuXG5mdW5jdGlvbiB0ZXJuYXJ5Q29uZGl0aW9uRXJyb3IoZXYsIHZhbHVlLCBub2RlKSB7XG4gIGNvbnN0IHR5cGUgPSBldi5kZWJ1Z1J1bnRpbWVUeXBlKHZhbHVlKVxuICByZXR1cm4gZXYuY3JlYXRlRXJyb3IoXG4gICAgJ2ludmFsaWRfY29uZGl0aW9uX3R5cGUnLFxuICAgIGAke25vZGUubWV0YS5sYWJlbCB8fCAnVGVybmFyeSBjb25kaXRpb24gbXVzdCBiZSBib29sJ30sIGdvdCAnJHt0eXBlfSdgLFxuICAgIG5vZGVcbiAgKVxufVxuXG5mdW5jdGlvbiBoYW5kbGVUZXJuYXJ5KGMsIGV2LCBhc3QsIGN0eCkge1xuICBpZiAoYyA9PT0gdHJ1ZSkgcmV0dXJuIGV2LnJ1bihhc3QubGVmdCwgY3R4KVxuICBpZiAoYyA9PT0gZmFsc2UpIHJldHVybiBldi5ydW4oYXN0LnJpZ2h0LCBjdHgpXG4gIHRocm93IHRlcm5hcnlDb25kaXRpb25FcnJvcihldiwgYywgYXN0LmNvbmRpdGlvbilcbn1cblxuZnVuY3Rpb24gbG9naWNhbE9wZXJhbmRFcnJvcihldiwgdmFsdWUsIG5vZGUpIHtcbiAgY29uc3QgdHlwZSA9IGV2LmRlYnVnUnVudGltZVR5cGUodmFsdWUpXG4gIHJldHVybiBldi5jcmVhdGVFcnJvcihcbiAgICAnaW52YWxpZF9sb2dpY2FsX29wZXJhbmQnLFxuICAgIGBMb2dpY2FsIG9wZXJhdG9yIHJlcXVpcmVzIGJvb2wgb3BlcmFuZHMsIGdvdCAnJHt0eXBlfSdgLFxuICAgIG5vZGVcbiAgKVxufVxuXG5mdW5jdGlvbiBsb2dpY2FsVmFsdWVPckVycihldiwgdiwgbm9kZSkge1xuICBpZiAodiBpbnN0YW5jZW9mIEVycm9yKSByZXR1cm4gdlxuICByZXR1cm4gbG9naWNhbE9wZXJhbmRFcnJvcihldiwgdiwgbm9kZSlcbn1cblxuZnVuY3Rpb24gX2xvZ2ljYWxPcChleHAsIGV2LCBhc3QsIGxlZnQsIHJpZ2h0KSB7XG4gIGlmIChyaWdodCA9PT0gZXhwKSByZXR1cm4gZXhwXG4gIGlmIChyaWdodCA9PT0gIWV4cCkge1xuICAgIGlmIChsZWZ0ID09PSByaWdodCkgcmV0dXJuIHJpZ2h0XG4gICAgdGhyb3cgbG9naWNhbFZhbHVlT3JFcnIoZXYsIGxlZnQsIGFzdC5sZWZ0KVxuICB9XG4gIGlmIChyaWdodCBpbnN0YW5jZW9mIFByb21pc2UpIHJldHVybiByaWdodC50aGVuKChyKSA9PiBfbG9naWNhbE9wQXN5bmMoZXhwLCBldiwgYXN0LCBsZWZ0LCByKSlcbiAgdGhyb3cgbG9naWNhbE9wZXJhbmRFcnJvcihldiwgcmlnaHQsIGFzdC5sZWZ0KVxufVxuXG5mdW5jdGlvbiBfbG9naWNhbE9wQXN5bmMoZXhwLCBldiwgYXN0LCBsZWZ0LCByaWdodCkge1xuICBpZiAocmlnaHQgPT09IGV4cCkgcmV0dXJuIGV4cFxuICBpZiAodHlwZW9mIHJpZ2h0ICE9PSAnYm9vbGVhbicpIHRocm93IGxvZ2ljYWxPcGVyYW5kRXJyb3IoZXYsIHJpZ2h0LCBhc3QucmlnaHQpXG4gIGlmICh0eXBlb2YgbGVmdCAhPT0gJ2Jvb2xlYW4nKSB0aHJvdyBsb2dpY2FsVmFsdWVPckVycihldiwgbGVmdCwgYXN0LmxlZnQpXG4gIHJldHVybiAhZXhwXG59XG5cbmZ1bmN0aW9uIGNoZWNrTG9naWNhbE9wKGNoaywgYXN0LCBjdHgpIHtcbiAgY29uc3QgbGVmdFR5cGUgPSBjaGsuY2hlY2soKGFzdC5sZWZ0ID0gYXN0LmFyZ3NbMF0pLCBjdHgpXG4gIGNvbnN0IHJpZ2h0VHlwZSA9IGNoay5jaGVjaygoYXN0LnJpZ2h0ID0gYXN0LmFyZ3NbMV0pLCBjdHgpXG5cbiAgaWYgKCFsZWZ0VHlwZS5pc0R5bk9yQm9vbCgpKSB7XG4gICAgdGhyb3cgY2hrLmNyZWF0ZUVycm9yKFxuICAgICAgJ2ludmFsaWRfbG9naWNhbF9vcGVyYW5kJyxcbiAgICAgIGBMb2dpY2FsIG9wZXJhdG9yIHJlcXVpcmVzIGJvb2wgb3BlcmFuZHMsIGdvdCAnJHtjaGsuZm9ybWF0VHlwZShsZWZ0VHlwZSl9J2AsXG4gICAgICBhc3RcbiAgICApXG4gIH1cbiAgaWYgKCFyaWdodFR5cGUuaXNEeW5PckJvb2woKSkge1xuICAgIHRocm93IGNoay5jcmVhdGVFcnJvcihcbiAgICAgICdpbnZhbGlkX2xvZ2ljYWxfb3BlcmFuZCcsXG4gICAgICBgTG9naWNhbCBvcGVyYXRvciByZXF1aXJlcyBib29sIG9wZXJhbmRzLCBnb3QgJyR7Y2hrLmZvcm1hdFR5cGUocmlnaHRUeXBlKX0nYCxcbiAgICAgIGFzdFxuICAgIClcbiAgfVxuXG4gIHJldHVybiBjaGsuYm9vbFR5cGVcbn1cblxuZnVuY3Rpb24gY2hlY2tVbmFyeShjaGssIGFzdCwgY3R4KSB7XG4gIGNvbnN0IG9wID0gYXN0Lm9wXG4gIGNvbnN0IHJpZ2h0ID0gY2hrLmNoZWNrKGFzdC5hcmdzLCBjdHgpXG4gIGFzdC5jYW5kaWRhdGVzID0gY2hrLnJlZ2lzdHJ5Lm9wZXJhdG9yQ2FuZGlkYXRlcyhvcClcblxuICBpZiAocmlnaHQua2luZCA9PT0gJ2R5bicpIHtcbiAgICBhc3QuaGFuZGxlID0gbWF5YmVBc3luYyhhc3QuYXJncywgZmFsc2UsIGhhbmRsZVVuYXJ5KVxuICAgIHJldHVybiBhc3QuY2FuZGlkYXRlcy5yZXR1cm5UeXBlXG4gIH1cblxuICBjb25zdCBvdmVybG9hZCA9IGFzdC5jYW5kaWRhdGVzLmZpbmRVbmFyeU92ZXJsb2FkKHJpZ2h0KVxuICBpZiAoIW92ZXJsb2FkKSB7XG4gICAgdGhyb3cgY2hrLmNyZWF0ZUVycm9yKFxuICAgICAgJ25vX3N1Y2hfb3ZlcmxvYWQnLFxuICAgICAgYG5vIHN1Y2ggb3ZlcmxvYWQ6ICR7b3BbMF19JHtjaGsuZm9ybWF0VHlwZShyaWdodCl9YCxcbiAgICAgIGFzdFxuICAgIClcbiAgfVxuXG4gIGFzdC5oYW5kbGUgPSBtYXliZUFzeW5jKGFzdC5hcmdzLCBmYWxzZSwgb3ZlcmxvYWQuaGFuZGxlcilcbiAgcmV0dXJuIG92ZXJsb2FkLnJldHVyblR5cGVcbn1cblxuZnVuY3Rpb24gaGFuZGxlVW5hcnkobGVmdCwgYXN0LCBldikge1xuICBjb25zdCBsZWZ0VHlwZSA9IGV2LmRlYnVnUnVudGltZVR5cGUobGVmdCwgYXN0LmFyZ3MuY2hlY2tlZFR5cGUpXG4gIGNvbnN0IG92ZXJsb2FkID0gYXN0LmNhbmRpZGF0ZXMuZmluZFVuYXJ5T3ZlcmxvYWQobGVmdFR5cGUpXG4gIGlmIChvdmVybG9hZCkgcmV0dXJuIG92ZXJsb2FkLmhhbmRsZXIobGVmdClcbiAgdGhyb3cgZXYuY3JlYXRlRXJyb3IoJ25vX3N1Y2hfb3ZlcmxvYWQnLCBgbm8gc3VjaCBvdmVybG9hZDogJHthc3Qub3BbMF19JHtsZWZ0VHlwZX1gLCBhc3QpXG59XG5cbmZ1bmN0aW9uIGV2YWx1YXRlVW5hcnkoZXYsIGFzdCwgY3R4KSB7XG4gIHJldHVybiBhc3QuaGFuZGxlKGV2LnJ1bihhc3QuYXJncywgY3R4KSwgYXN0LCBldilcbn1cblxuZnVuY3Rpb24gY2hlY2tCaW5hcnkoY2hrLCBhc3QsIGN0eCkge1xuICBjb25zdCBvcCA9IGFzdC5vcFxuICBjb25zdCBsZWZ0ID0gY2hrLmNoZWNrKChhc3QubGVmdCA9IGFzdC5hcmdzWzBdKSwgY3R4KVxuICBjb25zdCByaWdodCA9IGNoay5jaGVjaygoYXN0LnJpZ2h0ID0gYXN0LmFyZ3NbMV0pLCBjdHgpXG4gIGFzdC5jYW5kaWRhdGVzID0gY2hrLnJlZ2lzdHJ5Lm9wZXJhdG9yQ2FuZGlkYXRlcyhvcClcblxuICBjb25zdCBvdmVybG9hZCA9XG4gICAgbGVmdC5oYXNEeW5UeXBlIHx8IHJpZ2h0Lmhhc0R5blR5cGUgPyB1bmRlZmluZWQgOiBhc3QuY2FuZGlkYXRlcy5maW5kQmluYXJ5T3ZlcmxvYWQobGVmdCwgcmlnaHQpXG5cbiAgYXN0LmhhbmRsZSA9IG1heWJlQXN5bmMoYXN0LmxlZnQsIGFzdC5yaWdodCwgb3ZlcmxvYWQ/LmhhbmRsZXIgfHwgaGFuZGxlQmluYXJ5KVxuICBpZiAob3ZlcmxvYWQpIHJldHVybiBvdmVybG9hZC5yZXR1cm5UeXBlXG5cbiAgY29uc3QgdHlwZSA9IGFzdC5jYW5kaWRhdGVzLmNoZWNrQmluYXJ5T3ZlcmxvYWQobGVmdCwgcmlnaHQpXG4gIGlmICghbGVmdC5oYXNEeW5UeXBlKSBhc3QubGVmdFN0YXRpY1R5cGUgPSBsZWZ0XG4gIGlmICghcmlnaHQuaGFzRHluVHlwZSkgYXN0LnJpZ2h0U3RhdGljVHlwZSA9IHJpZ2h0XG4gIGlmICh0eXBlKSByZXR1cm4gdHlwZVxuXG4gIHRocm93IGNoay5jcmVhdGVFcnJvcihcbiAgICAnbm9fc3VjaF9vdmVybG9hZCcsXG4gICAgYG5vIHN1Y2ggb3ZlcmxvYWQ6ICR7Y2hrLmZvcm1hdFR5cGUobGVmdCl9ICR7b3B9ICR7Y2hrLmZvcm1hdFR5cGUocmlnaHQpfWAsXG4gICAgYXN0XG4gIClcbn1cblxuZnVuY3Rpb24gZXZhbHVhdGVCaW5hcnkoZXYsIGFzdCwgY3R4KSB7XG4gIHJldHVybiBhc3QuaGFuZGxlKGV2LnJ1bihhc3QubGVmdCwgY3R4KSwgZXYucnVuKGFzdC5yaWdodCwgY3R4KSwgYXN0LCBldilcbn1cblxuZnVuY3Rpb24gZXZhbHVhdGVCaW5hcnlGaXJzdChldiwgYXN0LCBjdHgpIHtcbiAgcmV0dXJuIGFzdC5oYW5kbGUoZXYucnVuKGFzdC5sZWZ0LCBjdHgpLCBhc3QucmlnaHQsIGFzdCwgZXYpXG59XG5cbmZ1bmN0aW9uIGhhbmRsZUJpbmFyeShsZWZ0LCByaWdodCwgYXN0LCBldikge1xuICBjb25zdCBsZWZ0VHlwZSA9IGFzdC5sZWZ0U3RhdGljVHlwZSB8fCBldi5kZWJ1Z1R5cGVEZWVwKGxlZnQpLndyYXBwZWRUeXBlXG4gIGNvbnN0IHJpZ2h0VHlwZSA9IGFzdC5yaWdodFN0YXRpY1R5cGUgfHwgZXYuZGVidWdUeXBlRGVlcChyaWdodCkud3JhcHBlZFR5cGVcbiAgY29uc3Qgb3ZlcmxvYWQgPSBhc3QuY2FuZGlkYXRlcy5maW5kQmluYXJ5T3ZlcmxvYWQobGVmdFR5cGUsIHJpZ2h0VHlwZSlcbiAgaWYgKG92ZXJsb2FkKSByZXR1cm4gb3ZlcmxvYWQuaGFuZGxlcihsZWZ0LCByaWdodCwgYXN0LCBldilcbiAgdGhyb3cgZXYuY3JlYXRlRXJyb3IoXG4gICAgJ25vX3N1Y2hfb3ZlcmxvYWQnLFxuICAgIGBubyBzdWNoIG92ZXJsb2FkOiAke2xlZnRUeXBlfSAke2FzdC5vcH0gJHtyaWdodFR5cGV9YCxcbiAgICBhc3RcbiAgKVxufVxuXG5mdW5jdGlvbiBjYWxsRnVuY3Rpb25IYW5kbGVyKGhhbmRsZXIsIGV2LCBhcmdzLCBhc3QpIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByZXN1bHQgPSBoYW5kbGVyLmFwcGx5KGV2LCBhcmdzKVxuICAgIGlmIChyZXN1bHQgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICByZXR1cm4gcmVzdWx0LmNhdGNoKChlcnJvcikgPT4ge1xuICAgICAgICB0aHJvdyBhdHRhY2hFcnJvckFzdChlcnJvciwgYXN0KVxuICAgICAgfSlcbiAgICB9XG4gICAgcmV0dXJuIHJlc3VsdFxuICB9IGNhdGNoIChlcnJvcikge1xuICAgIHRocm93IGF0dGFjaEVycm9yQXN0KGVycm9yLCBhc3QpXG4gIH1cbn1cblxuZnVuY3Rpb24gY2FsbEZuKGFyZ3MsIGFzdCwgZXYpIHtcbiAgY29uc3QgYXJnQXN0ID0gYXN0LmFyZ3NbMV1cbiAgY29uc3QgdHlwZXMgPSBhc3QuYXJnVHlwZXNcbiAgbGV0IGkgPSBhcmdBc3QubGVuZ3RoXG4gIHdoaWxlIChpLS0pIHR5cGVzW2ldID0gZXYuZGVidWdSdW50aW1lVHlwZShhcmdzW2ldLCBhcmdBc3RbaV0uY2hlY2tlZFR5cGUpXG5cbiAgY29uc3QgZGVjbCA9IGFzdC5jYW5kaWRhdGVzLmZpbmRGdW5jdGlvbih0eXBlcylcbiAgaWYgKGRlY2wpIHJldHVybiBjYWxsRnVuY3Rpb25IYW5kbGVyKGRlY2wuaGFuZGxlciwgZXYsIGFyZ3MsIGFzdClcbiAgdGhyb3cgZXYuY3JlYXRlRXJyb3IoXG4gICAgJ25vX21hdGNoaW5nX292ZXJsb2FkJyxcbiAgICBgZm91bmQgbm8gbWF0Y2hpbmcgb3ZlcmxvYWQgZm9yICcke2FzdC5hcmdzWzBdfSgke3R5cGVzXG4gICAgICAubWFwKCh0KSA9PiB0LnVud3JhcHBlZFR5cGUpXG4gICAgICAuam9pbignLCAnKX0pJ2AsXG4gICAgYXN0XG4gIClcbn1cblxuZnVuY3Rpb24gY2FsbFJlY0ZuKGFyZ3MsIGV2LCBhc3QpIHtcbiAgY29uc3QgWywgcmVjZWl2ZXJBc3QsIGFyZ0FzdF0gPSBhc3QuYXJnc1xuICBjb25zdCB0eXBlcyA9IGFzdC5hcmdUeXBlc1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHR5cGVzLmxlbmd0aDsgaSsrKVxuICAgIHR5cGVzW2ldID0gZXYuZGVidWdSdW50aW1lVHlwZShhcmdzW2kgKyAxXSwgYXJnQXN0W2ldLmNoZWNrZWRUeXBlKVxuXG4gIGNvbnN0IHJlY2VpdmVyVHlwZSA9IGV2LmRlYnVnUnVudGltZVR5cGUoYXJnc1swXSwgcmVjZWl2ZXJBc3QuY2hlY2tlZFR5cGUpXG4gIGNvbnN0IGRlY2wgPSBhc3QuY2FuZGlkYXRlcy5maW5kRnVuY3Rpb24odHlwZXMsIHJlY2VpdmVyVHlwZSlcbiAgaWYgKGRlY2wpIHJldHVybiBjYWxsRnVuY3Rpb25IYW5kbGVyKGRlY2wuaGFuZGxlciwgZXYsIGFyZ3MsIGFzdClcblxuICB0aHJvdyBldi5jcmVhdGVFcnJvcihcbiAgICAnbm9fbWF0Y2hpbmdfb3ZlcmxvYWQnLFxuICAgIGBmb3VuZCBubyBtYXRjaGluZyBvdmVybG9hZCBmb3IgJyR7cmVjZWl2ZXJUeXBlLnR5cGV9LiR7YXN0LmFyZ3NbMF19KCR7dHlwZXNcbiAgICAgIC5tYXAoKHQpID0+IHQudW53cmFwcGVkVHlwZSlcbiAgICAgIC5qb2luKCcsICcpfSknYCxcbiAgICBhc3RcbiAgKVxufVxuXG5mdW5jdGlvbiByZXNvbHZlQXN0QXJyYXkoZXYsIGFzdEFycmF5LCBjdHgsIGkgPSBhc3RBcnJheS5sZW5ndGgpIHtcbiAgaWYgKGkgPT09IDApIHJldHVybiBbXVxuXG4gIGxldCBhc3luY1xuICBjb25zdCByZXN1bHRzID0gbmV3IEFycmF5KGkpXG4gIHdoaWxlIChpLS0pIGlmICgocmVzdWx0c1tpXSA9IGV2LnJ1bihhc3RBcnJheVtpXSwgY3R4KSkgaW5zdGFuY2VvZiBQcm9taXNlKSBhc3luYyA/Pz0gdHJ1ZVxuICByZXR1cm4gYXN5bmMgPyBQcm9taXNlLmFsbChyZXN1bHRzKSA6IHJlc3VsdHNcbn1cblxuZnVuY3Rpb24gc2FmZUZyb21FbnRyaWVzKGVudHJpZXMpIHtcbiAgY29uc3Qgb2JqID0ge31cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBlbnRyaWVzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgW2ssIHZdID0gZW50cmllc1tpXVxuICAgIGlmIChrID09PSAnX19wcm90b19fJyB8fCBrID09PSAnY29uc3RydWN0b3InIHx8IGsgPT09ICdwcm90b3R5cGUnKSBjb250aW51ZVxuICAgIG9ialtrXSA9IHZcbiAgfVxuICByZXR1cm4gb2JqXG59XG5cbmZ1bmN0aW9uIGNvbXByZWhlbnNpb25FbGVtZW50VHlwZShjaGssIGl0ZXJhYmxlLCBjdHgpIHtcbiAgY29uc3QgaXRlclR5cGUgPSBjaGsuY2hlY2soaXRlcmFibGUsIGN0eClcbiAgaWYgKGl0ZXJUeXBlLmtpbmQgPT09ICdkeW4nKSByZXR1cm4gaXRlclR5cGVcbiAgaWYgKGl0ZXJUeXBlLmtpbmQgPT09ICdsaXN0JykgcmV0dXJuIGl0ZXJUeXBlLnZhbHVlVHlwZVxuICBpZiAoaXRlclR5cGUua2luZCA9PT0gJ21hcCcpIHJldHVybiBpdGVyVHlwZS5rZXlUeXBlXG4gIHRocm93IGNoay5jcmVhdGVFcnJvcihcbiAgICAnaW52YWxpZF9jb21wcmVoZW5zaW9uX3JhbmdlJyxcbiAgICBgRXhwcmVzc2lvbiBvZiB0eXBlICcke2Noay5mb3JtYXRUeXBlKFxuICAgICAgaXRlclR5cGVcbiAgICApfScgY2Fubm90IGJlIHJhbmdlIG9mIGEgY29tcHJlaGVuc2lvbiAobXVzdCBiZSBsaXN0LCBtYXAsIG9yIGR5bmFtaWMpLmAsXG4gICAgaXRlcmFibGVcbiAgKVxufVxuXG5mdW5jdGlvbiB0b0l0ZXJhYmxlKGV2LCBhcmdzLCBjb2xsKSB7XG4gIGlmIChjb2xsIGluc3RhbmNlb2YgU2V0KSByZXR1cm4gWy4uLmNvbGxdXG4gIGlmIChjb2xsIGluc3RhbmNlb2YgTWFwKSByZXR1cm4gWy4uLmNvbGwua2V5cygpXVxuICBpZiAoY29sbCAmJiB0eXBlb2YgY29sbCA9PT0gJ29iamVjdCcpIHJldHVybiBvYmpLZXlzKGNvbGwpXG4gIHRocm93IGV2LmNyZWF0ZUVycm9yKFxuICAgICdpbnZhbGlkX2NvbXByZWhlbnNpb25fcmFuZ2UnLFxuICAgIGBFeHByZXNzaW9uIG9mIHR5cGUgJyR7ZXYuZGVidWdUeXBlKFxuICAgICAgY29sbFxuICAgICl9JyBjYW5ub3QgYmUgcmFuZ2Ugb2YgYSBjb21wcmVoZW5zaW9uIChtdXN0IGJlIGxpc3QsIG1hcCwgb3IgZHluYW1pYykuYCxcbiAgICBhcmdzLml0ZXJhYmxlXG4gIClcbn1cblxuZnVuY3Rpb24gcnVuUXVhbGlmaWVyKGl0ZW1zLCBhcmdzLCBldiwgY3R4KSB7XG4gIGlmICghaXNBcnJheShpdGVtcykpIGl0ZW1zID0gdG9JdGVyYWJsZShldiwgYXJncywgaXRlbXMpXG4gIGNvbnN0IGFjY3UgPSBldi5ydW4oYXJncy5pbml0LCAoY3R4ID0gYXJncy5pdGVyQ3R4LnJldXNlKGN0eCkpKVxuICBjdHguYWNjdVZhbHVlID0gYWNjdVxuICBpZiAoY3R4ID09PSBhcmdzLml0ZXJDdHgpIHJldHVybiBpdGVyYXRlUXVhbnRpZmllcihldiwgY3R4LCBhcmdzLCBpdGVtcywgYWNjdSwgMClcbiAgcmV0dXJuIGNvbnRpbnVlUXVhbnRpZmllcihldiwgY3R4LCBhcmdzLCBpdGVtcywgYWNjdSwgMClcbn1cblxuZnVuY3Rpb24gcnVuQ29tcHJlaGVuc2lvbihpdGVtcywgYXJncywgZXYsIGN0eCkge1xuICBpZiAoIWlzQXJyYXkoaXRlbXMpKSBpdGVtcyA9IHRvSXRlcmFibGUoZXYsIGFyZ3MsIGl0ZW1zKVxuICBjb25zdCBhY2N1ID0gZXYucnVuKGFyZ3MuaW5pdCwgKGN0eCA9IGFyZ3MuaXRlckN0eC5yZXVzZShjdHgpKSlcbiAgY3R4LmFjY3VWYWx1ZSA9IGFjY3VcbiAgaWYgKGN0eCA9PT0gYXJncy5pdGVyQ3R4KSByZXR1cm4gaXRlcmF0ZUxvb3AoZXYsIGN0eCwgYXJncywgaXRlbXMsIGFjY3UsIDApXG4gIHJldHVybiBjb250aW51ZUxvb3AoZXYsIGN0eCwgYXJncywgaXRlbXMsIGFjY3UsIDApXG59XG5cbmZ1bmN0aW9uIGl0ZXJhdGVMb29wKGV2LCBjdHgsIGFyZ3MsIGl0ZW1zLCBhY2N1LCBpKSB7XG4gIGNvbnN0IGNvbmRpdGlvbiA9IGFyZ3MuY29uZGl0aW9uXG4gIGNvbnN0IHN0ZXAgPSBhcmdzLnN0ZXBcbiAgY29uc3QgbGVuID0gaXRlbXMubGVuZ3RoXG4gIHdoaWxlIChpIDwgbGVuKSB7XG4gICAgaWYgKGNvbmRpdGlvbiAmJiAhY29uZGl0aW9uKGFjY3UpKSBicmVha1xuICAgIGFjY3UgPSBldi5ydW4oc3RlcCwgY3R4LnNldEl0ZXJWYWx1ZShpdGVtc1tpKytdLCBldikpXG4gICAgaWYgKGFjY3UgaW5zdGFuY2VvZiBQcm9taXNlKSByZXR1cm4gY29udGludWVMb29wKGV2LCBjdHgsIGFyZ3MsIGl0ZW1zLCBhY2N1LCBpKVxuICB9XG4gIHJldHVybiBhcmdzLnJlc3VsdChhY2N1KVxufVxuXG5hc3luYyBmdW5jdGlvbiBjb250aW51ZUxvb3AoZXYsIGN0eCwgYXJncywgaXRlbXMsIGFjY3UsIGkpIHtcbiAgaWYgKGN0eCA9PT0gYXJncy5pdGVyQ3R4KSBjdHguYXN5bmMgPSB0cnVlXG4gIGNvbnN0IGNvbmRpdGlvbiA9IGFyZ3MuY29uZGl0aW9uXG4gIGNvbnN0IHN0ZXAgPSBhcmdzLnN0ZXBcbiAgY29uc3QgbGVuID0gaXRlbXMubGVuZ3RoXG4gIGFjY3UgPSBhd2FpdCBhY2N1XG4gIHdoaWxlIChpIDwgbGVuKSB7XG4gICAgaWYgKGNvbmRpdGlvbiAmJiAhY29uZGl0aW9uKGFjY3UpKSByZXR1cm4gYXJncy5yZXN1bHQoYWNjdSlcbiAgICBhY2N1ID0gZXYucnVuKHN0ZXAsIGN0eC5zZXRJdGVyVmFsdWUoaXRlbXNbaSsrXSwgZXYpKVxuICAgIGlmIChhY2N1IGluc3RhbmNlb2YgUHJvbWlzZSkgYWNjdSA9IGF3YWl0IGFjY3VcbiAgfVxuICByZXR1cm4gYXJncy5yZXN1bHQoYWNjdSlcbn1cblxuZnVuY3Rpb24gaXRlcmF0ZVF1YW50aWZpZXIoZXYsIGN0eCwgYXJncywgaXRlbXMsIGFjY3UsIGksIGVycm9yLCBzdHApIHtcbiAgY29uc3QgY29uZGl0aW9uID0gYXJncy5jb25kaXRpb25cbiAgY29uc3Qgc3RlcCA9IGFyZ3Muc3RlcFxuICBjb25zdCBsZW4gPSBpdGVtcy5sZW5ndGhcbiAgd2hpbGUgKGkgPCBsZW4pIHtcbiAgICBpZiAoIWNvbmRpdGlvbihhY2N1KSkgcmV0dXJuIGFyZ3MucmVzdWx0KGFjY3UpXG4gICAgc3RwID0gZXYudHJ5RXZhbChzdGVwLCBjdHguc2V0SXRlclZhbHVlKGl0ZW1zW2krK10sIGV2KSlcbiAgICBpZiAoc3RwIGluc3RhbmNlb2YgUHJvbWlzZSkgcmV0dXJuIGNvbnRpbnVlUXVhbnRpZmllcihldiwgY3R4LCBhcmdzLCBpdGVtcywgYWNjdSwgaSwgZXJyb3IsIHN0cClcbiAgICBpZiAoc3RwIGluc3RhbmNlb2YgRXJyb3IgJiYgKGVycm9yID8/PSBzdHApKSBjb250aW51ZVxuICAgIGFjY3UgPSBzdHBcbiAgfVxuXG4gIGlmIChlcnJvciAmJiBjb25kaXRpb24oYWNjdSkpIHRocm93IGVycm9yXG4gIHJldHVybiBhcmdzLnJlc3VsdChhY2N1KVxufVxuXG5hc3luYyBmdW5jdGlvbiBjb250aW51ZVF1YW50aWZpZXIoZXYsIGN0eCwgYXJncywgaXRlbXMsIGFjY3UsIGksIGVycm9yLCBzdHApIHtcbiAgaWYgKGN0eCA9PT0gYXJncy5pdGVyQ3R4KSBjdHguYXN5bmMgPSB0cnVlXG4gIGNvbnN0IGNvbmRpdGlvbiA9IGFyZ3MuY29uZGl0aW9uXG4gIGNvbnN0IHN0ZXAgPSBhcmdzLnN0ZXBcbiAgY29uc3QgbGVuID0gaXRlbXMubGVuZ3RoXG5cbiAgc3RwID0gYXdhaXQgc3RwXG4gIGlmIChzdHAgaW5zdGFuY2VvZiBFcnJvcikgZXJyb3IgPz89IHN0cFxuICBlbHNlIGFjY3UgPSBzdHBcblxuICB3aGlsZSAoaSA8IGxlbikge1xuICAgIGlmICghY29uZGl0aW9uKGFjY3UpKSByZXR1cm4gYXJncy5yZXN1bHQoYWNjdSlcbiAgICBzdHAgPSBldi50cnlFdmFsKHN0ZXAsIGN0eC5zZXRJdGVyVmFsdWUoaXRlbXNbaSsrXSwgZXYpKVxuICAgIGlmIChzdHAgaW5zdGFuY2VvZiBQcm9taXNlKSBzdHAgPSBhd2FpdCBzdHBcbiAgICBpZiAoc3RwIGluc3RhbmNlb2YgRXJyb3IgJiYgKGVycm9yID8/PSBzdHApKSBjb250aW51ZVxuICAgIGFjY3UgPSBzdHBcbiAgfVxuICBpZiAoZXJyb3IgJiYgY29uZGl0aW9uKGFjY3UpKSB0aHJvdyBlcnJvclxuICByZXR1cm4gYXJncy5yZXN1bHQoYWNjdSlcbn1cblxuZnVuY3Rpb24gb0ZpZWxkQWNjZXNzKGxlZnQsIHJpZ2h0LCBhc3QsIGV2KSB7XG4gIHJldHVybiBldi5vcHRpb25hbFR5cGUuZmllbGQobGVmdCwgcmlnaHQsIGFzdCwgZXYpXG59XG5cbmZ1bmN0aW9uIGZpZWxkQWNjZXNzU3RhdGljKGxlZnQsIHJpZ2h0LCBhc3QsIGV2KSB7XG4gIHJldHVybiBhc3QubGVmdC5jaGVja2VkVHlwZS5maWVsZChsZWZ0LCByaWdodCwgYXN0LCBldilcbn1cblxuY29uc3QgZW1wdHkgPSBPYmplY3QuY3JlYXRlKG51bGwpXG5mdW5jdGlvbiBmaWVsZEFjY2VzcyhsZWZ0LCByaWdodCwgYXN0LCBldikge1xuICBzd2l0Y2ggKGxlZnQ/LmNvbnN0cnVjdG9yKSB7XG4gICAgY2FzZSB1bmRlZmluZWQ6XG4gICAgY2FzZSBPYmplY3Q6IHtcbiAgICAgIGNvbnN0IHYgPSBoYXNPd24obGVmdCB8fCBlbXB0eSwgcmlnaHQpID8gbGVmdFtyaWdodF0gOiB1bmRlZmluZWRcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHJldHVybiAoZXYuZGVidWdUeXBlKHYpLCB2KVxuICAgICAgYnJlYWtcbiAgICB9XG4gICAgY2FzZSBNYXA6IHtcbiAgICAgIGNvbnN0IHYgPSBsZWZ0LmdldChyaWdodClcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHJldHVybiAoZXYuZGVidWdUeXBlKHYpLCB2KVxuICAgICAgYnJlYWtcbiAgICB9XG4gICAgY2FzZSBBcnJheTpcbiAgICBjYXNlIFNldDpcbiAgICAgIHJldHVybiBldi5saXN0VHlwZS5maWVsZChsZWZ0LCByaWdodCwgYXN0LCBldilcbiAgICBkZWZhdWx0OlxuICAgICAgY29uc3QgdCA9IGV2Lm9iamVjdFR5cGVzQnlDb25zdHJ1Y3Rvci5nZXQobGVmdC5jb25zdHJ1Y3RvcilcbiAgICAgIGlmICh0KSByZXR1cm4gdC50eXBlLmZpZWxkKGxlZnQsIHJpZ2h0LCBhc3QsIGV2KVxuICAgICAgZWxzZSBpZiAodHlwZW9mIGxlZnQgPT09ICdvYmplY3QnKSB1bnN1cHBvcnRlZFR5cGUoZXYsIGxlZnQuY29uc3RydWN0b3IubmFtZSlcbiAgfVxuICB0aHJvdyBldi5jcmVhdGVFcnJvcignbm9fc3VjaF9rZXknLCBgTm8gc3VjaCBrZXk6ICR7cmlnaHR9YCwgYXN0KVxufVxuXG5jb25zdCBlbXB0eUxpc3QgPSAoKSA9PiBbXVxuY29uc3QgZW1wdHlNYXAgPSAoKSA9PiAoe30pXG5cbmV4cG9ydCBjb25zdCBPUEVSQVRPUlMgPSB7XG4gIHZhbHVlOiB7XG4gICAgY2hlY2soY2hrLCBhc3QpIHtcbiAgICAgIHJldHVybiBjaGsuZGVidWdUeXBlKGFzdC5hcmdzKVxuICAgIH0sXG4gICAgZXZhbHVhdGUoX2V2LCBhc3QpIHtcbiAgICAgIHJldHVybiBhc3QuYXJnc1xuICAgIH1cbiAgfSxcbiAgaWQ6IHtcbiAgICBjaGVjayhjaGssIGFzdCwgY3R4KSB7XG4gICAgICBjb25zdCB2YXJpYWJsZSA9IGN0eC5nZXRWYXJpYWJsZShhc3QuYXJncylcbiAgICAgIGlmICghdmFyaWFibGUpIHRocm93IGNoay5jcmVhdGVFcnJvcigndW5rbm93bl92YXJpYWJsZScsIGBVbmtub3duIHZhcmlhYmxlOiAke2FzdC5hcmdzfWAsIGFzdClcbiAgICAgIGlmICh2YXJpYWJsZS5jb25zdGFudCkge1xuICAgICAgICBjb25zdCBhbHRlcm5hdGUgPSBhc3QuY2xvbmUoT1BFUkFUT1JTLnZhbHVlLCB2YXJpYWJsZS52YWx1ZSlcbiAgICAgICAgYXN0LnNldE1ldGEoJ2FsdGVybmF0ZScsIGFsdGVybmF0ZSlcbiAgICAgICAgcmV0dXJuIGNoay5jaGVjayhhbHRlcm5hdGUsIGN0eClcbiAgICAgIH1cbiAgICAgIHJldHVybiB2YXJpYWJsZS50eXBlXG4gICAgfSxcbiAgICBldmFsdWF0ZShldiwgYXN0LCBjdHgpIHtcbiAgICAgIHJldHVybiBjdHguZ2V0Q2hlY2tlZFZhbHVlKGV2LCBhc3QpXG4gICAgfVxuICB9LFxuICAnLic6IHtcbiAgICBhbGlhczogJ2ZpZWxkQWNjZXNzJyxcbiAgICBjaGVjazogY2hlY2tBY2Nlc3NOb2RlLFxuICAgIGV2YWx1YXRlOiBldmFsdWF0ZUJpbmFyeUZpcnN0XG4gIH0sXG4gICcuPyc6IHtcbiAgICBhbGlhczogJ29wdGlvbmFsRmllbGRBY2Nlc3MnLFxuICAgIGNoZWNrOiBjaGVja09wdGlvbmFsQWNjZXNzTm9kZSxcbiAgICBldmFsdWF0ZTogZXZhbHVhdGVCaW5hcnlGaXJzdFxuICB9LFxuICAnW10nOiB7XG4gICAgYWxpYXM6ICdicmFja2V0QWNjZXNzJyxcbiAgICBjaGVjazogY2hlY2tBY2Nlc3NOb2RlLFxuICAgIGV2YWx1YXRlOiBldmFsdWF0ZUJpbmFyeVxuICB9LFxuICAnWz9dJzoge1xuICAgIGFsaWFzOiAnb3B0aW9uYWxCcmFja2V0QWNjZXNzJyxcbiAgICBjaGVjazogY2hlY2tPcHRpb25hbEFjY2Vzc05vZGUsXG4gICAgZXZhbHVhdGU6IGV2YWx1YXRlQmluYXJ5XG4gIH0sXG4gIGNhbGw6IHtcbiAgICBjaGVjayhjaGssIGFzdCwgY3R4KSB7XG4gICAgICBjb25zdCBbZnVuY3Rpb25OYW1lLCBhcmdzXSA9IGFzdC5hcmdzXG4gICAgICBjb25zdCBjYW5kaWRhdGVzID0gKGFzdC5jYW5kaWRhdGVzID0gY2hrLnJlZ2lzdHJ5LmZ1bmN0aW9uQ2FuZGlkYXRlcyhcbiAgICAgICAgZmFsc2UsXG4gICAgICAgIGZ1bmN0aW9uTmFtZSxcbiAgICAgICAgYXJncy5sZW5ndGhcbiAgICAgICkpXG5cbiAgICAgIGNvbnN0IGFyZ1R5cGVzID0gKGFzdC5hcmdUeXBlcyA9IGFyZ3MubWFwKChhKSA9PiBjaGsuY2hlY2soYSwgY3R4KSkpXG4gICAgICBjb25zdCBkZWNsID0gY2FuZGlkYXRlcy5maW5kRnVuY3Rpb24oYXJnVHlwZXMpXG5cbiAgICAgIGlmICghZGVjbCkge1xuICAgICAgICB0aHJvdyBjaGsuY3JlYXRlRXJyb3IoXG4gICAgICAgICAgJ25vX21hdGNoaW5nX292ZXJsb2FkJyxcbiAgICAgICAgICBgZm91bmQgbm8gbWF0Y2hpbmcgb3ZlcmxvYWQgZm9yICcke2Z1bmN0aW9uTmFtZX0oJHtjaGsuZm9ybWF0VHlwZUxpc3QoYXJnVHlwZXMpfSknYCxcbiAgICAgICAgICBhc3RcbiAgICAgICAgKVxuICAgICAgfVxuXG4gICAgICBjb25zdCBoYW5kbGUgPSBhcmdUeXBlcy5zb21lKCh0KSA9PiB0Lmhhc0R5blR5cGUpXG4gICAgICAgID8gY2FsbEZuXG4gICAgICAgIDogKGRlY2wuaGFuZGxlci5fX2hhbmRsZSA/Pz0gKGwsIF9hc3QsIGUpID0+IGNhbGxGdW5jdGlvbkhhbmRsZXIoZGVjbC5oYW5kbGVyLCBlLCBsLCBfYXN0KSlcblxuICAgICAgYXN0LmhhbmRsZSA9IG1heWJlQXN5bmMoYXJncywgZmFsc2UsIGhhbmRsZSlcbiAgICAgIHJldHVybiBkZWNsLnJldHVyblR5cGVcbiAgICB9LFxuICAgIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIGFzdC5oYW5kbGUocmVzb2x2ZUFzdEFycmF5KGV2LCBhc3QuYXJnc1sxXSwgY3R4KSwgYXN0LCBldilcbiAgICB9XG4gIH0sXG4gIHJjYWxsOiB7XG4gICAgY2hlY2soY2hrLCBhc3QsIGN0eCkge1xuICAgICAgY29uc3QgW21ldGhvZE5hbWUsIHJlY2VpdmVyLCBhcmdzXSA9IGFzdC5hcmdzXG4gICAgICBjb25zdCByZWNlaXZlclR5cGUgPSBjaGsuY2hlY2socmVjZWl2ZXIsIGN0eClcbiAgICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSAoYXN0LmNhbmRpZGF0ZXMgPSBjaGsucmVnaXN0cnkuZnVuY3Rpb25DYW5kaWRhdGVzKFxuICAgICAgICB0cnVlLFxuICAgICAgICBtZXRob2ROYW1lLFxuICAgICAgICBhcmdzLmxlbmd0aFxuICAgICAgKSlcblxuICAgICAgY29uc3QgYXJnVHlwZXMgPSAoYXN0LmFyZ1R5cGVzID0gYXJncy5tYXAoKGEpID0+IGNoay5jaGVjayhhLCBjdHgpKSlcbiAgICAgIGFzdC5yZWNlaXZlcldpdGhBcmdzID0gW3JlY2VpdmVyLCAuLi5hcmdzXVxuICAgICAgYXN0LmhhbmRsZSA9IG1heWJlQXN5bmMoYXN0LnJlY2VpdmVyV2l0aEFyZ3MsIGZhbHNlLCBjYWxsUmVjRm4pXG5cbiAgICAgIGlmIChyZWNlaXZlclR5cGUua2luZCA9PT0gJ2R5bicgJiYgY2FuZGlkYXRlcy5yZXR1cm5UeXBlKSByZXR1cm4gY2FuZGlkYXRlcy5yZXR1cm5UeXBlXG4gICAgICBjb25zdCBkZWNsID0gY2FuZGlkYXRlcy5maW5kRnVuY3Rpb24oYXJnVHlwZXMsIHJlY2VpdmVyVHlwZSlcblxuICAgICAgaWYgKCFkZWNsKSB7XG4gICAgICAgIHRocm93IGNoay5jcmVhdGVFcnJvcihcbiAgICAgICAgICAnbm9fbWF0Y2hpbmdfb3ZlcmxvYWQnLFxuICAgICAgICAgIGBmb3VuZCBubyBtYXRjaGluZyBvdmVybG9hZCBmb3IgJyR7cmVjZWl2ZXJUeXBlLnR5cGV9LiR7bWV0aG9kTmFtZX0oJHtjaGsuZm9ybWF0VHlwZUxpc3QoXG4gICAgICAgICAgICBhcmdUeXBlc1xuICAgICAgICAgICl9KSdgLFxuICAgICAgICAgIGFzdFxuICAgICAgICApXG4gICAgICB9XG5cbiAgICAgIGlmICghcmVjZWl2ZXJUeXBlLmhhc1BsYWNlaG9sZGVyVHlwZSAmJiAhYXJnVHlwZXMuc29tZSgodCkgPT4gdC5oYXNEeW5UeXBlKSkge1xuICAgICAgICBjb25zdCBmbiA9IGRlY2wuaGFuZGxlclxuICAgICAgICBjb25zdCBoYW5kbGUgPSAoZm4uX19oYW5kbGUgPz89IChhLCBldiwgX2FzdCkgPT4gY2FsbEZ1bmN0aW9uSGFuZGxlcihmbiwgZXYsIGEsIF9hc3QpKVxuICAgICAgICBhc3QuaGFuZGxlID0gbWF5YmVBc3luYyhhc3QucmVjZWl2ZXJXaXRoQXJncywgZmFsc2UsIGhhbmRsZSlcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGRlY2wucmV0dXJuVHlwZVxuICAgIH0sXG4gICAgZXZhbHVhdGUoZXYsIGFzdCwgY3R4KSB7XG4gICAgICByZXR1cm4gYXN0LmhhbmRsZShyZXNvbHZlQXN0QXJyYXkoZXYsIGFzdC5yZWNlaXZlcldpdGhBcmdzLCBjdHgpLCBldiwgYXN0KVxuICAgIH1cbiAgfSxcbiAgbGlzdDoge1xuICAgIGNoZWNrKGNoaywgYXN0LCBjdHgpIHtcbiAgICAgIGNvbnN0IGFyciA9IGFzdC5hcmdzXG4gICAgICBjb25zdCBhcnJMZW4gPSBhcnIubGVuZ3RoXG4gICAgICBpZiAoYXJyTGVuID09PSAwKSByZXR1cm4gYXN0LnNldE1ldGEoJ2V2YWx1YXRlJywgZW1wdHlMaXN0KSAmJiBjaGsuZ2V0VHlwZSgnbGlzdDxUPicpXG5cbiAgICAgIGxldCB2YWx1ZVR5cGUgPSBjaGsuY2hlY2soYXJyWzBdLCBjdHgpXG4gICAgICBjb25zdCBjaGVjayA9IGNoay5vcHRzLmhvbW9nZW5lb3VzQWdncmVnYXRlTGl0ZXJhbHMgPyBjaGVja0VsZW1lbnRIb21vZ2Vub3VzIDogY2hlY2tFbGVtZW50XG5cbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgYXJyTGVuOyBpKyspXG4gICAgICAgIHZhbHVlVHlwZSA9IGNoZWNrKGNoaywgY3R4LCB2YWx1ZVR5cGUsIGFycltpXSwgJ2hldGVyb2dlbmVvdXNfbGlzdF9lbGVtZW50JylcbiAgICAgIHJldHVybiBjaGsucmVnaXN0cnkuZ2V0TGlzdFR5cGUodmFsdWVUeXBlKVxuICAgIH0sXG4gICAgZXZhbHVhdGUoZXYsIGFzdCwgY3R4KSB7XG4gICAgICByZXR1cm4gcmVzb2x2ZUFzdEFycmF5KGV2LCBhc3QuYXJncywgY3R4KVxuICAgIH1cbiAgfSxcbiAgbWFwOiB7XG4gICAgY2hlY2soY2hrLCBhc3QsIGN0eCkge1xuICAgICAgY29uc3QgYXJyID0gYXN0LmFyZ3NcbiAgICAgIGNvbnN0IGFyckxlbiA9IGFyci5sZW5ndGhcbiAgICAgIGlmIChhcnJMZW4gPT09IDApIHJldHVybiBhc3Quc2V0TWV0YSgnZXZhbHVhdGUnLCBlbXB0eU1hcCkgJiYgY2hrLmdldFR5cGUoJ21hcDxLLCBWPicpXG5cbiAgICAgIGNvbnN0IGNoZWNrID0gY2hrLm9wdHMuaG9tb2dlbmVvdXNBZ2dyZWdhdGVMaXRlcmFscyA/IGNoZWNrRWxlbWVudEhvbW9nZW5vdXMgOiBjaGVja0VsZW1lbnRcbiAgICAgIGxldCBrZXlUeXBlID0gY2hrLmNoZWNrKGFyclswXVswXSwgY3R4KVxuICAgICAgbGV0IHZhbHVlVHlwZSA9IGNoay5jaGVjayhhcnJbMF1bMV0sIGN0eClcbiAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgYXJyTGVuOyBpKyspIHtcbiAgICAgICAgY29uc3QgZSA9IGFycltpXVxuICAgICAgICBrZXlUeXBlID0gY2hlY2soY2hrLCBjdHgsIGtleVR5cGUsIGVbMF0sICdoZXRlcm9nZW5lb3VzX21hcF9rZXknKVxuICAgICAgICB2YWx1ZVR5cGUgPSBjaGVjayhjaGssIGN0eCwgdmFsdWVUeXBlLCBlWzFdLCAnaGV0ZXJvZ2VuZW91c19tYXBfdmFsdWUnKVxuICAgICAgfVxuICAgICAgcmV0dXJuIGNoay5yZWdpc3RyeS5nZXRNYXBUeXBlKGtleVR5cGUsIHZhbHVlVHlwZSlcbiAgICB9LFxuICAgIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgICAgY29uc3QgYXN0RW50cmllcyA9IGFzdC5hcmdzXG4gICAgICBjb25zdCBsZW4gPSBhc3RFbnRyaWVzLmxlbmd0aFxuICAgICAgY29uc3QgcmVzdWx0cyA9IG5ldyBBcnJheShsZW4pXG4gICAgICBsZXQgYXN5bmNcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgICAgY29uc3QgZSA9IGFzdEVudHJpZXNbaV1cbiAgICAgICAgY29uc3QgayA9IGV2LnJ1bihlWzBdLCBjdHgpXG4gICAgICAgIGNvbnN0IHYgPSBldi5ydW4oZVsxXSwgY3R4KVxuICAgICAgICBpZiAoayBpbnN0YW5jZW9mIFByb21pc2UgfHwgdiBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgICAgICByZXN1bHRzW2ldID0gUHJvbWlzZS5hbGwoW2ssIHZdKVxuICAgICAgICAgIGFzeW5jID8/PSB0cnVlXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmVzdWx0c1tpXSA9IFtrLCB2XVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoYXN5bmMpIHJldHVybiBQcm9taXNlLmFsbChyZXN1bHRzKS50aGVuKHNhZmVGcm9tRW50cmllcylcbiAgICAgIHJldHVybiBzYWZlRnJvbUVudHJpZXMocmVzdWx0cylcbiAgICB9XG4gIH0sXG4gIGNvbXByZWhlbnNpb246IHtcbiAgICBjaGVjayhjaGssIGFzdCwgY3R4KSB7XG4gICAgICBjb25zdCBhcmdzID0gYXN0LmFyZ3NcbiAgICAgIGFyZ3MuaXRlckN0eCA9IGN0eFxuICAgICAgICAuZm9ya1dpdGhWYXJpYWJsZShhcmdzLml0ZXJWYXJOYW1lLCBjb21wcmVoZW5zaW9uRWxlbWVudFR5cGUoY2hrLCBhcmdzLml0ZXJhYmxlLCBjdHgpKVxuICAgICAgICAuc2V0QWNjdVR5cGUoY2hrLmNoZWNrKGFyZ3MuaW5pdCwgY3R4KSlcblxuICAgICAgY29uc3Qgc3RlcFR5cGUgPSBjaGsuY2hlY2soYXJncy5zdGVwLCBhcmdzLml0ZXJDdHgpXG4gICAgICBjb25zdCBoYW5kbGVyID0gYXJncy5lcnJvcnNBcmVGYXRhbCA/IHJ1bkNvbXByZWhlbnNpb24gOiBydW5RdWFsaWZpZXJcbiAgICAgIGFzdC5oYW5kbGUgPSBtYXliZUFzeW5jKGFyZ3MuaXRlcmFibGUsIGZhbHNlLCBoYW5kbGVyKVxuICAgICAgaWYgKGFyZ3Mua2luZCA9PT0gJ3F1YW50aWZpZXInKSByZXR1cm4gY2hrLmJvb2xUeXBlXG4gICAgICByZXR1cm4gc3RlcFR5cGVcbiAgICB9LFxuICAgIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIGFzdC5oYW5kbGUoZXYucnVuKGFzdC5hcmdzLml0ZXJhYmxlLCBjdHgpLCBhc3QuYXJncywgZXYsIGN0eClcbiAgICB9XG4gIH0sXG4gIGFjY3VWYWx1ZToge1xuICAgIGNoZWNrKF9jaGssIF9hc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIGN0eC5hY2N1VHlwZVxuICAgIH0sXG4gICAgZXZhbHVhdGUoX2V2LCBfYXN0LCBjdHgpIHtcbiAgICAgIHJldHVybiBjdHguYWNjdVZhbHVlXG4gICAgfVxuICB9LFxuICBhY2N1SW5jOiB7XG4gICAgY2hlY2soX2NoaywgX2FzdCwgY3R4KSB7XG4gICAgICByZXR1cm4gY3R4LmFjY3VUeXBlXG4gICAgfSxcbiAgICBldmFsdWF0ZShfZXYsIF9hc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIChjdHguYWNjdVZhbHVlICs9IDEpXG4gICAgfVxuICB9LFxuICBhY2N1UHVzaDoge1xuICAgIGNoZWNrKGNoaywgYXN0LCBjdHgpIHtcbiAgICAgIGNvbnN0IGxpc3RUeXBlID0gY3R4LmFjY3VUeXBlXG4gICAgICBjb25zdCBpdGVtVHlwZSA9IGNoay5jaGVjayhhc3QuYXJncywgY3R4KVxuICAgICAgaWYgKCFhc3QuYXJncy5tYXliZUFzeW5jKSBhc3Quc2V0TWV0YSgnZXZhbHVhdGUnLCBPUEVSQVRPUlMuYWNjdVB1c2guZXZhbHVhdGVTeW5jKVxuICAgICAgaWYgKGxpc3RUeXBlLmtpbmQgPT09ICdsaXN0JyAmJiBsaXN0VHlwZS52YWx1ZVR5cGUua2luZCAhPT0gJ3BhcmFtJykgcmV0dXJuIGxpc3RUeXBlXG4gICAgICByZXR1cm4gY2hrLnJlZ2lzdHJ5LmdldExpc3RUeXBlKGl0ZW1UeXBlKVxuICAgIH0sXG4gICAgZXZhbHVhdGVTeW5jKGV2LCBhc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIChjdHguYWNjdVZhbHVlLnB1c2goZXYucnVuKGFzdC5hcmdzLCBjdHgpKSwgY3R4LmFjY3VWYWx1ZSlcbiAgICB9LFxuICAgIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgICAgY29uc3QgYXJyID0gY3R4LmFjY3VWYWx1ZVxuICAgICAgY29uc3QgZWwgPSBldi5ydW4oYXN0LmFyZ3MsIGN0eClcbiAgICAgIGlmIChlbCBpbnN0YW5jZW9mIFByb21pc2UpIHJldHVybiBlbC50aGVuKChfZSkgPT4gYXJyLnB1c2goX2UpICYmIGFycilcbiAgICAgIGFyci5wdXNoKGVsKVxuICAgICAgcmV0dXJuIGFyclxuICAgIH1cbiAgfSxcbiAgJz86Jzoge1xuICAgIGFsaWFzOiAndGVybmFyeScsXG4gICAgY2hlY2soY2hrLCBhc3QsIGN0eCkge1xuICAgICAgY29uc3QgY29uZGFzdCA9IChhc3QuY29uZGl0aW9uID0gYXN0LmFyZ3NbMF0pXG4gICAgICBjb25zdCBsZWZ0YXN0ID0gKGFzdC5sZWZ0ID0gYXN0LmFyZ3NbMV0pXG4gICAgICBjb25zdCByaWdodGFzdCA9IChhc3QucmlnaHQgPSBhc3QuYXJnc1syXSlcbiAgICAgIGNvbnN0IGNvbmRUeXBlID0gY2hrLmNoZWNrKGNvbmRhc3QsIGN0eClcbiAgICAgIGlmICghY29uZFR5cGUuaXNEeW5PckJvb2woKSkge1xuICAgICAgICB0aHJvdyBjaGsuY3JlYXRlRXJyb3IoXG4gICAgICAgICAgJ2ludmFsaWRfY29uZGl0aW9uX3R5cGUnLFxuICAgICAgICAgIGAke2NvbmRhc3QubWV0YS5sYWJlbCB8fCAnVGVybmFyeSBjb25kaXRpb24gbXVzdCBiZSBib29sJ30sIGdvdCAnJHtjaGsuZm9ybWF0VHlwZShjb25kVHlwZSl9J2AsXG4gICAgICAgICAgY29uZGFzdFxuICAgICAgICApXG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGxlZnRUeXBlID0gY2hrLmNoZWNrKGxlZnRhc3QsIGN0eClcbiAgICAgIGNvbnN0IHJpZ2h0VHlwZSA9IGNoay5jaGVjayhyaWdodGFzdCwgY3R4KVxuICAgICAgY29uc3QgdW5pZmllZCA9IGxlZnRUeXBlLnVuaWZ5KGNoay5yZWdpc3RyeSwgcmlnaHRUeXBlKVxuXG4gICAgICBhc3QuaGFuZGxlID0gbWF5YmVBc3luYyhjb25kYXN0LCBmYWxzZSwgaGFuZGxlVGVybmFyeSlcbiAgICAgIGlmICh1bmlmaWVkKSByZXR1cm4gdW5pZmllZFxuXG4gICAgICB0aHJvdyBjaGsuY3JlYXRlRXJyb3IoXG4gICAgICAgICdpbmNvbXBhdGlibGVfdGVybmFyeV9icmFuY2hlcycsXG4gICAgICAgIGBUZXJuYXJ5IGJyYW5jaGVzIG11c3QgaGF2ZSB0aGUgc2FtZSB0eXBlLCBnb3QgJyR7Y2hrLmZvcm1hdFR5cGUoXG4gICAgICAgICAgbGVmdFR5cGVcbiAgICAgICAgKX0nIGFuZCAnJHtjaGsuZm9ybWF0VHlwZShyaWdodFR5cGUpfSdgLFxuICAgICAgICBhc3RcbiAgICAgIClcbiAgICB9LFxuICAgIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgICAgcmV0dXJuIGFzdC5oYW5kbGUoZXYucnVuKGFzdC5jb25kaXRpb24sIGN0eCksIGV2LCBhc3QsIGN0eClcbiAgICB9XG4gIH0sXG4gICd8fCc6IHtcbiAgICBjaGVjazogY2hlY2tMb2dpY2FsT3AsXG4gICAgZXZhbHVhdGUoZXYsIGFzdCwgY3R4KSB7XG4gICAgICBjb25zdCBsID0gZXYudHJ5RXZhbChhc3QubGVmdCwgY3R4KVxuICAgICAgaWYgKGwgPT09IHRydWUpIHJldHVybiB0cnVlXG4gICAgICBpZiAobCA9PT0gZmFsc2UpIHtcbiAgICAgICAgY29uc3QgcmlnaHQgPSBldi5ydW4oYXN0LnJpZ2h0LCBjdHgpXG4gICAgICAgIGlmICh0eXBlb2YgcmlnaHQgPT09ICdib29sZWFuJykgcmV0dXJuIHJpZ2h0XG4gICAgICAgIHJldHVybiBfbG9naWNhbE9wKHRydWUsIGV2LCBhc3QsIGwsIHJpZ2h0KVxuICAgICAgfVxuICAgICAgaWYgKGwgaW5zdGFuY2VvZiBQcm9taXNlKVxuICAgICAgICByZXR1cm4gbC50aGVuKChfbCkgPT5cbiAgICAgICAgICBfbCA9PT0gdHJ1ZSA/IF9sIDogX2xvZ2ljYWxPcCh0cnVlLCBldiwgYXN0LCBfbCwgZXYucnVuKGFzdC5yaWdodCwgY3R4KSlcbiAgICAgICAgKVxuICAgICAgcmV0dXJuIF9sb2dpY2FsT3AodHJ1ZSwgZXYsIGFzdCwgbCwgZXYucnVuKGFzdC5yaWdodCwgY3R4KSlcbiAgICB9XG4gIH0sXG4gICcmJic6IHtcbiAgICBjaGVjazogY2hlY2tMb2dpY2FsT3AsXG4gICAgZXZhbHVhdGUoZXYsIGFzdCwgY3R4KSB7XG4gICAgICBjb25zdCBsID0gZXYudHJ5RXZhbChhc3QubGVmdCwgY3R4KVxuICAgICAgaWYgKGwgPT09IGZhbHNlKSByZXR1cm4gZmFsc2VcbiAgICAgIGlmIChsID09PSB0cnVlKSB7XG4gICAgICAgIGNvbnN0IHJpZ2h0ID0gZXYucnVuKGFzdC5yaWdodCwgY3R4KVxuICAgICAgICBpZiAodHlwZW9mIHJpZ2h0ID09PSAnYm9vbGVhbicpIHJldHVybiByaWdodFxuICAgICAgICByZXR1cm4gX2xvZ2ljYWxPcChmYWxzZSwgZXYsIGFzdCwgbCwgcmlnaHQpXG4gICAgICB9XG4gICAgICBpZiAobCBpbnN0YW5jZW9mIFByb21pc2UpXG4gICAgICAgIHJldHVybiBsLnRoZW4oKF9sKSA9PlxuICAgICAgICAgIF9sID09PSBmYWxzZSA/IF9sIDogX2xvZ2ljYWxPcChmYWxzZSwgZXYsIGFzdCwgX2wsIGV2LnJ1bihhc3QucmlnaHQsIGN0eCkpXG4gICAgICAgIClcbiAgICAgIHJldHVybiBfbG9naWNhbE9wKGZhbHNlLCBldiwgYXN0LCBsLCBldi5ydW4oYXN0LnJpZ2h0LCBjdHgpKVxuICAgIH1cbiAgfSxcbiAgJyFfJzoge2FsaWFzOiAndW5hcnlOb3QnLCBjaGVjazogY2hlY2tVbmFyeSwgZXZhbHVhdGU6IGV2YWx1YXRlVW5hcnl9LFxuICAnLV8nOiB7YWxpYXM6ICd1bmFyeU1pbnVzJywgY2hlY2s6IGNoZWNrVW5hcnksIGV2YWx1YXRlOiBldmFsdWF0ZVVuYXJ5fVxufVxuXG5jb25zdCBiaW5hcnlPcGVyYXRvcnMgPSBbJyE9JywgJz09JywgJ2luJywgJysnLCAnLScsICcqJywgJy8nLCAnJScsICc8JywgJzw9JywgJz4nLCAnPj0nXVxuZm9yIChjb25zdCBvcCBvZiBiaW5hcnlPcGVyYXRvcnMpIE9QRVJBVE9SU1tvcF0gPSB7Y2hlY2s6IGNoZWNrQmluYXJ5LCBldmFsdWF0ZTogZXZhbHVhdGVCaW5hcnl9XG5mb3IgKGNvbnN0IG9wIG9mIG9iaktleXMoT1BFUkFUT1JTKSkge1xuICBjb25zdCBvYmogPSBPUEVSQVRPUlNbb3BdXG4gIG9iai5uYW1lID0gb3BcbiAgaWYgKG9iai5hbGlhcykgT1BFUkFUT1JTW29iai5hbGlhc10gPSBvYmpcbn1cbiIsICJpbXBvcnQge2V2YWx1YXRpb25FcnJvciwgcGFyc2VFcnJvcn0gZnJvbSAnLi9lcnJvcnMuanMnXG5pbXBvcnQge09QRVJBVE9SUyBhcyBPUFN9IGZyb20gJy4vb3BlcmF0b3JzLmpzJ1xuY29uc3QgaWRlbnRpdHkgPSAoeCkgPT4geFxuXG5mdW5jdGlvbiBhc3NlcnRJZGVudGlmaWVyKG5vZGUsIG1lc3NhZ2UpIHtcbiAgaWYgKG5vZGUub3AgPT09ICdpZCcpIHJldHVybiBub2RlLmFyZ3NcbiAgdGhyb3cgcGFyc2VFcnJvcignaW52YWxpZF9tYWNyb19hcmd1bWVudCcsIG1lc3NhZ2UsIG5vZGUpXG59XG5cbmZ1bmN0aW9uIGNyZWF0ZU1hcEV4cGFuZGVyKGhhc0ZpbHRlcikge1xuICBjb25zdCBmdW5jdGlvbkRlc2MgPSBoYXNGaWx0ZXIgPyAnbWFwKHZhciwgZmlsdGVyLCB0cmFuc2Zvcm0pJyA6ICdtYXAodmFyLCB0cmFuc2Zvcm0pJ1xuICBjb25zdCBpbnZhbGlkTXNnID0gYCR7ZnVuY3Rpb25EZXNjfSBpbnZhbGlkIHByZWRpY2F0ZSBpdGVyYXRpb24gdmFyaWFibGVgXG4gIGNvbnN0IGxhYmVsID0gYCR7ZnVuY3Rpb25EZXNjfSBmaWx0ZXIgcHJlZGljYXRlIG11c3QgcmV0dXJuIGJvb2xgXG5cbiAgcmV0dXJuICh7YXJncywgcmVjZWl2ZXIsIGFzdDogY2FsbEFzdH0pID0+IHtcbiAgICBjb25zdCBbaXRlclZhciwgcHJlZGljYXRlLCB0cmFuc2Zvcm1dID0gaGFzRmlsdGVyID8gYXJncyA6IFthcmdzWzBdLCBudWxsLCBhcmdzWzFdXVxuXG4gICAgbGV0IHN0ZXAgPSB0cmFuc2Zvcm0uY2xvbmUoT1BTLmFjY3VQdXNoLCB0cmFuc2Zvcm0pXG4gICAgaWYgKHByZWRpY2F0ZSkge1xuICAgICAgY29uc3QgYWNjdVZhbHVlID0gcHJlZGljYXRlLmNsb25lKE9QUy5hY2N1VmFsdWUpXG4gICAgICBzdGVwID0gcHJlZGljYXRlLmNsb25lKE9QUy50ZXJuYXJ5LCBbcHJlZGljYXRlLnNldE1ldGEoJ2xhYmVsJywgbGFiZWwpLCBzdGVwLCBhY2N1VmFsdWVdKVxuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBjYWxsQXN0OiBjYWxsQXN0LmNsb25lKE9QUy5jb21wcmVoZW5zaW9uLCB7XG4gICAgICAgIGVycm9yc0FyZUZhdGFsOiB0cnVlLFxuICAgICAgICBpdGVyYWJsZTogcmVjZWl2ZXIsXG4gICAgICAgIGl0ZXJWYXJOYW1lOiBhc3NlcnRJZGVudGlmaWVyKGl0ZXJWYXIsIGludmFsaWRNc2cpLFxuICAgICAgICBpbml0OiBjYWxsQXN0LmNsb25lKE9QUy5saXN0LCBbXSksXG4gICAgICAgIHN0ZXAsXG4gICAgICAgIHJlc3VsdDogaWRlbnRpdHlcbiAgICAgIH0pXG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZUZpbHRlckV4cGFuZGVyKCkge1xuICBjb25zdCBmdW5jdGlvbkRlc2MgPSAnZmlsdGVyKHZhciwgcHJlZGljYXRlKSdcbiAgY29uc3QgaW52YWxpZE1zZyA9IGAke2Z1bmN0aW9uRGVzY30gaW52YWxpZCBwcmVkaWNhdGUgaXRlcmF0aW9uIHZhcmlhYmxlYFxuICBjb25zdCBsYWJlbCA9IGAke2Z1bmN0aW9uRGVzY30gcHJlZGljYXRlIG11c3QgcmV0dXJuIGJvb2xgXG5cbiAgcmV0dXJuICh7YXJncywgcmVjZWl2ZXIsIGFzdDogY2FsbEFzdH0pID0+IHtcbiAgICBjb25zdCBpdGVyVmFyTmFtZSA9IGFzc2VydElkZW50aWZpZXIoYXJnc1swXSwgaW52YWxpZE1zZylcbiAgICBjb25zdCBhY2N1VmFsdWUgPSBjYWxsQXN0LmNsb25lKE9QUy5hY2N1VmFsdWUpXG4gICAgY29uc3QgcHJlZGljYXRlID0gYXJnc1sxXS5zZXRNZXRhKCdsYWJlbCcsIGxhYmVsKVxuICAgIGNvbnN0IGFwcGVuZEl0ZW0gPSBjYWxsQXN0LmNsb25lKE9QUy5hY2N1UHVzaCwgY2FsbEFzdC5jbG9uZShPUFMuaWQsIGl0ZXJWYXJOYW1lKSlcbiAgICBjb25zdCBzdGVwID0gcHJlZGljYXRlLmNsb25lKE9QUy50ZXJuYXJ5LCBbcHJlZGljYXRlLCBhcHBlbmRJdGVtLCBhY2N1VmFsdWVdKVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGNhbGxBc3Q6IGNhbGxBc3QuY2xvbmUoT1BTLmNvbXByZWhlbnNpb24sIHtcbiAgICAgICAgZXJyb3JzQXJlRmF0YWw6IHRydWUsXG4gICAgICAgIGl0ZXJhYmxlOiByZWNlaXZlcixcbiAgICAgICAgaXRlclZhck5hbWUsXG4gICAgICAgIGluaXQ6IGNhbGxBc3QuY2xvbmUoT1BTLmxpc3QsIFtdKSxcbiAgICAgICAgc3RlcCxcbiAgICAgICAgcmVzdWx0OiBpZGVudGl0eVxuICAgICAgfSlcbiAgICB9XG4gIH1cbn1cblxuZnVuY3Rpb24gY3JlYXRlUXVhbnRpZmllckV4cGFuZGVyKG9wdHMpIHtcbiAgY29uc3QgaW52YWxpZE1zZyA9IGAke29wdHMubmFtZX0odmFyLCBwcmVkaWNhdGUpIGludmFsaWQgcHJlZGljYXRlIGl0ZXJhdGlvbiB2YXJpYWJsZWBcbiAgY29uc3QgbGFiZWwgPSBgJHtvcHRzLm5hbWV9KHZhciwgcHJlZGljYXRlKSBwcmVkaWNhdGUgbXVzdCByZXR1cm4gYm9vbGBcbiAgcmV0dXJuICh7YXJncywgcmVjZWl2ZXIsIGFzdDogY2FsbEFzdH0pID0+IHtcbiAgICBjb25zdCBwcmVkaWNhdGUgPSBhcmdzWzFdLnNldE1ldGEoJ2xhYmVsJywgbGFiZWwpXG4gICAgY29uc3QgdHJhbnNmb3JtID0gb3B0cy50cmFuc2Zvcm0oe2FyZ3MsIGFzdDogY2FsbEFzdCwgcHJlZGljYXRlLCBvcHRzfSlcblxuICAgIHJldHVybiB7XG4gICAgICBjYWxsQXN0OiBjYWxsQXN0LmNsb25lKE9QUy5jb21wcmVoZW5zaW9uLCB7XG4gICAgICAgIGtpbmQ6ICdxdWFudGlmaWVyJyxcbiAgICAgICAgZXJyb3JzQXJlRmF0YWw6IG9wdHMuZXJyb3JzQXJlRmF0YWwgfHwgZmFsc2UsXG4gICAgICAgIGl0ZXJhYmxlOiByZWNlaXZlcixcbiAgICAgICAgaXRlclZhck5hbWU6IGFzc2VydElkZW50aWZpZXIoYXJnc1swXSwgaW52YWxpZE1zZyksXG4gICAgICAgIGluaXQ6IHRyYW5zZm9ybS5pbml0LFxuICAgICAgICBjb25kaXRpb246IHRyYW5zZm9ybS5jb25kaXRpb24sXG4gICAgICAgIHN0ZXA6IHRyYW5zZm9ybS5zdGVwLFxuICAgICAgICByZXN1bHQ6IHRyYW5zZm9ybS5yZXN1bHQgfHwgaWRlbnRpdHlcbiAgICAgIH0pXG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZUhhc0V4cGFuZGVyKCkge1xuICBjb25zdCBpbnZhbGlkSGFzQXJndW1lbnQgPSAnaGFzKCkgaW52YWxpZCBhcmd1bWVudCdcblxuICBmdW5jdGlvbiBldmFsdWF0ZShldiwgbWFjcm8sIGN0eCkge1xuICAgIGNvbnN0IG5vZGVzID0gbWFjcm8ubWFjcm9IYXNQcm9wc1xuICAgIGxldCBpID0gbm9kZXMubGVuZ3RoXG4gICAgbGV0IG9iaiA9IGV2LnJ1bihub2Rlc1stLWldLCBjdHgpXG4gICAgbGV0IGluT3B0aW9uYWxDb250ZXh0XG4gICAgd2hpbGUgKGktLSkge1xuICAgICAgY29uc3Qgbm9kZSA9IG5vZGVzW2ldXG4gICAgICBpZiAobm9kZS5vcCA9PT0gJy4/JykgaW5PcHRpb25hbENvbnRleHQgPz89IHRydWVcbiAgICAgIG9iaiA9IGV2LmRlYnVnVHlwZShvYmopLmZpZWxkTGF6eShvYmosIG5vZGUuYXJnc1sxXSwgbm9kZSwgZXYpXG4gICAgICBpZiAob2JqICE9PSB1bmRlZmluZWQpIGNvbnRpbnVlXG4gICAgICBpZiAoISghaW5PcHRpb25hbENvbnRleHQgJiYgaSAmJiBub2RlLm9wID09PSAnLicpKSBicmVha1xuICAgICAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdub19zdWNoX2tleScsIGBObyBzdWNoIGtleTogJHtub2RlLmFyZ3NbMV19YCwgbm9kZSlcbiAgICB9XG4gICAgcmV0dXJuIG9iaiAhPT0gdW5kZWZpbmVkXG4gIH1cblxuICBmdW5jdGlvbiB0eXBlQ2hlY2soY2hlY2tlciwgbWFjcm8sIGN0eCkge1xuICAgIGxldCBub2RlID0gbWFjcm8uYXJnc1swXVxuICAgIGlmIChub2RlLm9wICE9PSAnLicpIHRocm93IGNoZWNrZXIuY3JlYXRlRXJyb3IoJ2ludmFsaWRfbWFjcm9fYXJndW1lbnQnLCBpbnZhbGlkSGFzQXJndW1lbnQsIG5vZGUpXG4gICAgaWYgKCFtYWNyby5tYWNyb0hhc1Byb3BzKSB7XG4gICAgICBjb25zdCBwcm9wcyA9IFtdXG4gICAgICB3aGlsZSAobm9kZS5vcCA9PT0gJy4nIHx8IG5vZGUub3AgPT09ICcuPycpIG5vZGUgPSBwcm9wcy5wdXNoKG5vZGUpICYmIG5vZGUuYXJnc1swXVxuICAgICAgaWYgKG5vZGUub3AgIT09ICdpZCcpIHRocm93IGNoZWNrZXIuY3JlYXRlRXJyb3IoJ2ludmFsaWRfbWFjcm9fYXJndW1lbnQnLCBpbnZhbGlkSGFzQXJndW1lbnQsIG5vZGUpXG4gICAgICBjaGVja2VyLmNoZWNrKG5vZGUsIGN0eClcbiAgICAgIHByb3BzLnB1c2gobm9kZSlcbiAgICAgIG1hY3JvLm1hY3JvSGFzUHJvcHMgPSBwcm9wc1xuICAgIH1cbiAgICByZXR1cm4gY2hlY2tlci5nZXRUeXBlKCdib29sJylcbiAgfVxuXG4gIHJldHVybiBmdW5jdGlvbiAoe2FyZ3N9KSB7XG4gICAgcmV0dXJuIHthcmdzLCBldmFsdWF0ZSwgdHlwZUNoZWNrLCBhc3luYzogZmFsc2V9XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyTWFjcm9zKHJlZ2lzdHJ5KSB7XG4gIGNvbnN0IGZ1bmN0aW9uT3ZlcmxvYWQgPSAoc2lnLCBoYW5kbGVyKSA9PiByZWdpc3RyeS5yZWdpc3RlckZ1bmN0aW9uT3ZlcmxvYWQoc2lnLCBoYW5kbGVyKVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2hhcyhhc3QpOiBib29sJywgY3JlYXRlSGFzRXhwYW5kZXIoKSlcblxuICBmdW5jdGlvbk92ZXJsb2FkKFxuICAgICdsaXN0LmFsbChhc3QsIGFzdCk6IGJvb2wnLFxuICAgIGNyZWF0ZVF1YW50aWZpZXJFeHBhbmRlcih7XG4gICAgICBuYW1lOiAnYWxsJyxcbiAgICAgIHRyYW5zZm9ybSh7YXN0OiBjYWxsQXN0LCBwcmVkaWNhdGUsIG9wdHN9KSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgaW5pdDogY2FsbEFzdC5jbG9uZShPUFMudmFsdWUsIHRydWUpLFxuICAgICAgICAgIGNvbmRpdGlvbjogaWRlbnRpdHksXG4gICAgICAgICAgc3RlcDogcHJlZGljYXRlLmNsb25lKE9QUy50ZXJuYXJ5LCBbXG4gICAgICAgICAgICBwcmVkaWNhdGUsXG4gICAgICAgICAgICBwcmVkaWNhdGUuY2xvbmUoT1BTLnZhbHVlLCB0cnVlKSxcbiAgICAgICAgICAgIHByZWRpY2F0ZS5jbG9uZShPUFMudmFsdWUsIGZhbHNlKVxuICAgICAgICAgIF0pXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KVxuICApXG5cbiAgZnVuY3Rpb25PdmVybG9hZChcbiAgICAnbGlzdC5leGlzdHMoYXN0LCBhc3QpOiBib29sJyxcbiAgICBjcmVhdGVRdWFudGlmaWVyRXhwYW5kZXIoe1xuICAgICAgbmFtZTogJ2V4aXN0cycsXG4gICAgICBjb25kaXRpb24oYWNjdSkge1xuICAgICAgICByZXR1cm4gIWFjY3VcbiAgICAgIH0sXG4gICAgICB0cmFuc2Zvcm0oe2FzdDogY2FsbEFzdCwgcHJlZGljYXRlLCBvcHRzfSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGluaXQ6IGNhbGxBc3QuY2xvbmUoT1BTLnZhbHVlLCBmYWxzZSksXG4gICAgICAgICAgY29uZGl0aW9uOiBvcHRzLmNvbmRpdGlvbixcbiAgICAgICAgICBzdGVwOiBwcmVkaWNhdGUuY2xvbmUoT1BTLnRlcm5hcnksIFtcbiAgICAgICAgICAgIHByZWRpY2F0ZSxcbiAgICAgICAgICAgIHByZWRpY2F0ZS5jbG9uZShPUFMudmFsdWUsIHRydWUpLFxuICAgICAgICAgICAgcHJlZGljYXRlLmNsb25lKE9QUy52YWx1ZSwgZmFsc2UpXG4gICAgICAgICAgXSlcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pXG4gIClcblxuICBmdW5jdGlvbk92ZXJsb2FkKFxuICAgICdsaXN0LmV4aXN0c19vbmUoYXN0LCBhc3QpOiBib29sJyxcbiAgICBjcmVhdGVRdWFudGlmaWVyRXhwYW5kZXIoe1xuICAgICAgbmFtZTogJ2V4aXN0c19vbmUnLFxuICAgICAgZXJyb3JzQXJlRmF0YWw6IHRydWUsXG4gICAgICByZXN1bHQoYWNjdSkge1xuICAgICAgICByZXR1cm4gYWNjdSA9PT0gMVxuICAgICAgfSxcbiAgICAgIHRyYW5zZm9ybSh7YXN0OiBjYWxsQXN0LCBwcmVkaWNhdGUsIG9wdHN9KSB7XG4gICAgICAgIGNvbnN0IGFjY3VWYWx1ZSA9IGNhbGxBc3QuY2xvbmUoT1BTLmFjY3VWYWx1ZSlcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpbml0OiBjYWxsQXN0LmNsb25lKE9QUy52YWx1ZSwgMCksXG4gICAgICAgICAgc3RlcDogcHJlZGljYXRlLmNsb25lKE9QUy50ZXJuYXJ5LCBbcHJlZGljYXRlLCBjYWxsQXN0LmNsb25lKE9QUy5hY2N1SW5jKSwgYWNjdVZhbHVlXSksXG4gICAgICAgICAgcmVzdWx0OiBvcHRzLnJlc3VsdFxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSlcbiAgKVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2xpc3QubWFwKGFzdCwgYXN0KTogbGlzdDxkeW4+JywgY3JlYXRlTWFwRXhwYW5kZXIoZmFsc2UpKVxuICBmdW5jdGlvbk92ZXJsb2FkKCdsaXN0Lm1hcChhc3QsIGFzdCwgYXN0KTogbGlzdDxkeW4+JywgY3JlYXRlTWFwRXhwYW5kZXIodHJ1ZSkpXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ2xpc3QuZmlsdGVyKGFzdCwgYXN0KTogbGlzdDxkeW4+JywgY3JlYXRlRmlsdGVyRXhwYW5kZXIoKSlcblxuICBjbGFzcyBDZWxOYW1lc3BhY2Uge31cbiAgY29uc3QgY2VsTmFtZXNwYWNlID0gbmV3IENlbE5hbWVzcGFjZSgpXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyVHlwZSgnQ2VsTmFtZXNwYWNlJywgQ2VsTmFtZXNwYWNlKVxuICByZWdpc3RyeS5yZWdpc3RlckNvbnN0YW50KCdjZWwnLCAnQ2VsTmFtZXNwYWNlJywgY2VsTmFtZXNwYWNlKVxuXG4gIGZ1bmN0aW9uIGJpbmRUeXBlQ2hlY2soY2hlY2tlciwgbSwgY3R4KSB7XG4gICAgbS5iaW5kQ3R4ID0gY3R4LmZvcmtXaXRoVmFyaWFibGUobS52YXIsIGNoZWNrZXIuY2hlY2sobS52YWwsIGN0eCkpXG4gICAgY29uc3QgdHlwZSA9IGNoZWNrZXIuY2hlY2sobS5leHAsIG0uYmluZEN0eClcbiAgICBpZiAobS52YWwubWF5YmVBc3luYyB8fCBtLmV4cC5tYXliZUFzeW5jKSByZXR1cm4gdHlwZVxuICAgIG0uYXN0LnNldE1ldGEoJ2FzeW5jJywgZmFsc2UpXG4gICAgbS5ldmFsdWF0ZSA9IGJpbmRFdmFsdWF0ZVN5bmNcbiAgICByZXR1cm4gdHlwZVxuICB9XG5cbiAgZnVuY3Rpb24gYmluZE9wdGlvbmFsRXZhbHVhdGUoZXYsIGV4cCwgYmluZEN0eCwgY3R4LCBib3VuZFZhbHVlKSB7XG4gICAgY29uc3QgcmVzID0gZXYucnVuKGV4cCwgKGN0eCA9IGJpbmRDdHgucmV1c2UoY3R4KS5zZXRJdGVyVmFsdWUoYm91bmRWYWx1ZSwgZXYpKSlcbiAgICBpZiAocmVzIGluc3RhbmNlb2YgUHJvbWlzZSAmJiBjdHggPT09IGJpbmRDdHgpIGN0eC5hc3luYyA9IHRydWVcbiAgICByZXR1cm4gcmVzXG4gIH1cblxuICBmdW5jdGlvbiBiaW5kRXZhbHVhdGUoZXYsIHt2YWwsIGV4cCwgYmluZEN0eH0sIGN0eCkge1xuICAgIGNvbnN0IHYgPSBldi5ydW4odmFsLCBjdHgpXG4gICAgaWYgKHYgaW5zdGFuY2VvZiBQcm9taXNlKSByZXR1cm4gdi50aGVuKChfdikgPT4gYmluZE9wdGlvbmFsRXZhbHVhdGUoZXYsIGV4cCwgYmluZEN0eCwgY3R4LCBfdikpXG4gICAgcmV0dXJuIGJpbmRPcHRpb25hbEV2YWx1YXRlKGV2LCBleHAsIGJpbmRDdHgsIGN0eCwgdilcbiAgfVxuXG4gIGZ1bmN0aW9uIGJpbmRFdmFsdWF0ZVN5bmMoZXYsIHt2YWwsIGV4cCwgYmluZEN0eH0sIGN0eCkge1xuICAgIHJldHVybiBldi5ydW4oZXhwLCBiaW5kQ3R4LnJldXNlKGN0eCkuc2V0SXRlclZhbHVlKGV2LnJ1bih2YWwsIGN0eCksIGV2KSlcbiAgfVxuXG4gIGZ1bmN0aW9uT3ZlcmxvYWQoJ0NlbE5hbWVzcGFjZS5iaW5kKGFzdCwgZHluLCBhc3QpOiBkeW4nLCAoe2FzdCwgYXJnc30pID0+IHtcbiAgICByZXR1cm4ge1xuICAgICAgYXN0LFxuICAgICAgdmFyOiBhc3NlcnRJZGVudGlmaWVyKGFyZ3NbMF0sICdpbnZhbGlkIHZhcmlhYmxlIGFyZ3VtZW50JyksXG4gICAgICB2YWw6IGFyZ3NbMV0sXG4gICAgICBleHA6IGFyZ3NbMl0sXG4gICAgICBiaW5kQ3R4OiB1bmRlZmluZWQsXG4gICAgICB0eXBlQ2hlY2s6IGJpbmRUeXBlQ2hlY2ssXG4gICAgICBldmFsdWF0ZTogYmluZEV2YWx1YXRlXG4gICAgfVxuICB9KVxufVxuIiwgImltcG9ydCB7VW5zaWduZWRJbnQsIER1cmF0aW9ufSBmcm9tICcuL2Z1bmN0aW9ucy5qcydcbmltcG9ydCB7ZXZhbHVhdGlvbkVycm9yfSBmcm9tICcuL2Vycm9ycy5qcydcbmltcG9ydCB7aXNBcnJheSwgaGFzT3duLCBvYmpLZXlzLCBNSU5fVUlOVCwgTUlOX0lOVCwgTUFYX0lOVH0gZnJvbSAnLi9nbG9iYWxzLmpzJ1xuXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJPdmVybG9hZHMocmVnaXN0cnkpIHtcbiAgY29uc3QgdW5hcnlPdmVybG9hZCA9IChvcCwgdCwgaCwgcmV0KSA9PiByZWdpc3RyeS51bmFyeU92ZXJsb2FkKG9wLCB0LCBoLCByZXQsIGZhbHNlKVxuICBjb25zdCBiaW5hcnlPdmVybG9hZCA9IChsLCBvcCwgciwgaCwgcmV0KSA9PiByZWdpc3RyeS5iaW5hcnlPdmVybG9hZChsLCBvcCwgciwgaCwgcmV0LCBmYWxzZSlcblxuICBmdW5jdGlvbiB2ZXJpZnlJbnRlZ2VyKHYsIGFzdCkge1xuICAgIGlmICh2IDw9IE1BWF9JTlQgJiYgdiA+PSBNSU5fSU5UKSByZXR1cm4gdlxuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignbnVtZXJpY19vdmVyZmxvdycsIGBpbnRlZ2VyIG92ZXJmbG93OiAke3Z9YCwgYXN0KVxuICB9XG5cbiAgZnVuY3Rpb24gdGhyb3dEaXZpc2lvbkJ5WmVybyhhc3QpIHtcbiAgICB0aHJvdyBldmFsdWF0aW9uRXJyb3IoJ2RpdmlzaW9uX2J5X3plcm8nLCAnZGl2aXNpb24gYnkgemVybycsIGFzdClcbiAgfVxuXG4gIGZ1bmN0aW9uIHRocm93TW9kdWxvQnlaZXJvKGFzdCkge1xuICAgIHRocm93IGV2YWx1YXRpb25FcnJvcignbW9kdWxvX2J5X3plcm8nLCAnbW9kdWxvIGJ5IHplcm8nLCBhc3QpXG4gIH1cblxuICB1bmFyeU92ZXJsb2FkKCchJywgJ2Jvb2wnLCAoYSkgPT4gIWEpXG4gIHVuYXJ5T3ZlcmxvYWQoJy0nLCAnaW50JywgKGEpID0+IC1hKVxuICBiaW5hcnlPdmVybG9hZCgnZHluPGludD4nLCBgPT1gLCBgZG91YmxlYCwgKGEsIGIpID0+IGEgPT0gYikgLy8gZXNsaW50LWRpc2FibGUtbGluZSBlcWVxZXFcbiAgYmluYXJ5T3ZlcmxvYWQoJ2R5bjxpbnQ+JywgYD09YCwgYHVpbnRgLCAoYSwgYikgPT4gYSA9PSBiLnZhbHVlT2YoKSkgLy8gZXNsaW50LWRpc2FibGUtbGluZSBlcWVxZXFcbiAgYmluYXJ5T3ZlcmxvYWQoJ2ludCcsICcqJywgJ2ludCcsIChhLCBiLCBhc3QpID0+IHZlcmlmeUludGVnZXIoYSAqIGIsIGFzdCkpXG4gIGJpbmFyeU92ZXJsb2FkKCdpbnQnLCAnKycsICdpbnQnLCAoYSwgYiwgYXN0KSA9PiB2ZXJpZnlJbnRlZ2VyKGEgKyBiLCBhc3QpKVxuICBiaW5hcnlPdmVybG9hZCgnaW50JywgJy0nLCAnaW50JywgKGEsIGIsIGFzdCkgPT4gdmVyaWZ5SW50ZWdlcihhIC0gYiwgYXN0KSlcbiAgYmluYXJ5T3ZlcmxvYWQoJ2ludCcsICcvJywgJ2ludCcsIChhLCBiLCBhc3QpID0+IHtcbiAgICBpZiAoYiA9PT0gTUlOX1VJTlQpIHJldHVybiB0aHJvd0RpdmlzaW9uQnlaZXJvKGFzdClcbiAgICByZXR1cm4gYSAvIGJcbiAgfSlcbiAgYmluYXJ5T3ZlcmxvYWQoJ2ludCcsICclJywgJ2ludCcsIChhLCBiLCBhc3QpID0+IHtcbiAgICBpZiAoYiA9PT0gTUlOX1VJTlQpIHJldHVybiB0aHJvd01vZHVsb0J5WmVybyhhc3QpXG4gICAgcmV0dXJuIGEgJSBiXG4gIH0pXG5cbiAgdW5hcnlPdmVybG9hZCgnLScsICdkb3VibGUnLCAoYSkgPT4gLWEpXG4gIGJpbmFyeU92ZXJsb2FkKCdkb3VibGUnLCAnKicsICdkb3VibGUnLCAoYSwgYikgPT4gYSAqIGIpXG4gIGJpbmFyeU92ZXJsb2FkKCdkb3VibGUnLCAnKycsICdkb3VibGUnLCAoYSwgYikgPT4gYSArIGIpXG4gIGJpbmFyeU92ZXJsb2FkKCdkb3VibGUnLCAnLScsICdkb3VibGUnLCAoYSwgYikgPT4gYSAtIGIpXG4gIGJpbmFyeU92ZXJsb2FkKCdkb3VibGUnLCAnLycsICdkb3VibGUnLCAoYSwgYikgPT4gYSAvIGIpXG5cbiAgYmluYXJ5T3ZlcmxvYWQoJ3N0cmluZycsICcrJywgJ3N0cmluZycsIChhLCBiKSA9PiBhICsgYilcbiAgYmluYXJ5T3ZlcmxvYWQoJ2xpc3Q8Vj4nLCAnKycsICdsaXN0PFY+JywgKGEsIGIpID0+IFsuLi5hLCAuLi5iXSlcbiAgYmluYXJ5T3ZlcmxvYWQoJ2J5dGVzJywgJysnLCAnYnl0ZXMnLCAoYSwgYikgPT4ge1xuICAgIGlmICghYS5sZW5ndGgpIHJldHVybiBiXG4gICAgaWYgKCFiLmxlbmd0aCkgcmV0dXJuIGFcblxuICAgIGNvbnN0IHJlc3VsdCA9IG5ldyBVaW50OEFycmF5KGEubGVuZ3RoICsgYi5sZW5ndGgpXG4gICAgcmVzdWx0LnNldChhLCAwKVxuICAgIHJlc3VsdC5zZXQoYiwgYS5sZW5ndGgpXG4gICAgcmV0dXJuIHJlc3VsdFxuICB9KVxuXG4gIGNvbnN0IEdQRCA9ICdnb29nbGUucHJvdG9idWYuRHVyYXRpb24nXG4gIGJpbmFyeU92ZXJsb2FkKEdQRCwgJysnLCBHUEQsIChhLCBiKSA9PiBhLmFkZER1cmF0aW9uKGIpKVxuICBiaW5hcnlPdmVybG9hZChHUEQsICctJywgR1BELCAoYSwgYikgPT4gYS5zdWJ0cmFjdER1cmF0aW9uKGIpKVxuICBiaW5hcnlPdmVybG9hZChHUEQsICc9PScsIEdQRCwgKGEsIGIpID0+IGEuc2Vjb25kcyA9PT0gYi5zZWNvbmRzICYmIGEubmFub3MgPT09IGIubmFub3MpXG5cbiAgY29uc3QgR1BUID0gJ2dvb2dsZS5wcm90b2J1Zi5UaW1lc3RhbXAnXG4gIGJpbmFyeU92ZXJsb2FkKEdQVCwgJz09JywgR1BULCAoYSwgYikgPT4gYS5nZXRUaW1lKCkgPT09IGIuZ2V0VGltZSgpKVxuICBiaW5hcnlPdmVybG9hZChHUFQsICctJywgR1BULCAoYSwgYikgPT4gRHVyYXRpb24uZnJvbU1pbGxpc2Vjb25kcyhhLmdldFRpbWUoKSAtIGIuZ2V0VGltZSgpKSwgR1BEKVxuICBiaW5hcnlPdmVybG9hZChHUFQsICctJywgR1BELCAoYSwgYikgPT4gYi5zdWJ0cmFjdFRpbWVzdGFtcChhKSlcbiAgYmluYXJ5T3ZlcmxvYWQoR1BULCAnKycsIEdQRCwgKGEsIGIpID0+IGIuZXh0ZW5kVGltZXN0YW1wKGEpKVxuICBiaW5hcnlPdmVybG9hZChHUEQsICcrJywgR1BULCAoYSwgYikgPT4gYS5leHRlbmRUaW1lc3RhbXAoYikpXG5cbiAgZnVuY3Rpb24gbGlzdEluY2x1ZGVzKHZhbHVlLCBsaXN0LCBhc3QsIGV2KSB7XG4gICAgaWYgKGxpc3QgaW5zdGFuY2VvZiBTZXQgJiYgbGlzdC5oYXModmFsdWUpKSByZXR1cm4gdHJ1ZVxuICAgIGZvciAoY29uc3QgdiBvZiBsaXN0KSBpZiAoaXNFcXVhbCh2YWx1ZSwgdiwgYXN0LCBldikpIHJldHVybiB0cnVlXG4gICAgcmV0dXJuIGZhbHNlXG4gIH1cblxuICBmdW5jdGlvbiBtYXBJbmNsdWRlcyhhLCBiKSB7XG4gICAgaWYgKGIgaW5zdGFuY2VvZiBNYXApIHJldHVybiBiLmdldChhKSAhPT0gdW5kZWZpbmVkXG4gICAgcmV0dXJuIGhhc093bihiLCBhKSA/IGJbYV0gIT09IHVuZGVmaW5lZCA6IGZhbHNlXG4gIH1cblxuICBmdW5jdGlvbiBsaXN0TWVtYmVyc2hpcCh2YWx1ZSwgbGlzdCwgYXN0LCBldikge1xuICAgIHJldHVybiBsaXN0SW5jbHVkZXModmFsdWUsIGxpc3QsIGFzdCwgZXYpXG4gIH1cblxuICBiaW5hcnlPdmVybG9hZCgnVicsICdpbicsICdsaXN0PFY+JywgbGlzdE1lbWJlcnNoaXApXG4gIGJpbmFyeU92ZXJsb2FkKCdLJywgJ2luJywgJ21hcDxLLCBWPicsIG1hcEluY2x1ZGVzKVxuXG4gIGZvciAoY29uc3QgdCBvZiBbJ3R5cGUnLCAnbnVsbCcsICdib29sJywgJ3N0cmluZycsICdpbnQnLCAnZG91YmxlJ10pIHtcbiAgICBiaW5hcnlPdmVybG9hZCh0LCAnPT0nLCB0LCAoYSwgYikgPT4gYSA9PT0gYilcbiAgfVxuXG4gIGJpbmFyeU92ZXJsb2FkKCdieXRlcycsIGA9PWAsICdieXRlcycsIChhLCBiKSA9PiB7XG4gICAgaWYgKGEgPT09IGIpIHJldHVybiB0cnVlXG5cbiAgICBsZXQgaSA9IGEubGVuZ3RoXG4gICAgaWYgKGkgIT09IGIubGVuZ3RoKSByZXR1cm4gZmFsc2VcbiAgICB3aGlsZSAoaS0tKSBpZiAoYVtpXSAhPT0gYltpXSkgcmV0dXJuIGZhbHNlXG4gICAgcmV0dXJuIHRydWVcbiAgfSlcblxuICBiaW5hcnlPdmVybG9hZCgnbGlzdDxWPicsIGA9PWAsICdsaXN0PFY+JywgKGEsIGIsIGFzdCwgZXYpID0+IHtcbiAgICBpZiAoYSA9PT0gYikgcmV0dXJuIHRydWVcblxuICAgIGlmIChpc0FycmF5KGEpICYmIGlzQXJyYXkoYikpIHtcbiAgICAgIGNvbnN0IGxlbmd0aCA9IGEubGVuZ3RoXG4gICAgICBpZiAobGVuZ3RoICE9PSBiLmxlbmd0aCkgcmV0dXJuIGZhbHNlXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghaXNFcXVhbChhW2ldLCBiW2ldLCBhc3QsIGV2KSkgcmV0dXJuIGZhbHNlXG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZVxuICAgIH1cblxuICAgIGlmIChhIGluc3RhbmNlb2YgU2V0ICYmIGIgaW5zdGFuY2VvZiBTZXQpIHtcbiAgICAgIGlmIChhLnNpemUgIT09IGIuc2l6ZSkgcmV0dXJuIGZhbHNlXG4gICAgICBmb3IgKGNvbnN0IHZhbHVlIG9mIGEpIGlmICghYi5oYXModmFsdWUpKSByZXR1cm4gZmFsc2VcbiAgICAgIHJldHVybiB0cnVlXG4gICAgfVxuXG4gICAgY29uc3QgYXJyID0gYSBpbnN0YW5jZW9mIFNldCA/IGIgOiBhXG4gICAgY29uc3Qgc2V0ID0gYSBpbnN0YW5jZW9mIFNldCA/IGEgOiBiXG4gICAgaWYgKCFpc0FycmF5KGFycikpIHJldHVybiBmYWxzZVxuICAgIGlmIChhcnIubGVuZ3RoICE9PSBzZXQ/LnNpemUpIHJldHVybiBmYWxzZVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYXJyLmxlbmd0aDsgaSsrKSBpZiAoIXNldC5oYXMoYXJyW2ldKSkgcmV0dXJuIGZhbHNlXG4gICAgcmV0dXJuIHRydWVcbiAgfSlcblxuICBiaW5hcnlPdmVybG9hZCgnbWFwPEssIFY+JywgYD09YCwgJ21hcDxLLCBWPicsIChhLCBiLCBhc3QsIGV2KSA9PiB7XG4gICAgaWYgKGEgPT09IGIpIHJldHVybiB0cnVlXG5cbiAgICBpZiAoYSBpbnN0YW5jZW9mIE1hcCAmJiBiIGluc3RhbmNlb2YgTWFwKSB7XG4gICAgICBpZiAoYS5zaXplICE9PSBiLnNpemUpIHJldHVybiBmYWxzZVxuICAgICAgZm9yIChjb25zdCBba2V5LCB2YWx1ZV0gb2YgYSlcbiAgICAgICAgaWYgKCEoYi5oYXMoa2V5KSAmJiBpc0VxdWFsKHZhbHVlLCBiLmdldChrZXkpLCBhc3QsIGV2KSkpIHJldHVybiBmYWxzZVxuICAgICAgcmV0dXJuIHRydWVcbiAgICB9XG5cbiAgICBpZiAoYSBpbnN0YW5jZW9mIE1hcCB8fCBiIGluc3RhbmNlb2YgTWFwKSB7XG4gICAgICBjb25zdCBvYmogPSBhIGluc3RhbmNlb2YgTWFwID8gYiA6IGFcbiAgICAgIGNvbnN0IG1hcCA9IGEgaW5zdGFuY2VvZiBNYXAgPyBhIDogYlxuICAgICAgY29uc3Qga2V5c09iaiA9IG9iaktleXMob2JqKVxuICAgICAgaWYgKG1hcC5zaXplICE9PSBrZXlzT2JqLmxlbmd0aCkgcmV0dXJuIGZhbHNlXG4gICAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBtYXApIHtcbiAgICAgICAgaWYgKCEoa2V5IGluIG9iaiAmJiBpc0VxdWFsKHZhbHVlLCBvYmpba2V5XSwgYXN0LCBldikpKSByZXR1cm4gZmFsc2VcbiAgICAgIH1cbiAgICAgIHJldHVybiB0cnVlXG4gICAgfVxuXG4gICAgY29uc3Qga2V5c0EgPSBvYmpLZXlzKGEpXG4gICAgY29uc3Qga2V5c0IgPSBvYmpLZXlzKGIpXG4gICAgaWYgKGtleXNBLmxlbmd0aCAhPT0ga2V5c0IubGVuZ3RoKSByZXR1cm4gZmFsc2VcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwga2V5c0EubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGtleSA9IGtleXNBW2ldXG4gICAgICBpZiAoIShrZXkgaW4gYiAmJiBpc0VxdWFsKGFba2V5XSwgYltrZXldLCBhc3QsIGV2KSkpIHJldHVybiBmYWxzZVxuICAgIH1cbiAgICByZXR1cm4gdHJ1ZVxuICB9KVxuXG4gIGJpbmFyeU92ZXJsb2FkKCd1aW50JywgJz09JywgJ3VpbnQnLCAoYSwgYikgPT4gYS52YWx1ZU9mKCkgPT09IGIudmFsdWVPZigpKVxuICBiaW5hcnlPdmVybG9hZCgnZHluPHVpbnQ+JywgYD09YCwgYGRvdWJsZWAsIChhLCBiKSA9PiBhLnZhbHVlT2YoKSA9PSBiKSAvLyBlc2xpbnQtZGlzYWJsZS1saW5lIGVxZXFlcVxuXG4gIGJpbmFyeU92ZXJsb2FkKCd1aW50JywgJysnLCAndWludCcsIChhLCBiKSA9PiBuZXcgVW5zaWduZWRJbnQoYS52YWx1ZU9mKCkgKyBiLnZhbHVlT2YoKSkpXG4gIGJpbmFyeU92ZXJsb2FkKCd1aW50JywgJy0nLCAndWludCcsIChhLCBiKSA9PiBuZXcgVW5zaWduZWRJbnQoYS52YWx1ZU9mKCkgLSBiLnZhbHVlT2YoKSkpXG4gIGJpbmFyeU92ZXJsb2FkKCd1aW50JywgJyonLCAndWludCcsIChhLCBiKSA9PiBuZXcgVW5zaWduZWRJbnQoYS52YWx1ZU9mKCkgKiBiLnZhbHVlT2YoKSkpXG4gIGJpbmFyeU92ZXJsb2FkKCd1aW50JywgJy8nLCAndWludCcsIChhLCBiLCBhc3QpID0+IHtcbiAgICBpZiAoYi52YWx1ZU9mKCkgPT09IE1JTl9VSU5UKSByZXR1cm4gdGhyb3dEaXZpc2lvbkJ5WmVybyhhc3QpXG4gICAgcmV0dXJuIG5ldyBVbnNpZ25lZEludChhLnZhbHVlT2YoKSAvIGIudmFsdWVPZigpKVxuICB9KVxuICBiaW5hcnlPdmVybG9hZCgndWludCcsICclJywgJ3VpbnQnLCAoYSwgYiwgYXN0KSA9PiB7XG4gICAgaWYgKGIudmFsdWVPZigpID09PSBNSU5fVUlOVCkgcmV0dXJuIHRocm93TW9kdWxvQnlaZXJvKGFzdClcbiAgICByZXR1cm4gbmV3IFVuc2lnbmVkSW50KGEudmFsdWVPZigpICUgYi52YWx1ZU9mKCkpXG4gIH0pXG5cbiAgZm9yIChjb25zdCBbbGVmdCwgcmlnaHRdIG9mIFtcbiAgICBbJ2Jvb2wnLCAnYm9vbCddLFxuICAgIFsnaW50JywgJ2ludCddLFxuICAgIFsndWludCcsICd1aW50J10sXG4gICAgWydkb3VibGUnLCAnZG91YmxlJ10sXG4gICAgWydzdHJpbmcnLCAnc3RyaW5nJ10sXG4gICAgWydnb29nbGUucHJvdG9idWYuVGltZXN0YW1wJywgJ2dvb2dsZS5wcm90b2J1Zi5UaW1lc3RhbXAnXSxcbiAgICBbJ2dvb2dsZS5wcm90b2J1Zi5EdXJhdGlvbicsICdnb29nbGUucHJvdG9idWYuRHVyYXRpb24nXSxcbiAgICBbJ2ludCcsICd1aW50J10sXG4gICAgWydpbnQnLCAnZG91YmxlJ10sXG4gICAgWydkb3VibGUnLCAnaW50J10sXG4gICAgWydkb3VibGUnLCAndWludCddLFxuICAgIFsndWludCcsICdpbnQnXSxcbiAgICBbJ3VpbnQnLCAnZG91YmxlJ11cbiAgXSkge1xuICAgIGJpbmFyeU92ZXJsb2FkKGxlZnQsICc8JywgcmlnaHQsIChhLCBiKSA9PiBhIDwgYilcbiAgICBiaW5hcnlPdmVybG9hZChsZWZ0LCAnPD0nLCByaWdodCwgKGEsIGIpID0+IGEgPD0gYilcbiAgICBiaW5hcnlPdmVybG9hZChsZWZ0LCAnPicsIHJpZ2h0LCAoYSwgYikgPT4gYSA+IGIpXG4gICAgYmluYXJ5T3ZlcmxvYWQobGVmdCwgJz49JywgcmlnaHQsIChhLCBiKSA9PiBhID49IGIpXG4gIH1cbn1cblxuZnVuY3Rpb24gaXNFcXVhbChhLCBiLCBhc3QsIGV2KSB7XG4gIGlmIChhID09PSBiKSByZXR1cm4gdHJ1ZVxuICBzd2l0Y2ggKHR5cGVvZiBhKSB7XG4gICAgY2FzZSAndW5kZWZpbmVkJzpcbiAgICBjYXNlICdzdHJpbmcnOlxuICAgIGNhc2UgJ2Jvb2xlYW4nOlxuICAgICAgcmV0dXJuIGZhbHNlXG4gICAgY2FzZSAnYmlnaW50JzpcbiAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBlcWVxZXFcbiAgICAgIGlmICh0eXBlb2YgYiA9PT0gJ251bWJlcicpIHJldHVybiBhID09IGJcbiAgICAgIHJldHVybiBmYWxzZVxuICAgIGNhc2UgJ251bWJlcic6XG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgZXFlcWVxXG4gICAgICBpZiAodHlwZW9mIGIgPT09ICdiaWdpbnQnKSByZXR1cm4gYSA9PSBiXG4gICAgICByZXR1cm4gZmFsc2VcbiAgICBjYXNlICdvYmplY3QnOlxuICAgICAgaWYgKHR5cGVvZiBiICE9PSAnb2JqZWN0JykgcmV0dXJuIGZhbHNlXG4gICAgICBjb25zdCBsZWZ0VHlwZSA9IGV2LmRlYnVnVHlwZShhKVxuICAgICAgY29uc3QgcmlnaHRUeXBlID0gZXYuZGVidWdUeXBlKGIpXG4gICAgICBpZiAobGVmdFR5cGUgIT09IHJpZ2h0VHlwZSkgcmV0dXJuIGZhbHNlXG5cbiAgICAgIGNvbnN0IG92ZXJsb2FkID0gZXYucmVnaXN0cnkuZmluZEJpbmFyeU92ZXJsb2FkKCc9PScsIGxlZnRUeXBlLCByaWdodFR5cGUpXG4gICAgICBpZiAoIW92ZXJsb2FkKSByZXR1cm4gZmFsc2VcbiAgICAgIHJldHVybiBvdmVybG9hZC5oYW5kbGVyKGEsIGIsIGFzdCwgZXYpXG4gIH1cbiAgdGhyb3cgZXZhbHVhdGlvbkVycm9yKCdpbnZhbGlkX2NvbXBhcmlzb25fdHlwZScsIGBDYW5ub3QgY29tcGFyZSB2YWx1ZXMgb2YgdHlwZSAke3R5cGVvZiBhfWAsIGFzdClcbn1cbiIsICJpbXBvcnQge2F0dGFjaEVycm9yQXN0LCBldmFsdWF0aW9uRXJyb3IsIHR5cGVFcnJvcn0gZnJvbSAnLi9lcnJvcnMuanMnXG5pbXBvcnQge0Jhc2V9IGZyb20gJy4vb3BlcmF0b3JzLmpzJ1xuY29uc3QgdG9EeW5UeXBlQmluZGluZyA9IG5ldyBNYXAoKS5zZXQoJ0EnLCAnZHluJykuc2V0KCdUJywgJ2R5bicpLnNldCgnSycsICdkeW4nKS5zZXQoJ1YnLCAnZHluJylcblxuLyoqXG4gKiBUeXBlQ2hlY2tlciBwZXJmb3JtcyBzdGF0aWMgdHlwZSBhbmFseXNpcyBvbiBDRUwgZXhwcmVzc2lvbnNcbiAqIHdpdGhvdXQgZXhlY3V0aW5nIHRoZW0uIEl0IHZhbGlkYXRlczpcbiAqIC0gVmFyaWFibGUgZXhpc3RlbmNlIGFuZCB0eXBlc1xuICogLSBGdW5jdGlvbiBzaWduYXR1cmVzIGFuZCBvdmVybG9hZHNcbiAqIC0gT3BlcmF0b3IgY29tcGF0aWJpbGl0eSB1c2luZyB0aGUgYWN0dWFsIG92ZXJsb2FkIHJlZ2lzdHJ5XG4gKiAtIFByb3BlcnR5IGFuZCBpbmRleCBhY2Nlc3MgdmFsaWRpdHlcbiAqL1xuZXhwb3J0IGNsYXNzIFR5cGVDaGVja2VyIGV4dGVuZHMgQmFzZSB7XG4gIGNvbnN0cnVjdG9yKG9wdHMsIGlzRXZhbHVhdGluZykge1xuICAgIHN1cGVyKG9wdHMpXG4gICAgdGhpcy5jcmVhdGVFcnJvciA9IGlzRXZhbHVhdGluZyA/IGV2YWx1YXRpb25FcnJvciA6IHR5cGVFcnJvclxuICB9XG5cbiAgLyoqXG4gICAqIENoZWNrIGFuIGV4cHJlc3Npb24gYW5kIHJldHVybiBpdHMgaW5mZXJyZWQgdHlwZVxuICAgKiBAcGFyYW0ge0FycmF5fGFueX0gYXN0IC0gVGhlIEFTVCBub2RlIHRvIGNoZWNrXG4gICAqIEByZXR1cm5zIHtPYmplY3R9IFRoZSBpbmZlcnJlZCB0eXBlIGRlY2xhcmF0aW9uXG4gICAqIEB0aHJvd3Mge1R5cGVFcnJvcn0gSWYgdHlwZSBjaGVja2luZyBmYWlsc1xuICAgKi9cbiAgY2hlY2soYXN0LCBjdHgpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIChhc3QuY2hlY2tlZFR5cGUgPz89IGFzdC5jaGVjayh0aGlzLCBhc3QsIGN0eCkpXG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIHRocm93IGF0dGFjaEVycm9yQXN0KGVycm9yLCBhc3QpXG4gICAgfVxuICB9XG5cbiAgY2hlY2tBY2Nlc3NPblR5cGUoYXN0LCBjdHgsIGxlZnRUeXBlLCBhbGxvd01pc3NpbmdGaWVsZCA9IGZhbHNlKSB7XG4gICAgaWYgKGxlZnRUeXBlID09PSB0aGlzLmR5blR5cGUpIHJldHVybiBsZWZ0VHlwZVxuXG4gICAgY29uc3QgaW5kZXhUeXBlTmFtZSA9IChcbiAgICAgIGFzdC5vcCA9PT0gJ1tdJyB8fCBhc3Qub3AgPT09ICdbP10nID8gdGhpcy5jaGVjayhhc3QuYXJnc1sxXSwgY3R4KSA6IHRoaXMuc3RyaW5nVHlwZVxuICAgICkudHlwZVxuXG4gICAgaWYgKGxlZnRUeXBlLmtpbmQgPT09ICdsaXN0Jykge1xuICAgICAgaWYgKGluZGV4VHlwZU5hbWUgPT09ICdpbnQnIHx8IGluZGV4VHlwZU5hbWUgPT09ICdkeW4nKSByZXR1cm4gbGVmdFR5cGUudmFsdWVUeXBlXG4gICAgICB0aHJvdyB0aGlzLmNyZWF0ZUVycm9yKCdpbnZhbGlkX2luZGV4X3R5cGUnLCBgTGlzdCBpbmRleCBtdXN0IGJlIGludCwgZ290ICcke2luZGV4VHlwZU5hbWV9J2AsIGFzdClcbiAgICB9XG5cbiAgICBpZiAobGVmdFR5cGUua2luZCA9PT0gJ21hcCcpIHJldHVybiBsZWZ0VHlwZS52YWx1ZVR5cGVcblxuICAgIGNvbnN0IGN1c3RvbVR5cGUgPSB0aGlzLm9iamVjdFR5cGVzLmdldChsZWZ0VHlwZS5uYW1lKVxuICAgIGlmIChjdXN0b21UeXBlKSB7XG4gICAgICBpZiAoIShpbmRleFR5cGVOYW1lID09PSAnc3RyaW5nJyB8fCBpbmRleFR5cGVOYW1lID09PSAnZHluJykpIHtcbiAgICAgICAgdGhyb3cgdGhpcy5jcmVhdGVFcnJvcihcbiAgICAgICAgICAnaW52YWxpZF9pbmRleF90eXBlJyxcbiAgICAgICAgICBgQ2Fubm90IGluZGV4IHR5cGUgJyR7bGVmdFR5cGUubmFtZX0nIHdpdGggdHlwZSAnJHtpbmRleFR5cGVOYW1lfSdgLFxuICAgICAgICAgIGFzdFxuICAgICAgICApXG4gICAgICB9XG5cbiAgICAgIGlmIChjdXN0b21UeXBlLmZpZWxkcykge1xuICAgICAgICBsZXQga2V5TmFtZVxuICAgICAgICBpZiAoYXN0Lm9wID09PSAnLicgfHwgYXN0Lm9wID09PSAnLj8nKSBrZXlOYW1lID0gYXN0LmFyZ3NbMV1cbiAgICAgICAgZWxzZSBpZiAoYXN0LmFyZ3NbMV0ub3AgPT09ICd2YWx1ZScpIGtleU5hbWUgPSBhc3QuYXJnc1sxXS5hcmdzXG5cbiAgICAgICAgaWYgKHR5cGVvZiBrZXlOYW1lID09PSAnc3RyaW5nJykge1xuICAgICAgICAgIGNvbnN0IGZpZWxkVHlwZSA9IGN1c3RvbVR5cGUuZmllbGRzW2tleU5hbWVdXG4gICAgICAgICAgaWYgKGZpZWxkVHlwZSkgcmV0dXJuIGZpZWxkVHlwZVxuICAgICAgICAgIC8vIEZvciBvcHRpb25hbCBhY2Nlc3MsIG1pc3NpbmcgZmllbGQgcmV0dXJucyBkeW47IGZvciByZWd1bGFyIGFjY2VzcywgdGhyb3dcbiAgICAgICAgICBpZiAoYWxsb3dNaXNzaW5nRmllbGQpIHJldHVybiB0aGlzLmR5blR5cGVcbiAgICAgICAgICB0aHJvdyB0aGlzLmNyZWF0ZUVycm9yKCdub19zdWNoX2tleScsIGBObyBzdWNoIGtleTogJHtrZXlOYW1lfWAsIGFzdClcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIHRoaXMuZHluVHlwZVxuICAgIH1cblxuICAgIC8vIE5vIG90aGVyIHR5cGVzIHN1cHBvcnQgaW5kZXhpbmcvcHJvcGVydHkgYWNjZXNzXG4gICAgdGhyb3cgdGhpcy5jcmVhdGVFcnJvcignY2Fubm90X2luZGV4X3R5cGUnLCBgQ2Fubm90IGluZGV4IHR5cGUgJyR7dGhpcy5mb3JtYXRUeXBlKGxlZnRUeXBlKX0nYCwgYXN0KVxuICB9XG5cbiAgZm9ybWF0VHlwZSh0eXBlKSB7XG4gICAgaWYgKCF0eXBlLmhhc1BsYWNlaG9sZGVyVHlwZSkgcmV0dXJuIHR5cGUubmFtZVxuICAgIHJldHVybiB0eXBlLnRlbXBsYXRlZCh0aGlzLnJlZ2lzdHJ5LCB0b0R5blR5cGVCaW5kaW5nKS5uYW1lXG4gIH1cblxuICBmb3JtYXRUeXBlTGlzdCh0eXBlcykge1xuICAgIHJldHVybiB0eXBlcy5tYXAoKHQpID0+IHRoaXMuZm9ybWF0VHlwZSh0KSkuam9pbignLCAnKVxuICB9XG59XG4iLCAiaW1wb3J0IHtVbnNpZ25lZEludH0gZnJvbSAnLi9mdW5jdGlvbnMuanMnXG5pbXBvcnQge3BhcnNlRXJyb3J9IGZyb20gJy4vZXJyb3JzLmpzJ1xuaW1wb3J0IHtPUEVSQVRPUlMgYXMgT1BTfSBmcm9tICcuL29wZXJhdG9ycy5qcydcbmltcG9ydCB7UkVTRVJWRUQsIGlzQXN5bmN9IGZyb20gJy4vZ2xvYmFscy5qcydcblxuY29uc3QgVE9LRU4gPSB7XG4gIEVPRjogMCxcbiAgTlVNQkVSOiAxLFxuICBTVFJJTkc6IDIsXG4gIEJPT0xFQU46IDMsXG4gIE5VTEw6IDQsXG4gIElERU5USUZJRVI6IDUsXG4gIFBMVVM6IDYsXG4gIE1JTlVTOiA3LFxuICBNVUxUSVBMWTogOCxcbiAgRElWSURFOiA5LFxuICBNT0RVTE86IDEwLFxuICBFUTogMTEsXG4gIE5FOiAxMixcbiAgTFQ6IDEzLFxuICBMRTogMTQsXG4gIEdUOiAxNSxcbiAgR0U6IDE2LFxuICBBTkQ6IDE3LFxuICBPUjogMTgsXG4gIE5PVDogMTksXG4gIElOOiAyMCxcbiAgTFBBUkVOOiAyMSxcbiAgUlBBUkVOOiAyMixcbiAgTEJSQUNLRVQ6IDIzLFxuICBSQlJBQ0tFVDogMjQsXG4gIExCUkFDRTogMjUsXG4gIFJCUkFDRTogMjYsXG4gIERPVDogMjcsXG4gIENPTU1BOiAyOCxcbiAgQ09MT046IDI5LFxuICBRVUVTVElPTjogMzAsXG4gIEJZVEVTOiAzMVxufVxuXG5jb25zdCBPUF9GT1JfVE9LRU4gPSB7XG4gIFtUT0tFTi5FUV06IE9QU1snPT0nXSxcbiAgW1RPS0VOLlBMVVNdOiBPUFNbJysnXSxcbiAgW1RPS0VOLk1JTlVTXTogT1BTWyctJ10sXG4gIFtUT0tFTi5NVUxUSVBMWV06IE9QU1snKiddLFxuICBbVE9LRU4uRElWSURFXTogT1BTWycvJ10sXG4gIFtUT0tFTi5NT0RVTE9dOiBPUFNbJyUnXSxcbiAgW1RPS0VOLkxFXTogT1BTWyc8PSddLFxuICBbVE9LRU4uTFRdOiBPUFNbJzwnXSxcbiAgW1RPS0VOLkdFXTogT1BTWyc+PSddLFxuICBbVE9LRU4uR1RdOiBPUFNbJz4nXSxcbiAgW1RPS0VOLk5FXTogT1BTWychPSddLFxuICBbVE9LRU4uSU5dOiBPUFNbJ2luJ11cbn1cblxuY29uc3QgVE9LRU5fQllfTlVNQkVSID0ge31cbmZvciAoY29uc3Qga2V5IGluIFRPS0VOKSBUT0tFTl9CWV9OVU1CRVJbVE9LRU5ba2V5XV0gPSBrZXlcblxuY29uc3QgSEVYX0NPREVTID0gbmV3IFVpbnQ4QXJyYXkoMTI4KVxuZm9yIChjb25zdCBjaCBvZiAnMDEyMzQ1Njc4OWFiY2RlZkFCQ0RFRicpIEhFWF9DT0RFU1tjaC5jaGFyQ29kZUF0KDApXSA9IDFcblxuY29uc3QgRVNDQVBFX0VSUk9SUyA9IHtcbiAgYnl0ZXNfdW5pY29kZV9lc2NhcGU6IChlKSA9PiBgXFxcXCR7ZX0gbm90IGFsbG93ZWQgaW4gYnl0ZXMgbGl0ZXJhbHNgLFxuICBpbnZhbGlkX3VuaWNvZGVfZXNjYXBlOiAoZSkgPT4gYEludmFsaWQgVW5pY29kZSBlc2NhcGU6IFxcXFwke2V9YCxcbiAgaW52YWxpZF91bmljb2RlX3N1cnJvZ2F0ZTogKGUpID0+IGBJbnZhbGlkIFVuaWNvZGUgc3Vycm9nYXRlOiBcXFxcJHtlfWAsXG4gIGludmFsaWRfaGV4X2VzY2FwZTogKGUpID0+IGBJbnZhbGlkIGhleCBlc2NhcGU6IFxcXFwke2V9YCxcbiAgaW52YWxpZF9vY3RhbF9lc2NhcGU6ICgpID0+ICdPY3RhbCBlc2NhcGUgbXVzdCBiZSAzIGRpZ2l0cycsXG4gIG9jdGFsX2VzY2FwZV9vdXRfb2ZfcmFuZ2U6IChlKSA9PiBgT2N0YWwgZXNjYXBlIG91dCBvZiByYW5nZTogXFxcXCR7ZX1gLFxuICBpbnZhbGlkX2VzY2FwZV9zZXF1ZW5jZTogKGUpID0+IGBJbnZhbGlkIGVzY2FwZSBzZXF1ZW5jZTogXFxcXCR7ZX1gXG59XG5cbmNvbnN0IFNUUklOR19FU0NBUEVTID0ge1xuICAnXFxcXCc6ICdcXFxcJyxcbiAgJz8nOiAnPycsXG4gICdcIic6ICdcIicsXG4gIFwiJ1wiOiBcIidcIixcbiAgJ2AnOiAnYCcsXG4gIGE6ICdcXHgwNycsXG4gIGI6ICdcXGInLFxuICBmOiAnXFxmJyxcbiAgbjogJ1xcbicsXG4gIHI6ICdcXHInLFxuICB0OiAnXFx0JyxcbiAgdjogJ1xcdidcbn1cblxuZXhwb3J0IGNsYXNzIEFTVE5vZGUge1xuICAjbWV0YVxuICAjaW5wdXRcbiAgY29uc3RydWN0b3IoaW5wdXQsIHBvcywgc3RhcnQsIGVuZCwgb3AsIGFyZ3MpIHtcbiAgICB0aGlzLiNtZXRhID0ge2NoZWNrOiBvcC5jaGVjaywgZXZhbHVhdGU6IG9wLmV2YWx1YXRlfVxuICAgIHRoaXMuI2lucHV0ID0gaW5wdXRcbiAgICB0aGlzLm9wID0gb3AubmFtZVxuICAgIHRoaXMuYXJncyA9IGFyZ3NcbiAgICB0aGlzLnBvcyA9IHBvc1xuICAgIHRoaXMuc3RhcnQgPSBzdGFydFxuICAgIHRoaXMuZW5kID0gZW5kXG4gIH1cblxuICBjbG9uZShvcCwgYXJncykge1xuICAgIHJldHVybiBuZXcgQVNUTm9kZSh0aGlzLiNpbnB1dCwgdGhpcy5wb3MsIHRoaXMuc3RhcnQsIHRoaXMuZW5kLCBvcCwgYXJncylcbiAgfVxuXG4gIGdldCBtZXRhKCkge1xuICAgIHJldHVybiB0aGlzLiNtZXRhXG4gIH1cblxuICBnZXQgaW5wdXQoKSB7XG4gICAgcmV0dXJuIHRoaXMuI2lucHV0XG4gIH1cblxuICAjY29tcHV0ZUlzQXN5bmMoKSB7XG4gICAgY29uc3QgYXN0ID0gdGhpcy4jbWV0YS5hbHRlcm5hdGUgPz8gdGhpc1xuXG4gICAgLy8gcHJldHRpZXItaWdub3JlXG4gICAgc3dpdGNoIChhc3Qub3ApIHtcbiAgICAgIGNhc2UgJ3ZhbHVlJzogY2FzZSAnaWQnOiBjYXNlICdhY2N1VmFsdWUnOiBjYXNlICdhY2N1SW5jJzpcbiAgICAgICAgcmV0dXJuIGZhbHNlXG4gICAgICBjYXNlICdhY2N1UHVzaCc6XG4gICAgICAgIHJldHVybiBhc3QuYXJncy5tYXliZUFzeW5jXG4gICAgICBjYXNlICchXyc6IGNhc2UgJy1fJzpcbiAgICAgICAgaWYgKGFzdC5jYW5kaWRhdGVzPy5hc3luYyAhPT0gZmFsc2UpIHJldHVybiB0cnVlXG4gICAgICAgIHJldHVybiBhc3QuYXJncy5tYXliZUFzeW5jXG4gICAgICBjYXNlICchPSc6IGNhc2UgJz09JzogY2FzZSAnaW4nOiBjYXNlICcrJzogY2FzZSAnLSc6IGNhc2UgJyonOlxuICAgICAgY2FzZSAnLyc6IGNhc2UgJyUnOiBjYXNlICc8JzogY2FzZSAnPD0nOiBjYXNlICc+JzogY2FzZSAnPj0nOlxuICAgICAgICBpZiAoYXN0LmNhbmRpZGF0ZXM/LmFzeW5jICE9PSBmYWxzZSkgcmV0dXJuIHRydWVcbiAgICAgICAgcmV0dXJuIGFzdC5hcmdzLnNvbWUoKGEpID0+IGEubWF5YmVBc3luYylcbiAgICAgIGNhc2UgJ2NhbGwnOiBjYXNlICdyY2FsbCc6XG4gICAgICAgIGlmIChhc3QuY2FuZGlkYXRlcz8uYXN5bmMgIT09IGZhbHNlKSByZXR1cm4gdHJ1ZVxuICAgICAgICByZXR1cm4gKGFzdC5yZWNlaXZlcldpdGhBcmdzIHx8IGFzdC5hcmdzWzFdKS5zb21lKChhKSA9PiBhLm1heWJlQXN5bmMpXG4gICAgICBjYXNlICdjb21wcmVoZW5zaW9uJzpcbiAgICAgICAgcmV0dXJuIGFzdC5hcmdzLml0ZXJhYmxlLm1heWJlQXN5bmMgfHwgYXN0LmFyZ3Muc3RlcC5tYXliZUFzeW5jXG4gICAgICBjYXNlICcuJzogY2FzZSAnLj8nOlxuICAgICAgICByZXR1cm4gYXN0LmFyZ3NbMF0ubWF5YmVBc3luY1xuICAgICAgY2FzZSAnPzonOiBjYXNlICdsaXN0JzpcbiAgICAgIGNhc2UgJ1tdJzogY2FzZSAnWz9dJzpcbiAgICAgICAgICByZXR1cm4gYXN0LmFyZ3Muc29tZSgoYSkgPT4gYS5tYXliZUFzeW5jKVxuICAgICAgY2FzZSAnfHwnOiBjYXNlICcmJic6XG4gICAgICAgIHJldHVybiBhc3QuYXJncy5zb21lKChhKSA9PiBhLm1heWJlQXN5bmMpXG4gICAgICBjYXNlICdtYXAnOlxuICAgICAgICByZXR1cm4gYXN0LmFyZ3Muc29tZSgoYSkgPT4gYVswXS5tYXliZUFzeW5jIHx8IGFbMV0ubWF5YmVBc3luYylcbiAgICAgIGRlZmF1bHQ6XG4gICAgICAgIHJldHVybiB0cnVlXG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIENoZWNrIHdoZXRoZXIgd2UgY2FuIG9wdGltaXplIGF3YXkgYXN5bmMgY2FsbGluZ1xuICAgKiBJZiBubyBhc3QgbWVtYmVycyBpbmNsdWRlcyBhIGZ1bmN0aW9uLCB3ZSBjYW4gb3B0aW1pemUgdGhlIGNhbGxcbiAgICogZm9yIHdoaWNoIHdlIHdhbnQgdG8gcmV0dXJuIHRydWUgaGVyZS5cbiAgICogQHJldHVybnMge2Jvb2xlYW59XG4gICAqL1xuICBnZXQgbWF5YmVBc3luYygpIHtcbiAgICByZXR1cm4gKHRoaXMuI21ldGEuYXN5bmMgPz89IHRoaXMuI2NvbXB1dGVJc0FzeW5jKCkpXG4gIH1cblxuICBjaGVjayhjaGssIGFzdCwgY3R4KSB7XG4gICAgY29uc3QgbWV0YSA9IHRoaXMuI21ldGFcbiAgICBpZiAobWV0YS5hbHRlcm5hdGUpIHJldHVybiBjaGsuY2hlY2sobWV0YS5hbHRlcm5hdGUsIGN0eClcbiAgICBlbHNlIGlmIChtZXRhLm1hY3JvKSByZXR1cm4gbWV0YS5tYWNyby50eXBlQ2hlY2soY2hrLCBtZXRhLm1hY3JvLCBjdHgpXG4gICAgcmV0dXJuIG1ldGEuY2hlY2soY2hrLCBhc3QsIGN0eClcbiAgfVxuXG4gIGV2YWx1YXRlKGV2LCBhc3QsIGN0eCkge1xuICAgIGNvbnN0IG1ldGEgPSB0aGlzLiNtZXRhXG4gICAgaWYgKG1ldGEuYWx0ZXJuYXRlKSB0aGlzLmV2YWx1YXRlID0gdGhpcy4jZXZhbHVhdGVBbHRlcm5hdGVcbiAgICBlbHNlIGlmIChtZXRhLm1hY3JvKSB0aGlzLmV2YWx1YXRlID0gdGhpcy4jZXZhbHVhdGVNYWNyb1xuICAgIGVsc2UgdGhpcy5ldmFsdWF0ZSA9IG1ldGEuZXZhbHVhdGVcbiAgICByZXR1cm4gdGhpcy5ldmFsdWF0ZShldiwgYXN0LCBjdHgpXG4gIH1cblxuICAjZXZhbHVhdGVBbHRlcm5hdGUoZXYsIGFzdCwgY3R4KSB7XG4gICAgcmV0dXJuIChhc3QgPSB0aGlzLiNtZXRhLmFsdGVybmF0ZSkuZXZhbHVhdGUoZXYsIGFzdCwgY3R4KVxuICB9XG5cbiAgI2V2YWx1YXRlTWFjcm8oZXYsIGFzdCwgY3R4KSB7XG4gICAgcmV0dXJuIChhc3QgPSB0aGlzLiNtZXRhLm1hY3JvKS5ldmFsdWF0ZShldiwgYXN0LCBjdHgpXG4gIH1cblxuICBzZXRNZXRhKGtleSwgdmFsdWUpIHtcbiAgICByZXR1cm4gKCh0aGlzLiNtZXRhW2tleV0gPSB2YWx1ZSksIHRoaXMpXG4gIH1cblxuICBnZXQgcmFuZ2UoKSB7XG4gICAgcmV0dXJuIHtzdGFydDogdGhpcy5zdGFydCwgZW5kOiB0aGlzLmVuZH1cbiAgfVxuXG4gIHRvT2xkU3RydWN0dXJlKCkge1xuICAgIGNvbnN0IGFyZ3MgPSBBcnJheS5pc0FycmF5KHRoaXMuYXJncykgPyB0aGlzLmFyZ3MgOiBbdGhpcy5hcmdzXVxuICAgIHJldHVybiBbdGhpcy5vcCwgLi4uYXJncy5tYXAoKGEpID0+IChhIGluc3RhbmNlb2YgQVNUTm9kZSA/IGEudG9PbGRTdHJ1Y3R1cmUoKSA6IGEpKV1cbiAgfVxufVxuXG5jbGFzcyBMZXhlciB7XG4gIGlucHV0XG4gIHBvc1xuICBsZW5ndGhcblxuICB0b2tlblBvc1xuICB0b2tlblR5cGVcbiAgdG9rZW5WYWx1ZVxuXG4gIHJlc2V0KGlucHV0KSB7XG4gICAgdGhpcy5wb3MgPSAwXG4gICAgdGhpcy5pbnB1dCA9IGlucHV0XG4gICAgdGhpcy5sZW5ndGggPSBpbnB1dC5sZW5ndGhcbiAgICByZXR1cm4gaW5wdXRcbiAgfVxuXG4gIHRva2VuKHBvcywgdHlwZSwgdmFsdWUpIHtcbiAgICB0aGlzLnRva2VuUG9zID0gcG9zXG4gICAgdGhpcy50b2tlblR5cGUgPSB0eXBlXG4gICAgdGhpcy50b2tlblZhbHVlID0gdmFsdWVcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgLy8gUmVhZCBuZXh0IHRva2VuXG4gIG5leHRUb2tlbigpIHtcbiAgICB3aGlsZSAodHJ1ZSkge1xuICAgICAgY29uc3Qge3BvcywgaW5wdXQsIGxlbmd0aH0gPSB0aGlzXG4gICAgICBpZiAocG9zID49IGxlbmd0aCkgcmV0dXJuIHRoaXMudG9rZW4ocG9zLCBUT0tFTi5FT0YpXG5cbiAgICAgIGNvbnN0IGNoID0gaW5wdXRbcG9zXVxuICAgICAgc3dpdGNoIChjaCkge1xuICAgICAgICAvLyBXaGl0ZXNwYWNlc1xuICAgICAgICBjYXNlICcgJzpcbiAgICAgICAgY2FzZSAnXFx0JzpcbiAgICAgICAgY2FzZSAnXFxuJzpcbiAgICAgICAgY2FzZSAnXFxyJzpcbiAgICAgICAgICB0aGlzLnBvcysrXG4gICAgICAgICAgY29udGludWVcblxuICAgICAgICAvLyBPcGVyYXRvcnNcbiAgICAgICAgY2FzZSAnPSc6XG4gICAgICAgICAgaWYgKGlucHV0W3BvcyArIDFdICE9PSAnPScpIGJyZWFrXG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4oKHRoaXMucG9zICs9IDIpIC0gMiwgVE9LRU4uRVEpXG4gICAgICAgIGNhc2UgJyYnOlxuICAgICAgICAgIGlmIChpbnB1dFtwb3MgKyAxXSAhPT0gJyYnKSBicmVha1xuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKCh0aGlzLnBvcyArPSAyKSAtIDIsIFRPS0VOLkFORClcbiAgICAgICAgY2FzZSAnfCc6XG4gICAgICAgICAgaWYgKGlucHV0W3BvcyArIDFdICE9PSAnfCcpIGJyZWFrXG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4oKHRoaXMucG9zICs9IDIpIC0gMiwgVE9LRU4uT1IpXG4gICAgICAgIGNhc2UgJysnOlxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLlBMVVMpXG4gICAgICAgIGNhc2UgJy0nOlxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLk1JTlVTKVxuICAgICAgICBjYXNlICcqJzpcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5NVUxUSVBMWSlcbiAgICAgICAgY2FzZSAnLyc6XG4gICAgICAgICAgaWYgKGlucHV0W3BvcyArIDFdID09PSAnLycpIHtcbiAgICAgICAgICAgIHdoaWxlICh0aGlzLnBvcyA8IGxlbmd0aCAmJiB0aGlzLmlucHV0W3RoaXMucG9zXSAhPT0gJ1xcbicpIHRoaXMucG9zKytcbiAgICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLkRJVklERSlcbiAgICAgICAgY2FzZSAnJSc6XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4odGhpcy5wb3MrKywgVE9LRU4uTU9EVUxPKVxuICAgICAgICBjYXNlICc8JzpcbiAgICAgICAgICBpZiAoaW5wdXRbcG9zICsgMV0gPT09ICc9JykgcmV0dXJuIHRoaXMudG9rZW4oKHRoaXMucG9zICs9IDIpIC0gMiwgVE9LRU4uTEUpXG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4odGhpcy5wb3MrKywgVE9LRU4uTFQpXG4gICAgICAgIGNhc2UgJz4nOlxuICAgICAgICAgIGlmIChpbnB1dFtwb3MgKyAxXSA9PT0gJz0nKSByZXR1cm4gdGhpcy50b2tlbigodGhpcy5wb3MgKz0gMikgLSAyLCBUT0tFTi5HRSlcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5HVClcbiAgICAgICAgY2FzZSAnISc6XG4gICAgICAgICAgaWYgKGlucHV0W3BvcyArIDFdID09PSAnPScpIHJldHVybiB0aGlzLnRva2VuKCh0aGlzLnBvcyArPSAyKSAtIDIsIFRPS0VOLk5FKVxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLk5PVClcbiAgICAgICAgY2FzZSAnKCc6XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4odGhpcy5wb3MrKywgVE9LRU4uTFBBUkVOKVxuICAgICAgICBjYXNlICcpJzpcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5SUEFSRU4pXG4gICAgICAgIGNhc2UgJ1snOlxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLkxCUkFDS0VUKVxuICAgICAgICBjYXNlICddJzpcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5SQlJBQ0tFVClcbiAgICAgICAgY2FzZSAneyc6XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4odGhpcy5wb3MrKywgVE9LRU4uTEJSQUNFKVxuICAgICAgICBjYXNlICd9JzpcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5SQlJBQ0UpXG4gICAgICAgIGNhc2UgJy4nOlxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLkRPVClcbiAgICAgICAgY2FzZSAnLCc6XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4odGhpcy5wb3MrKywgVE9LRU4uQ09NTUEpXG4gICAgICAgIGNhc2UgJzonOlxuICAgICAgICAgIHJldHVybiB0aGlzLnRva2VuKHRoaXMucG9zKyssIFRPS0VOLkNPTE9OKVxuICAgICAgICBjYXNlICc/JzpcbiAgICAgICAgICByZXR1cm4gdGhpcy50b2tlbih0aGlzLnBvcysrLCBUT0tFTi5RVUVTVElPTilcbiAgICAgICAgY2FzZSBgXCJgOlxuICAgICAgICBjYXNlIGAnYDpcbiAgICAgICAgICByZXR1cm4gdGhpcy5yZWFkU3RyaW5nKGNoKVxuICAgICAgICAvLyBDaGVjayBmb3Igc3RyaW5nIHByZWZpeGVzIChiLCBCLCByLCBSIGZvbGxvd2VkIGJ5IHF1b3RlKVxuICAgICAgICBjYXNlICdiJzpcbiAgICAgICAgY2FzZSAnQic6XG4gICAgICAgIGNhc2UgJ3InOlxuICAgICAgICBjYXNlICdSJzoge1xuICAgICAgICAgIC8vIFRoaXMgaXMgYSBwcmVmaXhlZCBzdHJpbmcsIGFkdmFuY2UgcGFzdCB0aGUgcHJlZml4IGFuZCByZWFkIHN0cmluZ1xuICAgICAgICAgIGNvbnN0IG5leHQgPSBpbnB1dFtwb3MgKyAxXVxuICAgICAgICAgIGlmIChuZXh0ID09PSAnXCInIHx8IG5leHQgPT09IFwiJ1wiKSByZXR1cm4gKyt0aGlzLnBvcyAmJiB0aGlzLnJlYWRTdHJpbmcobmV4dCwgY2gpXG4gICAgICAgICAgcmV0dXJuIHRoaXMucmVhZElkZW50aWZpZXIoKVxuICAgICAgICB9XG4gICAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgICBjb25zdCBjb2RlID0gY2guY2hhckNvZGVBdCgwKVxuICAgICAgICAgIGlmIChjb2RlIDw9IDU3ICYmIGNvZGUgPj0gNDgpIHJldHVybiB0aGlzLnJlYWROdW1iZXIoKVxuICAgICAgICAgIGlmICh0aGlzLl9pc0lkZW50aWZpZXJDaGFyQ29kZShjb2RlKSkgcmV0dXJuIHRoaXMucmVhZElkZW50aWZpZXIoKVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRocm93IHBhcnNlRXJyb3IoJ3VuZXhwZWN0ZWRfY2hhcmFjdGVyJywgYFVuZXhwZWN0ZWQgY2hhcmFjdGVyOiAke2NofWAsIHtcbiAgICAgICAgcG9zLFxuICAgICAgICBzdGFydDogcG9zLFxuICAgICAgICBlbmQ6IHBvcyArIDEsXG4gICAgICAgIGlucHV0XG4gICAgICB9KVxuICAgIH1cbiAgfVxuXG4gIC8vIENoYXJhY3RlcnM6IDAxMjM0NTY3ODlhYmNkZWZnaGlqa2xtbm9wcXJzdHV2d3h5ekFCQ0RFRkdISUpLTE1OT1BRUlNUVVZXWFlaX1xuICBfaXNJZGVudGlmaWVyQ2hhckNvZGUoYykge1xuICAgIGlmIChjIDwgNDggfHwgYyA+IDEyMikgcmV0dXJuIGZhbHNlXG4gICAgcmV0dXJuIGMgPj0gOTcgfHwgKGMgPj0gNjUgJiYgYyA8PSA5MCkgfHwgYyA8PSA1NyB8fCBjID09PSA5NVxuICB9XG5cbiAgX3BhcnNlQXNEb3VibGUoc3RhcnQsIGVuZCkge1xuICAgIGNvbnN0IHZhbHVlID0gTnVtYmVyKHRoaXMuaW5wdXQuc3Vic3RyaW5nKHN0YXJ0LCBlbmQpKVxuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsdWUpKSByZXR1cm4gdGhpcy50b2tlbihzdGFydCwgVE9LRU4uTlVNQkVSLCB2YWx1ZSlcbiAgICB0aHJvdyBwYXJzZUVycm9yKCdpbnZhbGlkX251bWJlcicsIGBJbnZhbGlkIG51bWJlcjogJHt2YWx1ZX1gLCB7XG4gICAgICBwb3M6IHN0YXJ0LFxuICAgICAgc3RhcnQsXG4gICAgICBlbmQsXG4gICAgICBpbnB1dDogdGhpcy5pbnB1dFxuICAgIH0pXG4gIH1cblxuICBfcGFyc2VBc0JpZ0ludChzdGFydCwgZW5kLCBpc0hleCwgdW5zaWduZWQpIHtcbiAgICBjb25zdCBzdHJpbmcgPSB0aGlzLmlucHV0LnN1YnN0cmluZyhzdGFydCwgZW5kKVxuICAgIGlmICh1bnNpZ25lZCA9PT0gJ3UnIHx8IHVuc2lnbmVkID09PSAnVScpIHtcbiAgICAgIHRoaXMucG9zKytcbiAgICAgIHRyeSB7XG4gICAgICAgIHJldHVybiB0aGlzLnRva2VuKHN0YXJ0LCBUT0tFTi5OVU1CRVIsIG5ldyBVbnNpZ25lZEludChzdHJpbmcpKVxuICAgICAgfSBjYXRjaCAoX2Vycikge31cbiAgICB9IGVsc2Uge1xuICAgICAgdHJ5IHtcbiAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4oc3RhcnQsIFRPS0VOLk5VTUJFUiwgQmlnSW50KHN0cmluZykpXG4gICAgICB9IGNhdGNoIChfZXJyKSB7fVxuICAgIH1cblxuICAgIHRocm93IHBhcnNlRXJyb3IoXG4gICAgICBpc0hleCA/ICdpbnZhbGlkX2hleF9pbnRlZ2VyJyA6ICdpbnZhbGlkX2ludGVnZXInLFxuICAgICAgaXNIZXggPyBgSW52YWxpZCBoZXggaW50ZWdlcjogJHtzdHJpbmd9YCA6IGBJbnZhbGlkIGludGVnZXI6ICR7c3RyaW5nfWAsXG4gICAgICB7cG9zOiBzdGFydCwgc3RhcnQsIGVuZDogdGhpcy5wb3MsIGlucHV0OiB0aGlzLmlucHV0fVxuICAgIClcbiAgfVxuXG4gIF9yZWFkRGlnaXRzKGlucHV0LCBsZW5ndGgsIHBvcywgY29kZSkge1xuICAgIHdoaWxlIChwb3MgPCBsZW5ndGggJiYgKGNvZGUgPSBpbnB1dC5jaGFyQ29kZUF0KHBvcykpICYmICEoY29kZSA+IDU3IHx8IGNvZGUgPCA0OCkpIHBvcysrXG4gICAgcmV0dXJuIHBvc1xuICB9XG5cbiAgX3JlYWRFeHBvbmVudChpbnB1dCwgbGVuZ3RoLCBwb3MpIHtcbiAgICBsZXQgY2ggPSBwb3MgPCBsZW5ndGggJiYgaW5wdXRbcG9zXVxuICAgIGlmIChjaCA9PT0gJ2UnIHx8IGNoID09PSAnRScpIHtcbiAgICAgIGNoID0gKytwb3MgPCBsZW5ndGggJiYgaW5wdXRbcG9zXVxuICAgICAgaWYgKGNoID09PSAnLScgfHwgY2ggPT09ICcrJykgcG9zKytcbiAgICAgIGNvbnN0IHN0YXJ0ID0gcG9zXG4gICAgICBwb3MgPSB0aGlzLl9yZWFkRGlnaXRzKGlucHV0LCBsZW5ndGgsIHBvcylcbiAgICAgIGlmIChzdGFydCA9PT0gcG9zKVxuICAgICAgICB0aHJvdyBwYXJzZUVycm9yKCdpbnZhbGlkX2V4cG9uZW50JywgJ0ludmFsaWQgZXhwb25lbnQnLCB7XG4gICAgICAgICAgcG9zLFxuICAgICAgICAgIHN0YXJ0OiBwb3MsXG4gICAgICAgICAgZW5kOiBNYXRoLm1pbihwb3MgKyAxLCBpbnB1dC5sZW5ndGgpLFxuICAgICAgICAgIGlucHV0XG4gICAgICAgIH0pXG4gICAgfVxuICAgIHJldHVybiBwb3NcbiAgfVxuXG4gIHJlYWROdW1iZXIoKSB7XG4gICAgY29uc3Qge2lucHV0LCBsZW5ndGgsIHBvczogc3RhcnR9ID0gdGhpc1xuICAgIGxldCBwb3MgPSBzdGFydFxuICAgIGlmIChpbnB1dFtwb3NdID09PSAnMCcgJiYgKGlucHV0W3BvcyArIDFdID09PSAneCcgfHwgaW5wdXRbcG9zICsgMV0gPT09ICdYJykpIHtcbiAgICAgIHBvcyArPSAyXG4gICAgICB3aGlsZSAocG9zIDwgbGVuZ3RoICYmIEhFWF9DT0RFU1tpbnB1dFtwb3NdLmNoYXJDb2RlQXQoMCldKSBwb3MrK1xuICAgICAgcmV0dXJuIHRoaXMuX3BhcnNlQXNCaWdJbnQoc3RhcnQsICh0aGlzLnBvcyA9IHBvcyksIHRydWUsIGlucHV0W3Bvc10pXG4gICAgfVxuXG4gICAgcG9zID0gdGhpcy5fcmVhZERpZ2l0cyhpbnB1dCwgbGVuZ3RoLCBwb3MpXG4gICAgaWYgKHBvcyArIDEgPCBsZW5ndGgpIHtcbiAgICAgIGxldCBpc0RvdWJsZSA9IGZhbHNlXG4gICAgICBsZXQgYWZ0ZXJwb3MgPSBpbnB1dFtwb3NdID09PSAnLicgPyB0aGlzLl9yZWFkRGlnaXRzKGlucHV0LCBsZW5ndGgsIHBvcyArIDEpIDogcG9zICsgMVxuICAgICAgaWYgKGFmdGVycG9zICE9PSBwb3MgKyAxKSAoaXNEb3VibGUgPSB0cnVlKSAmJiAocG9zID0gYWZ0ZXJwb3MpXG5cbiAgICAgIGFmdGVycG9zID0gdGhpcy5fcmVhZEV4cG9uZW50KGlucHV0LCBsZW5ndGgsIHBvcylcbiAgICAgIGlmIChhZnRlcnBvcyAhPT0gcG9zKSAoaXNEb3VibGUgPSB0cnVlKSAmJiAocG9zID0gYWZ0ZXJwb3MpXG4gICAgICBpZiAoaXNEb3VibGUpIHJldHVybiB0aGlzLl9wYXJzZUFzRG91YmxlKHN0YXJ0LCAodGhpcy5wb3MgPSBwb3MpKVxuICAgIH1cbiAgICByZXR1cm4gdGhpcy5fcGFyc2VBc0JpZ0ludChzdGFydCwgKHRoaXMucG9zID0gcG9zKSwgZmFsc2UsIGlucHV0W3Bvc10pXG4gIH1cblxuICByZWFkU3RyaW5nKGRlbCwgcHJlZml4KSB7XG4gICAgY29uc3Qge2lucHV0OiBpLCBwb3M6IHN9ID0gdGhpc1xuICAgIGlmIChpW3MgKyAxXSA9PT0gZGVsICYmIGlbcyArIDJdID09PSBkZWwpIHJldHVybiB0aGlzLnJlYWRUcmlwbGVRdW90ZWRTdHJpbmcoZGVsLCBwcmVmaXgpXG4gICAgcmV0dXJuIHRoaXMucmVhZFNpbmdsZVF1b3RlZFN0cmluZyhkZWwsIHByZWZpeClcbiAgfVxuXG4gIF9jbG9zZVF1b3RlZFN0cmluZyhyYXdTdGFydCwgcmF3VmFsdWUsIHByZWZpeCwgcG9zKSB7XG4gICAgc3dpdGNoIChwcmVmaXgpIHtcbiAgICAgIGNhc2UgJ2InOlxuICAgICAgY2FzZSAnQic6IHtcbiAgICAgICAgY29uc3QgcHJvY2Vzc2VkID0gdGhpcy5wcm9jZXNzRXNjYXBlcyhyYXdTdGFydCwgcmF3VmFsdWUsIHRydWUpXG4gICAgICAgIGNvbnN0IGJ5dGVzID0gbmV3IFVpbnQ4QXJyYXkocHJvY2Vzc2VkLmxlbmd0aClcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcm9jZXNzZWQubGVuZ3RoOyBpKyspIGJ5dGVzW2ldID0gcHJvY2Vzc2VkLmNoYXJDb2RlQXQoaSkgJiAweGZmXG4gICAgICAgIHJldHVybiB0aGlzLnRva2VuKHBvcyAtIDEsIFRPS0VOLkJZVEVTLCBieXRlcylcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3InOlxuICAgICAgY2FzZSAnUic6IHtcbiAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4ocG9zIC0gMSwgVE9LRU4uU1RSSU5HLCByYXdWYWx1ZSlcbiAgICAgIH1cbiAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgY29uc3QgdmFsdWUgPSB0aGlzLnByb2Nlc3NFc2NhcGVzKHJhd1N0YXJ0LCByYXdWYWx1ZSwgZmFsc2UpXG4gICAgICAgIHJldHVybiB0aGlzLnRva2VuKHBvcywgVE9LRU4uU1RSSU5HLCB2YWx1ZSlcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZWFkU2luZ2xlUXVvdGVkU3RyaW5nKGRlbGltaXRlciwgcHJlZml4KSB7XG4gICAgY29uc3Qge2lucHV0LCBsZW5ndGgsIHBvczogc3RhcnR9ID0gdGhpc1xuXG4gICAgbGV0IGNoXG4gICAgbGV0IHBvcyA9IHRoaXMucG9zICsgMVxuICAgIHdoaWxlIChwb3MgPCBsZW5ndGggJiYgKGNoID0gaW5wdXRbcG9zXSkpIHtcbiAgICAgIHN3aXRjaCAoY2gpIHtcbiAgICAgICAgY2FzZSBkZWxpbWl0ZXI6XG4gICAgICAgICAgY29uc3QgcmF3U3RhcnQgPSBzdGFydCArIDFcbiAgICAgICAgICBjb25zdCByYXdWYWx1ZSA9IGlucHV0LnNsaWNlKHJhd1N0YXJ0LCBwb3MpXG4gICAgICAgICAgdGhpcy5wb3MgPSArK3Bvc1xuICAgICAgICAgIHJldHVybiB0aGlzLl9jbG9zZVF1b3RlZFN0cmluZyhyYXdTdGFydCwgcmF3VmFsdWUsIHByZWZpeCwgc3RhcnQpXG4gICAgICAgIGNhc2UgJ1xcbic6XG4gICAgICAgIGNhc2UgJ1xccic6XG4gICAgICAgICAgdGhyb3cgcGFyc2VFcnJvcignbmV3bGluZV9pbl9zdHJpbmcnLCAnTmV3bGluZXMgbm90IGFsbG93ZWQgaW4gc2luZ2xlLXF1b3RlZCBzdHJpbmdzJywge1xuICAgICAgICAgICAgcG9zLFxuICAgICAgICAgICAgc3RhcnQ6IHBvcyxcbiAgICAgICAgICAgIGVuZDogcG9zICsgMSxcbiAgICAgICAgICAgIGlucHV0XG4gICAgICAgICAgfSlcbiAgICAgICAgY2FzZSAnXFxcXCc6XG4gICAgICAgICAgcG9zKytcbiAgICAgIH1cbiAgICAgIHBvcysrXG4gICAgfVxuICAgIHRocm93IHBhcnNlRXJyb3IoJ3VudGVybWluYXRlZF9zdHJpbmcnLCAnVW50ZXJtaW5hdGVkIHN0cmluZycsIHtcbiAgICAgIHBvczogc3RhcnQsXG4gICAgICBzdGFydCxcbiAgICAgIGVuZDogaW5wdXQubGVuZ3RoLFxuICAgICAgaW5wdXRcbiAgICB9KVxuICB9XG5cbiAgcmVhZFRyaXBsZVF1b3RlZFN0cmluZyhkZWxpbWl0ZXIsIHByZWZpeCkge1xuICAgIGNvbnN0IHtpbnB1dCwgbGVuZ3RoLCBwb3M6IHN0YXJ0fSA9IHRoaXNcblxuICAgIGxldCBjaFxuICAgIGxldCBwb3MgPSB0aGlzLnBvcyArIDNcbiAgICB3aGlsZSAocG9zIDwgbGVuZ3RoICYmIChjaCA9IGlucHV0W3Bvc10pKSB7XG4gICAgICBzd2l0Y2ggKGNoKSB7XG4gICAgICAgIGNhc2UgZGVsaW1pdGVyOlxuICAgICAgICAgIGlmIChpbnB1dFtwb3MgKyAxXSA9PT0gZGVsaW1pdGVyICYmIGlucHV0W3BvcyArIDJdID09PSBkZWxpbWl0ZXIpIHtcbiAgICAgICAgICAgIGNvbnN0IHJhd1N0YXJ0ID0gc3RhcnQgKyAzXG4gICAgICAgICAgICBjb25zdCByYXdWYWx1ZSA9IGlucHV0LnNsaWNlKHJhd1N0YXJ0LCBwb3MpXG4gICAgICAgICAgICB0aGlzLnBvcyA9IHBvcyArIDNcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9jbG9zZVF1b3RlZFN0cmluZyhyYXdTdGFydCwgcmF3VmFsdWUsIHByZWZpeCwgc3RhcnQpXG4gICAgICAgICAgfVxuICAgICAgICAgIGJyZWFrXG4gICAgICAgIGNhc2UgJ1xcXFwnOlxuICAgICAgICAgIHBvcysrXG4gICAgICB9XG4gICAgICBwb3MrK1xuICAgIH1cbiAgICB0aHJvdyBwYXJzZUVycm9yKCd1bnRlcm1pbmF0ZWRfdHJpcGxlX3F1b3RlZF9zdHJpbmcnLCAnVW50ZXJtaW5hdGVkIHRyaXBsZS1xdW90ZWQgc3RyaW5nJywge1xuICAgICAgcG9zOiBzdGFydCxcbiAgICAgIHN0YXJ0LFxuICAgICAgZW5kOiBpbnB1dC5sZW5ndGgsXG4gICAgICBpbnB1dFxuICAgIH0pXG4gIH1cblxuICAjZXNjYXBlRXJyKGNvZGUsIG9mZnNldCwgbGVuLCBpLCBjaGFycywgZXh0cmEpIHtcbiAgICBjb25zdCBzdGFydCA9IG9mZnNldCArIGlcbiAgICByZXR1cm4gcGFyc2VFcnJvcihjb2RlLCBFU0NBUEVfRVJST1JTW2NvZGVdKGV4dHJhKSwge1xuICAgICAgaW5wdXQ6IHRoaXMuaW5wdXQsXG4gICAgICBwb3M6IHN0YXJ0LFxuICAgICAgc3RhcnQsXG4gICAgICBlbmQ6IE1hdGgubWluKHN0YXJ0ICsgY2hhcnMsIG9mZnNldCArIGxlbilcbiAgICB9KVxuICB9XG5cbiAgcHJvY2Vzc0VzY2FwZXMob2Zmc2V0LCBzdHIsIGlzQnl0ZXMpIHtcbiAgICBpZiAoIXN0ci5pbmNsdWRlcygnXFxcXCcpKSByZXR1cm4gc3RyXG5cbiAgICBjb25zdCBsZW4gPSBzdHIubGVuZ3RoXG4gICAgbGV0IHJlc3VsdCA9ICcnXG4gICAgbGV0IGkgPSAwXG4gICAgd2hpbGUgKGkgPCBsZW4pIHtcbiAgICAgIGlmIChzdHJbaV0gIT09ICdcXFxcJyB8fCBpICsgMSA+PSBsZW4pIHtcbiAgICAgICAgcmVzdWx0ICs9IHN0cltpKytdXG4gICAgICAgIGNvbnRpbnVlXG4gICAgICB9XG5cbiAgICAgIGNvbnN0IG5leHQgPSBzdHJbaSArIDFdXG4gICAgICBpZiAoU1RSSU5HX0VTQ0FQRVNbbmV4dF0pIHtcbiAgICAgICAgcmVzdWx0ICs9IFNUUklOR19FU0NBUEVTW25leHRdXG4gICAgICAgIGkgKz0gMlxuICAgICAgfSBlbHNlIGlmIChuZXh0ID09PSAndScgfHwgbmV4dCA9PT0gJ1UnKSB7XG4gICAgICAgIGlmIChpc0J5dGVzKSB0aHJvdyB0aGlzLiNlc2NhcGVFcnIoJ2J5dGVzX3VuaWNvZGVfZXNjYXBlJywgb2Zmc2V0LCBsZW4sIGksIDIsIG5leHQpXG5cbiAgICAgICAgY29uc3QgaGV4TGVuID0gbmV4dCA9PT0gJ3UnID8gNCA6IDhcbiAgICAgICAgY29uc3QgaGV4ID0gc3RyLnN1YnN0cmluZyhpICsgMiwgaSArIDIgKyBoZXhMZW4pXG4gICAgICAgIGNvbnN0IGMgPSBOdW1iZXIucGFyc2VJbnQoaGV4LCAxNilcbiAgICAgICAgaWYgKGhleC5sZW5ndGggIT09IGhleExlbiB8fCAhL15bMC05YS1mQS1GXSskLy50ZXN0KGhleCkgfHwgYyA+IDB4MTBmZmZmKVxuICAgICAgICAgIHRocm93IHRoaXMuI2VzY2FwZUVycignaW52YWxpZF91bmljb2RlX2VzY2FwZScsIG9mZnNldCwgbGVuLCBpLCAyICsgaGV4TGVuLCBuZXh0ICsgaGV4KVxuICAgICAgICBpZiAoYyA+PSAweGQ4MDAgJiYgYyA8PSAweGRmZmYpXG4gICAgICAgICAgdGhyb3cgdGhpcy4jZXNjYXBlRXJyKCdpbnZhbGlkX3VuaWNvZGVfc3Vycm9nYXRlJywgb2Zmc2V0LCBsZW4sIGksIDIgKyBoZXhMZW4sIG5leHQgKyBoZXgpXG4gICAgICAgIHJlc3VsdCArPSBTdHJpbmcuZnJvbUNvZGVQb2ludChjKVxuICAgICAgICBpICs9IDIgKyBoZXhMZW5cbiAgICAgIH0gZWxzZSBpZiAobmV4dCA9PT0gJ3gnIHx8IG5leHQgPT09ICdYJykge1xuICAgICAgICBjb25zdCBoID0gc3RyLnN1YnN0cmluZyhpICsgMiwgaSArIDQpXG4gICAgICAgIGlmICghL15bMC05YS1mQS1GXXsyfSQvLnRlc3QoaCkpXG4gICAgICAgICAgdGhyb3cgdGhpcy4jZXNjYXBlRXJyKCdpbnZhbGlkX2hleF9lc2NhcGUnLCBvZmZzZXQsIGxlbiwgaSwgNCwgbmV4dCArIGgpXG4gICAgICAgIHJlc3VsdCArPSBTdHJpbmcuZnJvbUNoYXJDb2RlKE51bWJlci5wYXJzZUludChoLCAxNikpXG4gICAgICAgIGkgKz0gNFxuICAgICAgfSBlbHNlIGlmIChuZXh0ID49ICcwJyAmJiBuZXh0IDw9ICc3Jykge1xuICAgICAgICBjb25zdCBvID0gc3RyLnN1YnN0cmluZyhpICsgMSwgaSArIDQpXG4gICAgICAgIGlmICghL15bMC03XXszfSQvLnRlc3QobykpIHRocm93IHRoaXMuI2VzY2FwZUVycignaW52YWxpZF9vY3RhbF9lc2NhcGUnLCBvZmZzZXQsIGxlbiwgaSwgNClcbiAgICAgICAgY29uc3QgdmFsdWUgPSBOdW1iZXIucGFyc2VJbnQobywgOClcbiAgICAgICAgaWYgKHZhbHVlID4gMHhmZikgdGhyb3cgdGhpcy4jZXNjYXBlRXJyKCdvY3RhbF9lc2NhcGVfb3V0X29mX3JhbmdlJywgb2Zmc2V0LCBsZW4sIGksIDQsIG8pXG4gICAgICAgIHJlc3VsdCArPSBTdHJpbmcuZnJvbUNoYXJDb2RlKHZhbHVlKVxuICAgICAgICBpICs9IDRcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRocm93IHRoaXMuI2VzY2FwZUVycignaW52YWxpZF9lc2NhcGVfc2VxdWVuY2UnLCBvZmZzZXQsIGxlbiwgaSwgMiwgbmV4dClcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gcmVzdWx0XG4gIH1cblxuICByZWFkSWRlbnRpZmllcigpIHtcbiAgICBjb25zdCB7cG9zLCBpbnB1dCwgbGVuZ3RofSA9IHRoaXNcbiAgICBsZXQgcCA9IHBvc1xuICAgIHdoaWxlIChwIDwgbGVuZ3RoICYmIHRoaXMuX2lzSWRlbnRpZmllckNoYXJDb2RlKGlucHV0W3BdLmNoYXJDb2RlQXQoMCkpKSBwKytcbiAgICBjb25zdCB2YWx1ZSA9IGlucHV0LnN1YnN0cmluZyhwb3MsICh0aGlzLnBvcyA9IHApKVxuICAgIHN3aXRjaCAodmFsdWUpIHtcbiAgICAgIGNhc2UgJ3RydWUnOlxuICAgICAgICByZXR1cm4gdGhpcy50b2tlbihwb3MsIFRPS0VOLkJPT0xFQU4sIHRydWUpXG4gICAgICBjYXNlICdmYWxzZSc6XG4gICAgICAgIHJldHVybiB0aGlzLnRva2VuKHBvcywgVE9LRU4uQk9PTEVBTiwgZmFsc2UpXG4gICAgICBjYXNlICdudWxsJzpcbiAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4ocG9zLCBUT0tFTi5OVUxMLCBudWxsKVxuICAgICAgY2FzZSAnaW4nOlxuICAgICAgICByZXR1cm4gdGhpcy50b2tlbihwb3MsIFRPS0VOLklOKVxuICAgICAgZGVmYXVsdDpcbiAgICAgICAgcmV0dXJuIHRoaXMudG9rZW4ocG9zLCBUT0tFTi5JREVOVElGSUVSLCB2YWx1ZSlcbiAgICB9XG4gIH1cbn1cblxuY29uc3QgZ2xvYmFsTGV4ZXIgPSBuZXcgTGV4ZXIoKVxuZXhwb3J0IGNsYXNzIFBhcnNlciB7XG4gIGxleGVyID0gZ2xvYmFsTGV4ZXJcbiAgaW5wdXQgPSBudWxsXG4gIG1heERlcHRoUmVtYWluaW5nID0gbnVsbFxuICBhc3ROb2Rlc1JlbWFpbmluZyA9IG51bGxcblxuICB0eXBlID0gbnVsbFxuICBwb3MgPSBudWxsXG5cbiAgY29uc3RydWN0b3IobGltaXRzLCByZWdpc3RyeSkge1xuICAgIHRoaXMubGltaXRzID0gbGltaXRzXG4gICAgdGhpcy5yZWdpc3RyeSA9IHJlZ2lzdHJ5XG4gIH1cblxuICAjbGltaXRFeGNlZWRlZChsaW1pdEtleSwgcG9zID0gdGhpcy5wb3MpIHtcbiAgICB0aHJvdyBwYXJzZUVycm9yKCdsaW1pdF9leGNlZWRlZCcsIGBFeGNlZWRlZCAke2xpbWl0S2V5fSAoJHt0aGlzLmxpbWl0c1tsaW1pdEtleV19KWAsIHtcbiAgICAgIHBvcyxcbiAgICAgIHN0YXJ0OiBwb3MsXG4gICAgICBlbmQ6IHBvcyxcbiAgICAgIGlucHV0OiB0aGlzLmlucHV0XG4gICAgfSlcbiAgfVxuXG4gICNub2RlKHN0YXJ0LCBlbmQsIG9wLCBhcmdzLCBwb3MgPSBzdGFydCkge1xuICAgIGNvbnN0IG5vZGUgPSBuZXcgQVNUTm9kZSh0aGlzLmlucHV0LCBwb3MsIHN0YXJ0LCBlbmQsIG9wLCBhcmdzKVxuICAgIGlmICghdGhpcy5hc3ROb2Rlc1JlbWFpbmluZy0tKSB0aGlzLiNsaW1pdEV4Y2VlZGVkKCdtYXhBc3ROb2RlcycsIHBvcylcbiAgICByZXR1cm4gbm9kZVxuICB9XG5cbiAgI2luZml4Tm9kZShvcCwgbGVmdCwgcmlnaHQpIHtcbiAgICByZXR1cm4gdGhpcy4jbm9kZShsZWZ0LnN0YXJ0LCByaWdodC5lbmQsIG9wLCBbbGVmdCwgcmlnaHRdKVxuICB9XG5cbiAgI3Rlcm5hcnlOb2RlKGV4cHJlc3Npb24sIGNvbnNlcXVlbnQsIGFsdGVybmF0ZSkge1xuICAgIHJldHVybiB0aGlzLiNub2RlKGV4cHJlc3Npb24uc3RhcnQsIGFsdGVybmF0ZS5lbmQsIE9QUy50ZXJuYXJ5LCBbXG4gICAgICBleHByZXNzaW9uLFxuICAgICAgY29uc2VxdWVudCxcbiAgICAgIGFsdGVybmF0ZVxuICAgIF0pXG4gIH1cblxuICAjdW5hcnlOb2RlKHBvcywgb3AsIGFyZykge1xuICAgIHJldHVybiB0aGlzLiNub2RlKHBvcywgYXJnLmVuZCwgb3AsIGFyZylcbiAgfVxuXG4gICNhY2Nlc3NOb2RlKG9wLCBsZWZ0LCByaWdodCwgZW5kLCBwb3MgPSBsZWZ0LnN0YXJ0KSB7XG4gICAgcmV0dXJuIHRoaXMuI25vZGUobGVmdC5zdGFydCwgZW5kLCBvcCwgW2xlZnQsIHJpZ2h0XSwgcG9zKVxuICB9XG5cbiAgI2FkdmFuY2VUb2tlbihyZXR1cm5WYWx1ZSA9IHRoaXMucG9zKSB7XG4gICAgY29uc3QgbCA9IHRoaXMubGV4ZXIubmV4dFRva2VuKClcbiAgICB0aGlzLnBvcyA9IGwudG9rZW5Qb3NcbiAgICB0aGlzLnR5cGUgPSBsLnRva2VuVHlwZVxuICAgIHJldHVybiByZXR1cm5WYWx1ZVxuICB9XG5cbiAgLy8gVGhlIHZhbHVlIG9mIHRoZSBjdXJyZW50IHRva2VuIGlzIGFjY2Vzc2VkIGxlc3MgcmVndWxhcmx5LFxuICAvLyBzbyB3ZSB1c2UgYSBnZXR0ZXIgdG8gcmVkdWNlIGFzc2lnbm1lbnQgb3ZlcmhlYWRcbiAgZ2V0IHZhbHVlKCkge1xuICAgIHJldHVybiB0aGlzLmxleGVyLnRva2VuVmFsdWVcbiAgfVxuXG4gIGNvbnN1bWUoZXhwZWN0ZWRUeXBlKSB7XG4gICAgaWYgKHRoaXMudHlwZSA9PT0gZXhwZWN0ZWRUeXBlKSByZXR1cm4gdGhpcy4jYWR2YW5jZVRva2VuKClcbiAgICB0aHJvdyBwYXJzZUVycm9yKFxuICAgICAgJ2V4cGVjdGVkX3Rva2VuJyxcbiAgICAgIGBFeHBlY3RlZCAke1RPS0VOX0JZX05VTUJFUltleHBlY3RlZFR5cGVdfSwgZ290ICR7VE9LRU5fQllfTlVNQkVSW3RoaXMudHlwZV19YCxcbiAgICAgIHtwb3M6IHRoaXMucG9zLCBzdGFydDogdGhpcy5wb3MsIGVuZDogdGhpcy5sZXhlci5wb3MsIGlucHV0OiB0aGlzLmlucHV0fVxuICAgIClcbiAgfVxuXG4gIG1hdGNoKHR5cGUpIHtcbiAgICByZXR1cm4gdGhpcy50eXBlID09PSB0eXBlXG4gIH1cblxuICAvLyBQYXJzZSBlbnRyeSBwb2ludFxuICBwYXJzZShpbnB1dCkge1xuICAgIGlmICh0eXBlb2YgaW5wdXQgIT09ICdzdHJpbmcnKSB7XG4gICAgICB0aHJvdyBwYXJzZUVycm9yKCdleHByZXNzaW9uX211c3RfYmVfc3RyaW5nJywgJ0V4cHJlc3Npb24gbXVzdCBiZSBhIHN0cmluZycpXG4gICAgfVxuICAgIHRoaXMuaW5wdXQgPSB0aGlzLmxleGVyLnJlc2V0KGlucHV0KVxuICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgdGhpcy5tYXhEZXB0aFJlbWFpbmluZyA9IHRoaXMubGltaXRzLm1heERlcHRoXG4gICAgdGhpcy5hc3ROb2Rlc1JlbWFpbmluZyA9IHRoaXMubGltaXRzLm1heEFzdE5vZGVzXG5cbiAgICBjb25zdCByZXN1bHQgPSB0aGlzLnBhcnNlRXhwcmVzc2lvbigpXG4gICAgaWYgKHRoaXMubWF0Y2goVE9LRU4uRU9GKSkgcmV0dXJuIHJlc3VsdFxuXG4gICAgdGhyb3cgcGFyc2VFcnJvcihcbiAgICAgICd1bmV4cGVjdGVkX2NoYXJhY3RlcicsXG4gICAgICBgVW5leHBlY3RlZCBjaGFyYWN0ZXI6ICcke3RoaXMuaW5wdXRbdGhpcy5sZXhlci5wb3MgLSAxXX0nYCxcbiAgICAgIHtcbiAgICAgICAgcG9zOiB0aGlzLnBvcyxcbiAgICAgICAgc3RhcnQ6IHRoaXMucG9zLFxuICAgICAgICBlbmQ6IHRoaXMubGV4ZXIucG9zLFxuICAgICAgICBpbnB1dDogdGhpcy5pbnB1dFxuICAgICAgfVxuICAgIClcbiAgfVxuXG4gICNleHBhbmRNYWNybyhzdGFydCwgZW5kLCBvcCwgYXJncykge1xuICAgIGNvbnN0IG1ldGhvZE5hbWUgPSBhcmdzWzBdXG4gICAgY29uc3QgcmVjZWl2ZXIgPSBvcCA9PT0gT1BTLnJjYWxsID8gYXJnc1sxXSA6IG51bGxcbiAgICBjb25zdCBmbkFyZ3MgPSBvcCA9PT0gT1BTLnJjYWxsID8gYXJnc1syXSA6IGFyZ3NbMV1cbiAgICBjb25zdCBkZWNsID0gdGhpcy5yZWdpc3RyeS5maW5kTWFjcm8obWV0aG9kTmFtZSwgISFyZWNlaXZlciwgZm5BcmdzLmxlbmd0aClcbiAgICBjb25zdCBhc3QgPSB0aGlzLiNub2RlKHN0YXJ0LCBlbmQsIG9wLCBhcmdzKVxuICAgIGlmICghZGVjbCkgcmV0dXJuIGFzdFxuICAgIGNvbnN0IG1hY3JvID0gZGVjbC5oYW5kbGVyKHthc3QsIGFyZ3M6IGZuQXJncywgcmVjZWl2ZXIsIG1ldGhvZE5hbWUsIHBhcnNlcjogdGhpc30pXG4gICAgaWYgKG1hY3JvLmNhbGxBc3QpIHJldHVybiBhc3Quc2V0TWV0YSgnYWx0ZXJuYXRlJywgbWFjcm8uY2FsbEFzdClcbiAgICByZXR1cm4gYXN0LnNldE1ldGEoJ21hY3JvJywgbWFjcm8pLnNldE1ldGEoJ2FzeW5jJywgaXNBc3luYyhtYWNyby5ldmFsdWF0ZSwgbWFjcm8uYXN5bmMpKVxuICB9XG5cbiAgLy8gRXhwcmVzc2lvbiA6Oj0gTG9naWNhbE9yICgnPycgRXhwcmVzc2lvbiAnOicgRXhwcmVzc2lvbik/XG4gIHBhcnNlRXhwcmVzc2lvbigpIHtcbiAgICBpZiAoIXRoaXMubWF4RGVwdGhSZW1haW5pbmctLSkgdGhpcy4jbGltaXRFeGNlZWRlZCgnbWF4RGVwdGgnKVxuICAgIGNvbnN0IGV4cHIgPSB0aGlzLnBhcnNlTG9naWNhbE9yKClcbiAgICBpZiAoIXRoaXMubWF0Y2goVE9LRU4uUVVFU1RJT04pKSByZXR1cm4gKyt0aGlzLm1heERlcHRoUmVtYWluaW5nICYmIGV4cHJcblxuICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgY29uc3QgY29uc2VxdWVudCA9IHRoaXMucGFyc2VFeHByZXNzaW9uKClcbiAgICB0aGlzLmNvbnN1bWUoVE9LRU4uQ09MT04pXG4gICAgY29uc3QgYWx0ZXJuYXRlID0gdGhpcy5wYXJzZUV4cHJlc3Npb24oKVxuICAgIHRoaXMubWF4RGVwdGhSZW1haW5pbmcrK1xuICAgIHJldHVybiB0aGlzLiN0ZXJuYXJ5Tm9kZShleHByLCBjb25zZXF1ZW50LCBhbHRlcm5hdGUpXG4gIH1cblxuICAvLyBMb2dpY2FsT3IgOjo9IExvZ2ljYWxBbmQgKCd8fCcgTG9naWNhbEFuZCkqXG4gIHBhcnNlTG9naWNhbE9yKCkge1xuICAgIGxldCBleHByID0gdGhpcy5wYXJzZUxvZ2ljYWxBbmQoKVxuICAgIHdoaWxlICh0aGlzLm1hdGNoKFRPS0VOLk9SKSkge1xuICAgICAgdGhpcy4jYWR2YW5jZVRva2VuKClcbiAgICAgIGV4cHIgPSB0aGlzLiNpbmZpeE5vZGUoT1BTWyd8fCddLCBleHByLCB0aGlzLnBhcnNlTG9naWNhbEFuZCgpKVxuICAgIH1cbiAgICByZXR1cm4gZXhwclxuICB9XG5cbiAgLy8gTG9naWNhbEFuZCA6Oj0gRXF1YWxpdHkgKCcmJicgRXF1YWxpdHkpKlxuICBwYXJzZUxvZ2ljYWxBbmQoKSB7XG4gICAgbGV0IGV4cHIgPSB0aGlzLnBhcnNlRXF1YWxpdHkoKVxuICAgIHdoaWxlICh0aGlzLm1hdGNoKFRPS0VOLkFORCkpIHtcbiAgICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICBleHByID0gdGhpcy4jaW5maXhOb2RlKE9QU1snJiYnXSwgZXhwciwgdGhpcy5wYXJzZUVxdWFsaXR5KCkpXG4gICAgfVxuICAgIHJldHVybiBleHByXG4gIH1cblxuICAvLyBFcXVhbGl0eSA6Oj0gUmVsYXRpb25hbCAoKCc9PScgfCAnIT0nKSBSZWxhdGlvbmFsKSpcbiAgcGFyc2VFcXVhbGl0eSgpIHtcbiAgICBsZXQgZXhwciA9IHRoaXMucGFyc2VSZWxhdGlvbmFsKClcbiAgICB3aGlsZSAodGhpcy5tYXRjaChUT0tFTi5FUSkgfHwgdGhpcy5tYXRjaChUT0tFTi5ORSkpIHtcbiAgICAgIGNvbnN0IG9wID0gT1BfRk9SX1RPS0VOW3RoaXMudHlwZV1cbiAgICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICBleHByID0gdGhpcy4jaW5maXhOb2RlKG9wLCBleHByLCB0aGlzLnBhcnNlUmVsYXRpb25hbCgpKVxuICAgIH1cbiAgICByZXR1cm4gZXhwclxuICB9XG5cbiAgLy8gUmVsYXRpb25hbCA6Oj0gQWRkaXRpdmUgKCgnPCcgfCAnPD0nIHwgJz4nIHwgJz49JyB8ICdpbicpIEFkZGl0aXZlKSpcbiAgcGFyc2VSZWxhdGlvbmFsKCkge1xuICAgIGxldCBleHByID0gdGhpcy5wYXJzZUFkZGl0aXZlKClcbiAgICB3aGlsZSAoXG4gICAgICB0aGlzLm1hdGNoKFRPS0VOLkxUKSB8fFxuICAgICAgdGhpcy5tYXRjaChUT0tFTi5MRSkgfHxcbiAgICAgIHRoaXMubWF0Y2goVE9LRU4uR1QpIHx8XG4gICAgICB0aGlzLm1hdGNoKFRPS0VOLkdFKSB8fFxuICAgICAgdGhpcy5tYXRjaChUT0tFTi5JTilcbiAgICApIHtcbiAgICAgIGNvbnN0IG9wID0gT1BfRk9SX1RPS0VOW3RoaXMudHlwZV1cbiAgICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICBleHByID0gdGhpcy4jaW5maXhOb2RlKG9wLCBleHByLCB0aGlzLnBhcnNlQWRkaXRpdmUoKSlcbiAgICB9XG4gICAgcmV0dXJuIGV4cHJcbiAgfVxuXG4gIC8vIEFkZGl0aXZlIDo6PSBNdWx0aXBsaWNhdGl2ZSAoKCcrJyB8ICctJykgTXVsdGlwbGljYXRpdmUpKlxuICBwYXJzZUFkZGl0aXZlKCkge1xuICAgIGxldCBleHByID0gdGhpcy5wYXJzZU11bHRpcGxpY2F0aXZlKClcbiAgICB3aGlsZSAodGhpcy5tYXRjaChUT0tFTi5QTFVTKSB8fCB0aGlzLm1hdGNoKFRPS0VOLk1JTlVTKSkge1xuICAgICAgY29uc3Qgb3AgPSBPUF9GT1JfVE9LRU5bdGhpcy50eXBlXVxuICAgICAgdGhpcy4jYWR2YW5jZVRva2VuKClcbiAgICAgIGV4cHIgPSB0aGlzLiNpbmZpeE5vZGUob3AsIGV4cHIsIHRoaXMucGFyc2VNdWx0aXBsaWNhdGl2ZSgpKVxuICAgIH1cbiAgICByZXR1cm4gZXhwclxuICB9XG5cbiAgLy8gTXVsdGlwbGljYXRpdmUgOjo9IFVuYXJ5ICgoJyonIHwgJy8nIHwgJyUnKSBVbmFyeSkqXG4gIHBhcnNlTXVsdGlwbGljYXRpdmUoKSB7XG4gICAgbGV0IGV4cHIgPSB0aGlzLnBhcnNlVW5hcnkoKVxuICAgIHdoaWxlICh0aGlzLm1hdGNoKFRPS0VOLk1VTFRJUExZKSB8fCB0aGlzLm1hdGNoKFRPS0VOLkRJVklERSkgfHwgdGhpcy5tYXRjaChUT0tFTi5NT0RVTE8pKSB7XG4gICAgICBjb25zdCBvcCA9IE9QX0ZPUl9UT0tFTlt0aGlzLnR5cGVdXG4gICAgICB0aGlzLiNhZHZhbmNlVG9rZW4oKVxuICAgICAgZXhwciA9IHRoaXMuI2luZml4Tm9kZShvcCwgZXhwciwgdGhpcy5wYXJzZVVuYXJ5KCkpXG4gICAgfVxuICAgIHJldHVybiBleHByXG4gIH1cblxuICAvLyBVbmFyeSA6Oj0gKCchJyB8ICctJykqIFBvc3RmaXhcbiAgcGFyc2VVbmFyeSgpIHtcbiAgICBpZiAodGhpcy50eXBlID09PSBUT0tFTi5OT1QpIHtcbiAgICAgIHJldHVybiB0aGlzLiN1bmFyeU5vZGUodGhpcy4jYWR2YW5jZVRva2VuKCksIE9QUy51bmFyeU5vdCwgdGhpcy5wYXJzZVVuYXJ5KCkpXG4gICAgfVxuICAgIGlmICh0aGlzLnR5cGUgPT09IFRPS0VOLk1JTlVTKSB7XG4gICAgICByZXR1cm4gdGhpcy4jdW5hcnlOb2RlKHRoaXMuI2FkdmFuY2VUb2tlbigpLCBPUFMudW5hcnlNaW51cywgdGhpcy5wYXJzZVVuYXJ5KCkpXG4gICAgfVxuICAgIHJldHVybiB0aGlzLnBhcnNlUG9zdGZpeCgpXG4gIH1cblxuICAvLyBQb3N0Zml4IDo6PSBQcmltYXJ5ICgoJy4nIElERU5USUZJRVIgKCcoJyBBcmd1bWVudExpc3QgJyknKT8gfCAnWycgRXhwcmVzc2lvbiAnXScpKSpcbiAgcGFyc2VQb3N0Zml4KCkge1xuICAgIGxldCBleHByID0gdGhpcy5wYXJzZVByaW1hcnkoKVxuICAgIGNvbnN0IGRlcHRoID0gdGhpcy5tYXhEZXB0aFJlbWFpbmluZ1xuICAgIHdoaWxlICh0cnVlKSB7XG4gICAgICBpZiAodGhpcy5tYXRjaChUT0tFTi5ET1QpKSB7XG4gICAgICAgIGNvbnN0IGRvdCA9IHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICAgIGlmICghdGhpcy5tYXhEZXB0aFJlbWFpbmluZy0tKSB0aGlzLiNsaW1pdEV4Y2VlZGVkKCdtYXhEZXB0aCcsIGRvdClcblxuICAgICAgICBjb25zdCBvcCA9XG4gICAgICAgICAgdGhpcy5tYXRjaChUT0tFTi5RVUVTVElPTikgJiYgdGhpcy5yZWdpc3RyeS5lbmFibGVPcHRpb25hbFR5cGVzICYmIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICAgICAgICA/IE9QUy5vcHRpb25hbEZpZWxkQWNjZXNzXG4gICAgICAgICAgICA6IE9QUy5maWVsZEFjY2Vzc1xuXG4gICAgICAgIGNvbnN0IHByb3BlcnR5VmFsdWUgPSB0aGlzLnZhbHVlXG4gICAgICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5wb3NcbiAgICAgICAgY29uc3QgZW5kID0gdGhpcy5sZXhlci5wb3NcbiAgICAgICAgdGhpcy5jb25zdW1lKFRPS0VOLklERU5USUZJRVIpXG4gICAgICAgIGlmIChvcCA9PT0gT1BTLmZpZWxkQWNjZXNzICYmIHRoaXMubWF0Y2goVE9LRU4uTFBBUkVOKSAmJiB0aGlzLiNhZHZhbmNlVG9rZW4oKSkge1xuICAgICAgICAgIGNvbnN0IGFyZ3MgPSB0aGlzLnBhcnNlQXJndW1lbnRMaXN0KClcbiAgICAgICAgICBjb25zdCBjbG9zZUVuZCA9IHRoaXMubGV4ZXIucG9zXG4gICAgICAgICAgdGhpcy5jb25zdW1lKFRPS0VOLlJQQVJFTilcbiAgICAgICAgICBleHByID0gdGhpcy4jZXhwYW5kTWFjcm8oZXhwci5zdGFydCwgY2xvc2VFbmQsIE9QUy5yY2FsbCwgW3Byb3BlcnR5VmFsdWUsIGV4cHIsIGFyZ3NdKVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGV4cHIgPSB0aGlzLiNhY2Nlc3NOb2RlKG9wLCBleHByLCBwcm9wZXJ0eVZhbHVlLCBlbmQsIHN0YXJ0KVxuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlXG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1hdGNoKFRPS0VOLkxCUkFDS0VUKSkge1xuICAgICAgICBjb25zdCBicmFja2V0ID0gdGhpcy4jYWR2YW5jZVRva2VuKClcbiAgICAgICAgaWYgKCF0aGlzLm1heERlcHRoUmVtYWluaW5nLS0pIHRoaXMuI2xpbWl0RXhjZWVkZWQoJ21heERlcHRoJywgYnJhY2tldClcblxuICAgICAgICBjb25zdCBvcCA9XG4gICAgICAgICAgdGhpcy5tYXRjaChUT0tFTi5RVUVTVElPTikgJiYgdGhpcy5yZWdpc3RyeS5lbmFibGVPcHRpb25hbFR5cGVzICYmIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICAgICAgICA/IE9QUy5vcHRpb25hbEJyYWNrZXRBY2Nlc3NcbiAgICAgICAgICAgIDogT1BTLmJyYWNrZXRBY2Nlc3NcblxuICAgICAgICBjb25zdCBpbmRleCA9IHRoaXMucGFyc2VFeHByZXNzaW9uKClcbiAgICAgICAgY29uc3QgY2xvc2VFbmQgPSB0aGlzLmxleGVyLnBvc1xuICAgICAgICB0aGlzLmNvbnN1bWUoVE9LRU4uUkJSQUNLRVQpXG4gICAgICAgIGV4cHIgPSB0aGlzLiNhY2Nlc3NOb2RlKG9wLCBleHByLCBpbmRleCwgY2xvc2VFbmQpXG4gICAgICAgIGNvbnRpbnVlXG4gICAgICB9XG4gICAgICBicmVha1xuICAgIH1cbiAgICB0aGlzLm1heERlcHRoUmVtYWluaW5nID0gZGVwdGhcbiAgICByZXR1cm4gZXhwclxuICB9XG5cbiAgLy8gUHJpbWFyeSA6Oj0gTlVNQkVSIHwgU1RSSU5HIHwgQk9PTEVBTiB8IE5VTEwgfCBJREVOVElGSUVSIHwgJygnIEV4cHJlc3Npb24gJyknIHwgQXJyYXkgfCBPYmplY3RcbiAgcGFyc2VQcmltYXJ5KCkge1xuICAgIHN3aXRjaCAodGhpcy50eXBlKSB7XG4gICAgICBjYXNlIFRPS0VOLk5VTUJFUjpcbiAgICAgIGNhc2UgVE9LRU4uU1RSSU5HOlxuICAgICAgY2FzZSBUT0tFTi5CWVRFUzpcbiAgICAgIGNhc2UgVE9LRU4uQk9PTEVBTjpcbiAgICAgIGNhc2UgVE9LRU4uTlVMTDpcbiAgICAgICAgcmV0dXJuIHRoaXMuI2NvbnN1bWVMaXRlcmFsKClcbiAgICAgIGNhc2UgVE9LRU4uSURFTlRJRklFUjpcbiAgICAgICAgcmV0dXJuIHRoaXMuI3BhcnNlSWRlbnRpZmllclByaW1hcnkoKVxuICAgICAgY2FzZSBUT0tFTi5MUEFSRU46XG4gICAgICAgIHJldHVybiB0aGlzLiNwYXJzZVBhcmVudGhlc2l6ZWRFeHByZXNzaW9uKClcbiAgICAgIGNhc2UgVE9LRU4uTEJSQUNLRVQ6XG4gICAgICAgIHJldHVybiB0aGlzLnBhcnNlTGlzdCgpXG4gICAgICBjYXNlIFRPS0VOLkxCUkFDRTpcbiAgICAgICAgcmV0dXJuIHRoaXMucGFyc2VNYXAoKVxuICAgIH1cblxuICAgIHRocm93IHBhcnNlRXJyb3IoJ3VuZXhwZWN0ZWRfdG9rZW4nLCBgVW5leHBlY3RlZCB0b2tlbjogJHtUT0tFTl9CWV9OVU1CRVJbdGhpcy50eXBlXX1gLCB7XG4gICAgICBwb3M6IHRoaXMucG9zLFxuICAgICAgc3RhcnQ6IHRoaXMucG9zLFxuICAgICAgZW5kOiB0aGlzLmxleGVyLnBvcyxcbiAgICAgIGlucHV0OiB0aGlzLmlucHV0XG4gICAgfSlcbiAgfVxuXG4gICNjb25zdW1lTGl0ZXJhbCgpIHtcbiAgICByZXR1cm4gdGhpcy4jYWR2YW5jZVRva2VuKHRoaXMuI25vZGUodGhpcy5wb3MsIHRoaXMubGV4ZXIucG9zLCBPUFMudmFsdWUsIHRoaXMudmFsdWUpKVxuICB9XG5cbiAgI3BhcnNlSWRlbnRpZmllclByaW1hcnkoKSB7XG4gICAgY29uc3QgdmFsdWUgPSB0aGlzLnZhbHVlXG4gICAgY29uc3QgZW5kID0gdGhpcy5sZXhlci5wb3NcbiAgICBjb25zdCBzdGFydCA9IHRoaXMuY29uc3VtZShUT0tFTi5JREVOVElGSUVSKVxuICAgIGlmIChSRVNFUlZFRC5oYXModmFsdWUpKSB7XG4gICAgICB0aHJvdyBwYXJzZUVycm9yKCdyZXNlcnZlZF9pZGVudGlmaWVyJywgYFJlc2VydmVkIGlkZW50aWZpZXI6ICR7dmFsdWV9YCwge1xuICAgICAgICBwb3M6IHN0YXJ0LFxuICAgICAgICBzdGFydCxcbiAgICAgICAgZW5kLFxuICAgICAgICBpbnB1dDogdGhpcy5pbnB1dFxuICAgICAgfSlcbiAgICB9XG5cbiAgICBpZiAoIXRoaXMubWF0Y2goVE9LRU4uTFBBUkVOKSkgcmV0dXJuIHRoaXMuI25vZGUoc3RhcnQsIGVuZCwgT1BTLmlkLCB2YWx1ZSlcbiAgICB0aGlzLiNhZHZhbmNlVG9rZW4oKVxuICAgIGNvbnN0IGFyZ3MgPSB0aGlzLnBhcnNlQXJndW1lbnRMaXN0KClcbiAgICBjb25zdCBjbG9zZUVuZCA9IHRoaXMubGV4ZXIucG9zXG4gICAgdGhpcy5jb25zdW1lKFRPS0VOLlJQQVJFTilcbiAgICByZXR1cm4gdGhpcy4jZXhwYW5kTWFjcm8oc3RhcnQsIGNsb3NlRW5kLCBPUFMuY2FsbCwgW3ZhbHVlLCBhcmdzXSlcbiAgfVxuXG4gICNwYXJzZVBhcmVudGhlc2l6ZWRFeHByZXNzaW9uKCkge1xuICAgIHRoaXMuY29uc3VtZShUT0tFTi5MUEFSRU4pXG4gICAgY29uc3QgZXhwciA9IHRoaXMucGFyc2VFeHByZXNzaW9uKClcbiAgICB0aGlzLmNvbnN1bWUoVE9LRU4uUlBBUkVOKVxuICAgIHJldHVybiBleHByXG4gIH1cblxuICBwYXJzZUxpc3QoKSB7XG4gICAgY29uc3Qgc3RhcnQgPSB0aGlzLmNvbnN1bWUoVE9LRU4uTEJSQUNLRVQpXG4gICAgY29uc3QgZWxlbWVudHMgPSBbXVxuICAgIGxldCByZW1haW5pbmdFbGVtZW50cyA9IHRoaXMubGltaXRzLm1heExpc3RFbGVtZW50c1xuXG4gICAgaWYgKCF0aGlzLm1hdGNoKFRPS0VOLlJCUkFDS0VUKSkge1xuICAgICAgZWxlbWVudHMucHVzaCh0aGlzLnBhcnNlRXhwcmVzc2lvbigpKVxuICAgICAgaWYgKCFyZW1haW5pbmdFbGVtZW50cy0tKSB0aGlzLiNsaW1pdEV4Y2VlZGVkKCdtYXhMaXN0RWxlbWVudHMnLCBlbGVtZW50cy5hdCgtMSkucG9zKVxuICAgICAgd2hpbGUgKHRoaXMubWF0Y2goVE9LRU4uQ09NTUEpKSB7XG4gICAgICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICAgIGlmICh0aGlzLm1hdGNoKFRPS0VOLlJCUkFDS0VUKSkgYnJlYWtcbiAgICAgICAgZWxlbWVudHMucHVzaCh0aGlzLnBhcnNlRXhwcmVzc2lvbigpKVxuICAgICAgICBpZiAoIXJlbWFpbmluZ0VsZW1lbnRzLS0pIHRoaXMuI2xpbWl0RXhjZWVkZWQoJ21heExpc3RFbGVtZW50cycsIGVsZW1lbnRzLmF0KC0xKS5wb3MpXG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY2xvc2VFbmQgPSB0aGlzLmxleGVyLnBvc1xuICAgIHRoaXMuY29uc3VtZShUT0tFTi5SQlJBQ0tFVClcbiAgICByZXR1cm4gdGhpcy4jbm9kZShzdGFydCwgY2xvc2VFbmQsIE9QUy5saXN0LCBlbGVtZW50cylcbiAgfVxuXG4gIHBhcnNlTWFwKCkge1xuICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5jb25zdW1lKFRPS0VOLkxCUkFDRSlcbiAgICBjb25zdCBwcm9wcyA9IFtdXG4gICAgbGV0IHJlbWFpbmluZ0VudHJpZXMgPSB0aGlzLmxpbWl0cy5tYXhNYXBFbnRyaWVzXG5cbiAgICBpZiAoIXRoaXMubWF0Y2goVE9LRU4uUkJSQUNFKSkge1xuICAgICAgcHJvcHMucHVzaCh0aGlzLnBhcnNlUHJvcGVydHkoKSlcbiAgICAgIGlmICghcmVtYWluaW5nRW50cmllcy0tKSB0aGlzLiNsaW1pdEV4Y2VlZGVkKCdtYXhNYXBFbnRyaWVzJywgcHJvcHMuYXQoLTEpWzBdLnBvcylcbiAgICAgIHdoaWxlICh0aGlzLm1hdGNoKFRPS0VOLkNPTU1BKSkge1xuICAgICAgICB0aGlzLiNhZHZhbmNlVG9rZW4oKVxuICAgICAgICBpZiAodGhpcy5tYXRjaChUT0tFTi5SQlJBQ0UpKSBicmVha1xuICAgICAgICBwcm9wcy5wdXNoKHRoaXMucGFyc2VQcm9wZXJ0eSgpKVxuICAgICAgICBpZiAoIXJlbWFpbmluZ0VudHJpZXMtLSkgdGhpcy4jbGltaXRFeGNlZWRlZCgnbWF4TWFwRW50cmllcycsIHByb3BzLmF0KC0xKVswXS5wb3MpXG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY2xvc2VFbmQgPSB0aGlzLmxleGVyLnBvc1xuICAgIHRoaXMuY29uc3VtZShUT0tFTi5SQlJBQ0UpXG4gICAgcmV0dXJuIHRoaXMuI25vZGUoc3RhcnQsIGNsb3NlRW5kLCBPUFMubWFwLCBwcm9wcylcbiAgfVxuXG4gIHBhcnNlUHJvcGVydHkoKSB7XG4gICAgcmV0dXJuIFt0aGlzLnBhcnNlRXhwcmVzc2lvbigpLCAodGhpcy5jb25zdW1lKFRPS0VOLkNPTE9OKSwgdGhpcy5wYXJzZUV4cHJlc3Npb24oKSldXG4gIH1cblxuICBwYXJzZUFyZ3VtZW50TGlzdCgpIHtcbiAgICBjb25zdCBhcmdzID0gW11cbiAgICBsZXQgcmVtYWluaW5nQXJncyA9IHRoaXMubGltaXRzLm1heENhbGxBcmd1bWVudHNcblxuICAgIGlmICghdGhpcy5tYXRjaChUT0tFTi5SUEFSRU4pKSB7XG4gICAgICBhcmdzLnB1c2godGhpcy5wYXJzZUV4cHJlc3Npb24oKSlcbiAgICAgIGlmICghcmVtYWluaW5nQXJncy0tKSB0aGlzLiNsaW1pdEV4Y2VlZGVkKCdtYXhDYWxsQXJndW1lbnRzJywgYXJncy5hdCgtMSkucG9zKVxuICAgICAgd2hpbGUgKHRoaXMubWF0Y2goVE9LRU4uQ09NTUEpKSB7XG4gICAgICAgIHRoaXMuI2FkdmFuY2VUb2tlbigpXG4gICAgICAgIGlmICh0aGlzLm1hdGNoKFRPS0VOLlJQQVJFTikpIGJyZWFrXG4gICAgICAgIGFyZ3MucHVzaCh0aGlzLnBhcnNlRXhwcmVzc2lvbigpKVxuICAgICAgICBpZiAoIXJlbWFpbmluZ0FyZ3MtLSkgdGhpcy4jbGltaXRFeGNlZWRlZCgnbWF4Q2FsbEFyZ3VtZW50cycsIGFyZ3MuYXQoLTEpLnBvcylcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGFyZ3NcbiAgfVxufVxuIiwgImltcG9ydCB7b2JqRnJlZXplLCBvYmpLZXlzfSBmcm9tICcuL2dsb2JhbHMuanMnXG5cbmNvbnN0IERFRkFVTFRfTElNSVRTID0gb2JqRnJlZXplKHtcbiAgbWF4QXN0Tm9kZXM6IDEwMDAwMCxcbiAgbWF4RGVwdGg6IDI1MCxcbiAgbWF4TGlzdEVsZW1lbnRzOiAxMDAwLFxuICBtYXhNYXBFbnRyaWVzOiAxMDAwLFxuICBtYXhDYWxsQXJndW1lbnRzOiAzMlxufSlcblxuY29uc3QgTElNSVRfS0VZUyA9IG5ldyBTZXQob2JqS2V5cyhERUZBVUxUX0xJTUlUUykpXG5mdW5jdGlvbiBjcmVhdGVMaW1pdHMob3ZlcnJpZGVzLCBiYXNlID0gREVGQVVMVF9MSU1JVFMpIHtcbiAgY29uc3Qga2V5cyA9IG92ZXJyaWRlcyA/IG9iaktleXMob3ZlcnJpZGVzKSA6IHVuZGVmaW5lZFxuICBpZiAoIWtleXM/Lmxlbmd0aCkgcmV0dXJuIGJhc2VcblxuICBjb25zdCBtZXJnZWQgPSB7Li4uYmFzZX1cbiAgZm9yIChjb25zdCBrZXkgb2Yga2V5cykge1xuICAgIGlmICghTElNSVRfS0VZUy5oYXMoa2V5KSkgdGhyb3cgbmV3IFR5cGVFcnJvcihgVW5rbm93biBsaW1pdHMgb3B0aW9uOiAke2tleX1gKVxuICAgIGNvbnN0IHZhbHVlID0gb3ZlcnJpZGVzW2tleV1cbiAgICBpZiAodHlwZW9mIHZhbHVlICE9PSAnbnVtYmVyJykgY29udGludWVcbiAgICBtZXJnZWRba2V5XSA9IHZhbHVlXG4gIH1cbiAgcmV0dXJuIG9iakZyZWV6ZShtZXJnZWQpXG59XG5cbmNvbnN0IERFRkFVTFRfT1BUSU9OUyA9IG9iakZyZWV6ZSh7XG4gIHVubGlzdGVkVmFyaWFibGVzQXJlRHluOiBmYWxzZSxcbiAgaG9tb2dlbmVvdXNBZ2dyZWdhdGVMaXRlcmFsczogdHJ1ZSxcbiAgZW5hYmxlT3B0aW9uYWxUeXBlczogZmFsc2UsXG4gIGxpbWl0czogREVGQVVMVF9MSU1JVFNcbn0pXG5cbmZ1bmN0aW9uIGJvb2woYSwgYiwga2V5KSB7XG4gIGNvbnN0IHZhbHVlID0gYT8uW2tleV0gPz8gYj8uW2tleV1cbiAgaWYgKHR5cGVvZiB2YWx1ZSAhPT0gJ2Jvb2xlYW4nKSB0aHJvdyBuZXcgVHlwZUVycm9yKGBJbnZhbGlkIG9wdGlvbjogJHtrZXl9YClcbiAgcmV0dXJuIHZhbHVlXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVPcHRpb25zKG9wdHMsIGJhc2UgPSBERUZBVUxUX09QVElPTlMpIHtcbiAgaWYgKCFvcHRzKSByZXR1cm4gYmFzZVxuICByZXR1cm4gb2JqRnJlZXplKHtcbiAgICB1bmxpc3RlZFZhcmlhYmxlc0FyZUR5bjogYm9vbChvcHRzLCBiYXNlLCAndW5saXN0ZWRWYXJpYWJsZXNBcmVEeW4nKSxcbiAgICBob21vZ2VuZW91c0FnZ3JlZ2F0ZUxpdGVyYWxzOiBib29sKG9wdHMsIGJhc2UsICdob21vZ2VuZW91c0FnZ3JlZ2F0ZUxpdGVyYWxzJyksXG4gICAgZW5hYmxlT3B0aW9uYWxUeXBlczogYm9vbChvcHRzLCBiYXNlLCAnZW5hYmxlT3B0aW9uYWxUeXBlcycpLFxuICAgIGxpbWl0czogY3JlYXRlTGltaXRzKG9wdHMubGltaXRzLCBiYXNlLmxpbWl0cylcbiAgfSlcbn1cbiIsICJpbXBvcnQge2NyZWF0ZVJlZ2lzdHJ5LCBSb290Q29udGV4dH0gZnJvbSAnLi9yZWdpc3RyeS5qcydcbmltcG9ydCB7ZXZhbHVhdGlvbkVycm9yfSBmcm9tICcuL2Vycm9ycy5qcydcbmltcG9ydCB7cmVnaXN0ZXJGdW5jdGlvbnMsIER1cmF0aW9uLCBVbnNpZ25lZEludH0gZnJvbSAnLi9mdW5jdGlvbnMuanMnXG5pbXBvcnQge3JlZ2lzdGVyTWFjcm9zfSBmcm9tICcuL21hY3Jvcy5qcydcbmltcG9ydCB7cmVnaXN0ZXJPdmVybG9hZHN9IGZyb20gJy4vb3ZlcmxvYWRzLmpzJ1xuaW1wb3J0IHtUeXBlQ2hlY2tlcn0gZnJvbSAnLi90eXBlLWNoZWNrZXIuanMnXG5pbXBvcnQge1BhcnNlcn0gZnJvbSAnLi9wYXJzZXIuanMnXG5pbXBvcnQge2NyZWF0ZU9wdGlvbnN9IGZyb20gJy4vb3B0aW9ucy5qcydcbmltcG9ydCB7QmFzZX0gZnJvbSAnLi9vcGVyYXRvcnMuanMnXG5cbmNvbnN0IGdsb2JhbFJlZ2lzdHJ5ID0gY3JlYXRlUmVnaXN0cnkoe2VuYWJsZU9wdGlvbmFsVHlwZXM6IGZhbHNlfSlcbnJlZ2lzdGVyRnVuY3Rpb25zKGdsb2JhbFJlZ2lzdHJ5KVxucmVnaXN0ZXJPdmVybG9hZHMoZ2xvYmFsUmVnaXN0cnkpXG5yZWdpc3Rlck1hY3JvcyhnbG9iYWxSZWdpc3RyeSlcblxuY2xhc3MgRW52aXJvbm1lbnQge1xuICAjcmVnaXN0cnlcbiAgI2V2YWx1YXRvclxuICAjdHlwZUNoZWNrZXJcbiAgI2V2YWxUeXBlQ2hlY2tlclxuICAjcGFyc2VyXG5cbiAgY29uc3RydWN0b3Iob3B0cywgaW5oZXJpdGVkKSB7XG4gICAgdGhpcy5vcHRzID0gY3JlYXRlT3B0aW9ucyhvcHRzLCBpbmhlcml0ZWQ/Lm9wdHMpXG4gICAgdGhpcy4jcmVnaXN0cnkgPSAoXG4gICAgICBpbmhlcml0ZWQgaW5zdGFuY2VvZiBFbnZpcm9ubWVudCA/IGluaGVyaXRlZC4jcmVnaXN0cnkgOiBnbG9iYWxSZWdpc3RyeVxuICAgICkuY2xvbmUodGhpcy5vcHRzKVxuXG4gICAgY29uc3QgY2hpbGRPcHRzID0ge3JlZ2lzdHJ5OiB0aGlzLiNyZWdpc3RyeSwgb3B0czogdGhpcy5vcHRzfVxuICAgIHRoaXMuI3R5cGVDaGVja2VyID0gbmV3IFR5cGVDaGVja2VyKGNoaWxkT3B0cylcbiAgICB0aGlzLiNldmFsVHlwZUNoZWNrZXIgPSBuZXcgVHlwZUNoZWNrZXIoY2hpbGRPcHRzLCB0cnVlKVxuICAgIHRoaXMuI2V2YWx1YXRvciA9IG5ldyBFdmFsdWF0b3IoY2hpbGRPcHRzKVxuICAgIHRoaXMuI3BhcnNlciA9IG5ldyBQYXJzZXIodGhpcy5vcHRzLmxpbWl0cywgdGhpcy4jcmVnaXN0cnkpXG4gICAgT2JqZWN0LmZyZWV6ZSh0aGlzKVxuICB9XG5cbiAgY2xvbmUob3B0cykge1xuICAgIHJldHVybiBuZXcgRW52aXJvbm1lbnQob3B0cywgdGhpcylcbiAgfVxuXG4gIHJlZ2lzdGVyRnVuY3Rpb24oc2lnbmF0dXJlLCBoYW5kbGVyLCBvcHRzKSB7XG4gICAgdGhpcy4jcmVnaXN0cnkucmVnaXN0ZXJGdW5jdGlvbk92ZXJsb2FkKHNpZ25hdHVyZSwgaGFuZGxlciwgb3B0cylcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgcmVnaXN0ZXJPcGVyYXRvcihzdHJpbmcsIGhhbmRsZXIsIG9wdHMpIHtcbiAgICB0aGlzLiNyZWdpc3RyeS5yZWdpc3Rlck9wZXJhdG9yT3ZlcmxvYWQoc3RyaW5nLCBoYW5kbGVyLCBvcHRzKVxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICByZWdpc3RlclR5cGUodHlwZW5hbWUsIGNvbnN0cnVjdG9yKSB7XG4gICAgdGhpcy4jcmVnaXN0cnkucmVnaXN0ZXJUeXBlKHR5cGVuYW1lLCBjb25zdHJ1Y3RvcilcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgcmVnaXN0ZXJWYXJpYWJsZShuYW1lLCB0eXBlLCBvcHRzKSB7XG4gICAgdGhpcy4jcmVnaXN0cnkucmVnaXN0ZXJWYXJpYWJsZShuYW1lLCB0eXBlLCBvcHRzKVxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICByZWdpc3RlckNvbnN0YW50KG5hbWUsIHR5cGUsIHZhbHVlKSB7XG4gICAgdGhpcy4jcmVnaXN0cnkucmVnaXN0ZXJDb25zdGFudChuYW1lLCB0eXBlLCB2YWx1ZSlcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgaGFzVmFyaWFibGUobmFtZSkge1xuICAgIHJldHVybiB0aGlzLiNyZWdpc3RyeS52YXJpYWJsZXMuaGFzKG5hbWUpXG4gIH1cblxuICBnZXREZWZpbml0aW9ucygpIHtcbiAgICByZXR1cm4gdGhpcy4jcmVnaXN0cnkuZ2V0RGVmaW5pdGlvbnMoKVxuICB9XG5cbiAgY2hlY2soZXhwcmVzc2lvbikge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gdGhpcy4jY2hlY2tBU1QodGhpcy4jcGFyc2VyLnBhcnNlKGV4cHJlc3Npb24pKVxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICByZXR1cm4ge3ZhbGlkOiBmYWxzZSwgZXJyb3J9XG4gICAgfVxuICB9XG5cbiAgI2NoZWNrQVNUKGFzdCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB0eXBlRGVjbCA9IHRoaXMuI3R5cGVDaGVja2VyLmNoZWNrKGFzdCwgbmV3IFJvb3RDb250ZXh0KHRoaXMuI3JlZ2lzdHJ5KSlcbiAgICAgIHJldHVybiB7dmFsaWQ6IHRydWUsIHR5cGU6IHRoaXMuI2Zvcm1hdFR5cGVGb3JDaGVjayh0eXBlRGVjbCl9XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIHJldHVybiB7dmFsaWQ6IGZhbHNlLCBlcnJvcn1cbiAgICB9XG4gIH1cblxuICAjZm9ybWF0VHlwZUZvckNoZWNrKHR5cGVEZWNsKSB7XG4gICAgaWYgKHR5cGVEZWNsLm5hbWUgPT09IGBsaXN0PGR5bj5gKSByZXR1cm4gJ2xpc3QnXG4gICAgaWYgKHR5cGVEZWNsLm5hbWUgPT09IGBtYXA8ZHluLCBkeW4+YCkgcmV0dXJuICdtYXAnXG4gICAgcmV0dXJuIHR5cGVEZWNsLm5hbWVcbiAgfVxuXG4gIHBhcnNlKGV4cHJlc3Npb24pIHtcbiAgICBjb25zdCBhc3QgPSB0aGlzLiNwYXJzZXIucGFyc2UoZXhwcmVzc2lvbilcbiAgICBjb25zdCBldmFsdWF0ZVBhcnNlZCA9IHRoaXMuI2V2YWx1YXRlQVNULmJpbmQodGhpcywgYXN0KVxuICAgIGV2YWx1YXRlUGFyc2VkLmNoZWNrID0gdGhpcy4jY2hlY2tBU1QuYmluZCh0aGlzLCBhc3QpXG4gICAgZXZhbHVhdGVQYXJzZWQuYXN0ID0gYXN0XG4gICAgcmV0dXJuIGV2YWx1YXRlUGFyc2VkXG4gIH1cblxuICBldmFsdWF0ZShleHByZXNzaW9uLCBjb250ZXh0KSB7XG4gICAgcmV0dXJuIHRoaXMuI2V2YWx1YXRlQVNUKHRoaXMuI3BhcnNlci5wYXJzZShleHByZXNzaW9uKSwgY29udGV4dClcbiAgfVxuXG4gICNldmFsdWF0ZUFTVChhc3QsIGN0eCkge1xuICAgIGlmIChhc3QuY2hlY2tlZFR5cGUpIHtcbiAgICAgIHJldHVybiBhc3QuZXZhbHVhdGUodGhpcy4jZXZhbHVhdG9yLCBhc3QsIG5ldyBSb290Q29udGV4dCh0aGlzLiNyZWdpc3RyeSwgY3R4KSlcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy4jZXZhbFR5cGVDaGVja2VyLmNoZWNrKGFzdCwgKGN0eCA9IG5ldyBSb290Q29udGV4dCh0aGlzLiNyZWdpc3RyeSwgY3R4KSkpXG4gICAgICByZXR1cm4gYXN0LmV2YWx1YXRlKHRoaXMuI2V2YWx1YXRvciwgYXN0LCBjdHgpXG4gICAgfVxuICB9XG59XG5cbmNsYXNzIEV2YWx1YXRvciBleHRlbmRzIEJhc2Uge1xuICBjb25zdHJ1Y3RvcihvcHRzKSB7XG4gICAgc3VwZXIob3B0cylcbiAgICB0aGlzLmNyZWF0ZUVycm9yID0gZXZhbHVhdGlvbkVycm9yXG4gIH1cblxuICAjZmlyc3RNYXBFbGVtZW50KGNvbGwpIHtcbiAgICBpZiAoY29sbCBpbnN0YW5jZW9mIE1hcCkgcmV0dXJuIGNvbGwuZW50cmllcygpLm5leHQoKS52YWx1ZVxuICAgIGZvciAoY29uc3Qga2V5IGluIGNvbGwpIHJldHVybiBba2V5LCBjb2xsW2tleV1dXG4gIH1cblxuICBkZWJ1Z1J1bnRpbWVUeXBlKHZhbHVlLCBjaGVja2VkVHlwZSkge1xuICAgIHJldHVybiBjaGVja2VkVHlwZT8uaGFzRHluVHlwZSA9PT0gZmFsc2UgPyBjaGVja2VkVHlwZSA6IHRoaXMuZGVidWdUeXBlRGVlcCh2YWx1ZSlcbiAgfVxuXG4gIGRlYnVnVHlwZURlZXAodmFsdWUpIHtcbiAgICBjb25zdCBydW50aW1lVHlwZSA9IHRoaXMuZGVidWdUeXBlKHZhbHVlKVxuICAgIHN3aXRjaCAocnVudGltZVR5cGUua2luZCkge1xuICAgICAgY2FzZSAnbGlzdCc6IHtcbiAgICAgICAgY29uc3QgZmlyc3QgPSB2YWx1ZSBpbnN0YW5jZW9mIEFycmF5ID8gdmFsdWVbMF0gOiB2YWx1ZS52YWx1ZXMoKS5uZXh0KCkudmFsdWVcbiAgICAgICAgaWYgKGZpcnN0ID09PSB1bmRlZmluZWQpIHJldHVybiBydW50aW1lVHlwZVxuICAgICAgICByZXR1cm4gdGhpcy5yZWdpc3RyeS5nZXRMaXN0VHlwZSh0aGlzLmRlYnVnVHlwZURlZXAoZmlyc3QpKVxuICAgICAgfVxuICAgICAgY2FzZSAnbWFwJzoge1xuICAgICAgICBjb25zdCBmaXJzdCA9IHRoaXMuI2ZpcnN0TWFwRWxlbWVudCh2YWx1ZSlcbiAgICAgICAgaWYgKCFmaXJzdCkgcmV0dXJuIHJ1bnRpbWVUeXBlXG4gICAgICAgIHJldHVybiB0aGlzLnJlZ2lzdHJ5LmdldE1hcFR5cGUoXG4gICAgICAgICAgcnVudGltZVR5cGUua2V5VHlwZS5oYXNEeW5UeXBlID8gdGhpcy5kZWJ1Z1R5cGVEZWVwKGZpcnN0WzBdKSA6IHJ1bnRpbWVUeXBlLmtleVR5cGUsXG4gICAgICAgICAgcnVudGltZVR5cGUudmFsdWVUeXBlLmhhc0R5blR5cGUgPyB0aGlzLmRlYnVnVHlwZURlZXAoZmlyc3RbMV0pIDogcnVudGltZVR5cGUudmFsdWVUeXBlXG4gICAgICAgIClcbiAgICAgIH1cbiAgICAgIGRlZmF1bHQ6XG4gICAgICAgIHJldHVybiBydW50aW1lVHlwZVxuICAgIH1cbiAgfVxuXG4gIHRyeUV2YWwoYXN0LCBjdHgpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzID0gdGhpcy5ydW4oYXN0LCBjdHgpXG4gICAgICBpZiAocmVzIGluc3RhbmNlb2YgUHJvbWlzZSkgcmV0dXJuIHJlcy5jYXRjaCgoZXJyKSA9PiBlcnIpXG4gICAgICByZXR1cm4gcmVzXG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICByZXR1cm4gZXJyXG4gICAgfVxuICB9XG5cbiAgcnVuKGFzdCwgY3R4KSB7XG4gICAgcmV0dXJuIGFzdC5ldmFsdWF0ZSh0aGlzLCBhc3QsIGN0eClcbiAgfVxufVxuXG5jb25zdCBnbG9iYWxFbnZpcm9ubWVudCA9IG5ldyBFbnZpcm9ubWVudCh7XG4gIHVubGlzdGVkVmFyaWFibGVzQXJlRHluOiB0cnVlXG59KVxuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2UoZXhwcmVzc2lvbikge1xuICByZXR1cm4gZ2xvYmFsRW52aXJvbm1lbnQucGFyc2UoZXhwcmVzc2lvbilcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlKGV4cHJlc3Npb24sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGdsb2JhbEVudmlyb25tZW50LmV2YWx1YXRlKGV4cHJlc3Npb24sIGNvbnRleHQpXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjaGVjayhleHByZXNzaW9uKSB7XG4gIHJldHVybiBnbG9iYWxFbnZpcm9ubWVudC5jaGVjayhleHByZXNzaW9uKVxufVxuXG5leHBvcnQge0R1cmF0aW9uLCBVbnNpZ25lZEludCwgRW52aXJvbm1lbnR9XG5cbmV4cG9ydCBkZWZhdWx0IHtcbiAgcGFyc2UsXG4gIGV2YWx1YXRlLFxuICBjaGVjayxcbiAgRW52aXJvbm1lbnQsXG4gIER1cmF0aW9uLFxuICBVbnNpZ25lZEludFxufVxuIiwgIi8vIFRoZSBkYXRhIGtleXM6IHdoYXQgYSB0cmlnZ2VyIGNhbiBkZWNsYXJlIGl0IHdhdGNoZXMgYW5kIHJlYWQsIGFuZCB3aGF0IHRoZSBlbmdpbmUgcmVwb3J0cyBhc1xuLy8gY2hhbmdlZC4gVGhlIG9uZSBvd25lciBvZiB0aGVpciBzcGVsbGluZyBhbmQgb2YgdGhlIHNpbmdsZSBydWxlIG1hdGNoaW5nIGNoYW5nZXMgdG8gd2F0Y2hlc1xuLy8gKHN0YXRld2Fsa2VyLXJvb3QjNjkzLCB0aGUgZGVzaWduIG9mICM2ODcpLlxuLy9cbi8vICAgdmFyOjxuYW1lPlsuPHBhdGg+XSAgIGEgdmFyaWFibGUgb2YgdGhlIGluc3RhbmNlIChgdmFyOm9yZGVyLnRvdGFsYCByZWFkcyBiZWxvdyBgdmFyOm9yZGVyYClcbi8vICAgZmlsZTovPHBhdGg+ICAgICAgICAgIGEgZmlsZSBvZiB0aGUgaW5zdGFuY2UncyBvd24gZGF0YVxuLy8gICBzaGFyZWQ6LzxwYXRoPiAgICAgICAgYSBmaWxlIG9mIHRoZSBydW4ncyBzaGFyZWQgZGF0YVxuLy8gICBmb3JtOjxpZD4gICAgICAgICAgICAgYSByZWNvcmQgb2YgdGhlIHZpc2l0J3Mgc3RhdGUgZGF0YSAoYSByZXF1ZXN0LCBhIHZpZXcgYW5kIGl0cyBhY3Rpb25zKVxuLy8gICBjaGlsZDo8aW5zdGFuY2U+ICAgICAgYSBjaGlsZCBpbnN0YW5jZSBvZiB0aGlzIGluc3RhbmNlOiBydW5uaW5nLCBvciBob3cgaXQgZW5kZWRcbi8vICAgY2hpbGRyZW46PHN0YXRlPiAgICAgIHRoZSBjaGlsZHJlbiBvZiB0aGUgaW5zdGFuY2UncyBsYXRlc3QgdmlzaXQgb2YgPHN0YXRlPiwgY291bnRlZCBieVxuLy8gICAgICAgICAgICAgICAgICAgICAgICAgc3RhdHVzIChjb3JlL2NoaWxkcmVuLXN1bW1hcnkudHM7IHN0YXRld2Fsa2VyLWZzbSMyODApXG4vLyAgIGpvYjo8a2V5PiAgICAgICAgICAgICBhIHJlY29yZGVkIGpvYiBvZiB0aGUgaW5zdGFuY2U6IHBlbmRpbmcsIG9yIGl0cyBvdXRjb21lXG4vLyAgIHN0YXRlOjxuYW1lPiAgICAgICAgICB0aGUgdmlzaXQncyBvd24gZGF0YSAoYHN0YXRlOmVudGVyZWRBdGAsIGBzdGF0ZTp2aXNpdGApOyBhbHdheXMgcmVhZGFibGVcbi8vICAgY2xvY2sgICAgICAgICAgICAgICAgIHRoZSB0aW1lOiBgbm93KClgIGFuZCBgcmVhY2hlZCh0KWBcbi8vXG4vLyBBIHdhdGNoIGlzIGEga2V5LCBhIGZvbGRlciBwYXR0ZXJuIGA8ZmlsZXxzaGFyZWQ+Oi88Zm9sZGVyPi8qYCAodGhlIGZvbGRlcidzIGxpc3RpbmcsIGNoYW5nZWQgYnlcbi8vIGFueSB3cml0ZSBiZWxvdyBpdCkgb3IgYSBraW5kIHBhdHRlcm4gYDx2YXJ8Zm9ybXxjaGlsZHxqb2I+OipgIChldmVyeSBrZXkgb2YgdGhlIGtpbmQsIHdpdGggdmFsdWVzKS5cbi8vXG4vLyBUaGUgZnVuY3Rpb25zIG9mIEtFWV9SVUxFUyBhcmUgc2VsZi1jb250YWluZWQgKG5vIGltcG9ydHMsIG5vIHJlZmVyZW5jZSB0byBhbnl0aGluZyBvZiB0aGlzXG4vLyBtb2R1bGUsIG5vdCBldmVuIGVhY2ggb3RoZXIpOiBhIFdvcmtlciBMb2FkZXIgaXNvbGF0ZSBnZXRzIHRoZWlyIHNvdXJjZSAoc2VlIHRyaWdnZXItYXBpLnRzKS5cblxuZXhwb3J0IHR5cGUgRGF0YUtpbmQgPVxuICB8IFwidmFyXCJcbiAgfCBcImZpbGVcIlxuICB8IFwic2hhcmVkXCJcbiAgfCBcImZvcm1cIlxuICB8IFwiY2hpbGRcIlxuICB8IFwiY2hpbGRyZW5cIlxuICB8IFwiam9iXCJcbiAgfCBcInN0YXRlXCJcbiAgfCBcImNsb2NrXCI7XG5cbi8qKiBBIGRhdGEga2V5IChgdmFyOm9yZGVyYCwgYGZpbGU6L2luYm94L2EudHh0YCwgYGNsb2NrYCkgb3IgYSB3YXRjaCBwYXR0ZXJuLiAqL1xuZXhwb3J0IHR5cGUgRGF0YUtleSA9IHN0cmluZztcblxuLyoqIFRoZSBraW5kIGFuZCB0aGUgcGF0aCBvZiBhIGtleTsgdGhyb3dzIHdoZW4gaXQgaXMgbm90IGEga2V5LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlS2V5KGtleTogRGF0YUtleSk6IHsga2luZDogRGF0YUtpbmQ7IHBhdGg6IHN0cmluZyB9IHtcbiAgaWYgKGtleSA9PT0gXCJjbG9ja1wiKSByZXR1cm4geyBraW5kOiBcImNsb2NrXCIsIHBhdGg6IFwiXCIgfTtcbiAgY29uc3QgaSA9IGtleS5pbmRleE9mKFwiOlwiKTtcbiAgY29uc3Qga2luZCA9IGtleS5zbGljZSgwLCBpKTtcbiAgY29uc3Qga2luZHMgPSBbXCJ2YXJcIiwgXCJmaWxlXCIsIFwic2hhcmVkXCIsIFwiZm9ybVwiLCBcImNoaWxkXCIsIFwiY2hpbGRyZW5cIiwgXCJqb2JcIiwgXCJzdGF0ZVwiXTtcbiAgaWYgKGkgPD0gMCB8fCBraW5kcy5pbmRleE9mKGtpbmQpIDwgMCB8fCBpID09PSBrZXkubGVuZ3RoIC0gMSkge1xuICAgIHRocm93IG5ldyBFcnJvcihgbm90IGEgZGF0YSBrZXk6ICR7a2V5fWApO1xuICB9XG4gIHJldHVybiB7IGtpbmQ6IGtpbmQgYXMgRGF0YUtpbmQsIHBhdGg6IGtleS5zbGljZShpICsgMSkgfTtcbn1cblxuLyoqIFRoZSBraW5kIG9mIGEga2V5LCBvciBvZiBhIGtpbmQncyBsaXN0aW5nIChgY2hpbGQ6YCk7IHRocm93cyB3aGVuIGl0IGlzIG5laXRoZXIuICovXG5leHBvcnQgZnVuY3Rpb24ga2luZE9mKGtleTogRGF0YUtleSk6IERhdGFLaW5kIHtcbiAgaWYgKGtleSA9PT0gXCJjbG9ja1wiKSByZXR1cm4gXCJjbG9ja1wiO1xuICByZXR1cm4gcGFyc2VLZXkoa2V5LmVuZHNXaXRoKFwiOlwiKSA/IGAke2tleX1fYCA6IGtleSkua2luZDtcbn1cblxuLyoqIFRoZSBrZXkgb2YgYHBhdGhgIGluIGBraW5kYDsgZmlsZSBhbmQgc2hhcmVkIHBhdGhzIGFyZSBhYnNvbHV0ZSAoYGZpbGU6L2RyYWZ0Lm1kYCkuICovXG5leHBvcnQgZnVuY3Rpb24gZGF0YUtleShraW5kOiBEYXRhS2luZCwgcGF0aCA9IFwiXCIpOiBEYXRhS2V5IHtcbiAgaWYgKGtpbmQgPT09IFwiY2xvY2tcIikgcmV0dXJuIFwiY2xvY2tcIjtcbiAgaWYgKGtpbmQgPT09IFwiZmlsZVwiIHx8IGtpbmQgPT09IFwic2hhcmVkXCIpIHJldHVybiBgJHtraW5kfTovJHtwYXRoLnJlcGxhY2UoL15cXC8rLywgXCJcIil9YDtcbiAgcmV0dXJuIGAke2tpbmR9OiR7cGF0aH1gO1xufVxuXG4vKiogVGhlIHBhdHRlcm4gYSBsaXN0aW5nIG9mIGBmb2xkZXJgIGRlcGVuZHMgb246IGBmaWxlOi9pbmJveGAgXHUyMTkyIGBmaWxlOi9pbmJveC8qYCwgYGNoaWxkOmAgXHUyMTkyIGBjaGlsZDoqYC4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmb2xkZXJQYXR0ZXJuKGZvbGRlcjogRGF0YUtleSk6IERhdGFLZXkge1xuICBpZiAoZm9sZGVyLmVuZHNXaXRoKFwiOlwiKSkgcmV0dXJuIGAke2ZvbGRlcn0qYDtcbiAgcmV0dXJuIGAke2ZvbGRlci5yZXBsYWNlKC9cXC8rJC8sIFwiXCIpfS8qYDtcbn1cblxuLyoqIFdoZXRoZXIgYGtleWAgaXMgYSBrZXkgKG5vdCBhIHBhdHRlcm4pIG9mIGEga25vd24ga2luZCwgd2VsbCBmb3JtZWQuICovXG5leHBvcnQgZnVuY3Rpb24gaXNEYXRhS2V5KGtleTogc3RyaW5nKTogYm9vbGVhbiB7XG4gIGlmIChrZXkgPT09IFwiY2xvY2tcIikgcmV0dXJuIHRydWU7XG4gIGxldCBwYXJzZWQ6IHsga2luZDogRGF0YUtpbmQ7IHBhdGg6IHN0cmluZyB9O1xuICB0cnkge1xuICAgIHBhcnNlZCA9IHBhcnNlS2V5KGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuICBpZiAocGFyc2VkLnBhdGguaW5kZXhPZihcIipcIikgPj0gMCkgcmV0dXJuIGZhbHNlO1xuICBpZiAocGFyc2VkLmtpbmQgPT09IFwiZmlsZVwiIHx8IHBhcnNlZC5raW5kID09PSBcInNoYXJlZFwiKSB7XG4gICAgLy8gQW4gYWJzb2x1dGUgcGF0aCBpbnNpZGUgaXRzIGZvbGRlcjogbm8gZW1wdHksIGAuYCBvciBgLi5gIHNlZ21lbnRzLCBubyBiYWNrc2xhc2hlcy5cbiAgICBpZiAoIXBhcnNlZC5wYXRoLnN0YXJ0c1dpdGgoXCIvXCIpIHx8IHBhcnNlZC5wYXRoLmluZGV4T2YoXCJcXFxcXCIpID49IDApIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBzZWdtZW50cyA9IHBhcnNlZC5wYXRoLnNsaWNlKDEpLnNwbGl0KFwiL1wiKTtcbiAgICByZXR1cm4gc2VnbWVudHMuZXZlcnkoKHMpID0+IHMgIT09IFwiXCIgJiYgcyAhPT0gXCIuXCIgJiYgcyAhPT0gXCIuLlwiKTtcbiAgfVxuICByZXR1cm4gdHJ1ZTtcbn1cblxuLyoqIFdoZXRoZXIgYHdhdGNoYCBpcyBhIGtleSwgYSBmb2xkZXIgcGF0dGVybiBvciBhIGtpbmQgcGF0dGVybi4gKi9cbmV4cG9ydCBmdW5jdGlvbiBpc1dhdGNoKHdhdGNoOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgaWYgKHdhdGNoLmVuZHNXaXRoKFwiOipcIikpIHtcbiAgICBjb25zdCBraW5kID0gd2F0Y2guc2xpY2UoMCwgLTIpO1xuICAgIHJldHVybiBraW5kID09PSBcInZhclwiIHx8IGtpbmQgPT09IFwiZm9ybVwiIHx8IGtpbmQgPT09IFwiY2hpbGRcIiB8fCBraW5kID09PSBcImpvYlwiO1xuICB9XG4gIGlmICh3YXRjaC5lbmRzV2l0aChcIi8qXCIpKSB7XG4gICAgaWYgKHdhdGNoID09PSBcImZpbGU6LypcIiB8fCB3YXRjaCA9PT0gXCJzaGFyZWQ6LypcIikgcmV0dXJuIHRydWU7XG4gICAgY29uc3QgZm9sZGVyID0gd2F0Y2guc2xpY2UoMCwgLTIpO1xuICAgIHJldHVybiAoZm9sZGVyLnN0YXJ0c1dpdGgoXCJmaWxlOi9cIikgfHwgZm9sZGVyLnN0YXJ0c1dpdGgoXCJzaGFyZWQ6L1wiKSkgJiYgaXNEYXRhS2V5KGZvbGRlcik7XG4gIH1cbiAgcmV0dXJuIGlzRGF0YUtleSh3YXRjaCk7XG59XG5cbi8qKiBgYWAgaXMgYGJgLCBvciBvbmUgb2YgdGhlbSBpcyBiZWxvdyB0aGUgb3RoZXIgKGB2YXI6b3JkZXJgIGFuZCBgdmFyOm9yZGVyLnRvdGFsYCkuICovXG5leHBvcnQgZnVuY3Rpb24gcmVsYXRlZChhOiBEYXRhS2V5LCBiOiBEYXRhS2V5KTogYm9vbGVhbiB7XG4gIGlmIChhID09PSBiKSByZXR1cm4gdHJ1ZTtcbiAgY29uc3Qgc2hvcnQgPSBhLmxlbmd0aCA8IGIubGVuZ3RoID8gYSA6IGI7XG4gIGNvbnN0IGxvbmcgPSBhLmxlbmd0aCA8IGIubGVuZ3RoID8gYiA6IGE7XG4gIGlmICghbG9uZy5zdGFydHNXaXRoKHNob3J0KSkgcmV0dXJuIGZhbHNlO1xuICBjb25zdCBuZXh0ID0gbG9uZy5jaGFyQXQoc2hvcnQubGVuZ3RoKTtcbiAgcmV0dXJuIG5leHQgPT09IFwiLlwiIHx8IG5leHQgPT09IFwiL1wiIHx8IHNob3J0LmVuZHNXaXRoKFwiL1wiKTtcbn1cblxuLyoqIFdoZXRoZXIgYSBjaGFuZ2Ugb2YgYGNoYW5nZWRgIG1heSBjaGFuZ2Ugd2hhdCBhIHdhdGNoIChvciBhIHJlYWQpIG9mIGB3YXRjaGAgc2Vlcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhZmZlY3RzKGNoYW5nZWQ6IERhdGFLZXksIHdhdGNoOiBEYXRhS2V5KTogYm9vbGVhbiB7XG4gIGlmIChjaGFuZ2VkID09PSBcImNsb2NrXCIgfHwgd2F0Y2ggPT09IFwiY2xvY2tcIikgcmV0dXJuIGNoYW5nZWQgPT09IHdhdGNoO1xuICBpZiAod2F0Y2guZW5kc1dpdGgoXCI6KlwiKSkgcmV0dXJuIGNoYW5nZWQuc3RhcnRzV2l0aCh3YXRjaC5zbGljZSgwLCAtMSkpO1xuICBpZiAod2F0Y2guZW5kc1dpdGgoXCIvKlwiKSkge1xuICAgIGNvbnN0IGZvbGRlciA9IHdhdGNoLnNsaWNlKDAsIC0yKTtcbiAgICByZXR1cm4gY2hhbmdlZCA9PT0gZm9sZGVyIHx8IGNoYW5nZWQuc3RhcnRzV2l0aChgJHtmb2xkZXJ9L2ApO1xuICB9XG4gIHJldHVybiByZWxhdGVkKGNoYW5nZWQsIHdhdGNoKTtcbn1cblxuLyoqXG4gKiBXaGV0aGVyIGEgcmVhZCBvZiBga2V5YCBpcyBpbnNpZGUgYHdhdGNoZXNgOiB0aGUga2V5LCBhIHBhdGggYmVsb3cgYSB3YXRjaGVkIHZhbHVlXG4gKiAoYHZhcjpvcmRlci50b3RhbGAgYmVsb3cgYHZhcjpvcmRlcmApLCBvciBpdHMga2luZC4gQSBmaWxlIGJlbG93IGEgd2F0Y2hlZCBgZmlsZTpgIG9yIGBzaGFyZWQ6YFxuICoga2V5IGlzIGFub3RoZXIgZmlsZSwgbmV2ZXIgcmVhZCBmb3IgdGhlIHRyaWdnZXI6IG5vdCBjb3ZlcmVkLCBhcyB3aXRoIGEgZm9sZGVyIHBhdHRlcm5cbiAqIChzdGF0ZXdhbGtlci1mc20jMzM1KS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvdmVycyhrZXk6IERhdGFLZXksIHdhdGNoZXM6IHJlYWRvbmx5IERhdGFLZXlbXSk6IGJvb2xlYW4ge1xuICBpZiAoa2V5LnN0YXJ0c1dpdGgoXCJzdGF0ZTpcIikpIHJldHVybiB0cnVlO1xuICBjb25zdCBpc0ZpbGUgPSBrZXkuc3RhcnRzV2l0aChcImZpbGU6XCIpIHx8IGtleS5zdGFydHNXaXRoKFwic2hhcmVkOlwiKTtcbiAgZm9yIChjb25zdCB3IG9mIHdhdGNoZXMpIHtcbiAgICBpZiAodyA9PT0ga2V5KSByZXR1cm4gdHJ1ZTtcbiAgICBpZiAody5lbmRzV2l0aChcIjoqXCIpKSB7XG4gICAgICBpZiAoa2V5LnN0YXJ0c1dpdGgody5zbGljZSgwLCAtMSkpKSByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKCFpc0ZpbGUgJiYgIXcuZW5kc1dpdGgoXCIvKlwiKSAmJiBrZXkubGVuZ3RoID4gdy5sZW5ndGggJiYga2V5LnN0YXJ0c1dpdGgodykpIHtcbiAgICAgIGNvbnN0IG5leHQgPSBrZXkuY2hhckF0KHcubGVuZ3RoKTtcbiAgICAgIGlmIChuZXh0ID09PSBcIi5cIiB8fCBuZXh0ID09PSBcIi9cIikgcmV0dXJuIHRydWU7XG4gICAgfVxuICB9XG4gIHJldHVybiBmYWxzZTtcbn1cblxuLyoqIFdoZXRoZXIgYSBsaXN0aW5nIG9mIGBmb2xkZXJgIChgZmlsZTovaW5ib3hgLCBgY2hpbGQ6YCkgaXMgaW5zaWRlIGB3YXRjaGVzYC4gKi9cbmV4cG9ydCBmdW5jdGlvbiBsaXN0Q292ZXJlZChmb2xkZXI6IERhdGFLZXksIHdhdGNoZXM6IHJlYWRvbmx5IERhdGFLZXlbXSk6IGJvb2xlYW4ge1xuICBjb25zdCBwYXR0ZXJuID0gZm9sZGVyLmVuZHNXaXRoKFwiOlwiKSA/IGAke2ZvbGRlcn0qYCA6IGAke2ZvbGRlci5yZXBsYWNlKC9cXC8rJC8sIFwiXCIpfS8qYDtcbiAgcmV0dXJuIHdhdGNoZXMuaW5kZXhPZihwYXR0ZXJuKSA+PSAwO1xufVxuXG4vKipcbiAqIFRoZSBydWxlcyB0aGUgZXZhbHVhdG9yIG9mIGEgdHJpZ2dlciBuZWVkcywgZ2l2ZW4gdG8gaXQgYXMgYSBwYXJhbWV0ZXI6IGl0cyBzb3VyY2UgcnVucyBpbiBhXG4gKiBXb3JrZXIgTG9hZGVyIGlzb2xhdGUsIHdoZXJlIGVhY2ggb2YgdGhlc2UgZnVuY3Rpb25zIGlzIGRlZmluZWQgZnJvbSBpdHMgb3duIHNvdXJjZS5cbiAqL1xuZXhwb3J0IGNvbnN0IEtFWV9SVUxFUyA9IHsgY292ZXJzLCBsaXN0Q292ZXJlZCwgZm9sZGVyUGF0dGVybiwgcmVsYXRlZCB9O1xuZXhwb3J0IHR5cGUgS2V5UnVsZXMgPSB0eXBlb2YgS0VZX1JVTEVTO1xuIiwgIi8vIERlY2xhcmVkIGZpbGUgcGF0aHMgdGhhdCBhcmUgcGF0dGVybnMgKHN0YXRld2Fsa2VyLWZzbSM0MjgpLiBBbiBlbnRyeSBvZiBgb3V0cHV0cy5maWxlc2Agd2hvc2Vcbi8vIGBwYXRoYCBob2xkcyBgKmAgb3IgYD9gIGRlY2xhcmVzIGV2ZXJ5IGZpbGUgaXQgbWF0Y2hlczogYGlzc3Vlcy8qLm1kYCwgYGRvY3MvYWRyLyoqYC4gVGhpc1xuLy8gbW9kdWxlIG93bnMgdGhlIHN5bnRheCBhbmQgdGhlIG1hdGNoaW5nOyBldmVyeXRoaW5nIGVsc2UgYXNrcyBpdC5cbi8vXG4vLyAtIGAqYCBtYXRjaGVzIGFueSBjaGFyYWN0ZXJzIHdpdGhpbiBvbmUgc2VnbWVudCAobmV2ZXIgXCIvXCIpOyBgP2AgbWF0Y2hlcyBvbmUgY2hhcmFjdGVyLlxuLy8gLSBgKipgLCBhbG9uZSBhcyBhIHNlZ21lbnQsIG1hdGNoZXMgYW55IG51bWJlciBvZiBzZWdtZW50cyAobm9uZSBpbmNsdWRlZCkuXG4vLyAtIEV2ZXJ5IG90aGVyIGNoYXJhY3RlciBpcyBsaXRlcmFsLCBgW2AsIGBdYCwgYHtgIGFuZCBgfWAgaW5jbHVkZWQ6IGEgcGF0aCB0aGF0IGRlY2xhcmVkIHRoZW1cbi8vICAgYmVmb3JlIHBhdHRlcm5zIGV4aXN0ZWQga2VlcHMgaXRzIG1lYW5pbmcuXG4vLyAtIEEgcGF0dGVybiBmb2xsb3dzIHRoZSBpbnN0YW5jZS1wYXRoIHJ1bGUgKFA1KSBsaWtlIGFueSBkZWNsYXJlZCBwYXRoLlxuXG5pbXBvcnQgeyBpbnN0YW5jZVBhdGhQcm9ibGVtIH0gZnJvbSBcIi4vaW5zdGFuY2UtcGF0aHMudHNcIjtcbmltcG9ydCB0eXBlIHsgRmlsZVNwZWMgfSBmcm9tIFwiLi90eXBlcy50c1wiO1xuXG5jb25zdCBXSUxEQ0FSRCA9IC9bKj9dLztcblxuLyoqIEEgcGF0aCBhcyB0aGUgaW5zdGFuY2UncyBmaWxlcyBuYW1lIGl0OiBubyBsZWFkaW5nIFwiL1wiIG9yIFwiLi9cIi4gKi9cbmNvbnN0IG5vcm1hbGl6ZWQgPSAocGF0aDogc3RyaW5nKSA9PiBwYXRoLnJlcGxhY2UoL15cXC4/XFwvKy8sIFwiXCIpO1xuXG4vKiogV2hldGhlciBhIGRlY2xhcmVkIHBhdGggaXMgYSBwYXR0ZXJuOiBpdCBob2xkcyBgKmAgb3IgYD9gLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGlzUGF0aFBhdHRlcm4ocGF0aDogc3RyaW5nKTogYm9vbGVhbiB7XG4gIHJldHVybiBXSUxEQ0FSRC50ZXN0KHBhdGgpO1xufVxuXG4vKiogV2hhdCBpcyB3cm9uZyB3aXRoIGEgZGVjbGFyZWQgcGF0aCBvciBwYXR0ZXJuLCB3b3JkZWQgdG8gZm9sbG93IFwiaXRcIjsgdW5kZWZpbmVkIHdoZW4gbm90aGluZy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwYXRoUGF0dGVyblByb2JsZW0ocGF0aDogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkIHtcbiAgY29uc3QgcHJvYmxlbSA9IGluc3RhbmNlUGF0aFByb2JsZW0ocGF0aCk7XG4gIGlmIChwcm9ibGVtKSByZXR1cm4gcHJvYmxlbTtcbiAgZm9yIChjb25zdCBzZWdtZW50IG9mIHBhdGguc3BsaXQoXCIvXCIpKSB7XG4gICAgaWYgKHNlZ21lbnQuaW5jbHVkZXMoXCIqKlwiKSAmJiBzZWdtZW50ICE9PSBcIioqXCIpIHtcbiAgICAgIHJldHVybiBgaGFzIFwiKipcIiBpbnNpZGUgdGhlIHNlZ21lbnQgXCIke3NlZ21lbnR9XCI6IFwiKipcIiBzdGFuZHMgYWxvbmUgYmV0d2VlbiBzbGFzaGVzYDtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHVuZGVmaW5lZDtcbn1cblxuY29uc3QgY2FjaGUgPSBuZXcgTWFwPHN0cmluZywgUmVnRXhwPigpO1xuXG5mdW5jdGlvbiByZWdleE9mKHBhdHRlcm46IHN0cmluZyk6IFJlZ0V4cCB7XG4gIGxldCByZSA9IGNhY2hlLmdldChwYXR0ZXJuKTtcbiAgaWYgKHJlKSByZXR1cm4gcmU7XG4gIGNvbnN0IHNlZ21lbnRzID0gbm9ybWFsaXplZChwYXR0ZXJuKS5zcGxpdChcIi9cIik7XG4gIGxldCBzb3VyY2UgPSBcIlwiO1xuICBzZWdtZW50cy5mb3JFYWNoKChzZWdtZW50LCBpKSA9PiB7XG4gICAgY29uc3QgbGFzdCA9IGkgPT09IHNlZ21lbnRzLmxlbmd0aCAtIDE7XG4gICAgaWYgKHNlZ21lbnQgPT09IFwiKipcIikge1xuICAgICAgLy8gQW55IG51bWJlciBvZiB3aG9sZSBzZWdtZW50cywgZWFjaCBmb2xsb3dlZCBieSBcIi9cIjsgdGhlIGxhc3Qgb25lIGFueSBwYXRoIGF0IGFsbC5cbiAgICAgIHNvdXJjZSArPSBsYXN0ID8gXCIuKlwiIDogXCIoPzpbXi9dKy8pKlwiO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGNoIG9mIHNlZ21lbnQpIHtcbiAgICAgIGlmIChjaCA9PT0gXCIqXCIpIHNvdXJjZSArPSBcIlteL10qXCI7XG4gICAgICBlbHNlIGlmIChjaCA9PT0gXCI/XCIpIHNvdXJjZSArPSBcIlteL11cIjtcbiAgICAgIGVsc2Ugc291cmNlICs9IGNoLnJlcGxhY2UoL1suK14ke30oKXxbXFxdXFxcXF0vZywgXCJcXFxcJCZcIik7XG4gICAgfVxuICAgIGlmICghbGFzdCkgc291cmNlICs9IFwiL1wiO1xuICB9KTtcbiAgcmUgPSBuZXcgUmVnRXhwKGBeJHtzb3VyY2V9JGApO1xuICBjYWNoZS5zZXQocGF0dGVybiwgcmUpO1xuICByZXR1cm4gcmU7XG59XG5cbi8qKiBXaGV0aGVyIGBwYXRoYCBpcyB0aGUgZGVjbGFyZWQgYHBhdHRlcm5gOiBlcXVhbCB0byBhIHBsYWluIHBhdGgsIG1hdGNoZWQgYnkgYSBwYXR0ZXJuLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG1hdGNoZXNQYXRoUGF0dGVybihwYXR0ZXJuOiBzdHJpbmcsIHBhdGg6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBpZiAoIWlzUGF0aFBhdHRlcm4ocGF0dGVybikpIHJldHVybiBub3JtYWxpemVkKHBhdHRlcm4pID09PSBub3JtYWxpemVkKHBhdGgpO1xuICByZXR1cm4gcmVnZXhPZihwYXR0ZXJuKS50ZXN0KG5vcm1hbGl6ZWQocGF0aCkpO1xufVxuXG4vKiogVGhlIGxpdGVyYWwgZm9sZGVyIGEgcGF0dGVybiBsaXN0cyBmcm9tOiBpdHMgc2VnbWVudHMgYmVmb3JlIHRoZSBmaXJzdCB3aWxkY2FyZCAoXCJcIiA9IHJvb3QpLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhdHRlcm5Gb2xkZXIocGF0dGVybjogc3RyaW5nKTogc3RyaW5nIHtcbiAgY29uc3Qgc2VnbWVudHMgPSBub3JtYWxpemVkKHBhdHRlcm4pLnNwbGl0KFwiL1wiKTtcbiAgY29uc3QgbGl0ZXJhbDogc3RyaW5nW10gPSBbXTtcbiAgZm9yIChjb25zdCBzZWdtZW50IG9mIHNlZ21lbnRzLnNsaWNlKDAsIC0xKSkge1xuICAgIGlmIChpc1BhdGhQYXR0ZXJuKHNlZ21lbnQpKSBicmVhaztcbiAgICBsaXRlcmFsLnB1c2goc2VnbWVudCk7XG4gIH1cbiAgcmV0dXJuIGxpdGVyYWwuam9pbihcIi9cIik7XG59XG5cbi8qKiBUaGUgZGVjbGFyZWQgZW50cnkgYSBwYXRoIGZhbGxzIHVuZGVyLCBleGFjdGx5IG9yIGJ5IGEgcGF0dGVybjsgdW5kZWZpbmVkIHdoZW4gbm9uZS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkZWNsYXJlZEZpbGVPZjxUIGV4dGVuZHMgUGljazxGaWxlU3BlYywgXCJwYXRoXCI+PihcbiAgc3BlY3M6IHJlYWRvbmx5IFRbXSxcbiAgcGF0aDogc3RyaW5nLFxuKTogVCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoXG4gICAgc3BlY3MuZmluZCgocykgPT4gIWlzUGF0aFBhdHRlcm4ocy5wYXRoKSAmJiBtYXRjaGVzUGF0aFBhdHRlcm4ocy5wYXRoLCBwYXRoKSkgPz9cbiAgICBzcGVjcy5maW5kKChzKSA9PiBpc1BhdGhQYXR0ZXJuKHMucGF0aCkgJiYgbWF0Y2hlc1BhdGhQYXR0ZXJuKHMucGF0aCwgcGF0aCkpXG4gICk7XG59XG5cbi8qKiBXaGF0IGxpc3RpbmcgbmVlZHMgZnJvbSBhIEZpbGVzQXBpIChSdW5GaWxlcyBhbmQgd2VicnVuLWZpbGVzJyBGaWxlc0FwaSBib3RoIGZpdCkuICovXG5leHBvcnQgdHlwZSBMaXN0YWJsZUZpbGVzID0ge1xuICBleGlzdHMocGF0aDogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuPjtcbiAgbGlzdChcbiAgICBwYXRoOiBzdHJpbmcsXG4gICAgb3B0aW9ucz86IHsgcmVjdXJzaXZlPzogYm9vbGVhbiB9LFxuICApOiBBc3luY0l0ZXJhYmxlPHsgcGF0aDogc3RyaW5nOyBraW5kOiBcImZpbGVcIiB8IFwiZGlyZWN0b3J5XCIgfT47XG59O1xuXG4vKipcbiAqIFRoZSBmaWxlcyB1bmRlciBgcm9vdGAgKGFuIGFic29sdXRlIGZvbGRlciBvZiBgZmlsZXNgKSB0aGF0IGBwYXR0ZXJuYCBtYXRjaGVzLCBhcyBwYXRoc1xuICogcmVsYXRpdmUgdG8gYHJvb3RgLCBzb3J0ZWQuIExpc3RzIG9ubHkgdGhlIHBhdHRlcm4ncyBsaXRlcmFsIGZvbGRlci5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxpc3RNYXRjaGluZyhcbiAgZmlsZXM6IExpc3RhYmxlRmlsZXMsXG4gIHJvb3Q6IHN0cmluZyxcbiAgcGF0dGVybjogc3RyaW5nLFxuKTogUHJvbWlzZTxzdHJpbmdbXT4ge1xuICBjb25zdCBiYXNlID0gcm9vdC5yZXBsYWNlKC9cXC8rJC8sIFwiXCIpO1xuICBjb25zdCBmb2xkZXIgPSBwYXR0ZXJuRm9sZGVyKHBhdHRlcm4pO1xuICBjb25zdCBmcm9tID0gZm9sZGVyID8gYCR7YmFzZX0vJHtmb2xkZXJ9YCA6IGJhc2UgfHwgXCIvXCI7XG4gIGlmICghKGF3YWl0IGZpbGVzLmV4aXN0cyhmcm9tKSkpIHJldHVybiBbXTtcbiAgY29uc3QgcHJlZml4ID0gYCR7YmFzZX0vYDtcbiAgY29uc3QgZm91bmQ6IHN0cmluZ1tdID0gW107XG4gIGZvciBhd2FpdCAoY29uc3QgZW50cnkgb2YgZmlsZXMubGlzdChmcm9tLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KSkge1xuICAgIGlmIChlbnRyeS5raW5kICE9PSBcImZpbGVcIikgY29udGludWU7XG4gICAgY29uc3QgcCA9IGVudHJ5LnBhdGguc3RhcnRzV2l0aChwcmVmaXgpXG4gICAgICA/IGVudHJ5LnBhdGguc2xpY2UocHJlZml4Lmxlbmd0aClcbiAgICAgIDogbm9ybWFsaXplZChlbnRyeS5wYXRoKTtcbiAgICBpZiAobWF0Y2hlc1BhdGhQYXR0ZXJuKHBhdHRlcm4sIHApKSBmb3VuZC5wdXNoKHApO1xuICB9XG4gIHJldHVybiBmb3VuZC5zb3J0KCk7XG59XG4iLCAiLy8gRGVjbGFyYXRpdmUgZXZlbnRzIHRhYmxlcyAocGFja2FnZXMvZnNtLnByb2Nlc3MvZG9jcy9mcm9tLWRlc2NyaXB0aW9uLXRvLXJ1bi9mb3JtYWxpemUvXG4vLyBFWFBSRVNTSU9OUy5tZCwgREVDTEFSQVRJVkUubWQpOiBhIGxlYWYgbGlzdHMgaXRzIGV2ZW50cyBpbiBvcmRlciwgZWFjaCB3aXRoIGEgY29uZGl0aW9uLCBhbmRcbi8vIG9uZSBidWlsdC1pbiB0cmlnZ2VyIGZpcmVzIHRoZSBmaXJzdCBldmVudCB3aG9zZSBjb25kaXRpb24gaG9sZHMuIENvbmRpdGlvbnMgYW5kIGFzc2lnbm1lbnRzIGFyZVxuLy8gQ0VMIChDb21tb24gRXhwcmVzc2lvbiBMYW5ndWFnZSkgdGhyb3VnaCBgQG1hcmNiYWNobWFubi9jZWwtanNgLCBjaGVja2VkIGFnYWluc3QgdGhlIHN0YXRlJ3Ncbi8vIGRlY2xhcmF0aW9ucyBhdCB2YWxpZGF0ZSB0aW1lIGFuZCBldmFsdWF0ZWQgYnkgdGhlIGhvc3QgZW5naW5lIChjb3JlL3RhYmxlLXRyaWdnZXIudHMpLlxuLy9cbi8vICAgXCJldmVudHNcIjogW1xuLy8gICAgIHsgXCJldmVudFwiOiBcImFwcHJvdmVkXCIsIFwid2hlblwiOiBcIm91dHB1dHMuZXZlbnQgPT0gXFxcImFwcHJvdmVkXFxcIiAmJiBzaXplKG91dHB1dHMubm90ZXMpID4gMFwiLFxuLy8gICAgICAgXCJtZXNzYWdlXCI6IFwiYXBwcm92ZWQgbmVlZHMgYXQgbGVhc3Qgb25lIG5vdGVcIiwgXCJzZXRcIjogeyBcIm5vdGVzXCI6IFwib3V0cHV0cy5ub3Rlc1wiIH0gfSxcbi8vICAgICB7IFwiZXZlbnRcIjogXCJyZWplY3RlZFwiLCBcIndoZW5cIjogXCJvdXRwdXRzLmV2ZW50ID09IFxcXCJyZWplY3RlZFxcXCJcIiB9XG4vLyAgIF0sXG4vLyAgIFwicm91bmRzXCI6IHsgXCJtYXhcIjogMywgXCJvbkV4aGF1c3RlZFwiOiBcInN0dWNrXCIgfVxuLy9cbi8vIEFuIGV4cHJlc3Npb24gc2VlcyBgdmFyc2AsIGBwYXJhbXNgLCBgb3V0cHV0c2AsIGBmaWxlc2AsIGBmb3Jtc2AsIGBjaGlsZHJlbmAsIGBzdGF0ZWAgYW5kXG4vLyBgY29uc3RhbnRzYCAoQ0VMIHJlc2VydmVzIGBjb25zdGApLCB0eXBlZCBmcm9tIHRoZSBjaGFydCB3aGVyZSBpdCBnaXZlcyB0eXBlczogSlNPTiBTY2hlbWFcbi8vIGBpbnRlZ2VyYCBpcyBDRUwgYGludGAgKEJpZ0ludCBpbiwgbnVtYmVyIG91dCkuIFBvcnRhYmxlOiBubyBgbm9kZTpgIGltcG9ydHMuXG5pbXBvcnQgeyB0eXBlIEFTVE5vZGUsIEVudmlyb25tZW50LCB0eXBlIFBhcnNlUmVzdWx0IH0gZnJvbSBcIkBtYXJjYmFjaG1hbm4vY2VsLWpzXCI7XG5pbXBvcnQgeyB0eXBlIERhdGFLZXksIGRhdGFLZXkgfSBmcm9tIFwiLi9kYXRhLWtleXMudHNcIjtcbmltcG9ydCB7IGlzUGF0aFBhdHRlcm4sIG1hdGNoZXNQYXRoUGF0dGVybiB9IGZyb20gXCIuL3BhdGgtcGF0dGVybnMudHNcIjtcbmltcG9ydCB0eXBlIHsgUHJvcG9zYWwgfSBmcm9tIFwiLi90cmlnZ2VyLWFwaS50c1wiO1xuaW1wb3J0IHR5cGUge1xuICBDaGFydEV2ZW50LFxuICBFdmVudFJ1bGUsXG4gIEpzb25TY2hlbWEsXG4gIFByb2Nlc3NTdGF0ZSxcbiAgUm91bmRzU3BlYyxcbiAgVGFibGVTcGF3bixcbiAgVGFibGVXcml0ZSxcbiAgVmFyaWFibGVTcGVjLFxufSBmcm9tIFwiLi90eXBlcy50c1wiO1xuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIFRoZSBjaGFydCdzIHNoYXBlXG5cbmNvbnN0IFJVTEVfRklFTERTID0gbmV3IFNldChbXCJldmVudFwiLCBcIndoZW5cIiwgXCJtZXNzYWdlXCIsIFwicmVhc29uXCIsIFwic2V0XCIsIFwiZGVzY3JpcHRpb25cIl0pO1xuY29uc3QgUk9VTkRTX0ZJRUxEUyA9IG5ldyBTZXQoW1wibWF4XCIsIFwib25FeGhhdXN0ZWRcIiwgXCJldmVudFwiLCBcImNvdW50ZXJcIl0pO1xuXG4vKiogVGhlIGV2ZW50IHRoYXQgc2VuZHMgYW4gYWdlbnQgYmFjayBieSBkZWZhdWx0IChhIHRyYW5zaXRpb24gZnJvbSB0aGUgc3RhdGUgdG8gaXRzZWxmKS4gKi9cbmV4cG9ydCBjb25zdCBERUZBVUxUX1JPVU5EU19FVkVOVCA9IFwicmV2aXNlXCI7XG5cbi8qKiBUaGUgZXZlbnQgdGhhdCBhc2tzIGEgZm9ybSBsZWFmJ3MgZm9ybXMgYWdhaW4gYnkgZGVmYXVsdCAoYSB0cmFuc2l0aW9uIHRoZSBjaGFydCBnZXRzKS4gKi9cbmV4cG9ydCBjb25zdCBERUZBVUxUX1JFQVNLX0VWRU5UID0gXCJyZWFza1wiO1xuXG4vKiogVGhlIGV2ZW50IGEgdGFibGUncyByb3VuZHMgc2VuZCB0aGUgYWdlbnQgYmFjayB3aXRoLiAqL1xuZXhwb3J0IGNvbnN0IHJvdW5kc0V2ZW50T2YgPSAocm91bmRzOiBSb3VuZHNTcGVjKSA9PiByb3VuZHMuZXZlbnQgPz8gREVGQVVMVF9ST1VORFNfRVZFTlQ7XG5cbi8qKiBUaGUgdmFyaWFibGUgYSB0YWJsZSdzIHJvdW5kcyAob3IgYSBmb3JtIGxlYWYncyByZS1hc2tzKSBhcmUgY291bnRlZCBpbi4gKi9cbmV4cG9ydCBjb25zdCByb3VuZHNDb3VudGVyT2YgPSAoc3RhdGU6IHN0cmluZywgcm91bmRzPzogUm91bmRzU3BlYykgPT5cbiAgcm91bmRzPy5jb3VudGVyID8/IGAke3N0YXRlfV9yb3VuZHNgO1xuXG4vKiogV2hhdCB0ZWxscyBhIGZvcm0gbGVhZiB0aGF0IGFza3MgYWdhaW46IGl0cyB0YWJsZSwgaXRzIGFza3MsIGl0cyBgYWdlbnRgIGJsb2NrLCBpdHMgcm91bmRzLiAqL1xudHlwZSBUYWJsZUxlYWYgPSBQaWNrPFByb2Nlc3NTdGF0ZSwgXCJ0YWJsZVwiIHwgXCJhc2tzXCIgfCBcInJvdW5kc1wiPiAmIHsgYWdlbnQ/OiB1bmtub3duIH07XG5cbi8qKiBgZm9ybXMuPGlkPi52YWx1ZWAgYW5kIGBmb3Jtc1tcIjxpZD5cIl0udmFsdWVgLCBhcyBhbiBleHByZXNzaW9uJ3MgdGV4dCBuYW1lcyB0aGVtLiAqL1xuY29uc3QgRk9STV9WQUxVRSA9XG4gIC9cXGJmb3Jtc1xccyooPzpcXC5cXHMqKFtBLVphLXpfXVtcXHctXSopfFxcW1xccyooPzpcIihbXlwiXSspXCJ8JyhbXiddKyknKVxccypcXF0pXFxzKlxcLlxccyp2YWx1ZVxcYi9nO1xuLyoqIGBmb3Jtcy48aWQ+YCBhbmQgYGZvcm1zW1wiPGlkPlwiXWAsIHJlYWQgaW4gYW55IHdheS4gKi9cbmNvbnN0IEZPUk1fUkVBRCA9IC9cXGJmb3Jtc1xccyooPzpcXC5cXHMqKFtBLVphLXpfXVtcXHctXSopfFxcW1xccyooPzpcIihbXlwiXSspXCJ8JyhbXiddKyknKVxccypcXF0pL2c7XG5cbmNvbnN0IGZvcm1zTmFtZWQgPSAodGV4dDogc3RyaW5nLCBwYXR0ZXJuOiBSZWdFeHApOiBzdHJpbmdbXSA9PiB7XG4gIGNvbnN0IG91dDogc3RyaW5nW10gPSBbXTtcbiAgZm9yIChjb25zdCBtIG9mIHRleHQubWF0Y2hBbGwocGF0dGVybikpIHtcbiAgICBjb25zdCBpZCA9IG1bMV0gPz8gbVsyXSA/PyBtWzNdO1xuICAgIGlmIChpZCAmJiAhb3V0LmluY2x1ZGVzKGlkKSkgb3V0LnB1c2goaWQpO1xuICB9XG4gIHJldHVybiBvdXQ7XG59O1xuXG4vKipcbiAqIFRoZSBmb3JtcyBhIGxlYWYgYXNrcyBhZ2FpbiB3aGVuIG9uZSBvZiB0aGVtIGlzIGFuc3dlcmVkIG9yIGRlY2xpbmVkIGFuZCBubyBydWxlIGhvbGRzOiB0aGVcbiAqIGFza3Mgd2hvc2UgYW5zd2VyIChgZm9ybXMuPGlkPi52YWx1ZWApIGl0cyBydWxlcyB0ZXN0LiBPbmx5IGEgdGFibGUgbGVhZiB0aGF0IGlzIG5vdCBhbiBhZ2VudFxuICogc3RhdGUgKG5vIGBhZ2VudGAgYmxvY2spIGhhcyB0aGVtOyBvdGhlcndpc2Ugbm9uZS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlYXNrRm9ybXNPZihzdGF0ZTogVGFibGVMZWFmKTogc3RyaW5nW10ge1xuICBpZiAoIXN0YXRlLnRhYmxlPy5sZW5ndGggfHwgIXN0YXRlLmFza3MgfHwgc3RhdGUuYWdlbnQgIT09IHVuZGVmaW5lZCkgcmV0dXJuIFtdO1xuICBjb25zdCBhc2tzID0gT2JqZWN0LmtleXMoc3RhdGUuYXNrcyk7XG4gIGNvbnN0IHRlc3RlZCA9IG5ldyBTZXQoc3RhdGUudGFibGUuZmxhdE1hcCgocnVsZSkgPT4gZm9ybXNOYW1lZChydWxlLndoZW4sIEZPUk1fVkFMVUUpKSk7XG4gIHJldHVybiBhc2tzLmZpbHRlcigoaWQpID0+IHRlc3RlZC5oYXMoaWQpKTtcbn1cblxuLyoqXG4gKiBUaGUgZXZlbnQgYSB0YWJsZSBsZWFmIHNlbmRzIGJhY2sgd2l0aDogaXRzIHJvdW5kcycgYGV2ZW50YCwgZWxzZSBgcmVhc2tgIGZvciBhIGZvcm0gbGVhZiB0aGF0XG4gKiBhc2tzIGFnYWluICh7QGxpbmsgcmVhc2tGb3Jtc09mfSksIGVsc2UgYHJldmlzZWAgKGFuIGFnZW50J3Mgc2VuZC1iYWNrKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNlbmRCYWNrRXZlbnRPZihzdGF0ZTogVGFibGVMZWFmKTogc3RyaW5nIHtcbiAgaWYgKHN0YXRlLnJvdW5kcz8uZXZlbnQpIHJldHVybiBzdGF0ZS5yb3VuZHMuZXZlbnQ7XG4gIHJldHVybiByZWFza0Zvcm1zT2Yoc3RhdGUpLmxlbmd0aCA/IERFRkFVTFRfUkVBU0tfRVZFTlQgOiBERUZBVUxUX1JPVU5EU19FVkVOVDtcbn1cblxuLyoqXG4gKiBXaHkgYSBmb3JtIGlzIGFza2VkIGFnYWluLCBhcyBpdHMgbmV4dCBvcGVuaW5nIHNob3dzIGl0OiB0aGUgYG1lc3NhZ2VgIG9mIHRoZSBmaXJzdCBydWxlIHRoYXRcbiAqIHRlc3RzIHRoZSBmb3JtIGFuZCBoYXMgb25lLCBlbHNlIHRoZSBmaXJzdCBydWxlIHRlc3RpbmcgaXQsIGFzIFwiVGhlIGFuc3dlciBkaWQgbm90IHNhdGlzZnk6IFx1MjAyNlwiLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVhc2tSZWFzb25PZih0YWJsZTogcmVhZG9ubHkgRXZlbnRSdWxlW10sIGZvcm06IHN0cmluZyk6IHN0cmluZyB7XG4gIGNvbnN0IHRlc3RpbmcgPSB0YWJsZS5maWx0ZXIoKHJ1bGUpID0+IGZvcm1zTmFtZWQocnVsZS53aGVuLCBGT1JNX1JFQUQpLmluY2x1ZGVzKGZvcm0pKTtcbiAgY29uc3QgdG9sZCA9IHRlc3RpbmcuZmluZCgocnVsZSkgPT4gcnVsZS5tZXNzYWdlKTtcbiAgaWYgKHRvbGQ/Lm1lc3NhZ2UpIHJldHVybiB0b2xkLm1lc3NhZ2U7XG4gIGNvbnN0IGZpcnN0ID0gdGVzdGluZ1swXSA/PyB0YWJsZVswXTtcbiAgcmV0dXJuIGBUaGUgYW5zd2VyIGRpZCBub3Qgc2F0aXNmeTogJHtmaXJzdD8ud2hlbiA/PyBcIm5vIHJ1bGVcIn1gO1xufVxuXG4vKiogVGhlIGRpc3RpbmN0IGV2ZW50cyBvZiBhIHRhYmxlLCBpbiBvcmRlci4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0YWJsZUV2ZW50cyh0YWJsZTogcmVhZG9ubHkgRXZlbnRSdWxlW10pOiBzdHJpbmdbXSB7XG4gIGNvbnN0IG91dDogc3RyaW5nW10gPSBbXTtcbiAgZm9yIChjb25zdCBydWxlIG9mIHRhYmxlKSBpZiAoIW91dC5pbmNsdWRlcyhydWxlLmV2ZW50KSkgb3V0LnB1c2gocnVsZS5ldmVudCk7XG4gIHJldHVybiBvdXQ7XG59XG5cbi8qKlxuICogRXZlcnkgZXZlbnQgYSB0YWJsZSBzdGF0ZSBjYW4gZmlyZTogaXRzIHJ1bGVzJywgYW5kIGl0cyByb3VuZHMnIHNlbmQtYmFjayBhbmQgZXhoYXVzdGlvblxuICogZXZlbnRzIChQMiwgUDEwKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHRhYmxlRmlyZXMoc3RhdGU6IFRhYmxlTGVhZik6IHN0cmluZ1tdIHtcbiAgY29uc3Qgb3V0ID0gdGFibGVFdmVudHMoc3RhdGUudGFibGUgPz8gW10pO1xuICBjb25zdCBzZW50ID0gc3RhdGUucm91bmRzIHx8IHJlYXNrRm9ybXNPZihzdGF0ZSkubGVuZ3RoID8gW3NlbmRCYWNrRXZlbnRPZihzdGF0ZSldIDogW107XG4gIGlmIChzdGF0ZS5yb3VuZHMpIHNlbnQucHVzaChzdGF0ZS5yb3VuZHMub25FeGhhdXN0ZWQpO1xuICBmb3IgKGNvbnN0IGUgb2Ygc2VudCkgaWYgKCFvdXQuaW5jbHVkZXMoZSkpIG91dC5wdXNoKGUpO1xuICByZXR1cm4gb3V0O1xufVxuXG4vKiogV2h5IGEgdHJpZ2dlciBmb3JtIGxlYWYncyBmb3JtIGlzIGFza2VkIGFnYWluOiBpdHMgcmUtb3BlbmVkIGZvcm0gbmFtZXMgaXQuICovXG5leHBvcnQgY29uc3QgVFJJR0dFUl9SRUFTS19SRUFTT04gPSBcIlRoZSBhbnN3ZXIgd2FzIG5vdCBhY2NlcHRlZC5cIjtcblxuLyoqXG4gKiBBIHRyaWdnZXIgZm9ybSBsZWFmJ3MgcmUtYXNrIChvcHQtaW4pOiBhIGxlYWYgd2l0aCBgYXNrc2AsIG5vIGV2ZW50cyB0YWJsZSBhbmQgbm8gYGFnZW50YFxuICogYmxvY2ssIHdob3NlIHBhcmVudCByb3V0ZXMgaXRzIHJlLWFzayBldmVudCAoYHJlYXNrYCwgb3IgaXRzIGByb3VuZHMuZXZlbnRgKSBiYWNrIHRvIGl0c2VsZi5cbiAqIE9uY2UgaXRzIGZvcm1zIGFyZSBhbnN3ZXJlZCBvciBkZWNsaW5lZCwgbm9uZSBzdGlsbCBvcGVuLCBhbmQgaXRzIHRyaWdnZXIgcHJvcG9zZWQgbm90aGluZyxcbiAqIHRoZSBlbmdpbmUgcHJvcG9zZXMgdGhlIGV2ZW50LCBjb3VudGVkIGluIGA8U3RhdGU+X3JvdW5kc2AgYXMgYSB0YWJsZSdzIHJlLWFzayBpcy5cbiAqL1xuZXhwb3J0IHR5cGUgVHJpZ2dlclJlYXNrID0ge1xuICBldmVudDogc3RyaW5nO1xuICBmb3Jtczogc3RyaW5nW107XG4gIGNvdW50ZXI6IHN0cmluZztcbiAgcmVhc29uOiBzdHJpbmc7XG4gIHJvdW5kcz86IHsgbWF4OiBudW1iZXI7IG9uRXhoYXVzdGVkOiBzdHJpbmcgfTtcbn07XG5cbi8qKiBUaGUgcmUtYXNrIGEgdHJpZ2dlciBmb3JtIGxlYWYgb3B0cyBpbnRvIGJ5IGl0cyBzZWxmLXRyYW5zaXRpb24sIG9yIHVuZGVmaW5lZC4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0cmlnZ2VyUmVhc2tPZihcbiAgc3RhdGU6IFRhYmxlTGVhZiAmIFBpY2s8UHJvY2Vzc1N0YXRlLCBcImtleVwiPixcbiAgdHJhbnNpdGlvbnM6IFJlYWRvbmx5QXJyYXk8cmVhZG9ubHkgdW5rbm93bltdPiB8IHVuZGVmaW5lZCxcbiAgYWdlbnQgPSBmYWxzZSxcbik6IFRyaWdnZXJSZWFzayB8IHVuZGVmaW5lZCB7XG4gIGlmIChzdGF0ZS50YWJsZSB8fCBhZ2VudCB8fCBzdGF0ZS5hZ2VudCAhPT0gdW5kZWZpbmVkKSByZXR1cm4gdW5kZWZpbmVkO1xuICBjb25zdCBmb3JtcyA9IE9iamVjdC5rZXlzKHN0YXRlLmFza3MgPz8ge30pO1xuICBpZiAoIWZvcm1zLmxlbmd0aCkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgY29uc3QgZXZlbnQgPSBzdGF0ZS5yb3VuZHM/LmV2ZW50ID8/IERFRkFVTFRfUkVBU0tfRVZFTlQ7XG4gIGNvbnN0IHJvdXRlZCA9ICh0cmFuc2l0aW9ucyA/PyBbXSkuc29tZShcbiAgICAodCkgPT4gdFswXSA9PT0gc3RhdGUua2V5ICYmIHRbMV0gPT09IGV2ZW50ICYmIHRbMl0gPT09IHN0YXRlLmtleSxcbiAgKTtcbiAgaWYgKCFyb3V0ZWQpIHJldHVybiB1bmRlZmluZWQ7XG4gIGNvbnN0IHJvdW5kcyA9IHN0YXRlLnJvdW5kcztcbiAgcmV0dXJuIHtcbiAgICBldmVudCxcbiAgICBmb3JtcyxcbiAgICBjb3VudGVyOiByb3VuZHNDb3VudGVyT2Yoc3RhdGUua2V5LCByb3VuZHMpLFxuICAgIHJlYXNvbjogVFJJR0dFUl9SRUFTS19SRUFTT04sXG4gICAgLi4uKHJvdW5kcyAmJiB0eXBlb2Ygcm91bmRzLm1heCA9PT0gXCJudW1iZXJcIiAmJiB0eXBlb2Ygcm91bmRzLm9uRXhoYXVzdGVkID09PSBcInN0cmluZ1wiXG4gICAgICA/IHsgcm91bmRzOiB7IG1heDogcm91bmRzLm1heCwgb25FeGhhdXN0ZWQ6IHJvdW5kcy5vbkV4aGF1c3RlZCB9IH1cbiAgICAgIDoge30pLFxuICB9O1xufVxuXG4vKipcbiAqIFdoYXQgYSB0cmlnZ2VyIGZvcm0gbGVhZidzIHJlLWFzayBhZGRzIHRvIGl0cyB0cmlnZ2VyJ3MgcmVzdWx0OiBhIHByb3Bvc2FsIG9mIGFub3RoZXIgZXZlbnRcbiAqIHJlc2V0cyB0aGUgY291bnRlcjsgbm8gcHJvcG9zYWwsIGV2ZXJ5IGZvcm0gY2xvc2VkIGFuZCBvbmUgYW5zd2VyZWQgb3IgZGVjbGluZWQsIHByb3Bvc2VzIHRoZVxuICogcmUtYXNrIChvciwgaXRzIHJvdW5kcyBzcGVudCwgYG9uRXhoYXVzdGVkYCkuIGBzdGF0dXNlc2AgYXJlIHRoZSBmb3Jtcycgc3RhdHVzZXMgKFwibm9uZVwiIHdoZW5cbiAqIG5vdCBvcGVuZWQpOyBgY291bnRlcmAgdGhlIHJlLWFza3Mgc28gZmFyLlxuICovXG5leHBvcnQgZnVuY3Rpb24gdHJpZ2dlclJlYXNrT3V0Y29tZShcbiAgcmVhc2s6IFRyaWdnZXJSZWFzayxcbiAgcHJvcG9zYWw6IFByb3Bvc2FsIHwgdW5kZWZpbmVkLFxuICBzdGF0dXNlczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgdW5kZWZpbmVkPixcbiAgY291bnRlcjogbnVtYmVyLFxuKTogUHJvcG9zYWwgfCB1bmRlZmluZWQge1xuICBpZiAocHJvcG9zYWwpIHtcbiAgICBpZiAoXG4gICAgICBjb3VudGVyID09PSAwIHx8XG4gICAgICBwcm9wb3NhbC5ldmVudCA9PT0gcmVhc2suZXZlbnQgfHxcbiAgICAgIChwcm9wb3NhbC5hc3NpZ24gJiYgcmVhc2suY291bnRlciBpbiBwcm9wb3NhbC5hc3NpZ24pXG4gICAgKSB7XG4gICAgICByZXR1cm4gcHJvcG9zYWw7XG4gICAgfVxuICAgIHJldHVybiB7IC4uLnByb3Bvc2FsLCBhc3NpZ246IHsgLi4uKHByb3Bvc2FsLmFzc2lnbiA/PyB7fSksIFtyZWFzay5jb3VudGVyXTogMCB9IH07XG4gIH1cbiAgY29uc3Qgc3RhdHVzID0gKGlkOiBzdHJpbmcpID0+IHN0YXR1c2VzW2lkXSA/PyBcIm5vbmVcIjtcbiAgaWYgKHJlYXNrLmZvcm1zLnNvbWUoKGlkKSA9PiBQRU5ESU5HLmhhcyhzdGF0dXMoaWQpKSkpIHJldHVybiB1bmRlZmluZWQ7XG4gIGNvbnN0IGZvcm0gPSByZWFzay5mb3Jtcy5maW5kKChpZCkgPT4gUkVBU0tFRC5oYXMoc3RhdHVzKGlkKSkpO1xuICBpZiAoIWZvcm0pIHJldHVybiB1bmRlZmluZWQ7XG4gIGNvbnN0IHNlbnQgPSBjb3VudGVyICsgMTtcbiAgaWYgKHJlYXNrLnJvdW5kcyAmJiBzZW50ID49IHJlYXNrLnJvdW5kcy5tYXgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgZXZlbnQ6IHJlYXNrLnJvdW5kcy5vbkV4aGF1c3RlZCxcbiAgICAgIGZhY3RzOiB7IHJlYXNvbjogcmVhc2sucmVhc29uLCBmb3JtLCByb3VuZHM6IHJlYXNrLnJvdW5kcy5tYXggfSxcbiAgICAgIGFzc2lnbjogeyBbcmVhc2suY291bnRlcl06IDAgfSxcbiAgICB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgZXZlbnQ6IHJlYXNrLmV2ZW50LFxuICAgIGZhY3RzOiB7XG4gICAgICByZWFzb246IHJlYXNrLnJlYXNvbixcbiAgICAgIGZvcm0sXG4gICAgICByb3VuZDogc2VudCArIDEsXG4gICAgICAuLi4ocmVhc2sucm91bmRzID8geyByb3VuZHM6IHJlYXNrLnJvdW5kcy5tYXggfSA6IHt9KSxcbiAgICB9LFxuICAgIGFzc2lnbjogeyBbcmVhc2suY291bnRlcl06IHNlbnQgfSxcbiAgfTtcbn1cblxuLyoqXG4gKiBBIHN0YXRlJ3MgYGV2ZW50c2AgZ2l2ZW4gYXMgYSBsaXN0OiBpdHMgcnVsZXMsIHdlbGwgZm9ybWVkLCBhbmQgdGhlIGV2ZW50cyB0aGV5IGRlY2xhcmUgKGFuXG4gKiBldmVudCdzIGRlc2NyaXB0aW9uIGlzIGl0cyBmaXJzdCBydWxlJ3MgYGRlc2NyaXB0aW9uYCwgZWxzZSBpdHMgY29uZGl0aW9uKS4gTWFsZm9ybWVkIHJ1bGVzIGFyZVxuICogZHJvcHBlZCBhbmQgcmVwb3J0ZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVFdmVudFRhYmxlKHJhdzogdW5rbm93bltdKToge1xuICB0YWJsZTogRXZlbnRSdWxlW107XG4gIGV2ZW50czogUmVjb3JkPHN0cmluZywgQ2hhcnRFdmVudD47XG4gIHByb2JsZW1zOiBzdHJpbmdbXTtcbn0ge1xuICBjb25zdCB0YWJsZTogRXZlbnRSdWxlW10gPSBbXTtcbiAgY29uc3QgZXZlbnRzOiBSZWNvcmQ8c3RyaW5nLCBDaGFydEV2ZW50PiA9IHt9O1xuICBjb25zdCBwcm9ibGVtczogc3RyaW5nW10gPSBbXTtcbiAgcmF3LmZvckVhY2goKGVudHJ5LCBpKSA9PiB7XG4gICAgY29uc3Qgd2hlcmUgPSBgZXZlbnRzWyR7aX1dYDtcbiAgICBpZiAodHlwZW9mIGVudHJ5ICE9PSBcIm9iamVjdFwiIHx8IGVudHJ5ID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkoZW50cnkpKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKGAke3doZXJlfSBtdXN0IGJlIGFuIG9iamVjdCB7IGV2ZW50LCB3aGVuLCBtZXNzYWdlPywgcmVhc29uPywgc2V0PyB9YCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGUgPSBlbnRyeSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgICBjb25zdCB1bmtub3duID0gT2JqZWN0LmtleXMoZSkuZmluZCgoaykgPT4gIVJVTEVfRklFTERTLmhhcyhrKSk7XG4gICAgaWYgKHVua25vd24pIHtcbiAgICAgIHByb2JsZW1zLnB1c2goYCR7d2hlcmV9IGhhcyBhbiB1bmtub3duIGZpZWxkIFwiJHt1bmtub3dufVwiYCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0eXBlb2YgZS5ldmVudCAhPT0gXCJzdHJpbmdcIiB8fCAhZS5ldmVudC50cmltKCkpIHtcbiAgICAgIHByb2JsZW1zLnB1c2goYCR7d2hlcmV9IGhhcyBubyBldmVudCBuYW1lYCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0eXBlb2YgZS53aGVuICE9PSBcInN0cmluZ1wiIHx8ICFlLndoZW4udHJpbSgpKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKGAke3doZXJlfSAoXCIke2UuZXZlbnR9XCIpIGhhcyBubyBcIndoZW5cIiBleHByZXNzaW9uICh3cml0ZSBcInRydWVcIiBmb3IgYWx3YXlzKWApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGZpZWxkIG9mIFtcIm1lc3NhZ2VcIiwgXCJyZWFzb25cIiwgXCJkZXNjcmlwdGlvblwiXSBhcyBjb25zdCkge1xuICAgICAgaWYgKGVbZmllbGRdICE9PSB1bmRlZmluZWQgJiYgdHlwZW9mIGVbZmllbGRdICE9PSBcInN0cmluZ1wiKSB7XG4gICAgICAgIHByb2JsZW1zLnB1c2goYCR7d2hlcmV9IChcIiR7ZS5ldmVudH1cIikgaGFzIGEgXCIke2ZpZWxkfVwiIHRoYXQgaXMgbm90IGEgc3RyaW5nYCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGUuc2V0ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGNvbnN0IHNldCA9IGUuc2V0O1xuICAgICAgaWYgKFxuICAgICAgICB0eXBlb2Ygc2V0ICE9PSBcIm9iamVjdFwiIHx8XG4gICAgICAgIHNldCA9PT0gbnVsbCB8fFxuICAgICAgICBBcnJheS5pc0FycmF5KHNldCkgfHxcbiAgICAgICAgT2JqZWN0LmVudHJpZXMoc2V0KS5zb21lKChbaywgdl0pID0+ICFrIHx8IHR5cGVvZiB2ICE9PSBcInN0cmluZ1wiKVxuICAgICAgKSB7XG4gICAgICAgIHByb2JsZW1zLnB1c2goXG4gICAgICAgICAgYCR7d2hlcmV9IChcIiR7ZS5ldmVudH1cIikgaGFzIGEgXCJzZXRcIiB0aGF0IGlzIG5vdCB7IDx2YXJpYWJsZT46IDxleHByZXNzaW9uPiB9YCxcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBydWxlOiBFdmVudFJ1bGUgPSB7IGV2ZW50OiBlLmV2ZW50LCB3aGVuOiBlLndoZW4gfTtcbiAgICBmb3IgKGNvbnN0IGZpZWxkIG9mIFtcIm1lc3NhZ2VcIiwgXCJyZWFzb25cIiwgXCJkZXNjcmlwdGlvblwiXSBhcyBjb25zdCkge1xuICAgICAgaWYgKHR5cGVvZiBlW2ZpZWxkXSA9PT0gXCJzdHJpbmdcIikgcnVsZVtmaWVsZF0gPSBlW2ZpZWxkXSBhcyBzdHJpbmc7XG4gICAgfVxuICAgIGlmIChlLnNldCAhPT0gdW5kZWZpbmVkKSBydWxlLnNldCA9IHsgLi4uKGUuc2V0IGFzIFJlY29yZDxzdHJpbmcsIHN0cmluZz4pIH07XG4gICAgdGFibGUucHVzaChydWxlKTtcbiAgICBpZiAoIWV2ZW50c1tydWxlLmV2ZW50XSkge1xuICAgICAgZXZlbnRzW3J1bGUuZXZlbnRdID0ge1xuICAgICAgICBkZXNjcmlwdGlvbjogcnVsZS5kZXNjcmlwdGlvbiA/PyBgV2hlbiAke3J1bGUud2hlbn1gLFxuICAgICAgICBjb25kaXRpb246IHJ1bGUud2hlbixcbiAgICAgIH07XG4gICAgfSBlbHNlIGlmIChydWxlLmRlc2NyaXB0aW9uICYmIGV2ZW50c1tydWxlLmV2ZW50XS5kZXNjcmlwdGlvbi5zdGFydHNXaXRoKFwiV2hlbiBcIikpIHtcbiAgICAgIGV2ZW50c1tydWxlLmV2ZW50XS5kZXNjcmlwdGlvbiA9IHJ1bGUuZGVzY3JpcHRpb247XG4gICAgfVxuICB9KTtcbiAgcmV0dXJuIHsgdGFibGUsIGV2ZW50cywgcHJvYmxlbXMgfTtcbn1cblxuLyoqIEEgc3RhdGUncyBgcm91bmRzYCwgd2VsbCBmb3JtZWQsIG9yIHdoeSBpdCBpcyBub3QuICovXG5leHBvcnQgZnVuY3Rpb24gbm9ybWFsaXplUm91bmRzKHJhdzogdW5rbm93bik6IHsgcm91bmRzPzogUm91bmRzU3BlYzsgcHJvYmxlbT86IHN0cmluZyB9IHtcbiAgaWYgKHR5cGVvZiByYXcgIT09IFwib2JqZWN0XCIgfHwgcmF3ID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkocmF3KSkge1xuICAgIHJldHVybiB7IHByb2JsZW06IFwiJ3JvdW5kcycgbXVzdCBiZSBhbiBvYmplY3QgeyBtYXgsIG9uRXhoYXVzdGVkLCBldmVudD8sIGNvdW50ZXI/IH1cIiB9O1xuICB9XG4gIGNvbnN0IHIgPSByYXcgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IHVua25vd24gPSBPYmplY3Qua2V5cyhyKS5maW5kKChrKSA9PiAhUk9VTkRTX0ZJRUxEUy5oYXMoaykpO1xuICBpZiAodW5rbm93bikgcmV0dXJuIHsgcHJvYmxlbTogYCdyb3VuZHMnIGhhcyBhbiB1bmtub3duIGZpZWxkIFwiJHt1bmtub3dufVwiYCB9O1xuICBpZiAodHlwZW9mIHIubWF4ICE9PSBcIm51bWJlclwiIHx8ICFOdW1iZXIuaXNJbnRlZ2VyKHIubWF4KSB8fCByLm1heCA8IDEpIHtcbiAgICByZXR1cm4geyBwcm9ibGVtOiBcIidyb3VuZHMubWF4JyBtdXN0IGJlIGEgd2hvbGUgbnVtYmVyIG9mIGF0IGxlYXN0IDFcIiB9O1xuICB9XG4gIGlmICh0eXBlb2Ygci5vbkV4aGF1c3RlZCAhPT0gXCJzdHJpbmdcIiB8fCAhci5vbkV4aGF1c3RlZCkge1xuICAgIHJldHVybiB7IHByb2JsZW06IFwiJ3JvdW5kcy5vbkV4aGF1c3RlZCcgbXVzdCBuYW1lIGFuIGV2ZW50XCIgfTtcbiAgfVxuICBmb3IgKGNvbnN0IGZpZWxkIG9mIFtcImV2ZW50XCIsIFwiY291bnRlclwiXSBhcyBjb25zdCkge1xuICAgIGlmIChyW2ZpZWxkXSAhPT0gdW5kZWZpbmVkICYmICh0eXBlb2YgcltmaWVsZF0gIT09IFwic3RyaW5nXCIgfHwgIXJbZmllbGRdKSkge1xuICAgICAgcmV0dXJuIHsgcHJvYmxlbTogYCdyb3VuZHMuJHtmaWVsZH0nIG11c3QgYmUgYSBub24tZW1wdHkgc3RyaW5nYCB9O1xuICAgIH1cbiAgfVxuICByZXR1cm4geyByb3VuZHM6IHsgLi4uKHIgYXMgdW5rbm93biBhcyBSb3VuZHNTcGVjKSB9IH07XG59XG5cbmNvbnN0IFNQQVdOX0ZJRUxEUyA9IG5ldyBTZXQoW1wiZm9yRWFjaFwiLCBcImtleVwiLCBcInByb2Nlc3NcIiwgXCJwYXJhbWV0ZXJzXCIsIFwic2tpcElmXCIsIFwiaW50b1wiXSk7XG5jb25zdCBXUklURV9GSUVMRFMgPSBuZXcgU2V0KFtcInBhdGhcIiwgXCJjb250ZW50XCIsIFwid2hlblwiLCBcInNoYXJlZFwiXSk7XG5cbmNvbnN0IGlzU3RyaW5nTWFwID0gKHY6IHVua25vd24pID0+XG4gIHR5cGVvZiB2ID09PSBcIm9iamVjdFwiICYmXG4gIHYgIT09IG51bGwgJiZcbiAgIUFycmF5LmlzQXJyYXkodikgJiZcbiAgT2JqZWN0LmVudHJpZXModikuZXZlcnkoKFtrLCB4XSkgPT4gISFrICYmIHR5cGVvZiB4ID09PSBcInN0cmluZ1wiKTtcblxuLyoqIEEgdGFibGUgbGVhZidzIGBzcGF3bmAsIHdlbGwgZm9ybWVkLCBvciB3aHkgaXQgaXMgbm90LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZVRhYmxlU3Bhd24ocmF3OiB1bmtub3duKTogeyB2YWx1ZT86IFRhYmxlU3Bhd247IHByb2JsZW0/OiBzdHJpbmcgfSB7XG4gIGNvbnN0IHNoYXBlID0gXCInc3Bhd24nIG11c3QgYmUgeyBmb3JFYWNoLCBrZXksIHByb2Nlc3MsIHBhcmFtZXRlcnM/LCBza2lwSWY/LCBpbnRvPyB9XCI7XG4gIGlmICh0eXBlb2YgcmF3ICE9PSBcIm9iamVjdFwiIHx8IHJhdyA9PT0gbnVsbCB8fCBBcnJheS5pc0FycmF5KHJhdykpIHJldHVybiB7IHByb2JsZW06IHNoYXBlIH07XG4gIGNvbnN0IHIgPSByYXcgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IHVua25vd24gPSBPYmplY3Qua2V5cyhyKS5maW5kKChrKSA9PiAhU1BBV05fRklFTERTLmhhcyhrKSk7XG4gIGlmICh1bmtub3duKSByZXR1cm4geyBwcm9ibGVtOiBgJ3NwYXduJyBoYXMgYW4gdW5rbm93biBmaWVsZCBcIiR7dW5rbm93bn1cImAgfTtcbiAgZm9yIChjb25zdCBmaWVsZCBvZiBbXCJmb3JFYWNoXCIsIFwia2V5XCIsIFwicHJvY2Vzc1wiXSBhcyBjb25zdCkge1xuICAgIGlmICh0eXBlb2YgcltmaWVsZF0gIT09IFwic3RyaW5nXCIgfHwgIShyW2ZpZWxkXSBhcyBzdHJpbmcpLnRyaW0oKSkge1xuICAgICAgcmV0dXJuIHsgcHJvYmxlbTogYCdzcGF3bi4ke2ZpZWxkfScgbXVzdCBiZSBhIG5vbi1lbXB0eSBzdHJpbmdgIH07XG4gICAgfVxuICB9XG4gIGZvciAoY29uc3QgZmllbGQgb2YgW1wic2tpcElmXCIsIFwiaW50b1wiXSBhcyBjb25zdCkge1xuICAgIGlmIChyW2ZpZWxkXSAhPT0gdW5kZWZpbmVkICYmICh0eXBlb2YgcltmaWVsZF0gIT09IFwic3RyaW5nXCIgfHwgIShyW2ZpZWxkXSBhcyBzdHJpbmcpLnRyaW0oKSkpIHtcbiAgICAgIHJldHVybiB7IHByb2JsZW06IGAnc3Bhd24uJHtmaWVsZH0nIG11c3QgYmUgYSBub24tZW1wdHkgc3RyaW5nYCB9O1xuICAgIH1cbiAgfVxuICBpZiAoci5wYXJhbWV0ZXJzICE9PSB1bmRlZmluZWQgJiYgIWlzU3RyaW5nTWFwKHIucGFyYW1ldGVycykpIHtcbiAgICByZXR1cm4geyBwcm9ibGVtOiBcIidzcGF3bi5wYXJhbWV0ZXJzJyBtdXN0IGJlIHsgPHBhcmFtZXRlcj46IDxleHByZXNzaW9uPiB9XCIgfTtcbiAgfVxuICBjb25zdCB2YWx1ZTogVGFibGVTcGF3biA9IHtcbiAgICBmb3JFYWNoOiByLmZvckVhY2ggYXMgc3RyaW5nLFxuICAgIGtleTogci5rZXkgYXMgc3RyaW5nLFxuICAgIHByb2Nlc3M6IHIucHJvY2VzcyBhcyBzdHJpbmcsXG4gIH07XG4gIGlmIChyLnBhcmFtZXRlcnMgIT09IHVuZGVmaW5lZClcbiAgICB2YWx1ZS5wYXJhbWV0ZXJzID0geyAuLi4oci5wYXJhbWV0ZXJzIGFzIFJlY29yZDxzdHJpbmcsIHN0cmluZz4pIH07XG4gIGlmIChyLnNraXBJZiAhPT0gdW5kZWZpbmVkKSB2YWx1ZS5za2lwSWYgPSByLnNraXBJZiBhcyBzdHJpbmc7XG4gIGlmIChyLmludG8gIT09IHVuZGVmaW5lZCkgdmFsdWUuaW50byA9IHIuaW50byBhcyBzdHJpbmc7XG4gIHJldHVybiB7IHZhbHVlIH07XG59XG5cbi8qKiBBIHRhYmxlIGxlYWYncyBgd3JpdGVgIGxpc3QsIHdlbGwgZm9ybWVkLCBvciB3aHkgaXQgaXMgbm90LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZVRhYmxlV3JpdGVzKHJhdzogdW5rbm93bik6IHsgdmFsdWU/OiBUYWJsZVdyaXRlW107IHByb2JsZW0/OiBzdHJpbmcgfSB7XG4gIGlmICghQXJyYXkuaXNBcnJheShyYXcpKSB7XG4gICAgcmV0dXJuIHsgcHJvYmxlbTogXCInd3JpdGUnIG11c3QgYmUgYSBsaXN0IG9mIHsgcGF0aCwgY29udGVudCwgd2hlbj8sIHNoYXJlZD8gfVwiIH07XG4gIH1cbiAgY29uc3QgdmFsdWU6IFRhYmxlV3JpdGVbXSA9IFtdO1xuICBmb3IgKGNvbnN0IFtpLCBlbnRyeV0gb2YgcmF3LmVudHJpZXMoKSkge1xuICAgIGlmICh0eXBlb2YgZW50cnkgIT09IFwib2JqZWN0XCIgfHwgZW50cnkgPT09IG51bGwgfHwgQXJyYXkuaXNBcnJheShlbnRyeSkpIHtcbiAgICAgIHJldHVybiB7IHByb2JsZW06IGB3cml0ZVske2l9XSBtdXN0IGJlIGFuIG9iamVjdCB7IHBhdGgsIGNvbnRlbnQsIHdoZW4/LCBzaGFyZWQ/IH1gIH07XG4gICAgfVxuICAgIGNvbnN0IGUgPSBlbnRyeSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgICBjb25zdCB1bmtub3duID0gT2JqZWN0LmtleXMoZSkuZmluZCgoaykgPT4gIVdSSVRFX0ZJRUxEUy5oYXMoaykpO1xuICAgIGlmICh1bmtub3duKSByZXR1cm4geyBwcm9ibGVtOiBgd3JpdGVbJHtpfV0gaGFzIGFuIHVua25vd24gZmllbGQgXCIke3Vua25vd259XCJgIH07XG4gICAgZm9yIChjb25zdCBmaWVsZCBvZiBbXCJwYXRoXCIsIFwiY29udGVudFwiXSBhcyBjb25zdCkge1xuICAgICAgaWYgKHR5cGVvZiBlW2ZpZWxkXSAhPT0gXCJzdHJpbmdcIiB8fCAhKGVbZmllbGRdIGFzIHN0cmluZykudHJpbSgpKSB7XG4gICAgICAgIHJldHVybiB7IHByb2JsZW06IGB3cml0ZVske2l9XS4ke2ZpZWxkfSBtdXN0IGJlIGEgbm9uLWVtcHR5IHN0cmluZyAoYW4gZXhwcmVzc2lvbilgIH07XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChlLndoZW4gIT09IHVuZGVmaW5lZCAmJiAodHlwZW9mIGUud2hlbiAhPT0gXCJzdHJpbmdcIiB8fCAhZS53aGVuLnRyaW0oKSkpIHtcbiAgICAgIHJldHVybiB7IHByb2JsZW06IGB3cml0ZVske2l9XS53aGVuIG11c3QgYmUgYSBub24tZW1wdHkgc3RyaW5nIChhbiBleHByZXNzaW9uKWAgfTtcbiAgICB9XG4gICAgaWYgKGUuc2hhcmVkICE9PSB1bmRlZmluZWQgJiYgdHlwZW9mIGUuc2hhcmVkICE9PSBcImJvb2xlYW5cIikge1xuICAgICAgcmV0dXJuIHsgcHJvYmxlbTogYHdyaXRlWyR7aX1dLnNoYXJlZCBtdXN0IGJlIHRydWUgb3IgZmFsc2VgIH07XG4gICAgfVxuICAgIGNvbnN0IHc6IFRhYmxlV3JpdGUgPSB7IHBhdGg6IGUucGF0aCBhcyBzdHJpbmcsIGNvbnRlbnQ6IGUuY29udGVudCBhcyBzdHJpbmcgfTtcbiAgICBpZiAoZS53aGVuICE9PSB1bmRlZmluZWQpIHcud2hlbiA9IGUud2hlbiBhcyBzdHJpbmc7XG4gICAgaWYgKGUuc2hhcmVkID09PSB0cnVlKSB3LnNoYXJlZCA9IHRydWU7XG4gICAgdmFsdWUucHVzaCh3KTtcbiAgfVxuICByZXR1cm4geyB2YWx1ZSB9O1xufVxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIFRoZSBmdW5jdGlvbnNcblxuLyoqIExvd2VyIGNhc2UsIHdpdGggcnVucyBvZiB3aGl0ZXNwYWNlIGFuZCBwdW5jdHVhdGlvbiBjb2xsYXBzZWQgdG8gb25lIHNwYWNlLCB0cmltbWVkLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZVRleHQodGV4dDogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHRleHRcbiAgICAudG9Mb3dlckNhc2UoKVxuICAgIC5yZXBsYWNlKC9bXFxzXFxwe1B9XFxwe1N9XSsvZ3UsIFwiIFwiKVxuICAgIC50cmltKCk7XG59XG5cbi8qKiBUaGUgbGluZXMgb2YgYSB0ZXh0IChgXFxuYCBvciBgXFxyXFxuYCkuICovXG5leHBvcnQgZnVuY3Rpb24gdGV4dExpbmVzKHRleHQ6IHN0cmluZyk6IHN0cmluZ1tdIHtcbiAgcmV0dXJuIHRleHQuc3BsaXQoL1xccj9cXG4vKTtcbn1cblxuLyoqIFdoZXRoZXIgYSBNYXJrZG93biB0ZXh0IGhhcyBhIGhlYWRpbmcgKGFueSBsZXZlbCkgd2hvc2UgdGV4dCBpcyBgaGVhZGluZ2AsIGxvb3NlbHkgY29tcGFyZWQuICovXG5leHBvcnQgZnVuY3Rpb24gaGFzTWFya2Rvd25IZWFkaW5nKHRleHQ6IHN0cmluZywgaGVhZGluZzogc3RyaW5nKTogYm9vbGVhbiB7XG4gIGNvbnN0IHdhbnRlZCA9IG5vcm1hbGl6ZVRleHQoaGVhZGluZy5yZXBsYWNlKC9eXFxzKiMrXFxzKi8sIFwiXCIpKTtcbiAgZm9yIChjb25zdCBsaW5lIG9mIHRleHRMaW5lcyh0ZXh0KSkge1xuICAgIGNvbnN0IG0gPSAvXiB7MCwzfSN7MSw2fVsgXFx0XSsoLio/KVsgXFx0XSojKlsgXFx0XSokLy5leGVjKGxpbmUpO1xuICAgIGlmIChtICYmIG5vcm1hbGl6ZVRleHQobVsxXSkgPT09IHdhbnRlZCkgcmV0dXJuIHRydWU7XG4gIH1cbiAgcmV0dXJuIGZhbHNlO1xufVxuXG4vKiogVGhlIGZ1bmN0aW9ucyBhbiBleHByZXNzaW9uIG1heSBjYWxsIGJlc2lkZXMgQ0VMJ3Mgb3duLCB3aXRoIHRoZWlyIHNpZ25hdHVyZXMuICovXG5leHBvcnQgY29uc3QgVEFCTEVfRlVOQ1RJT05TOiBSZWNvcmQ8c3RyaW5nLCB7IHNpZ25hdHVyZTogc3RyaW5nOyBkZXNjcmlwdGlvbjogc3RyaW5nIH0+ID0ge1xuICBub3JtYWxpemU6IHtcbiAgICBzaWduYXR1cmU6IFwibm9ybWFsaXplKHN0cmluZyk6IHN0cmluZ1wiLFxuICAgIGRlc2NyaXB0aW9uOiBcImxvd2VyIGNhc2UsIHJ1bnMgb2Ygd2hpdGVzcGFjZSBhbmQgcHVuY3R1YXRpb24gY29sbGFwc2VkIHRvIG9uZSBzcGFjZSwgdHJpbW1lZFwiLFxuICB9LFxuICBjb250YWluc0xvb3NlOiB7XG4gICAgc2lnbmF0dXJlOiBcImNvbnRhaW5zTG9vc2Uoc3RyaW5nLCBzdHJpbmcpOiBib29sXCIsXG4gICAgZGVzY3JpcHRpb246IFwid2hldGhlciBub3JtYWxpemUoYSkgY29udGFpbnMgbm9ybWFsaXplKGIpXCIsXG4gIH0sXG4gIHBhcnNlOiB7IHNpZ25hdHVyZTogXCJwYXJzZShzdHJpbmcpOiBkeW5cIiwgZGVzY3JpcHRpb246IFwidGhlIHZhbHVlIG9mIGEgSlNPTiB0ZXh0XCIgfSxcbiAgbGluZXM6IHsgc2lnbmF0dXJlOiBcImxpbmVzKHN0cmluZyk6IGxpc3Q8c3RyaW5nPlwiLCBkZXNjcmlwdGlvbjogXCJ0aGUgbGluZXMgb2YgYSB0ZXh0XCIgfSxcbiAgaGFzSGVhZGluZzoge1xuICAgIHNpZ25hdHVyZTogXCJoYXNIZWFkaW5nKHN0cmluZywgc3RyaW5nKTogYm9vbFwiLFxuICAgIGRlc2NyaXB0aW9uOiBcIndoZXRoZXIgYSBNYXJrZG93biB0ZXh0IGhhcyBhIGhlYWRpbmcgb2YgdGhhdCB0ZXh0IChhbnkgbGV2ZWwsIGxvb3NlbHkpXCIsXG4gIH0sXG4gIHRyaW06IHtcbiAgICBzaWduYXR1cmU6IFwidHJpbShzdHJpbmcpOiBzdHJpbmdcIixcbiAgICBkZXNjcmlwdGlvbjogXCJ0aGUgdGV4dCB3aXRob3V0IGxlYWRpbmcgYW5kIHRyYWlsaW5nIHdoaXRlc3BhY2VcIixcbiAgfSxcbiAgam9pbjoge1xuICAgIHNpZ25hdHVyZTogXCJqb2luKGxpc3Q8ZHluPiwgc3RyaW5nKTogc3RyaW5nXCIsXG4gICAgZGVzY3JpcHRpb246IFwidGhlIGl0ZW1zIGFzIHRleHQgKG51bWJlcnMgYW5kIGJvb2xlYW5zIHdyaXR0ZW4gb3V0KSwgdGhlIHNlcGFyYXRvciBiZXR3ZWVuXCIsXG4gIH0sXG4gIHNsdWc6IHtcbiAgICBzaWduYXR1cmU6IFwic2x1ZyhzdHJpbmcpOiBzdHJpbmdcIixcbiAgICBkZXNjcmlwdGlvbjogXCJub3JtYWxpemUocykgd2l0aCBpdHMgc3BhY2VzIGFzIGh5cGhlbnM6IGEgbmFtZSB1c2FibGUgaW4gYSBrZXkgb3IgYSBwYXRoXCIsXG4gIH0sXG4gIHNvcnRCeToge1xuICAgIHNpZ25hdHVyZTogXCJsaXN0PGR5bj4uc29ydEJ5KHN0cmluZyk6IGxpc3Q8ZHluPlwiLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ3RoZSBsaXN0IHNvcnRlZCBieSB0aGUgZmllbGQgaXRzIGFyZ3VtZW50IG5hbWVzIChhIGRvdHRlZCBwYXRoOyBcIlwiIHNvcnRzIHRoZSBpdGVtcyB0aGVtc2VsdmVzKSwgc3RhYmxlLCBhYnNlbnQgdmFsdWVzIGxhc3QnLFxuICB9LFxufTtcblxuLyoqIFRleHQgZm9yIGEgdmFsdWUgYW4gaW50ZXJwb2xhdGlvbiBvciBgam9pbmAgd3JpdGVzOiBzdHJpbmdzIGFzIHRoZXkgYXJlLCBudW1iZXJzIHdyaXR0ZW4gb3V0LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNlbFRleHQodmFsdWU6IHVua25vd24pOiBzdHJpbmcge1xuICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCB8fCB2YWx1ZSA9PT0gbnVsbCkgcmV0dXJuIFwiXCI7XG4gIGlmICh0eXBlb2YgdmFsdWUgPT09IFwic3RyaW5nXCIpIHJldHVybiB2YWx1ZTtcbiAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gXCJiaWdpbnRcIiB8fCB0eXBlb2YgdmFsdWUgPT09IFwibnVtYmVyXCIgfHwgdHlwZW9mIHZhbHVlID09PSBcImJvb2xlYW5cIikge1xuICAgIHJldHVybiBTdHJpbmcodmFsdWUpO1xuICB9XG4gIHJldHVybiBKU09OLnN0cmluZ2lmeShmcm9tQ2VsKHZhbHVlKSk7XG59XG5cbi8qKiBgZmllbGRgIChhIGRvdHRlZCBwYXRoKSBvZiBgaXRlbWA7IHRoZSBpdGVtIGl0c2VsZiBmb3IgXCJcIi4gKi9cbmZ1bmN0aW9uIGZpZWxkT2YoaXRlbTogdW5rbm93biwgZmllbGQ6IHN0cmluZyk6IHVua25vd24ge1xuICBpZiAoIWZpZWxkKSByZXR1cm4gaXRlbTtcbiAgbGV0IHZhbHVlOiB1bmtub3duID0gaXRlbTtcbiAgZm9yIChjb25zdCBwYXJ0IG9mIGZpZWxkLnNwbGl0KFwiLlwiKSkge1xuICAgIGlmICh2YWx1ZSBpbnN0YW5jZW9mIE1hcCkgdmFsdWUgPSB2YWx1ZS5nZXQocGFydCk7XG4gICAgZWxzZSBpZiAodHlwZW9mIHZhbHVlID09PSBcIm9iamVjdFwiICYmIHZhbHVlICE9PSBudWxsKSB7XG4gICAgICB2YWx1ZSA9ICh2YWx1ZSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilbcGFydF07XG4gICAgfSBlbHNlIHJldHVybiB1bmRlZmluZWQ7XG4gIH1cbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogT3JkZXJzIHR3byB2YWx1ZXM6IG51bWJlcnMgKGludCBvciBkb3VibGUpIGJ5IHZhbHVlLCBhbnl0aGluZyBlbHNlIGJ5IGl0cyB0ZXh0LiAqL1xuZnVuY3Rpb24gY29tcGFyZVZhbHVlcyhhOiB1bmtub3duLCBiOiB1bmtub3duKTogbnVtYmVyIHtcbiAgY29uc3QgYWJzZW50ID0gKHY6IHVua25vd24pID0+IHYgPT09IHVuZGVmaW5lZCB8fCB2ID09PSBudWxsO1xuICBpZiAoYWJzZW50KGEpIHx8IGFic2VudChiKSkgcmV0dXJuIGFic2VudChhKSA/IChhYnNlbnQoYikgPyAwIDogMSkgOiAtMTtcbiAgY29uc3QgbnVtZXJpYyA9ICh2OiB1bmtub3duKSA9PiB0eXBlb2YgdiA9PT0gXCJiaWdpbnRcIiB8fCB0eXBlb2YgdiA9PT0gXCJudW1iZXJcIjtcbiAgaWYgKG51bWVyaWMoYSkgJiYgbnVtZXJpYyhiKSkge1xuICAgIGNvbnN0IHggPSBOdW1iZXIoYSk7XG4gICAgY29uc3QgeSA9IE51bWJlcihiKTtcbiAgICByZXR1cm4geCA8IHkgPyAtMSA6IHggPiB5ID8gMSA6IDA7XG4gIH1cbiAgY29uc3QgeCA9IGNlbFRleHQoYSk7XG4gIGNvbnN0IHkgPSBjZWxUZXh0KGIpO1xuICByZXR1cm4geCA8IHkgPyAtMSA6IHggPiB5ID8gMSA6IDA7XG59XG5cbi8qKiBBIGxpc3Qgc29ydGVkIGJ5IGEgZmllbGQsIHN0YWJseS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzb3J0TGlzdEJ5KGxpc3Q6IHJlYWRvbmx5IHVua25vd25bXSwgZmllbGQ6IHN0cmluZyk6IHVua25vd25bXSB7XG4gIHJldHVybiBsaXN0XG4gICAgLm1hcCgoaXRlbSwgaSkgPT4gKHsgaXRlbSwgaSwga2V5OiBmaWVsZE9mKGl0ZW0sIGZpZWxkKSB9KSlcbiAgICAuc29ydCgoYSwgYikgPT4gY29tcGFyZVZhbHVlcyhhLmtleSwgYi5rZXkpIHx8IGEuaSAtIGIuaSlcbiAgICAubWFwKChlKSA9PiBlLml0ZW0pO1xufVxuXG5jb25zdCBIQU5ETEVSUzogUmVjb3JkPHN0cmluZywgKC4uLmFyZ3M6IG5ldmVyW10pID0+IHVua25vd24+ID0ge1xuICBub3JtYWxpemU6IChzOiBzdHJpbmcpID0+IG5vcm1hbGl6ZVRleHQocyksXG4gIGNvbnRhaW5zTG9vc2U6IChhOiBzdHJpbmcsIGI6IHN0cmluZykgPT4gbm9ybWFsaXplVGV4dChhKS5pbmNsdWRlcyhub3JtYWxpemVUZXh0KGIpKSxcbiAgcGFyc2U6IChzOiBzdHJpbmcpID0+IEpTT04ucGFyc2UocyksXG4gIGxpbmVzOiAoczogc3RyaW5nKSA9PiB0ZXh0TGluZXMocyksXG4gIGhhc0hlYWRpbmc6ICh0OiBzdHJpbmcsIGg6IHN0cmluZykgPT4gaGFzTWFya2Rvd25IZWFkaW5nKHQsIGgpLFxuICB0cmltOiAoczogc3RyaW5nKSA9PiBzLnRyaW0oKSxcbiAgam9pbjogKGxpc3Q6IHVua25vd25bXSwgc2VwYXJhdG9yOiBzdHJpbmcpID0+IGxpc3QubWFwKGNlbFRleHQpLmpvaW4oc2VwYXJhdG9yKSxcbiAgc2x1ZzogKHM6IHN0cmluZykgPT4gbm9ybWFsaXplVGV4dChzKS5yZXBsYWNlKC8gL2csIFwiLVwiKSxcbiAgc29ydEJ5OiAobGlzdDogdW5rbm93bltdLCBmaWVsZDogc3RyaW5nKSA9PiBzb3J0TGlzdEJ5KGxpc3QsIGZpZWxkKSxcbn07XG5cbmxldCBiYXNlOiBFbnZpcm9ubWVudCB8IHVuZGVmaW5lZDtcblxuLyoqIFRoZSBlbnZpcm9ubWVudCBldmVyeSBzdGF0ZSdzIHN0YXJ0cyBmcm9tOiBDRUwgd2l0aCB0aGUgdGFibGUgZnVuY3Rpb25zLiAqL1xuZnVuY3Rpb24gYmFzZUVudmlyb25tZW50KCk6IEVudmlyb25tZW50IHtcbiAgaWYgKGJhc2UpIHJldHVybiBiYXNlO1xuICBjb25zdCBlbnYgPSBuZXcgRW52aXJvbm1lbnQoe1xuICAgIHVubGlzdGVkVmFyaWFibGVzQXJlRHluOiBmYWxzZSxcbiAgICBob21vZ2VuZW91c0FnZ3JlZ2F0ZUxpdGVyYWxzOiBmYWxzZSxcbiAgICBsaW1pdHM6IHsgbWF4QXN0Tm9kZXM6IDQwMDAgfSxcbiAgfSk7XG4gIGZvciAoY29uc3QgW25hbWUsIGZdIG9mIE9iamVjdC5lbnRyaWVzKFRBQkxFX0ZVTkNUSU9OUykpIHtcbiAgICBlbnYucmVnaXN0ZXJGdW5jdGlvbihmLnNpZ25hdHVyZSwgSEFORExFUlNbbmFtZV0sIHsgZGVzY3JpcHRpb246IGYuZGVzY3JpcHRpb24gfSk7XG4gIH1cbiAgYmFzZSA9IGVudjtcbiAgcmV0dXJuIGVudjtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyBUeXBlcyBhbmQgdmFsdWVzXG5cbi8qKiBBIENFTCB0eXBlIGZvciBhIEpTT04gU2NoZW1hOiBhIHR5cGUgbmFtZSwgb3IgYSBzY2hlbWEgb2YgZmllbGRzIChhbiBvYmplY3Qgd2l0aCBwcm9wZXJ0aWVzKS4gKi9cbnR5cGUgQ2VsVHlwZSA9IHN0cmluZyB8IHsgW2ZpZWxkOiBzdHJpbmddOiBDZWxUeXBlIH07XG5cbi8qKiBUaGUgQ0VMIHR5cGUgb2YgdmFsdWVzIGBzY2hlbWFgIGRlc2NyaWJlczsgYGR5bmAgd2hlcmUgdGhlIGNoYXJ0IGdpdmVzIG5vbmUuICovXG5leHBvcnQgZnVuY3Rpb24gY2VsVHlwZU9mKHNjaGVtYTogSnNvblNjaGVtYSB8IHVuZGVmaW5lZCk6IENlbFR5cGUge1xuICBpZiAoIXNjaGVtYSB8fCB0eXBlb2Ygc2NoZW1hICE9PSBcIm9iamVjdFwiKSByZXR1cm4gXCJkeW5cIjtcbiAgbGV0IHR5cGUgPSBzY2hlbWEudHlwZTtcbiAgaWYgKCF0eXBlICYmIEFycmF5LmlzQXJyYXkoc2NoZW1hLmVudW0pICYmIHNjaGVtYS5lbnVtLmxlbmd0aCkge1xuICAgIGlmIChzY2hlbWEuZW51bS5ldmVyeSgodikgPT4gdHlwZW9mIHYgPT09IFwic3RyaW5nXCIpKSB0eXBlID0gXCJzdHJpbmdcIjtcbiAgICBlbHNlIGlmIChzY2hlbWEuZW51bS5ldmVyeSgodikgPT4gdHlwZW9mIHYgPT09IFwiYm9vbGVhblwiKSkgdHlwZSA9IFwiYm9vbGVhblwiO1xuICB9XG4gIHN3aXRjaCAodHlwZSkge1xuICAgIGNhc2UgXCJzdHJpbmdcIjpcbiAgICAgIHJldHVybiBcInN0cmluZ1wiO1xuICAgIGNhc2UgXCJpbnRlZ2VyXCI6XG4gICAgICByZXR1cm4gXCJpbnRcIjtcbiAgICBjYXNlIFwibnVtYmVyXCI6XG4gICAgICByZXR1cm4gXCJkb3VibGVcIjtcbiAgICBjYXNlIFwiYm9vbGVhblwiOlxuICAgICAgcmV0dXJuIFwiYm9vbFwiO1xuICAgIGNhc2UgXCJudWxsXCI6XG4gICAgICByZXR1cm4gXCJudWxsXCI7XG4gICAgY2FzZSBcImFycmF5XCI6IHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBjZWxUeXBlT2Yoc2NoZW1hLml0ZW1zKTtcbiAgICAgIC8vIExpc3RzIG9mIHR5cGVkIG9iamVjdHMgYXJlIG5vdCBjb252ZXJ0ZWQgZWxlbWVudCBieSBlbGVtZW50OiB0aGVpciBpdGVtcyBhcmUgbWFwcy5cbiAgICAgIHJldHVybiB0eXBlb2YgaXRlbSA9PT0gXCJzdHJpbmdcIiA/IGBsaXN0PCR7aXRlbX0+YCA6IFwibGlzdDxtYXA8c3RyaW5nLCBkeW4+PlwiO1xuICAgIH1cbiAgICBjYXNlIFwib2JqZWN0XCI6IHtcbiAgICAgIGNvbnN0IHByb3BzID0gc2NoZW1hLnByb3BlcnRpZXM7XG4gICAgICBpZiAoIXByb3BzIHx8ICFPYmplY3Qua2V5cyhwcm9wcykubGVuZ3RoKSByZXR1cm4gXCJtYXA8c3RyaW5nLCBkeW4+XCI7XG4gICAgICBjb25zdCBvdXQ6IFJlY29yZDxzdHJpbmcsIENlbFR5cGU+ID0ge307XG4gICAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhwcm9wcykpIG91dFtrXSA9IGNlbFR5cGVPZih2KTtcbiAgICAgIHJldHVybiBvdXQ7XG4gICAgfVxuICAgIGRlZmF1bHQ6XG4gICAgICByZXR1cm4gXCJkeW5cIjtcbiAgfVxufVxuXG4vKiogVGhlIG5hbWUgb2YgYSBDRUwgdHlwZSwgYXMgdGhlIGNoZWNrZXIgd3JpdGVzIGl0IChvYmplY3RzIGFzIG1hcHMpLiAqL1xuY29uc3QgdHlwZU5hbWUgPSAodDogQ2VsVHlwZSkgPT4gKHR5cGVvZiB0ID09PSBcInN0cmluZ1wiID8gdCA6IFwibWFwPHN0cmluZywgZHluPlwiKTtcblxuLyoqIFdoZXRoZXIgYSB2YWx1ZSBvZiBDRUwgdHlwZSBgYWN0dWFsYCBtYXkgYmUgYXNzaWduZWQgdG8gYSB2YXJpYWJsZSBvZiB0eXBlIGBleHBlY3RlZGAuICovXG5leHBvcnQgZnVuY3Rpb24gYXNzaWduYWJsZShhY3R1YWw6IHN0cmluZywgZXhwZWN0ZWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBpZiAoYWN0dWFsID09PSBcImR5blwiIHx8IGV4cGVjdGVkID09PSBcImR5blwiIHx8IGFjdHVhbCA9PT0gZXhwZWN0ZWQpIHJldHVybiB0cnVlO1xuICBpZiAoZXhwZWN0ZWQgPT09IFwiZG91YmxlXCIgJiYgYWN0dWFsID09PSBcImludFwiKSByZXR1cm4gdHJ1ZTtcbiAgaWYgKGFjdHVhbCA9PT0gXCJudWxsXCIpIHJldHVybiB0cnVlO1xuICBjb25zdCBoZWFkID0gKHQ6IHN0cmluZykgPT4gKHQuc3RhcnRzV2l0aChcIiRcIikgPyBcIm1hcFwiIDogdC5yZXBsYWNlKC88LiokLywgXCJcIikpO1xuICBpZiAoaGVhZChleHBlY3RlZCkgPT09IFwibGlzdFwiICYmIGhlYWQoYWN0dWFsKSA9PT0gXCJsaXN0XCIpIHJldHVybiB0cnVlO1xuICBpZiAoaGVhZChleHBlY3RlZCkgPT09IFwibWFwXCIgJiYgaGVhZChhY3R1YWwpID09PSBcIm1hcFwiKSByZXR1cm4gdHJ1ZTtcbiAgcmV0dXJuIGZhbHNlO1xufVxuXG4vKipcbiAqIEEgSlNPTiB2YWx1ZSBhcyBhbiBleHByZXNzaW9uIHNlZXMgaXQsIGJ5IGl0cyBzY2hlbWE6IGBpbnRlZ2VyYCBudW1iZXJzIGJlY29tZSBCaWdJbnQgKENFTFxuICogYGludGApOyBgdW5kZWZpbmVkYCBlbnRyaWVzIGFyZSBkcm9wcGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gdG9DZWwodmFsdWU6IHVua25vd24sIHNjaGVtYT86IEpzb25TY2hlbWEpOiB1bmtub3duIHtcbiAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQgfHwgdmFsdWUgPT09IG51bGwpIHJldHVybiB2YWx1ZTtcbiAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gXCJudW1iZXJcIikge1xuICAgIHJldHVybiBzY2hlbWE/LnR5cGUgPT09IFwiaW50ZWdlclwiICYmIE51bWJlci5pc1NhZmVJbnRlZ2VyKHZhbHVlKSA/IEJpZ0ludCh2YWx1ZSkgOiB2YWx1ZTtcbiAgfVxuICBpZiAoQXJyYXkuaXNBcnJheSh2YWx1ZSkpIHtcbiAgICByZXR1cm4gdmFsdWUuZmlsdGVyKCh2KSA9PiB2ICE9PSB1bmRlZmluZWQpLm1hcCgodikgPT4gdG9DZWwodiwgc2NoZW1hPy5pdGVtcykpO1xuICB9XG4gIGlmICh0eXBlb2YgdmFsdWUgPT09IFwib2JqZWN0XCIpIHtcbiAgICBjb25zdCBvdXQ6IFJlY29yZDxzdHJpbmcsIHVua25vd24+ID0ge307XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXModmFsdWUgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiA9PT0gdW5kZWZpbmVkKSBjb250aW51ZTtcbiAgICAgIG91dFtrXSA9IHRvQ2VsKHYsIHNjaGVtYT8ucHJvcGVydGllcz8uW2tdKTtcbiAgICB9XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBBIENFTCByZXN1bHQgYXMgSlNPTjogQmlnSW50IGFzIG51bWJlcnMsIG1hcHMgYW5kIHR5cGVkIG9iamVjdHMgYXMgcGxhaW4gb2JqZWN0cy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmcm9tQ2VsKHZhbHVlOiB1bmtub3duKTogdW5rbm93biB7XG4gIGlmICh0eXBlb2YgdmFsdWUgPT09IFwiYmlnaW50XCIpIHJldHVybiBOdW1iZXIodmFsdWUpO1xuICBpZiAodmFsdWUgPT09IG51bGwgfHwgdHlwZW9mIHZhbHVlICE9PSBcIm9iamVjdFwiKSByZXR1cm4gdmFsdWU7XG4gIGlmIChBcnJheS5pc0FycmF5KHZhbHVlKSkgcmV0dXJuIHZhbHVlLm1hcChmcm9tQ2VsKTtcbiAgaWYgKHZhbHVlIGluc3RhbmNlb2YgTWFwKSB7XG4gICAgY29uc3Qgb3V0OiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHt9O1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIHZhbHVlKSBvdXRbU3RyaW5nKGspXSA9IGZyb21DZWwodik7XG4gICAgcmV0dXJuIG91dDtcbiAgfVxuICBpZiAodmFsdWUgaW5zdGFuY2VvZiBVaW50OEFycmF5KSByZXR1cm4gQXJyYXkuZnJvbSh2YWx1ZSk7XG4gIGNvbnN0IG91dDogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7fTtcbiAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXModmFsdWUgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSBvdXRba10gPSBmcm9tQ2VsKHYpO1xuICByZXR1cm4gb3V0O1xufVxuXG4vKiogVGhlIGZpcnN0IGxpbmUgb2YgYSBDRUwgZXJyb3IsIG9yIGl0cyB3aG9sZSB0ZXh0IHdpdGggdGhlIGNhcmV0IGxpbmVzLiAqL1xuY29uc3QgZXJyb3JUZXh0ID0gKGVycm9yOiB1bmtub3duKSA9PiB7XG4gIGNvbnN0IHRleHQgPSAoZXJyb3IgYXMgRXJyb3IpPy5tZXNzYWdlID8/IFN0cmluZyhlcnJvcik7XG4gIHJldHVybiB0ZXh0LnRyaW0oKTtcbn07XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gV2hhdCBhbiBleHByZXNzaW9uIHJlYWRzXG5cbi8qKiBUaGUgbmFtZXMgYW4gZXhwcmVzc2lvbidzIGVudmlyb25tZW50IGhvbGRzLiAqL1xuZXhwb3J0IGNvbnN0IFRBQkxFX1JPT1RTID0gW1xuICBcInZhcnNcIixcbiAgXCJwYXJhbXNcIixcbiAgXCJvdXRwdXRzXCIsXG4gIFwiZmlsZXNcIixcbiAgXCJmb3Jtc1wiLFxuICBcImNoaWxkcmVuXCIsXG4gIFwic3RhdGVcIixcbiAgXCJjb25zdGFudHNcIixcbiAgXCJzaGFyZWRcIixcbl0gYXMgY29uc3Q7XG5cbmV4cG9ydCB0eXBlIFRhYmxlUm9vdCA9ICh0eXBlb2YgVEFCTEVfUk9PVFMpW251bWJlcl07XG5cbi8qKiBXaGF0IGFuIGV4cHJlc3Npb24gcmVhZHM6IHRoZSByb290cyBpdCB1c2VzLCB0aGUgdmFyaWFibGVzIGFuZCBwYXJhbWV0ZXJzLCBmaWxlIGxpdGVyYWxzLiAqL1xuZXhwb3J0IHR5cGUgRXhwcmVzc2lvblJlYWRzID0ge1xuICByb290czogU2V0PFRhYmxlUm9vdD47XG4gIC8qKiBgdmFycy48bmFtZT5gIGFuZCBgdmFyc1tcIjxuYW1lPlwiXWA7IGAqYCB3aGVuIGl0IHJlYWRzIHRoZW0gYnkgYSBjb21wdXRlZCBuYW1lLiAqL1xuICB2YXJzOiBTZXQ8c3RyaW5nPjtcbiAgcGFyYW1zOiBTZXQ8c3RyaW5nPjtcbiAgLyoqIFRoZSBsaXRlcmFsIHBhdGhzIG9mIGBmaWxlc1tcIjxwYXRoPlwiXWAuICovXG4gIGZpbGVzOiBTZXQ8c3RyaW5nPjtcbiAgLyoqIFRoZSBsaXRlcmFsIHBhdGhzIG9mIGBzaGFyZWRbXCI8cGF0aD5cIl1gOyBgKmAgd2hlbiBvbmUgaXMgY29tcHV0ZWQuICovXG4gIHNoYXJlZDogU2V0PHN0cmluZz47XG59O1xuXG5leHBvcnQgZnVuY3Rpb24gZW1wdHlSZWFkcygpOiBFeHByZXNzaW9uUmVhZHMge1xuICByZXR1cm4ge1xuICAgIHJvb3RzOiBuZXcgU2V0KCksXG4gICAgdmFyczogbmV3IFNldCgpLFxuICAgIHBhcmFtczogbmV3IFNldCgpLFxuICAgIGZpbGVzOiBuZXcgU2V0KCksXG4gICAgc2hhcmVkOiBuZXcgU2V0KCksXG4gIH07XG59XG5cbmNvbnN0IGlzTm9kZSA9ICh4OiB1bmtub3duKTogeCBpcyBBU1ROb2RlID0+XG4gIHR5cGVvZiB4ID09PSBcIm9iamVjdFwiICYmIHggIT09IG51bGwgJiYgdHlwZW9mICh4IGFzIHsgb3A/OiB1bmtub3duIH0pLm9wID09PSBcInN0cmluZ1wiO1xuXG4vKiogQWRkcyB3aGF0IGBub2RlYCByZWFkcyB0byBgcmVhZHNgLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbGxlY3RSZWFkcyhub2RlOiBBU1ROb2RlLCByZWFkczogRXhwcmVzc2lvblJlYWRzKTogdm9pZCB7XG4gIGNvbnN0IHJvb3RPZiA9IChuOiB1bmtub3duKTogVGFibGVSb290IHwgdW5kZWZpbmVkID0+XG4gICAgaXNOb2RlKG4pICYmIG4ub3AgPT09IFwiaWRcIiAmJiAoVEFCTEVfUk9PVFMgYXMgcmVhZG9ubHkgc3RyaW5nW10pLmluY2x1ZGVzKG4uYXJncyBhcyBzdHJpbmcpXG4gICAgICA/IChuLmFyZ3MgYXMgVGFibGVSb290KVxuICAgICAgOiB1bmRlZmluZWQ7XG4gIGNvbnN0IG5hbWVkID0gKHJvb3Q6IFRhYmxlUm9vdCwgbmFtZTogc3RyaW5nIHwgdW5kZWZpbmVkKSA9PiB7XG4gICAgcmVhZHMucm9vdHMuYWRkKHJvb3QpO1xuICAgIGNvbnN0IHNldCA9IHJvb3QgPT09IFwidmFyc1wiID8gcmVhZHMudmFycyA6IHJvb3QgPT09IFwicGFyYW1zXCIgPyByZWFkcy5wYXJhbXMgOiB1bmRlZmluZWQ7XG4gICAgaWYgKHNldCkgc2V0LmFkZChuYW1lID8/IFwiKlwiKTtcbiAgICBpZiAocm9vdCA9PT0gXCJmaWxlc1wiICYmIG5hbWUgIT09IHVuZGVmaW5lZCkgcmVhZHMuZmlsZXMuYWRkKG5hbWUpO1xuICAgIGlmIChyb290ID09PSBcInNoYXJlZFwiKSByZWFkcy5zaGFyZWQuYWRkKG5hbWUgPz8gXCIqXCIpO1xuICB9O1xuICBjb25zdCB3YWxrID0gKG46IHVua25vd24pOiB2b2lkID0+IHtcbiAgICBpZiAoQXJyYXkuaXNBcnJheShuKSkge1xuICAgICAgZm9yIChjb25zdCB4IG9mIG4pIHdhbGsoeCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghaXNOb2RlKG4pKSByZXR1cm47XG4gICAgaWYgKG4ub3AgPT09IFwiaWRcIikge1xuICAgICAgY29uc3Qgcm9vdCA9IHJvb3RPZihuKTtcbiAgICAgIGlmIChyb290KSBuYW1lZChyb290LCB1bmRlZmluZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobi5vcCA9PT0gXCIuXCIgfHwgbi5vcCA9PT0gXCIuP1wiKSB7XG4gICAgICBjb25zdCBbdGFyZ2V0LCBmaWVsZF0gPSBuLmFyZ3MgYXMgW0FTVE5vZGUsIHN0cmluZ107XG4gICAgICBjb25zdCByb290ID0gcm9vdE9mKHRhcmdldCk7XG4gICAgICBpZiAocm9vdCkge1xuICAgICAgICBuYW1lZChyb290LCByb290ID09PSBcImZpbGVzXCIgfHwgcm9vdCA9PT0gXCJzaGFyZWRcIiA/IHVuZGVmaW5lZCA6IGZpZWxkKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgd2Fsayh0YXJnZXQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobi5vcCA9PT0gXCJbXVwiIHx8IG4ub3AgPT09IFwiWz9dXCIpIHtcbiAgICAgIGNvbnN0IFt0YXJnZXQsIGluZGV4XSA9IG4uYXJncyBhcyBbQVNUTm9kZSwgQVNUTm9kZV07XG4gICAgICBjb25zdCByb290ID0gcm9vdE9mKHRhcmdldCk7XG4gICAgICBpZiAocm9vdCAmJiBpc05vZGUoaW5kZXgpICYmIGluZGV4Lm9wID09PSBcInZhbHVlXCIgJiYgdHlwZW9mIGluZGV4LmFyZ3MgPT09IFwic3RyaW5nXCIpIHtcbiAgICAgICAgbmFtZWQocm9vdCwgaW5kZXguYXJncyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHdhbGsodGFyZ2V0KTtcbiAgICAgIHdhbGsoaW5kZXgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobi5vcCA9PT0gXCJ2YWx1ZVwiKSByZXR1cm47XG4gICAgd2FsayhuLmFyZ3MgYXMgdW5rbm93bik7XG4gIH07XG4gIHdhbGsobm9kZSk7XG59XG5cbi8qKlxuICogVGhlIHN5bnRheCB0cmVlIG9mIGEgQ0VMIGV4cHJlc3Npb24gaW4gYSB0YWJsZSdzIGxhbmd1YWdlIChpdHMgZnVuY3Rpb25zIGtub3duKSwgdW5jaGVja2VkO1xuICogdW5kZWZpbmVkIHdoZW4gaXQgZG9lcyBub3QgcGFyc2UuIFdoYXQgcmVhZHMgd2hhdCAoZGVmaW5pdGlvbnMvc2NvcGVzLnRzKSB3YWxrcyBpdC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlRXhwcmVzc2lvbihzb3VyY2U6IHN0cmluZyk6IEFTVE5vZGUgfCB1bmRlZmluZWQge1xuICB0cnkge1xuICAgIHJldHVybiBiYXNlRW52aXJvbm1lbnQoKS5wYXJzZShzb3VyY2UpLmFzdDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgfVxufVxuXG4vKipcbiAqIFdoZXRoZXIgYG5vZGVgIHJlYWRzIGEgc2hhcmVkIGZpbGUgYnkgYSBjb21wdXRlZCBwYXRoOiBgc2hhcmVkWzxub3QgYSBsaXRlcmFsPl1gLCBvclxuICogYDxub3QgYSBsaXRlcmFsPiBpbiBzaGFyZWRgLiBBIGxpdGVyYWwgcGF0aCAoYHNoYXJlZFtcImEubWRcIl1gLCBgXCJhLm1kXCIgaW4gc2hhcmVkYCkgaXMgbm90LlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZWRTaGFyZWRSZWFkKG5vZGU6IEFTVE5vZGUpOiBib29sZWFuIHtcbiAgY29uc3QgaXNTaGFyZWQgPSAobjogdW5rbm93bikgPT4gaXNOb2RlKG4pICYmIG4ub3AgPT09IFwiaWRcIiAmJiBuLmFyZ3MgPT09IFwic2hhcmVkXCI7XG4gIGNvbnN0IGxpdGVyYWwgPSAobjogdW5rbm93bikgPT4gaXNOb2RlKG4pICYmIG4ub3AgPT09IFwidmFsdWVcIiAmJiB0eXBlb2Ygbi5hcmdzID09PSBcInN0cmluZ1wiO1xuICBjb25zdCB3YWxrID0gKG46IHVua25vd24pOiBib29sZWFuID0+IHtcbiAgICBpZiAoQXJyYXkuaXNBcnJheShuKSkgcmV0dXJuIG4uc29tZSh3YWxrKTtcbiAgICBpZiAoIWlzTm9kZShuKSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmIChuLm9wID09PSBcIltdXCIgfHwgbi5vcCA9PT0gXCJbP11cIikge1xuICAgICAgY29uc3QgW3RhcmdldCwgaW5kZXhdID0gbi5hcmdzIGFzIFtBU1ROb2RlLCBBU1ROb2RlXTtcbiAgICAgIGlmIChpc1NoYXJlZCh0YXJnZXQpICYmICFsaXRlcmFsKGluZGV4KSkgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIGlmIChuLm9wID09PSBcImluXCIpIHtcbiAgICAgIGNvbnN0IFtsZWZ0LCByaWdodF0gPSBuLmFyZ3MgYXMgW0FTVE5vZGUsIEFTVE5vZGVdO1xuICAgICAgaWYgKGlzU2hhcmVkKHJpZ2h0KSAmJiAhbGl0ZXJhbChsZWZ0KSkgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIGlmIChuLm9wID09PSBcInZhbHVlXCIgfHwgbi5vcCA9PT0gXCJpZFwiKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHdhbGsobi5hcmdzIGFzIHVua25vd24pO1xuICB9O1xuICByZXR1cm4gd2Fsayhub2RlKTtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyBUZW1wbGF0ZXM6IHRleHRzIHdpdGggYCR7PGNlbD59YCBpbnRlcnBvbGF0aW9uc1xuXG4vKiogV2hldGhlciBhIHRleHQgaGFzIGFuIGludGVycG9sYXRpb24gKGAke2AsIG5vdCBgJCR7YCkuICovXG5leHBvcnQgZnVuY3Rpb24gaGFzSW50ZXJwb2xhdGlvbih0ZXh0OiBzdHJpbmcpOiBib29sZWFuIHtcbiAgcmV0dXJuIC8oXnxbXiRdKVxcJFxcey8udGVzdCh0ZXh0KTtcbn1cblxuLyoqXG4gKiBBIHRleHQgd2l0aCBgJHs8Y2VsPn1gIGludGVycG9sYXRpb25zIGFzIGl0cyBwYXJ0czogbGl0ZXJhbCB0ZXh0IGFuZCB0aGUgZXhwcmVzc2lvbnMsIG9yIHdoeSBpdFxuICogZG9lcyBub3QgcGFyc2UgKGFuIGludGVycG9sYXRpb24gd2l0aG91dCBpdHMgYH1gKS4gYCQke2AgaXMgYSBsaXRlcmFsIGAke2AuIEFuIGV4cHJlc3Npb24gZW5kc1xuICogYXQgdGhlIGB9YCB0aGF0IGNsb3NlcyBpdCwgb3V0c2lkZSBpdHMgc3RyaW5ncyBhbmQgaXRzIG93biBicmFjZXMgKGEgbWFwIGxpdGVyYWwpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VUZW1wbGF0ZSh0ZXh0OiBzdHJpbmcpOiBBcnJheTxzdHJpbmcgfCB7IGV4cHJlc3Npb246IHN0cmluZyB9PiB8IHN0cmluZyB7XG4gIGNvbnN0IHBhcnRzOiBBcnJheTxzdHJpbmcgfCB7IGV4cHJlc3Npb246IHN0cmluZyB9PiA9IFtdO1xuICBsZXQgbGl0ZXJhbCA9IFwiXCI7XG4gIGxldCBpID0gMDtcbiAgd2hpbGUgKGkgPCB0ZXh0Lmxlbmd0aCkge1xuICAgIGlmICh0ZXh0LnN0YXJ0c1dpdGgoXCIkJHtcIiwgaSkpIHtcbiAgICAgIGxpdGVyYWwgKz0gXCIke1wiO1xuICAgICAgaSArPSAzO1xuICAgICAgY29udGludWU7XG4gICAgfVxuICAgIGlmICghdGV4dC5zdGFydHNXaXRoKFwiJHtcIiwgaSkpIHtcbiAgICAgIGxpdGVyYWwgKz0gdGV4dFtpKytdO1xuICAgICAgY29udGludWU7XG4gICAgfVxuICAgIGxldCBqID0gaSArIDI7XG4gICAgbGV0IGRlcHRoID0gMDtcbiAgICBsZXQgcXVvdGU6IHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICBmb3IgKDsgaiA8IHRleHQubGVuZ3RoOyBqKyspIHtcbiAgICAgIGNvbnN0IGMgPSB0ZXh0W2pdO1xuICAgICAgaWYgKHF1b3RlKSB7XG4gICAgICAgIGlmIChjID09PSBcIlxcXFxcIikgaisrO1xuICAgICAgICBlbHNlIGlmICh0ZXh0LnN0YXJ0c1dpdGgocXVvdGUsIGopKSB7XG4gICAgICAgICAgaiArPSBxdW90ZS5sZW5ndGggLSAxO1xuICAgICAgICAgIHF1b3RlID0gdW5kZWZpbmVkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgaWYgKGMgPT09ICdcIicgfHwgYyA9PT0gXCInXCIpIHtcbiAgICAgICAgcXVvdGUgPSB0ZXh0LnN0YXJ0c1dpdGgoYy5yZXBlYXQoMyksIGopID8gYy5yZXBlYXQoMykgOiBjO1xuICAgICAgICBqICs9IHF1b3RlLmxlbmd0aCAtIDE7XG4gICAgICB9IGVsc2UgaWYgKGMgPT09IFwie1wiKSBkZXB0aCsrO1xuICAgICAgZWxzZSBpZiAoYyA9PT0gXCJ9XCIpIHtcbiAgICAgICAgaWYgKGRlcHRoID09PSAwKSBicmVhaztcbiAgICAgICAgZGVwdGgtLTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGogPj0gdGV4dC5sZW5ndGgpIHJldHVybiBgdGhlIGludGVycG9sYXRpb24gYXQgJHtpfSBoYXMgbm8gY2xvc2luZyB9YDtcbiAgICBjb25zdCBleHByZXNzaW9uID0gdGV4dC5zbGljZShpICsgMiwgaikudHJpbSgpO1xuICAgIGlmICghZXhwcmVzc2lvbikgcmV0dXJuIGB0aGUgaW50ZXJwb2xhdGlvbiBhdCAke2l9IGlzIGVtcHR5YDtcbiAgICBpZiAobGl0ZXJhbCkgcGFydHMucHVzaChsaXRlcmFsKTtcbiAgICBsaXRlcmFsID0gXCJcIjtcbiAgICBwYXJ0cy5wdXNoKHsgZXhwcmVzc2lvbiB9KTtcbiAgICBpID0gaiArIDE7XG4gIH1cbiAgaWYgKGxpdGVyYWwpIHBhcnRzLnB1c2gobGl0ZXJhbCk7XG4gIHJldHVybiBwYXJ0cztcbn1cblxuLyoqIFdoZXRoZXIgdmFsdWVzIG9mIGEgQ0VMIHR5cGUgYXJlIHdyaXR0ZW4gYXMgdGV4dCBieSBhbiBpbnRlcnBvbGF0aW9uLiAqL1xuZnVuY3Rpb24gdGV4dHVhbCh0eXBlOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgcmV0dXJuICEvXihsaXN0fG1hcHxieXRlc3xcXCQpLy50ZXN0KHR5cGUpO1xufVxuXG4vKiogVGhlIHN0cmluZyBhIHBhcnNlZCBleHByZXNzaW9uIGlzLCB3aGVuIGl0IGlzIGEgc3RyaW5nIGxpdGVyYWwuICovXG5mdW5jdGlvbiBsaXRlcmFsU3RyaW5nKHBhcnNlZDogUGFyc2VSZXN1bHQpOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICBjb25zdCBhc3QgPSBwYXJzZWQuYXN0IGFzIHsgb3A/OiBzdHJpbmc7IGFyZ3M/OiB1bmtub3duIH07XG4gIHJldHVybiBhc3Qub3AgPT09IFwidmFsdWVcIiAmJiB0eXBlb2YgYXN0LmFyZ3MgPT09IFwic3RyaW5nXCIgPyBhc3QuYXJncyA6IHVuZGVmaW5lZDtcbn1cblxuLyoqIEEgY29tcGlsZWQgdGVtcGxhdGUncyB0ZXh0IG92ZXIgYSBjb250ZXh0LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlclRlbXBsYXRlKHBhcnRzOiBDb21waWxlZFRlbXBsYXRlLCBjdHg6IFJlY29yZDxzdHJpbmcsIHVua25vd24+KTogc3RyaW5nIHtcbiAgcmV0dXJuIHBhcnRzLm1hcCgocCkgPT4gKHR5cGVvZiBwID09PSBcInN0cmluZ1wiID8gcCA6IGNlbFRleHQocChjdHgpKSkpLmpvaW4oXCJcIik7XG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gQ29tcGlsaW5nIGEgc3RhdGUncyB0YWJsZVxuXG4vKiogQSBydWxlIHJlYWR5IHRvIHJ1bi4gKi9cbmV4cG9ydCB0eXBlIENvbXBpbGVkUnVsZSA9IHtcbiAgZXZlbnQ6IHN0cmluZztcbiAgd2hlbjogUGFyc2VSZXN1bHQ7XG4gIHNldDogQXJyYXk8W3N0cmluZywgUGFyc2VSZXN1bHRdPjtcbiAgcmVhc29uPzogUGFyc2VSZXN1bHQ7XG4gIG1lc3NhZ2U/OiBzdHJpbmc7XG59O1xuXG4vKiogQSBsZWFmJ3MgdGFibGUsIGNvbXBpbGVkOiB3aGF0IGl0cyBidWlsdC1pbiB0cmlnZ2VyIG5lZWRzLiAqL1xuZXhwb3J0IHR5cGUgQ29tcGlsZWRUYWJsZSA9IHtcbiAgc3RhdGU6IHN0cmluZztcbiAgLyoqIEFuIGFnZW50IHN0YXRlOiB3aGVuIG5vdGhpbmcgaG9sZHMsIGl0cyBhZ2VudCBpcyBzZW50IGJhY2sgKHJvdW5kcykgb3IgdGhlIHZpc2l0IGZhaWxzLiAqL1xuICBhZ2VudDogYm9vbGVhbjtcbiAgcnVsZXM6IENvbXBpbGVkUnVsZVtdO1xuICByb3VuZHM/OiB7IG1heDogbnVtYmVyOyBvbkV4aGF1c3RlZDogc3RyaW5nOyBldmVudDogc3RyaW5nOyBjb3VudGVyOiBzdHJpbmcgfTtcbiAgLyoqXG4gICAqIEEgZm9ybSBsZWFmJ3MgcmUtYXNrIChub3QgYW4gYWdlbnQgc3RhdGUpOiB3aGVuIG9uZSBvZiBgZm9ybXNgIGlzIGFuc3dlcmVkIG9yIGRlY2xpbmVkLCBub1xuICAgKiBmb3JtIG9mIHRoZSBsZWFmIGlzIG9wZW4gYW5kIG5vIHJ1bGUgaG9sZHMsIHRoZSBsZWFmIGlzIGVudGVyZWQgYWdhaW4gYnkgYGV2ZW50YCAoaXRzIGZvcm1zXG4gICAqIG9wZW4gYW5ldyksIHdpdGggdGhlIGZvcm0ncyByZWFzb24sIGNvdW50ZWQgaW4gYGNvdW50ZXJgOyBgcm91bmRzYCBib3VuZCBpdC5cbiAgICovXG4gIHJlYXNrPzogeyBldmVudDogc3RyaW5nOyBmb3Jtczogc3RyaW5nW107IHJlYXNvbnM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz47IGNvdW50ZXI6IHN0cmluZyB9O1xuICAvKiogVGhlIGtleXMgdGhlIHRyaWdnZXIgd2F0Y2hlcy4gKi9cbiAgd2F0Y2g6IERhdGFLZXlbXTtcbiAgLyoqIFRoZSBkZWNsYXJlZCBvdXRwdXQgdmFyaWFibGVzLCBpbnB1dCBhbmQgb3V0cHV0IGZpbGVzIChubyBwYXR0ZXJucyksIGFza3MuICovXG4gIG91dHB1dHM6IHN0cmluZ1tdO1xuICBwYXJhbXM6IHN0cmluZ1tdO1xuICBmaWxlczogc3RyaW5nW107XG4gIGFza3M6IHN0cmluZ1tdO1xuICAvKiogVGhlIHJvb3RzIHRoZSBleHByZXNzaW9ucyByZWFkLiAqL1xuICByb290czogU2V0PFRhYmxlUm9vdD47XG4gIC8qKiBUaGUgc2NoZW1hcyB2YWx1ZXMgYXJlIGNvbnZlcnRlZCBieSAoYGludGVnZXJgIGFzIEJpZ0ludCkuICovXG4gIHNjaGVtYXM6IHtcbiAgICB2YXJzOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPjtcbiAgICBvdXRwdXRzOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPjtcbiAgICBwYXJhbXM6IFJlY29yZDxzdHJpbmcsIEpzb25TY2hlbWE+O1xuICAgIGZvcm1zOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hIHwgdW5kZWZpbmVkPjtcbiAgfTtcbiAgY29uc3RhbnRzOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgLyoqIFdoYXQgdGhlIGVuZ2luZSBkb2VzIG9uIGVudHJ5IHdoZW4gdGhlIGxlYWYgaGFzIG5vIGhhbmRsZXI6IGl0cyBmb3Jtcywgc3Bhd25zLCB3cml0ZXMuICovXG4gIGVudHJ5OiBDb21waWxlZEVudHJ5O1xufTtcblxuLyoqIEEgdGV4dCB3aXRoIGAkezxjZWw+fWAgaW50ZXJwb2xhdGlvbnMsIGNvbXBpbGVkOiBsaXRlcmFsIHBhcnRzIGFuZCBleHByZXNzaW9ucy4gKi9cbmV4cG9ydCB0eXBlIENvbXBpbGVkVGVtcGxhdGUgPSBBcnJheTxzdHJpbmcgfCBQYXJzZVJlc3VsdD47XG5cbi8qKiBBIHRhYmxlIGxlYWYncyBlbnRyeSBhY3Rpb25zLCBjb21waWxlZC4gKi9cbmV4cG9ydCB0eXBlIENvbXBpbGVkRW50cnkgPSB7XG4gIC8qKiBUaGUgZm9ybXMgaXQgb3BlbnMsIGVhY2ggd2l0aCBpdHMgaW50ZXJwb2xhdGVkIG1lc3NhZ2UgYW5kIGZpZWxkIGRlc2NyaXB0aW9ucywgaXRzIGRlZmF1bHRzLiAqL1xuICBmb3JtczogQXJyYXk8e1xuICAgIGlkOiBzdHJpbmc7XG4gICAgbWVzc2FnZT86IENvbXBpbGVkVGVtcGxhdGU7XG4gICAgZmllbGRzOiBBcnJheTxbc3RyaW5nLCBDb21waWxlZFRlbXBsYXRlXT47XG4gICAgZGVmYXVsdHM6IEFycmF5PFtzdHJpbmcsIFBhcnNlUmVzdWx0XT47XG4gIH0+O1xuICBzcGF3bj86IHtcbiAgICBmb3JFYWNoOiBQYXJzZVJlc3VsdDtcbiAgICBrZXk6IFBhcnNlUmVzdWx0O1xuICAgIHByb2Nlc3M6IHN0cmluZztcbiAgICBwYXJhbWV0ZXJzOiBBcnJheTxbc3RyaW5nLCBQYXJzZVJlc3VsdF0+O1xuICAgIHNraXBJZj86IFBhcnNlUmVzdWx0O1xuICAgIGludG8/OiBzdHJpbmc7XG4gIH07XG4gIHdyaXRlczogQXJyYXk8e1xuICAgIHBhdGg6IFBhcnNlUmVzdWx0O1xuICAgIGNvbnRlbnQ6IFBhcnNlUmVzdWx0O1xuICAgIHdoZW4/OiBQYXJzZVJlc3VsdDtcbiAgICBzaGFyZWQ6IGJvb2xlYW47XG4gIH0+O1xuICAvKiogV2hldGhlciB0aGUgZW50cnkgcmVhZHMgYW55dGhpbmcgKHRoZSB3YXRjaGVzIGFuIGVudHJ5IGV2YWx1YXRpb24gcmVhZHMpLiAqL1xuICByb290czogU2V0PFRhYmxlUm9vdD47XG59O1xuXG4vKiogQSBwcm9ibGVtIHdpdGggYSB0YWJsZSdzIGV4cHJlc3Npb25zOiB3aGVyZSAoYGV2ZW50c1swXS53aGVuYCksIGFuZCB3aGF0LiAqL1xuZXhwb3J0IHR5cGUgVGFibGVQcm9ibGVtID0geyB3aGVyZTogc3RyaW5nOyBtZXNzYWdlOiBzdHJpbmcgfTtcblxuLyoqIFdoYXQgYSB0YWJsZSBpcyBjb21waWxlZCBhZ2FpbnN0LiAqL1xuZXhwb3J0IHR5cGUgVGFibGVTb3VyY2UgPSB7XG4gIC8qKiBUaGUgbGVhZi4gKi9cbiAgc3RhdGU6IFByb2Nlc3NTdGF0ZTtcbiAgLyoqIFdoZXRoZXIgaXQgaXMgYW4gYWdlbnQgc3RhdGUgKGl0IGhhcyBhIHByb21wdCkuICovXG4gIGFnZW50OiBib29sZWFuO1xuICAvKiogVGhlIHByb2Nlc3MncyBwYXJhbWV0ZXIgc2NoZW1hLiAqL1xuICBwYXJhbWV0ZXJzPzogSnNvblNjaGVtYTtcbiAgLyoqIFRoZSBzY2hlbWFzIHRoZSBjaGFydCBnaXZlcyB2YXJpYWJsZXMgKGJ5IG5hbWUpLCB3aGVyZXZlciBpdCBkZWNsYXJlcyB0aGVtLiAqL1xuICB2YXJpYWJsZXM/OiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPjtcbiAgLyoqIFRoZSByb290J3MgY29uc3RhbnRzLiAqL1xuICBjb25zdGFudHM/OiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbn07XG5cbi8qKiBUaGUgc2NoZW1hcyB0aGUgY2hhcnQgZ2l2ZXMgdmFyaWFibGVzLCBieSBuYW1lOiB0aGUgZmlyc3QgZGVjbGFyYXRpb24gd2l0aCBhIHNjaGVtYSB3aW5zLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNoYXJ0VmFyaWFibGVTY2hlbWFzKGNoYXJ0OiBQcm9jZXNzU3RhdGUpOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPiB7XG4gIGNvbnN0IG91dDogUmVjb3JkPHN0cmluZywgSnNvblNjaGVtYT4gPSB7fTtcbiAgY29uc3Qgd2FsayA9IChzOiBQcm9jZXNzU3RhdGUpID0+IHtcbiAgICBmb3IgKGNvbnN0IHNpZGUgb2YgW3Mub3V0cHV0cywgcy5pbnB1dHNdKSB7XG4gICAgICBmb3IgKGNvbnN0IHYgb2YgKHNpZGU/LnZhcmlhYmxlcyA/PyBbXSkgYXMgVmFyaWFibGVTcGVjW10pIHtcbiAgICAgICAgaWYgKHY/LnNjaGVtYSAmJiB0eXBlb2Ygdi5zY2hlbWEgPT09IFwib2JqZWN0XCIgJiYgISh2Lm5hbWUgaW4gb3V0KSkgb3V0W3YubmFtZV0gPSB2LnNjaGVtYTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBjaGlsZCBvZiBzLnN0YXRlcyA/PyBbXSkgaWYgKGNoaWxkICYmIHR5cGVvZiBjaGlsZCA9PT0gXCJvYmplY3RcIikgd2FsayhjaGlsZCk7XG4gIH07XG4gIHdhbGsoY2hhcnQpO1xuICByZXR1cm4gb3V0O1xufVxuXG5jb25zdCBzdHJpcFNsYXNoID0gKHBhdGg6IHN0cmluZykgPT4gcGF0aC5yZXBsYWNlKC9eXFwvKy8sIFwiXCIpO1xuXG4vKipcbiAqIENvbXBpbGVzIGEgbGVhZidzIHRhYmxlOiBhbiBlbnZpcm9ubWVudCB0eXBlZCBmcm9tIGl0cyBkZWNsYXJhdGlvbnMsIGV2ZXJ5IGV4cHJlc3Npb24gY2hlY2tlZFxuICogKGB3aGVuYCBhIGJvb2wsIGBzZXRgIHRoZSB2YXJpYWJsZSdzIHR5cGUsIGByZWFzb25gIGEgc3RyaW5nKSBhbmQgcGFyc2VkLCBhbmQgdGhlIHdhdGNoZXMgaXRzXG4gKiBleHByZXNzaW9ucyBuZWVkLiBXaXRoIHByb2JsZW1zLCB0aGUgdGFibGUgaXMgc3RpbGwgcmV0dXJuZWQgd2hlbiBldmVyeSBleHByZXNzaW9uIHBhcnNlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBpbGVUYWJsZShzb3VyY2U6IFRhYmxlU291cmNlKToge1xuICB0YWJsZT86IENvbXBpbGVkVGFibGU7XG4gIHByb2JsZW1zOiBUYWJsZVByb2JsZW1bXTtcbiAgLyoqIFRoZSBDRUwgdHlwZXMgb2YgdGhlIHNwYXduJ3MgcGFyYW1ldGVycywgYnkgbmFtZSAoQjIgY2hlY2tzIHRoZW0gYWdhaW5zdCB0aGUgY2hpbGQncykuICovXG4gIHNwYXduVHlwZXM/OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+O1xufSB7XG4gIGNvbnN0IHsgc3RhdGUsIGFnZW50IH0gPSBzb3VyY2U7XG4gIGNvbnN0IHByb2JsZW1zOiBUYWJsZVByb2JsZW1bXSA9IFtdO1xuICBjb25zdCBvdXRwdXRTcGVjcyA9ICgoc3RhdGUub3V0cHV0cz8udmFyaWFibGVzID8/IFtdKSBhcyBWYXJpYWJsZVNwZWNbXSkuZmlsdGVyKFxuICAgICh2KSA9PiB0eXBlb2Ygdj8ubmFtZSA9PT0gXCJzdHJpbmdcIixcbiAgKTtcbiAgY29uc3QgdmFyaWFibGVzID0geyAuLi4oc291cmNlLnZhcmlhYmxlcyA/PyB7fSkgfTtcbiAgY29uc3QgcGFyYW1TY2hlbWFzOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPiA9IHtcbiAgICAuLi4oc291cmNlLnBhcmFtZXRlcnM/LnByb3BlcnRpZXMgPz8ge30pLFxuICB9O1xuICBmb3IgKGNvbnN0IFtuYW1lLCBzY2hlbWFdIG9mIE9iamVjdC5lbnRyaWVzKHBhcmFtU2NoZW1hcykpIHZhcmlhYmxlc1tuYW1lXSA/Pz0gc2NoZW1hO1xuICBjb25zdCBvdXRwdXRTY2hlbWFzOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hPiA9IHt9O1xuICBmb3IgKGNvbnN0IHYgb2Ygb3V0cHV0U3BlY3MpIHtcbiAgICBjb25zdCBzY2hlbWEgPSB2LnNjaGVtYSA/PyB2YXJpYWJsZXNbdi5uYW1lXTtcbiAgICBpZiAoc2NoZW1hKSB7XG4gICAgICBvdXRwdXRTY2hlbWFzW3YubmFtZV0gPSBzY2hlbWE7XG4gICAgICB2YXJpYWJsZXNbdi5uYW1lXSA/Pz0gc2NoZW1hO1xuICAgIH1cbiAgfVxuICBjb25zdCBmaWxlcyA9IFtcbiAgICAuLi4oKHN0YXRlLmlucHV0cz8uZmlsZXMgPz8gW10pIGFzIEFycmF5PHsgcGF0aD86IHVua25vd24gfT4pLFxuICAgIC4uLigoc3RhdGUub3V0cHV0cz8uZmlsZXMgPz8gW10pIGFzIEFycmF5PHsgcGF0aD86IHVua25vd24gfT4pLFxuICBdXG4gICAgLm1hcCgoZikgPT4gZj8ucGF0aClcbiAgICAuZmlsdGVyKChwKTogcCBpcyBzdHJpbmcgPT4gdHlwZW9mIHAgPT09IFwic3RyaW5nXCIgJiYgIWlzUGF0aFBhdHRlcm4ocCkpXG4gICAgLm1hcChzdHJpcFNsYXNoKTtcbiAgY29uc3QgYXNrcyA9IChzdGF0ZS5hc2tzID8/IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB7IHNjaGVtYT86IEpzb25TY2hlbWEgfT47XG4gIGNvbnN0IGZvcm1TY2hlbWFzOiBSZWNvcmQ8c3RyaW5nLCBKc29uU2NoZW1hIHwgdW5kZWZpbmVkPiA9IHt9O1xuICBmb3IgKGNvbnN0IFtpZCwgYXNrXSBvZiBPYmplY3QuZW50cmllcyhhc2tzKSkgZm9ybVNjaGVtYXNbaWRdID0gYXNrPy5zY2hlbWE7XG4gIGNvbnN0IHNwYXduVHlwZXM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fTtcblxuICAvLyBUaGUgc3RhdGUncyBlbnZpcm9ubWVudC5cbiAgY29uc3QgZW52ID0gYmFzZUVudmlyb25tZW50KCkuY2xvbmUoKTtcbiAgY29uc3QgZmllbGRzID0gKHNwZWNzOiBSZWNvcmQ8c3RyaW5nLCBDZWxUeXBlPikgPT5cbiAgICBPYmplY3Qua2V5cyhzcGVjcykubGVuZ3RoID8gc3BlY3MgOiB1bmRlZmluZWQ7XG4gIGNvbnN0IG91dHB1dEZpZWxkczogUmVjb3JkPHN0cmluZywgQ2VsVHlwZT4gPSB7fTtcbiAgZm9yIChjb25zdCB2IG9mIG91dHB1dFNwZWNzKSBvdXRwdXRGaWVsZHNbdi5uYW1lXSA9IGNlbFR5cGVPZihvdXRwdXRTY2hlbWFzW3YubmFtZV0pO1xuICBjb25zdCBwYXJhbUZpZWxkczogUmVjb3JkPHN0cmluZywgQ2VsVHlwZT4gPSB7fTtcbiAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMocGFyYW1TY2hlbWFzKSkgcGFyYW1GaWVsZHNba10gPSBjZWxUeXBlT2Yodik7XG4gIGNvbnN0IGZvcm1GaWVsZHM6IFJlY29yZDxzdHJpbmcsIENlbFR5cGU+ID0ge307XG4gIGZvciAoY29uc3QgW2lkLCBzY2hlbWFdIG9mIE9iamVjdC5lbnRyaWVzKGZvcm1TY2hlbWFzKSkge1xuICAgIGZvcm1GaWVsZHNbaWRdID0ge1xuICAgICAgc3RhdHVzOiBcInN0cmluZ1wiLFxuICAgICAgdmFsdWU6IGNlbFR5cGVPZihzY2hlbWEgPz8geyB0eXBlOiBcIm9iamVjdFwiIH0pLFxuICAgICAgcmVhc29uOiBcInN0cmluZ1wiLFxuICAgIH07XG4gIH1cbiAgY29uc3QgcmVnaXN0ZXIgPSAobmFtZTogc3RyaW5nLCB0eXBlOiBDZWxUeXBlIHwgdW5kZWZpbmVkLCBmYWxsYmFjazogc3RyaW5nKSA9PiB7XG4gICAgaWYgKHR5cGUgJiYgdHlwZW9mIHR5cGUgPT09IFwib2JqZWN0XCIpIGVudi5yZWdpc3RlclZhcmlhYmxlKHsgbmFtZSwgc2NoZW1hOiB0eXBlIGFzIG5ldmVyIH0pO1xuICAgIGVsc2UgZW52LnJlZ2lzdGVyVmFyaWFibGUobmFtZSwgKHR5cGUgYXMgc3RyaW5nIHwgdW5kZWZpbmVkKSA/PyBmYWxsYmFjayk7XG4gIH07XG4gIHJlZ2lzdGVyKFwidmFyc1wiLCB1bmRlZmluZWQsIFwibWFwPHN0cmluZywgZHluPlwiKTtcbiAgcmVnaXN0ZXIoXCJwYXJhbXNcIiwgZmllbGRzKHBhcmFtRmllbGRzKSwgXCJtYXA8c3RyaW5nLCBkeW4+XCIpO1xuICAvLyBObyBkZWNsYXJlZCBvdXRwdXRzOiBhbiBlbXB0eSBmaWVsZCBzY2hlbWEsIHNvIGBvdXRwdXRzLnhgIGlzIGEgY2hlY2sgZXJyb3IuXG4gIHJlZ2lzdGVyKFwib3V0cHV0c1wiLCBmaWVsZHMob3V0cHV0RmllbGRzKSA/PyB7IF86IFwiZHluXCIgfSwgXCJtYXA8c3RyaW5nLCBkeW4+XCIpO1xuICByZWdpc3RlcihcImZpbGVzXCIsIHVuZGVmaW5lZCwgXCJtYXA8c3RyaW5nLCBzdHJpbmc+XCIpO1xuICByZWdpc3RlcihcImZvcm1zXCIsIGZpZWxkcyhmb3JtRmllbGRzKSA/PyB7IF86IFwiZHluXCIgfSwgXCJtYXA8c3RyaW5nLCBkeW4+XCIpO1xuICByZWdpc3RlcihcImNoaWxkcmVuXCIsIHVuZGVmaW5lZCwgXCJsaXN0PG1hcDxzdHJpbmcsIGR5bj4+XCIpO1xuICByZWdpc3RlcihcInN0YXRlXCIsIHsgdmlzaXQ6IFwiaW50XCIsIGVudGVyZWRBdDogXCJpbnRcIiwga2V5OiBcInN0cmluZ1wiLCByZWFzb246IFwic3RyaW5nXCIgfSwgXCJcIik7XG4gIHJlZ2lzdGVyKFwiY29uc3RhbnRzXCIsIHVuZGVmaW5lZCwgXCJtYXA8c3RyaW5nLCBkeW4+XCIpO1xuXG4gIHJlZ2lzdGVyKFwic2hhcmVkXCIsIHVuZGVmaW5lZCwgXCJtYXA8c3RyaW5nLCBzdHJpbmc+XCIpO1xuXG4gIGNvbnN0IHJlYWRzID0gZW1wdHlSZWFkcygpO1xuICBjb25zdCBlbnRyeVJlYWRzID0gZW1wdHlSZWFkcygpO1xuICBsZXQgdW5wYXJzZWQgPSBmYWxzZTtcbiAgY29uc3QgY29tcGlsZSA9IChcbiAgICB3aGVyZTogc3RyaW5nLFxuICAgIHNyYzogc3RyaW5nLFxuICAgIGV4cGVjdGVkPzogc3RyaW5nLFxuICAgIG9wdGlvbnM6IHsgZW52PzogRW52aXJvbm1lbnQ7IGludG8/OiBFeHByZXNzaW9uUmVhZHM7IHRleHQ/OiBib29sZWFuIH0gPSB7fSxcbiAgKTogUGFyc2VSZXN1bHQgfCB1bmRlZmluZWQgPT4ge1xuICAgIGxldCBwYXJzZWQ6IFBhcnNlUmVzdWx0O1xuICAgIHRyeSB7XG4gICAgICBwYXJzZWQgPSAob3B0aW9ucy5lbnYgPz8gZW52KS5wYXJzZShzcmMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHsgd2hlcmUsIG1lc3NhZ2U6IGVycm9yVGV4dChlcnJvcikgfSk7XG4gICAgICB1bnBhcnNlZCA9IHRydWU7XG4gICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgIH1cbiAgICBjb25zdCBjaGVja2VkID0gcGFyc2VkLmNoZWNrKCk7XG4gICAgaWYgKCFjaGVja2VkLnZhbGlkKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHsgd2hlcmUsIG1lc3NhZ2U6IGVycm9yVGV4dChjaGVja2VkLmVycm9yKSB9KTtcbiAgICB9IGVsc2UgaWYgKGV4cGVjdGVkICYmIGNoZWNrZWQudHlwZSAmJiAhYXNzaWduYWJsZShjaGVja2VkLnR5cGUsIGV4cGVjdGVkKSkge1xuICAgICAgcHJvYmxlbXMucHVzaCh7IHdoZXJlLCBtZXNzYWdlOiBgaXMgb2YgdHlwZSAke2NoZWNrZWQudHlwZX0sIG5vdCAke2V4cGVjdGVkfWAgfSk7XG4gICAgfSBlbHNlIGlmIChvcHRpb25zLnRleHQgJiYgY2hlY2tlZC50eXBlICYmICF0ZXh0dWFsKGNoZWNrZWQudHlwZSkpIHtcbiAgICAgIHByb2JsZW1zLnB1c2goe1xuICAgICAgICB3aGVyZSxcbiAgICAgICAgbWVzc2FnZTogYGlzIG9mIHR5cGUgJHtjaGVja2VkLnR5cGV9LCB3aGljaCBpcyBub3Qgd3JpdHRlbiBhcyB0ZXh0IChhIHN0cmluZywgYSBudW1iZXIsIGEgYm9vbClgLFxuICAgICAgfSk7XG4gICAgfVxuICAgIGNvbGxlY3RSZWFkcyhwYXJzZWQuYXN0LCBvcHRpb25zLmludG8gPz8gcmVhZHMpO1xuICAgIC8vIEEgcnVsZSdzIGV4cHJlc3Npb246IHRoZSBlbmdpbmUgd2F0Y2hlcyB3aGF0IGl0IHJlYWRzLCBzbyBhIHNoYXJlZCBmaWxlIG5hbWVkIGJ5IGFcbiAgICAvLyBjb21wdXRlZCBwYXRoIChgc2hhcmVkW1wic2VjdGlvbnMvXCIgKyBpZCArIFwiLm1kXCJdYCkgaGFzIG5vIGtleSB0byB3YXRjaC5cbiAgICBpZiAoIW9wdGlvbnMuaW50byAmJiBjb21wdXRlZFNoYXJlZFJlYWQocGFyc2VkLmFzdCkpIHtcbiAgICAgIHByb2JsZW1zLnB1c2goe1xuICAgICAgICB3aGVyZSxcbiAgICAgICAgbWVzc2FnZTpcbiAgICAgICAgICBcInJlYWRzIHNoYXJlZFsuLi5dIGJ5IGEgY29tcHV0ZWQgcGF0aCwgd2hpY2ggYSBydWxlIGNhbm5vdCB3YXRjaDogcmVhZCBpdCBpbiBhIHdyaXRlIG9yIGEgc3Bhd24gKG9uIGVudHJ5KSwgb3IgbmFtZSBhIGxpdGVyYWwgcGF0aFwiLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiBwYXJzZWQ7XG4gIH07XG4gIGNvbnN0IHRlbXBsYXRlID0gKHdoZXJlOiBzdHJpbmcsIHRleHQ6IHN0cmluZyk6IENvbXBpbGVkVGVtcGxhdGUgfCB1bmRlZmluZWQgPT4ge1xuICAgIGNvbnN0IHBhcnRzID0gcGFyc2VUZW1wbGF0ZSh0ZXh0KTtcbiAgICBpZiAodHlwZW9mIHBhcnRzID09PSBcInN0cmluZ1wiKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHsgd2hlcmUsIG1lc3NhZ2U6IHBhcnRzIH0pO1xuICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICB9XG4gICAgY29uc3Qgb3V0OiBDb21waWxlZFRlbXBsYXRlID0gW107XG4gICAgZm9yIChjb25zdCBwYXJ0IG9mIHBhcnRzKSB7XG4gICAgICBpZiAodHlwZW9mIHBhcnQgPT09IFwic3RyaW5nXCIpIG91dC5wdXNoKHBhcnQpO1xuICAgICAgZWxzZSB7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IGNvbXBpbGUod2hlcmUsIHBhcnQuZXhwcmVzc2lvbiwgdW5kZWZpbmVkLCB7XG4gICAgICAgICAgaW50bzogZW50cnlSZWFkcyxcbiAgICAgICAgICB0ZXh0OiB0cnVlLFxuICAgICAgICB9KTtcbiAgICAgICAgaWYgKHBhcnNlZCkgb3V0LnB1c2gocGFyc2VkKTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG91dDtcbiAgfTtcblxuICAvLyBUaGUgZW50cnk6IHRoZSBmb3JtcycgdGV4dHMgYW5kIGRlZmF1bHRzLCB0aGUgc3Bhd24sIHRoZSB3cml0ZXMuXG4gIGZ1bmN0aW9uIGNvbXBpbGVFbnRyeSgpOiBDb21waWxlZEVudHJ5IHtcbiAgICBjb25zdCBvdXQ6IENvbXBpbGVkRW50cnkgPSB7IGZvcm1zOiBbXSwgd3JpdGVzOiBbXSwgcm9vdHM6IGVudHJ5UmVhZHMucm9vdHMgfTtcbiAgICBmb3IgKGNvbnN0IFtpZCwgYXNrXSBvZiBPYmplY3QuZW50cmllcyhhc2tzKSkge1xuICAgICAgY29uc3Qgc3BlYyA9IGFzayBhcyB7XG4gICAgICAgIG1lc3NhZ2U/OiB1bmtub3duO1xuICAgICAgICBkZWZhdWx0cz86IFJlY29yZDxzdHJpbmcsIHN0cmluZz47XG4gICAgICAgIHNjaGVtYT86IEpzb25TY2hlbWE7XG4gICAgICB9O1xuICAgICAgY29uc3QgZm9ybTogQ29tcGlsZWRFbnRyeVtcImZvcm1zXCJdW251bWJlcl0gPSB7IGlkLCBmaWVsZHM6IFtdLCBkZWZhdWx0czogW10gfTtcbiAgICAgIGlmICh0eXBlb2Ygc3BlYy5tZXNzYWdlID09PSBcInN0cmluZ1wiICYmIGhhc0ludGVycG9sYXRpb24oc3BlYy5tZXNzYWdlKSkge1xuICAgICAgICBmb3JtLm1lc3NhZ2UgPSB0ZW1wbGF0ZShgYXNrcy4ke2lkfS5tZXNzYWdlYCwgc3BlYy5tZXNzYWdlKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHByb3BzID0gc3BlYy5zY2hlbWE/LnByb3BlcnRpZXMgPz8ge307XG4gICAgICBmb3IgKGNvbnN0IFtmaWVsZCwgcHJvcF0gb2YgT2JqZWN0LmVudHJpZXMocHJvcHMpKSB7XG4gICAgICAgIGNvbnN0IGRlc2NyaXB0aW9uID0gcHJvcD8uZGVzY3JpcHRpb247XG4gICAgICAgIGlmICh0eXBlb2YgZGVzY3JpcHRpb24gPT09IFwic3RyaW5nXCIgJiYgaGFzSW50ZXJwb2xhdGlvbihkZXNjcmlwdGlvbikpIHtcbiAgICAgICAgICBjb25zdCB0ID0gdGVtcGxhdGUoYGFza3MuJHtpZH0uc2NoZW1hLnByb3BlcnRpZXMuJHtmaWVsZH0uZGVzY3JpcHRpb25gLCBkZXNjcmlwdGlvbik7XG4gICAgICAgICAgaWYgKHQpIGZvcm0uZmllbGRzLnB1c2goW2ZpZWxkLCB0XSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgW2ZpZWxkLCBzcmNdIG9mIE9iamVjdC5lbnRyaWVzKHNwZWMuZGVmYXVsdHMgPz8ge30pKSB7XG4gICAgICAgIGNvbnN0IHdoZXJlID0gYGFza3MuJHtpZH0uZGVmYXVsdHMuJHtmaWVsZH1gO1xuICAgICAgICBjb25zdCBwcm9wID0gcHJvcHNbZmllbGRdO1xuICAgICAgICBpZiAoc3BlYy5zY2hlbWE/LnByb3BlcnRpZXMgJiYgIXByb3ApIHtcbiAgICAgICAgICBwcm9ibGVtcy5wdXNoKHsgd2hlcmUsIG1lc3NhZ2U6IGBcIiR7ZmllbGR9XCIgaXMgbm90IGEgZmllbGQgb2YgdGhlIGZvcm0gJHtpZH1gIH0pO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkID0gcHJvcCA/IHR5cGVOYW1lKGNlbFR5cGVPZihwcm9wKSkgOiB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IGNvbXBpbGUod2hlcmUsIHNyYywgZXhwZWN0ZWQsIHsgaW50bzogZW50cnlSZWFkcyB9KTtcbiAgICAgICAgaWYgKHBhcnNlZCkgZm9ybS5kZWZhdWx0cy5wdXNoKFtmaWVsZCwgcGFyc2VkXSk7XG4gICAgICB9XG4gICAgICBpZiAoZm9ybS5tZXNzYWdlIHx8IGZvcm0uZmllbGRzLmxlbmd0aCB8fCBmb3JtLmRlZmF1bHRzLmxlbmd0aCkgb3V0LmZvcm1zLnB1c2goZm9ybSk7XG4gICAgfVxuICAgIGNvbnN0IHNwYXduID0gc3RhdGUuc3Bhd247XG4gICAgaWYgKHNwYXduKSB7XG4gICAgICBjb25zdCBpdGVtRW52ID0gZW52LmNsb25lKCk7XG4gICAgICBpdGVtRW52LnJlZ2lzdGVyVmFyaWFibGUoXCJpdGVtXCIsIFwiZHluXCIpO1xuICAgICAgaXRlbUVudi5yZWdpc3RlclZhcmlhYmxlKFwiaW5kZXhcIiwgXCJpbnRcIik7XG4gICAgICBjb25zdCBvcHRzID0geyBlbnY6IGl0ZW1FbnYsIGludG86IGVudHJ5UmVhZHMgfTtcbiAgICAgIGNvbnN0IGZvckVhY2ggPSBjb21waWxlKFwic3Bhd24uZm9yRWFjaFwiLCBzcGF3bi5mb3JFYWNoLCBcImxpc3Q8ZHluPlwiLCB7IGludG86IGVudHJ5UmVhZHMgfSk7XG4gICAgICBjb25zdCBrZXkgPSBjb21waWxlKFwic3Bhd24ua2V5XCIsIHNwYXduLmtleSwgXCJzdHJpbmdcIiwgb3B0cyk7XG4gICAgICBjb25zdCBza2lwSWYgPSBzcGF3bi5za2lwSWYgPyBjb21waWxlKFwic3Bhd24uc2tpcElmXCIsIHNwYXduLnNraXBJZiwgXCJib29sXCIsIG9wdHMpIDogdW5kZWZpbmVkO1xuICAgICAgY29uc3QgcGFyYW1ldGVyczogQXJyYXk8W3N0cmluZywgUGFyc2VSZXN1bHRdPiA9IFtdO1xuICAgICAgZm9yIChjb25zdCBbbmFtZSwgc3JjXSBvZiBPYmplY3QuZW50cmllcyhzcGF3bi5wYXJhbWV0ZXJzID8/IHt9KSkge1xuICAgICAgICBjb25zdCBwYXJzZWQgPSBjb21waWxlKGBzcGF3bi5wYXJhbWV0ZXJzLiR7bmFtZX1gLCBzcmMsIHVuZGVmaW5lZCwgb3B0cyk7XG4gICAgICAgIGlmIChwYXJzZWQpIHtcbiAgICAgICAgICBwYXJhbWV0ZXJzLnB1c2goW25hbWUsIHBhcnNlZF0pO1xuICAgICAgICAgIGNvbnN0IGNoZWNrZWQgPSBwYXJzZWQuY2hlY2soKTtcbiAgICAgICAgICBpZiAoY2hlY2tlZC52YWxpZCAmJiBjaGVja2VkLnR5cGUpIHNwYXduVHlwZXNbbmFtZV0gPSBjaGVja2VkLnR5cGU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChhZ2VudCkge1xuICAgICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgICB3aGVyZTogXCJzcGF3blwiLFxuICAgICAgICAgIG1lc3NhZ2U6IGBcIiR7c3RhdGUua2V5fVwiIGlzIGFuIGFnZW50IHN0YXRlOiBpdHMgYWdlbnQgZG9lcyBpdHMgd29yaywgbm90IGEgZGVjbGFyZWQgc3Bhd25gLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGlmICghKHN0YXRlLnNwYXducyA/PyBbXSkuc29tZSgocykgPT4gcy5wcm9jZXNzID09PSBzcGF3bi5wcm9jZXNzKSkge1xuICAgICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgICB3aGVyZTogXCJzcGF3bi5wcm9jZXNzXCIsXG4gICAgICAgICAgbWVzc2FnZTogYFwiJHtzcGF3bi5wcm9jZXNzfVwiIGlzIG5vdCBhIHByb2Nlc3MgJHtzdGF0ZS5rZXl9IGRlY2xhcmVzIGluIGl0cyBzcGF3bnMgKGRlY2xhcmVkOiAkeyhzdGF0ZS5zcGF3bnMgPz8gW10pLm1hcCgocykgPT4gcy5wcm9jZXNzKS5qb2luKFwiLCBcIikgfHwgXCJub25lXCJ9KWAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgaWYgKHNwYXduLmludG8gIT09IHVuZGVmaW5lZCAmJiBvdXRwdXRTcGVjcy5zb21lKCh2KSA9PiB2Lm5hbWUgPT09IHNwYXduLmludG8pICYmIGFnZW50KSB7XG4gICAgICAgIHByb2JsZW1zLnB1c2goe1xuICAgICAgICAgIHdoZXJlOiBcInNwYXduLmludG9cIixcbiAgICAgICAgICBtZXNzYWdlOiBgXCIke3NwYXduLmludG99XCIgaXMgYW4gb3V0cHV0IG9mIHRoZSBhZ2VudGAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgaWYgKGZvckVhY2ggJiYga2V5KSB7XG4gICAgICAgIG91dC5zcGF3biA9IHtcbiAgICAgICAgICBmb3JFYWNoLFxuICAgICAgICAgIGtleSxcbiAgICAgICAgICBwcm9jZXNzOiBzcGF3bi5wcm9jZXNzLFxuICAgICAgICAgIHBhcmFtZXRlcnMsXG4gICAgICAgICAgLi4uKHNraXBJZiA/IHsgc2tpcElmIH0gOiB7fSksXG4gICAgICAgICAgLi4uKHNwYXduLmludG8gPyB7IGludG86IHNwYXduLmludG8gfSA6IHt9KSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgb3V0cHV0RmlsZXMgPSAoKHN0YXRlLm91dHB1dHM/LmZpbGVzID8/IFtdKSBhcyBBcnJheTx7IHBhdGg/OiB1bmtub3duIH0+KVxuICAgICAgLm1hcCgoZikgPT4gZj8ucGF0aClcbiAgICAgIC5maWx0ZXIoKHApOiBwIGlzIHN0cmluZyA9PiB0eXBlb2YgcCA9PT0gXCJzdHJpbmdcIik7XG4gICAgY29uc3Qgd3JpdHRlbiA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIChzdGF0ZS53cml0ZSA/PyBbXSkuZm9yRWFjaCgodywgaSkgPT4ge1xuICAgICAgY29uc3QgcGF0aCA9IGNvbXBpbGUoYHdyaXRlWyR7aX1dLnBhdGhgLCB3LnBhdGgsIFwic3RyaW5nXCIsIHsgaW50bzogZW50cnlSZWFkcyB9KTtcbiAgICAgIGNvbnN0IGNvbnRlbnQgPSBjb21waWxlKGB3cml0ZVske2l9XS5jb250ZW50YCwgdy5jb250ZW50LCBcInN0cmluZ1wiLCB7IGludG86IGVudHJ5UmVhZHMgfSk7XG4gICAgICBjb25zdCB3aGVuID0gdy53aGVuXG4gICAgICAgID8gY29tcGlsZShgd3JpdGVbJHtpfV0ud2hlbmAsIHcud2hlbiwgXCJib29sXCIsIHsgaW50bzogZW50cnlSZWFkcyB9KVxuICAgICAgICA6IHVuZGVmaW5lZDtcbiAgICAgIGNvbnN0IGxpdGVyYWwgPSBwYXRoID8gbGl0ZXJhbFN0cmluZyhwYXRoKSA6IHVuZGVmaW5lZDtcbiAgICAgIGlmICghdy5zaGFyZWQpIHtcbiAgICAgICAgaWYgKGxpdGVyYWwgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgIGlmICghb3V0cHV0RmlsZXMuc29tZSgocCkgPT4gbWF0Y2hlc1BhdGhQYXR0ZXJuKHAsIGxpdGVyYWwpKSkge1xuICAgICAgICAgICAgcHJvYmxlbXMucHVzaCh7XG4gICAgICAgICAgICAgIHdoZXJlOiBgd3JpdGVbJHtpfV0ucGF0aGAsXG4gICAgICAgICAgICAgIG1lc3NhZ2U6IGBcIiR7bGl0ZXJhbH1cIiBpcyBub3QgYSBkZWNsYXJlZCBvdXRwdXQgZmlsZSBvZiAke3N0YXRlLmtleX0gKGRlY2xhcmVkOiAke291dHB1dEZpbGVzLmpvaW4oXCIsIFwiKSB8fCBcIm5vbmVcIn0pYCxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgICB3cml0dGVuLmFkZChzdHJpcFNsYXNoKGxpdGVyYWwpKTtcbiAgICAgICAgfSBlbHNlIGlmICghb3V0cHV0RmlsZXMuc29tZShpc1BhdGhQYXR0ZXJuKSkge1xuICAgICAgICAgIHByb2JsZW1zLnB1c2goe1xuICAgICAgICAgICAgd2hlcmU6IGB3cml0ZVske2l9XS5wYXRoYCxcbiAgICAgICAgICAgIG1lc3NhZ2U6IGBhIGNvbXB1dGVkIHBhdGggbmVlZHMgYSBkZWNsYXJlZCBvdXRwdXQgcGF0dGVybiAob3V0cHV0cy5maWxlcyB3aXRoIGEgd2lsZGNhcmQpOyAke3N0YXRlLmtleX0gZGVjbGFyZXMgJHtvdXRwdXRGaWxlcy5qb2luKFwiLCBcIikgfHwgXCJub25lXCJ9YCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHBhdGggJiYgY29udGVudCkge1xuICAgICAgICBvdXQud3JpdGVzLnB1c2goeyBwYXRoLCBjb250ZW50LCAuLi4od2hlbiA/IHsgd2hlbiB9IDoge30pLCBzaGFyZWQ6ICEhdy5zaGFyZWQgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgaWYgKHN0YXRlLndyaXRlKSB7XG4gICAgICBpZiAoYWdlbnQpIHtcbiAgICAgICAgcHJvYmxlbXMucHVzaCh7XG4gICAgICAgICAgd2hlcmU6IFwid3JpdGVcIixcbiAgICAgICAgICBtZXNzYWdlOiBgXCIke3N0YXRlLmtleX1cIiBpcyBhbiBhZ2VudCBzdGF0ZTogaXRzIGFnZW50IHdyaXRlcyBpdHMgb3V0cHV0c2AsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBwIG9mIG91dHB1dEZpbGVzKSB7XG4gICAgICAgIGlmIChpc1BhdGhQYXR0ZXJuKHApIHx8IHdyaXR0ZW4uaGFzKHN0cmlwU2xhc2gocCkpKSBjb250aW51ZTtcbiAgICAgICAgcHJvYmxlbXMucHVzaCh7XG4gICAgICAgICAgd2hlcmU6IFwid3JpdGVcIixcbiAgICAgICAgICBtZXNzYWdlOiBgdGhlIGRlY2xhcmVkIG91dHB1dCBmaWxlIFwiJHtwfVwiIGlzIG5vdCB3cml0dGVuOiBhZGQgYSB3cml0ZSB3aXRoIHRoZSBwYXRoIFwiJHtwfVwiYCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBjb25zdCBydWxlczogQ29tcGlsZWRSdWxlW10gPSBbXTtcbiAgKHN0YXRlLnRhYmxlID8/IFtdKS5mb3JFYWNoKChydWxlLCBpKSA9PiB7XG4gICAgY29uc3Qgd2hlbiA9IGNvbXBpbGUoYGV2ZW50c1ske2l9XS53aGVuYCwgcnVsZS53aGVuLCBcImJvb2xcIik7XG4gICAgY29uc3Qgc2V0OiBBcnJheTxbc3RyaW5nLCBQYXJzZVJlc3VsdF0+ID0gW107XG4gICAgZm9yIChjb25zdCBbbmFtZSwgc3JjXSBvZiBPYmplY3QuZW50cmllcyhydWxlLnNldCA/PyB7fSkpIHtcbiAgICAgIGNvbnN0IHNjaGVtYSA9IHZhcmlhYmxlc1tuYW1lXTtcbiAgICAgIGNvbnN0IGV4cGVjdGVkID0gc2NoZW1hID8gdHlwZU5hbWUoY2VsVHlwZU9mKHNjaGVtYSkpIDogdW5kZWZpbmVkO1xuICAgICAgY29uc3QgcGFyc2VkID0gY29tcGlsZShgZXZlbnRzWyR7aX1dLnNldC4ke25hbWV9YCwgc3JjLCBleHBlY3RlZCk7XG4gICAgICBpZiAocGFyc2VkKSBzZXQucHVzaChbbmFtZSwgcGFyc2VkXSk7XG4gICAgfVxuICAgIGNvbnN0IHJlYXNvbiA9IHJ1bGUucmVhc29uID8gY29tcGlsZShgZXZlbnRzWyR7aX1dLnJlYXNvbmAsIHJ1bGUucmVhc29uLCBcInN0cmluZ1wiKSA6IHVuZGVmaW5lZDtcbiAgICBmb3IgKGNvbnN0IHBhdGggb2YgcmVhZHMuZmlsZXMpIHtcbiAgICAgIGlmICghZmlsZXMuaW5jbHVkZXMoc3RyaXBTbGFzaChwYXRoKSkpIHtcbiAgICAgICAgcHJvYmxlbXMucHVzaCh7XG4gICAgICAgICAgd2hlcmU6IGBldmVudHNbJHtpfV1gLFxuICAgICAgICAgIG1lc3NhZ2U6IGBmaWxlc1ske0pTT04uc3RyaW5naWZ5KHBhdGgpfV0gaXMgbm90IGEgZGVjbGFyZWQgaW5wdXQgb3Igb3V0cHV0IGZpbGUgb2YgJHtzdGF0ZS5rZXl9IChkZWNsYXJlZDogJHtmaWxlcy5qb2luKFwiLCBcIikgfHwgXCJub25lXCJ9KWAsXG4gICAgICAgIH0pO1xuICAgICAgICByZWFkcy5maWxlcy5kZWxldGUocGF0aCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh3aGVuKSB7XG4gICAgICBydWxlcy5wdXNoKHtcbiAgICAgICAgZXZlbnQ6IHJ1bGUuZXZlbnQsXG4gICAgICAgIHdoZW4sXG4gICAgICAgIHNldCxcbiAgICAgICAgLi4uKHJlYXNvbiA/IHsgcmVhc29uIH0gOiB7fSksXG4gICAgICAgIC4uLihydWxlLm1lc3NhZ2UgPyB7IG1lc3NhZ2U6IHJ1bGUubWVzc2FnZSB9IDoge30pLFxuICAgICAgfSk7XG4gICAgfVxuICB9KTtcbiAgY29uc3QgZW50cnkgPSBjb21waWxlRW50cnkoKTtcbiAgZm9yIChjb25zdCBwYXRoIG9mIGVudHJ5UmVhZHMuZmlsZXMpIHtcbiAgICBpZiAoIWZpbGVzLmluY2x1ZGVzKHN0cmlwU2xhc2gocGF0aCkpKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgd2hlcmU6IFwiZW50cnlcIixcbiAgICAgICAgbWVzc2FnZTogYGZpbGVzWyR7SlNPTi5zdHJpbmdpZnkocGF0aCl9XSBpcyBub3QgYSBkZWNsYXJlZCBpbnB1dCBvciBvdXRwdXQgZmlsZSBvZiAke3N0YXRlLmtleX0gKGRlY2xhcmVkOiAke2ZpbGVzLmpvaW4oXCIsIFwiKSB8fCBcIm5vbmVcIn0pYCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuICBpZiAodW5wYXJzZWQpIHJldHVybiB7IHByb2JsZW1zLCBzcGF3blR5cGVzIH07XG5cbiAgY29uc3Qgcm91bmRzID0gc3RhdGUucm91bmRzXG4gICAgPyB7XG4gICAgICAgIG1heDogc3RhdGUucm91bmRzLm1heCxcbiAgICAgICAgb25FeGhhdXN0ZWQ6IHN0YXRlLnJvdW5kcy5vbkV4aGF1c3RlZCxcbiAgICAgICAgZXZlbnQ6IHNlbmRCYWNrRXZlbnRPZihzdGF0ZSksXG4gICAgICAgIGNvdW50ZXI6IHJvdW5kc0NvdW50ZXJPZihzdGF0ZS5rZXksIHN0YXRlLnJvdW5kcyksXG4gICAgICB9XG4gICAgOiB1bmRlZmluZWQ7XG4gIGNvbnN0IHJlYXNrRm9ybXMgPSBhZ2VudCA/IFtdIDogcmVhc2tGb3Jtc09mKHN0YXRlKTtcbiAgY29uc3QgcmVhc2sgPSByZWFza0Zvcm1zLmxlbmd0aFxuICAgID8ge1xuICAgICAgICBldmVudDogc2VuZEJhY2tFdmVudE9mKHN0YXRlKSxcbiAgICAgICAgZm9ybXM6IHJlYXNrRm9ybXMsXG4gICAgICAgIHJlYXNvbnM6IE9iamVjdC5mcm9tRW50cmllcyhcbiAgICAgICAgICByZWFza0Zvcm1zLm1hcCgoaWQpID0+IFtpZCwgcmVhc2tSZWFzb25PZihzdGF0ZS50YWJsZSA/PyBbXSwgaWQpXSksXG4gICAgICAgICksXG4gICAgICAgIGNvdW50ZXI6IHJvdW5kc0NvdW50ZXJPZihzdGF0ZS5rZXksIHN0YXRlLnJvdW5kcyksXG4gICAgICB9XG4gICAgOiB1bmRlZmluZWQ7XG5cbiAgLy8gVGhlIHdhdGNoZXM6IHRoZSBvdXRwdXRzIGFuZCB0aGUgZm9ybXMgYWx3YXlzOyB3aGF0IHRoZSBleHByZXNzaW9ucyByZWFkOyB0aGUgY291bnRlci5cbiAgY29uc3Qgd2F0Y2ggPSBuZXcgU2V0PERhdGFLZXk+KCk7XG4gIGNvbnN0IGR5bmFtaWNWYXJzID0gcmVhZHMudmFycy5oYXMoXCIqXCIpIHx8IHJlYWRzLnBhcmFtcy5oYXMoXCIqXCIpO1xuICBjb25zdCB2YXJLZXlzID0gbmV3IFNldDxzdHJpbmc+KG91dHB1dFNwZWNzLm1hcCgodikgPT4gdi5uYW1lKSk7XG4gIGZvciAoY29uc3QgbmFtZSBvZiByZWFkcy52YXJzKSBpZiAobmFtZSAhPT0gXCIqXCIpIHZhcktleXMuYWRkKG5hbWUpO1xuICBpZiAocmVhZHMucm9vdHMuaGFzKFwicGFyYW1zXCIpKSBmb3IgKGNvbnN0IG5hbWUgb2YgT2JqZWN0LmtleXMocGFyYW1TY2hlbWFzKSkgdmFyS2V5cy5hZGQobmFtZSk7XG4gIGlmIChyZWFkcy5yb290cy5oYXMoXCJwYXJhbXNcIikgJiYgIU9iamVjdC5rZXlzKHBhcmFtU2NoZW1hcykubGVuZ3RoKSByZWFkcy5wYXJhbXMuYWRkKFwiKlwiKTtcbiAgaWYgKHJvdW5kcykgdmFyS2V5cy5hZGQocm91bmRzLmNvdW50ZXIpO1xuICBpZiAocmVhc2spIHZhcktleXMuYWRkKHJlYXNrLmNvdW50ZXIpO1xuICBpZiAoZHluYW1pY1ZhcnMgfHwgcmVhZHMucGFyYW1zLmhhcyhcIipcIikpIHdhdGNoLmFkZChkYXRhS2V5KFwidmFyXCIsIFwiKlwiKSk7XG4gIGVsc2UgZm9yIChjb25zdCBuYW1lIG9mIHZhcktleXMpIHdhdGNoLmFkZChkYXRhS2V5KFwidmFyXCIsIG5hbWUpKTtcbiAgZm9yIChjb25zdCBpZCBvZiBPYmplY3Qua2V5cyhhc2tzKSkgd2F0Y2guYWRkKGRhdGFLZXkoXCJmb3JtXCIsIGlkKSk7XG4gIGlmIChyZWFkcy5yb290cy5oYXMoXCJmaWxlc1wiKSkgZm9yIChjb25zdCBwYXRoIG9mIGZpbGVzKSB3YXRjaC5hZGQoZGF0YUtleShcImZpbGVcIiwgcGF0aCkpO1xuICBpZiAocmVhZHMucm9vdHMuaGFzKFwiY2hpbGRyZW5cIikpIHdhdGNoLmFkZChkYXRhS2V5KFwiam9iXCIsIFwiKlwiKSk7XG4gIGlmIChyZWFkcy5yb290cy5oYXMoXCJzaGFyZWRcIikpIHtcbiAgICBpZiAocmVhZHMuc2hhcmVkLmhhcyhcIipcIikpIHdhdGNoLmFkZChkYXRhS2V5KFwic2hhcmVkXCIsIFwiKlwiKSk7XG4gICAgZWxzZSBmb3IgKGNvbnN0IHBhdGggb2YgcmVhZHMuc2hhcmVkKSB3YXRjaC5hZGQoZGF0YUtleShcInNoYXJlZFwiLCBwYXRoKSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHRhYmxlOiB7XG4gICAgICBzdGF0ZTogc3RhdGUua2V5LFxuICAgICAgYWdlbnQsXG4gICAgICBydWxlcyxcbiAgICAgIC4uLihyb3VuZHMgPyB7IHJvdW5kcyB9IDoge30pLFxuICAgICAgLi4uKHJlYXNrID8geyByZWFzayB9IDoge30pLFxuICAgICAgd2F0Y2g6IFsuLi53YXRjaF0sXG4gICAgICBvdXRwdXRzOiBvdXRwdXRTcGVjcy5tYXAoKHYpID0+IHYubmFtZSksXG4gICAgICBwYXJhbXM6IE9iamVjdC5rZXlzKHBhcmFtU2NoZW1hcyksXG4gICAgICBmaWxlcyxcbiAgICAgIGFza3M6IE9iamVjdC5rZXlzKGFza3MpLFxuICAgICAgcm9vdHM6IHJlYWRzLnJvb3RzLFxuICAgICAgc2NoZW1hczoge1xuICAgICAgICB2YXJzOiB2YXJpYWJsZXMsXG4gICAgICAgIG91dHB1dHM6IG91dHB1dFNjaGVtYXMsXG4gICAgICAgIHBhcmFtczogcGFyYW1TY2hlbWFzLFxuICAgICAgICBmb3JtczogZm9ybVNjaGVtYXMsXG4gICAgICB9LFxuICAgICAgY29uc3RhbnRzOiBzb3VyY2UuY29uc3RhbnRzID8/IHt9LFxuICAgICAgZW50cnksXG4gICAgfSxcbiAgICBwcm9ibGVtcyxcbiAgICBzcGF3blR5cGVzLFxuICB9O1xufVxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIEV2YWx1YXRpbmcgaXRcblxuLyoqIE9uZSBldmFsdWF0aW9uJ3MgZGF0YSwgYXMgSlNPTiAodGhlIHRyaWdnZXIncyB2aWV3KTogY29udmVydGVkIHRvIENFTCB2YWx1ZXMgYnkgdGhlIHNjaGVtYXMuICovXG5leHBvcnQgdHlwZSBUYWJsZURhdGEgPSB7XG4gIHZhcnM6IFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBmaWxlczogUmVjb3JkPHN0cmluZywgc3RyaW5nPjtcbiAgZm9ybXM6IFJlY29yZDxzdHJpbmcsIHsgc3RhdHVzOiBzdHJpbmc7IHZhbHVlOiB1bmtub3duOyByZWFzb246IHN0cmluZyB9PjtcbiAgY2hpbGRyZW46IEFycmF5PFJlY29yZDxzdHJpbmcsIHVua25vd24+PjtcbiAgLyoqXG4gICAqIGByZWFzb25gOiB3aHkgdGhlIHN0YXRlIHdhcyBlbnRlcmVkLCBvbiBpdHMgZmlyc3QgdmlzaXQgKHRoZSBlbnRlcmluZyBzdGVwJ3MgcmVhc29uKSwgZWxzZVxuICAgKiBob3cgaXRzIHByZXZpb3VzIHZpc2l0IGVuZGVkIChhIHJlLWFzaydzIHJlYXNvbiwgYSBzZW5kLWJhY2sncyk7IFwiXCIgd2hlbiBub25lLlxuICAgKi9cbiAgc3RhdGU6IHsgdmlzaXQ6IG51bWJlcjsgZW50ZXJlZEF0OiBudW1iZXI7IGtleTogc3RyaW5nOyByZWFzb24/OiBzdHJpbmcgfTtcbiAgLyoqXG4gICAqIFRoZSBydW4ncyBzaGFyZWQgZGF0YSwgcmVhZC1vbmx5LCBieSBwYXRoIChgc2hhcmVkW1wic2VjdGlvbnMvYS5tZFwiXWApOiB0aGUgdGV4dCBvZiBlYWNoIGZpbGVcbiAgICogdGhlIGV4cHJlc3Npb25zIG5hbWUuIHtAbGluayBldmFsdWF0ZVdpdGhTaGFyZWR9IGZpbGxzIGl0IHdpdGggd2hhdCB0aGV5IHJlYWQuXG4gICAqL1xuICBzaGFyZWQ/OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+O1xufTtcblxuLyoqIFdoYXQgYW4gZXZhbHVhdGlvbiBnaXZlczogdGhlIHByb3Bvc2FsLCBvciAoYW4gYWdlbnQgc3RhdGUgd2l0aCBub3RoaW5nIGhvbGRpbmcsIG5vIHJvdW5kcykgYSBmYWlsdXJlLiAqL1xuZXhwb3J0IHR5cGUgVGFibGVPdXRjb21lID0geyBwcm9wb3NhbD86IFByb3Bvc2FsOyBmYWlsdXJlPzogc3RyaW5nIH07XG5cbi8qKiBUaGUgQ0VMIGNvbnRleHQgb2Ygb25lIGV2YWx1YXRpb24uICovXG5leHBvcnQgZnVuY3Rpb24gdGFibGVDb250ZXh0KHRhYmxlOiBDb21waWxlZFRhYmxlLCBkYXRhOiBUYWJsZURhdGEpOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB7XG4gIGNvbnN0IHZhcnM6IFJlY29yZDxzdHJpbmcsIHVua25vd24+ID0ge307XG4gIGZvciAoY29uc3QgW25hbWUsIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhkYXRhLnZhcnMpKSB7XG4gICAgaWYgKHZhbHVlICE9PSB1bmRlZmluZWQpIHZhcnNbbmFtZV0gPSB0b0NlbCh2YWx1ZSwgdGFibGUuc2NoZW1hcy52YXJzW25hbWVdKTtcbiAgfVxuICBjb25zdCBwaWNrID0gKG5hbWVzOiBzdHJpbmdbXSwgc2NoZW1hczogUmVjb3JkPHN0cmluZywgSnNvblNjaGVtYT4pID0+IHtcbiAgICBjb25zdCBvdXQ6IFJlY29yZDxzdHJpbmcsIHVua25vd24+ID0ge307XG4gICAgZm9yIChjb25zdCBuYW1lIG9mIG5hbWVzKSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGRhdGEudmFyc1tuYW1lXTtcbiAgICAgIGlmICh2YWx1ZSAhPT0gdW5kZWZpbmVkKSBvdXRbbmFtZV0gPSB0b0NlbCh2YWx1ZSwgc2NoZW1hc1tuYW1lXSk7XG4gICAgfVxuICAgIHJldHVybiBvdXQ7XG4gIH07XG4gIGNvbnN0IGZvcm1zOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHt9O1xuICBmb3IgKGNvbnN0IGlkIG9mIHRhYmxlLmFza3MpIHtcbiAgICBjb25zdCBmb3JtID0gZGF0YS5mb3Jtc1tpZF0gPz8geyBzdGF0dXM6IFwibm9uZVwiLCB2YWx1ZToge30sIHJlYXNvbjogXCJcIiB9O1xuICAgIGZvcm1zW2lkXSA9IHtcbiAgICAgIHN0YXR1czogZm9ybS5zdGF0dXMsXG4gICAgICB2YWx1ZTogdG9DZWwoZm9ybS52YWx1ZSA/PyB7fSwgdGFibGUuc2NoZW1hcy5mb3Jtc1tpZF0pLFxuICAgICAgcmVhc29uOiBmb3JtLnJlYXNvbiA/PyBcIlwiLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICB2YXJzLFxuICAgIHBhcmFtczogcGljayh0YWJsZS5wYXJhbXMsIHRhYmxlLnNjaGVtYXMucGFyYW1zKSxcbiAgICBvdXRwdXRzOiBwaWNrKHRhYmxlLm91dHB1dHMsIHRhYmxlLnNjaGVtYXMub3V0cHV0cyksXG4gICAgZmlsZXM6IHsgLi4uZGF0YS5maWxlcyB9LFxuICAgIGZvcm1zLFxuICAgIGNoaWxkcmVuOiBkYXRhLmNoaWxkcmVuLm1hcCgoYykgPT4gdG9DZWwoYykpLFxuICAgIHN0YXRlOiB7XG4gICAgICB2aXNpdDogQmlnSW50KGRhdGEuc3RhdGUudmlzaXQpLFxuICAgICAgZW50ZXJlZEF0OiBCaWdJbnQoTWF0aC50cnVuYyhkYXRhLnN0YXRlLmVudGVyZWRBdCkpLFxuICAgICAga2V5OiBkYXRhLnN0YXRlLmtleSxcbiAgICAgIHJlYXNvbjogZGF0YS5zdGF0ZS5yZWFzb24gPz8gXCJcIixcbiAgICB9LFxuICAgIGNvbnN0YW50czogdG9DZWwodGFibGUuY29uc3RhbnRzKSxcbiAgICBzaGFyZWQ6IGRhdGEuc2hhcmVkID8/IHt9LFxuICB9O1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyBhIHRhYmxlIG92ZXIgb25lIGV2YWx1YXRpb24ncyBkYXRhOiB0aGUgZmlyc3QgcnVsZSB3aG9zZSBgd2hlbmAgaXMgdHJ1ZSBmaXJlcywgd2l0aFxuICogaXRzIGBzZXRgIHZhbHVlcyBhbmQgYHJlYXNvbmAuIEEgQ0VMIGVycm9yIGNvdW50cyBhcyBcImRvZXMgbm90IGhvbGRcIiwgYW5kIGl0cyB0ZXh0IGpvaW5zIHRoZVxuICogcmVhc29uIGdpdmVuIHdoZW4gbm90aGluZyBob2xkcy4gVGhlbiBhbiBhZ2VudCBzdGF0ZSBpcyBzZW50IGJhY2sgKGByb3VuZHNgLCBjb3VudGVkIGluIGl0c1xuICogY291bnRlciksIGl0cyByb3VuZHMgc3BlbnQgZmlyZSBgb25FeGhhdXN0ZWRgLCBhbmQgd2l0aG91dCByb3VuZHMgaXQgZmFpbHM7IGFueSBvdGhlciBzdGF0ZVxuICogd2FpdHMgZm9yIGl0cyBkYXRhIHRvIGNoYW5nZS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlVGFibGUodGFibGU6IENvbXBpbGVkVGFibGUsIGRhdGE6IFRhYmxlRGF0YSk6IFRhYmxlT3V0Y29tZSB7XG4gIGNvbnN0IGN0eCA9IHRhYmxlQ29udGV4dCh0YWJsZSwgZGF0YSk7XG4gIGNvbnN0IGVycm9yczogc3RyaW5nW10gPSBbXTtcbiAgY29uc3QgY291bnRlck5hbWUgPSB0YWJsZS5yb3VuZHM/LmNvdW50ZXIgPz8gdGFibGUucmVhc2s/LmNvdW50ZXI7XG4gIGNvbnN0IGNvdW50ZXIgPSBjb3VudGVyTmFtZSA/IE51bWJlcihkYXRhLnZhcnNbY291bnRlck5hbWVdID8/IDApIHx8IDAgOiAwO1xuICBmb3IgKGNvbnN0IHJ1bGUgb2YgdGFibGUucnVsZXMpIHtcbiAgICBsZXQgaG9sZHMgPSBmYWxzZTtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBydWxlLndoZW4oY3R4KTtcbiAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09IFwiYm9vbGVhblwiKSBob2xkcyA9IHZhbHVlO1xuICAgICAgZWxzZSBlcnJvcnMucHVzaChgJHtydWxlLmV2ZW50fTogaXRzIGNvbmRpdGlvbiBnYXZlICR7U3RyaW5nKGZyb21DZWwodmFsdWUpKX0sIG5vdCBhIGJvb2xgKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgZXJyb3JzLnB1c2goYCR7cnVsZS5ldmVudH06ICR7ZXJyb3JUZXh0KGVycm9yKX1gKTtcbiAgICB9XG4gICAgaWYgKCFob2xkcykgY29udGludWU7XG4gICAgY29uc3QgYXNzaWduOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHt9O1xuICAgIGxldCByZWFzb246IHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICB0cnkge1xuICAgICAgZm9yIChjb25zdCBbbmFtZSwgcHJvZ3JhbV0gb2YgcnVsZS5zZXQpIGFzc2lnbltuYW1lXSA9IGZyb21DZWwocHJvZ3JhbShjdHgpKTtcbiAgICAgIGlmIChydWxlLnJlYXNvbikgcmVhc29uID0gU3RyaW5nKGZyb21DZWwocnVsZS5yZWFzb24oY3R4KSkpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBlcnJvcnMucHVzaChgJHtydWxlLmV2ZW50fTogJHtlcnJvclRleHQoZXJyb3IpfWApO1xuICAgICAgY29udGludWU7XG4gICAgfVxuICAgIGlmIChjb3VudGVyTmFtZSAmJiBjb3VudGVyICE9PSAwICYmICEoY291bnRlck5hbWUgaW4gYXNzaWduKSkgYXNzaWduW2NvdW50ZXJOYW1lXSA9IDA7XG4gICAgcmV0dXJuIHtcbiAgICAgIHByb3Bvc2FsOiB7XG4gICAgICAgIGV2ZW50OiBydWxlLmV2ZW50LFxuICAgICAgICAuLi4ocmVhc29uICE9PSB1bmRlZmluZWQgPyB7IGZhY3RzOiB7IHJlYXNvbiB9IH0gOiB7fSksXG4gICAgICAgIC4uLihPYmplY3Qua2V5cyhhc3NpZ24pLmxlbmd0aCA/IHsgYXNzaWduIH0gOiB7fSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbiAgaWYgKCF0YWJsZS5hZ2VudCkgcmV0dXJuIHRhYmxlLnJlYXNrID8gcmVhc2tPdXRjb21lKHRhYmxlLCBkYXRhLCBjb3VudGVyKSA6IHt9O1xuICBjb25zdCBjbGFpbWVkID0gKGN0eC5vdXRwdXRzIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KS5ldmVudDtcbiAgY29uc3QgdG9sZCA9XG4gICAgdGFibGUucnVsZXMuZmluZCgocikgPT4gci5ldmVudCA9PT0gY2xhaW1lZCAmJiByLm1lc3NhZ2UpID8/IHRhYmxlLnJ1bGVzLmZpbmQoKHIpID0+IHIubWVzc2FnZSk7XG4gIGNvbnN0IHJlYXNvbiA9IFtcbiAgICB0b2xkPy5tZXNzYWdlID8/XG4gICAgICBgTm8gZXZlbnQncyBjb25kaXRpb24gaGVsZCAoJHt0YWJsZUV2ZW50cyh0YWJsZS5ydWxlcyBhcyB1bmtub3duIGFzIEV2ZW50UnVsZVtdKS5qb2luKFwiLCBcIil9KS5gLFxuICAgIC4uLmVycm9ycyxcbiAgXS5qb2luKFwiXFxuXCIpO1xuICBpZiAoIXRhYmxlLnJvdW5kcykgcmV0dXJuIHsgZmFpbHVyZTogcmVhc29uIH07XG4gIGNvbnN0IHNlbnQgPSBjb3VudGVyICsgMTtcbiAgaWYgKHNlbnQgPj0gdGFibGUucm91bmRzLm1heCkge1xuICAgIHJldHVybiB7XG4gICAgICBwcm9wb3NhbDoge1xuICAgICAgICBldmVudDogdGFibGUucm91bmRzLm9uRXhoYXVzdGVkLFxuICAgICAgICBmYWN0czogeyByZWFzb24sIHJvdW5kczogdGFibGUucm91bmRzLm1heCB9LFxuICAgICAgICBhc3NpZ246IHsgW3RhYmxlLnJvdW5kcy5jb3VudGVyXTogMCB9LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgcHJvcG9zYWw6IHtcbiAgICAgIGV2ZW50OiB0YWJsZS5yb3VuZHMuZXZlbnQsXG4gICAgICBmYWN0czogeyByZWFzb24sIHJvdW5kOiBzZW50ICsgMSwgcm91bmRzOiB0YWJsZS5yb3VuZHMubWF4IH0sXG4gICAgICBhc3NpZ246IHsgW3RhYmxlLnJvdW5kcy5jb3VudGVyXTogc2VudCB9LFxuICAgIH0sXG4gIH07XG59XG5cbi8qKiBUaGUgc3RhdHVzZXMgb2YgYSBmb3JtIHRoYXQgaXMgY2xvc2VkIGJ5IGl0cyBhbnN3ZXJlcjogd2hhdCBhIHJlLWFzayBhbnN3ZXJzLiAqL1xuY29uc3QgUkVBU0tFRCA9IG5ldyBTZXQoW1wiYW5zd2VyZWRcIiwgXCJkZWNsaW5lZFwiXSk7XG4vKiogVGhlIHN0YXR1c2VzIG9mIGEgZm9ybSBub3QgY2xvc2VkIHlldDogdGhlIGxlYWYgd2FpdHMuICovXG5jb25zdCBQRU5ESU5HID0gbmV3IFNldChbXCJub25lXCIsIFwib3BlblwiXSk7XG5cbi8qKlxuICogQSBmb3JtIGxlYWYgd2hlcmUgbm8gcnVsZSBob2xkczogb25jZSBhIGZvcm0gaXQgYXNrcyBhZ2FpbiBpcyBhbnN3ZXJlZCBvciBkZWNsaW5lZCBhbmQgbm9uZSBvZlxuICogaXRzIGZvcm1zIGlzIHN0aWxsIG9wZW4sIHRoZSBsZWFmIGlzIGVudGVyZWQgYWdhaW4gKGByZWFzay5ldmVudGApIHdpdGggdGhhdCBmb3JtJ3MgcmVhc29uLCB0aGVcbiAqIHJlLWFza3MgY291bnRlZDsgd2l0aCBgcm91bmRzYCwgYG9uRXhoYXVzdGVkYCBmaXJlcyBvbmNlIGBtYXhgIGFza2luZ3Mgc2F0aXNmaWVkIG5vIHJ1bGUuXG4gKi9cbmZ1bmN0aW9uIHJlYXNrT3V0Y29tZSh0YWJsZTogQ29tcGlsZWRUYWJsZSwgZGF0YTogVGFibGVEYXRhLCBjb3VudGVyOiBudW1iZXIpOiBUYWJsZU91dGNvbWUge1xuICBjb25zdCByZWFzayA9IHRhYmxlLnJlYXNrO1xuICBpZiAoIXJlYXNrKSByZXR1cm4ge307XG4gIGNvbnN0IHN0YXR1cyA9IChpZDogc3RyaW5nKSA9PiBkYXRhLmZvcm1zW2lkXT8uc3RhdHVzID8/IFwibm9uZVwiO1xuICBpZiAodGFibGUuYXNrcy5zb21lKChpZCkgPT4gUEVORElORy5oYXMoc3RhdHVzKGlkKSkpKSByZXR1cm4ge307XG4gIGNvbnN0IGZvcm0gPSByZWFzay5mb3Jtcy5maW5kKChpZCkgPT4gUkVBU0tFRC5oYXMoc3RhdHVzKGlkKSkpO1xuICBpZiAoIWZvcm0pIHJldHVybiB7fTtcbiAgY29uc3QgcmVhc29uID0gcmVhc2sucmVhc29uc1tmb3JtXTtcbiAgY29uc3Qgc2VudCA9IGNvdW50ZXIgKyAxO1xuICBpZiAodGFibGUucm91bmRzICYmIHNlbnQgPj0gdGFibGUucm91bmRzLm1heCkge1xuICAgIHJldHVybiB7XG4gICAgICBwcm9wb3NhbDoge1xuICAgICAgICBldmVudDogdGFibGUucm91bmRzLm9uRXhoYXVzdGVkLFxuICAgICAgICBmYWN0czogeyByZWFzb24sIGZvcm0sIHJvdW5kczogdGFibGUucm91bmRzLm1heCB9LFxuICAgICAgICBhc3NpZ246IHsgW3JlYXNrLmNvdW50ZXJdOiAwIH0sXG4gICAgICB9LFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBwcm9wb3NhbDoge1xuICAgICAgZXZlbnQ6IHJlYXNrLmV2ZW50LFxuICAgICAgZmFjdHM6IHtcbiAgICAgICAgcmVhc29uLFxuICAgICAgICBmb3JtLFxuICAgICAgICByb3VuZDogc2VudCArIDEsXG4gICAgICAgIC4uLih0YWJsZS5yb3VuZHMgPyB7IHJvdW5kczogdGFibGUucm91bmRzLm1heCB9IDoge30pLFxuICAgICAgfSxcbiAgICAgIGFzc2lnbjogeyBbcmVhc2suY291bnRlcl06IHNlbnQgfSxcbiAgICB9LFxuICB9O1xufVxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIFNoYXJlZCBkYXRhLCByZWFkIGxhemlseVxuXG4vKiogVGhlIG1vc3Qgcm91bmRzIHtAbGluayBldmFsdWF0ZVdpdGhTaGFyZWR9IHJlYWRzIG1vcmUgc2hhcmVkIGZpbGVzIGluLiAqL1xuY29uc3QgU0hBUkVEX1JPVU5EUyA9IDY0O1xuXG4vKipcbiAqIFJ1bnMgYGV2YWx1YXRlYCBvdmVyIGBkYXRhYCB3aXRoIGBzaGFyZWRgIGhvbGRpbmcgdGhlIHNoYXJlZCBmaWxlcyBpdHMgZXhwcmVzc2lvbnMgbmFtZTogYVxuICogdmlldyB0aGF0IHJlY29yZHMgZWFjaCBwYXRoIGFza2VkIGFuZCBub3QgcmVhZCB5ZXQ7IHRoZSBwYXRocyBhcmUgcmVhZCAoYHJlYWRgKSBhbmQgdGhlXG4gKiBldmFsdWF0aW9uIHJ1bnMgYWdhaW4sIHVudGlsIGl0IGFza3MgZm9yIG5vdGhpbmcgbmV3LiBFeHByZXNzaW9ucyBhcmUgcHVyZSwgc28gdGhlIGxhc3QgcnVuXG4gKiBzZWVzIGV2ZXJ5IGZpbGUgaXQgcmVhZHM7IGEgcGF0aCB0aGF0IG5hbWVzIG5vIGZpbGUgaXMgYWJzZW50IChgXCJwXCIgaW4gc2hhcmVkYCBpcyBmYWxzZSkuXG4gKiBMaXN0aW5nIHRoZSBzaGFyZWQgZGF0YSAoYHNpemUoc2hhcmVkKWAsIGEgY29tcHJlaGVuc2lvbiBvdmVyIGl0KSBzZWVzIG9ubHkgdGhlIGZpbGVzIHJlYWQuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBldmFsdWF0ZVdpdGhTaGFyZWQ8VD4oXG4gIGRhdGE6IFRhYmxlRGF0YSxcbiAgcmVhZDogKHBhdGg6IHN0cmluZykgPT4gUHJvbWlzZTxzdHJpbmcgfCB1bmRlZmluZWQ+IHwgc3RyaW5nIHwgdW5kZWZpbmVkLFxuICBldmFsdWF0ZTogKGRhdGE6IFRhYmxlRGF0YSkgPT4gVCxcbik6IFByb21pc2U8VD4ge1xuICBjb25zdCBrbm93biA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmcgfCB1bmRlZmluZWQ+KE9iamVjdC5lbnRyaWVzKGRhdGEuc2hhcmVkID8/IHt9KSk7XG4gIGZvciAobGV0IHJvdW5kID0gMDsgOyByb3VuZCsrKSB7XG4gICAgY29uc3QgYXNrZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBjb25zdCB2aWV3ID0gc2hhcmVkVmlldyhrbm93biwgYXNrZWQpO1xuICAgIGNvbnN0IHJlc3VsdCA9IGV2YWx1YXRlKHsgLi4uZGF0YSwgc2hhcmVkOiB2aWV3IH0pO1xuICAgIGlmICghYXNrZWQuc2l6ZSB8fCByb3VuZCA+PSBTSEFSRURfUk9VTkRTKSByZXR1cm4gcmVzdWx0O1xuICAgIGZvciAoY29uc3QgcGF0aCBvZiBhc2tlZCkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCByZWFkKHBhdGgucmVwbGFjZSgvXlxcLysvLCBcIlwiKSk7XG4gICAgICBrbm93bi5zZXQocGF0aCwgdHlwZW9mIHZhbHVlID09PSBcInN0cmluZ1wiID8gdmFsdWUgOiB1bmRlZmluZWQpO1xuICAgIH1cbiAgfVxufVxuXG4vKiogQSByZWFkLW9ubHkgbWFwIG9mIHNoYXJlZCBmaWxlcyBieSBwYXRoIHRoYXQgcmVjb3JkcyB0aGUgcGF0aHMgaXQgaXMgYXNrZWQgYW5kIGxhY2tzLiAqL1xuZnVuY3Rpb24gc2hhcmVkVmlldyhcbiAga25vd246IE1hcDxzdHJpbmcsIHN0cmluZyB8IHVuZGVmaW5lZD4sXG4gIGFza2VkOiBTZXQ8c3RyaW5nPixcbik6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4ge1xuICBjb25zdCBsb29rdXAgPSAoa2V5OiBzdHJpbmcgfCBzeW1ib2wpID0+IHtcbiAgICBpZiAodHlwZW9mIGtleSAhPT0gXCJzdHJpbmdcIikgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICBpZiAoIWtub3duLmhhcyhrZXkpKSBhc2tlZC5hZGQoa2V5KTtcbiAgICByZXR1cm4ga25vd24uZ2V0KGtleSk7XG4gIH07XG4gIHJldHVybiBuZXcgUHJveHkoe30gYXMgUmVjb3JkPHN0cmluZywgc3RyaW5nPiwge1xuICAgIGdldDogKF8sIGtleSkgPT4gKGtleSA9PT0gXCJjb25zdHJ1Y3RvclwiID8gT2JqZWN0IDogbG9va3VwKGtleSkpLFxuICAgIGhhczogKF8sIGtleSkgPT4gbG9va3VwKGtleSkgIT09IHVuZGVmaW5lZCxcbiAgICBnZXRPd25Qcm9wZXJ0eURlc2NyaXB0b3I6IChfLCBrZXkpID0+IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gbG9va3VwKGtleSk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IHVuZGVmaW5lZFxuICAgICAgICA/IHVuZGVmaW5lZFxuICAgICAgICA6IHsgdmFsdWUsIGVudW1lcmFibGU6IHRydWUsIGNvbmZpZ3VyYWJsZTogdHJ1ZSwgd3JpdGFibGU6IGZhbHNlIH07XG4gICAgfSxcbiAgICBvd25LZXlzOiAoKSA9PiBbLi4ua25vd25dLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZCkubWFwKChba10pID0+IGspLFxuICAgIGdldFByb3RvdHlwZU9mOiAoKSA9PiBPYmplY3QucHJvdG90eXBlLFxuICAgIHNldDogKCkgPT4gZmFsc2UsXG4gICAgZGVmaW5lUHJvcGVydHk6ICgpID0+IGZhbHNlLFxuICAgIGRlbGV0ZVByb3BlcnR5OiAoKSA9PiBmYWxzZSxcbiAgfSk7XG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gVGhlIGVudHJ5IG9mIGEgdGFibGUgbGVhZiB3aXRob3V0IGEgaGFuZGxlclxuXG4vKiogV2hhdCBhIHRhYmxlIGxlYWYgZG9lcyBvbiBlbnRyeTogdGhlIGZvcm1zIGl0IG9wZW5zLCB0aGUgY2hpbGRyZW4gaXQgc3Bhd25zLCB0aGUgZmlsZXMgaXQgd3JpdGVzLiAqL1xuZXhwb3J0IHR5cGUgRW50cnlQbGFuID0ge1xuICBmb3JtczogQXJyYXk8e1xuICAgIGlkOiBzdHJpbmc7XG4gICAgLyoqIFRoZSBtZXNzYWdlLCBpbnRlcnBvbGF0ZWQgKGFic2VudDogdGhlIGNoYXJ0J3MpLiAqL1xuICAgIG1lc3NhZ2U/OiBzdHJpbmc7XG4gICAgLyoqIEZpZWxkIGRlc2NyaXB0aW9ucywgaW50ZXJwb2xhdGVkLiAqL1xuICAgIGZpZWxkczogUmVjb3JkPHN0cmluZywgc3RyaW5nPjtcbiAgICAvKiogSW5pdGlhbCB2YWx1ZXMgZnJvbSBgZGVmYXVsdHNgLiAqL1xuICAgIGRlZmF1bHRzPzogUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIH0+O1xuICBzcGF3bnM6IEFycmF5PHsga2V5OiBzdHJpbmc7IHByb2Nlc3M6IHN0cmluZzsgcGFyYW1ldGVyczogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfT47XG4gIC8qKiBUaGUgdmFyaWFibGUgdGhlIHNwYXducycga2V5cyBnbyBpbnRvLiAqL1xuICBpbnRvPzogc3RyaW5nO1xuICB3cml0ZXM6IEFycmF5PHsgcGF0aDogc3RyaW5nOyBjb250ZW50OiBzdHJpbmc7IHNoYXJlZDogYm9vbGVhbiB9PjtcbiAgLyoqIFdoeSB0aGUgZW50cnkgY2Fubm90IGJlIGRvbmUgKGFuIGV4cHJlc3Npb24gdGhhdCBmYWlscyk6IHRoZSB2aXNpdCBmYWlscy4gKi9cbiAgcHJvYmxlbXM6IHN0cmluZ1tdO1xufTtcblxuLyoqXG4gKiBFdmFsdWF0ZXMgYSB0YWJsZSBsZWFmJ3MgZW50cnkgb3ZlciBvbmUgZXZhbHVhdGlvbidzIGRhdGE6IGl0cyBmb3JtcycgdGV4dHMgYW5kIGRlZmF1bHRzLCBvbmVcbiAqIHNwYXduIHBlciBpdGVtIG9mIGBzcGF3bi5mb3JFYWNoYCAoYnV0IHRob3NlIGBza2lwSWZgIGhvbGRzIGZvciksIHRoZSB3cml0ZXMgd2hvc2UgYHdoZW5gIGhvbGRzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVFbnRyeSh0YWJsZTogQ29tcGlsZWRUYWJsZSwgZGF0YTogVGFibGVEYXRhKTogRW50cnlQbGFuIHtcbiAgY29uc3QgY3R4ID0gdGFibGVDb250ZXh0KHRhYmxlLCBkYXRhKTtcbiAgY29uc3QgcGxhbjogRW50cnlQbGFuID0geyBmb3JtczogW10sIHNwYXduczogW10sIHdyaXRlczogW10sIHByb2JsZW1zOiBbXSB9O1xuICBjb25zdCBhdHRlbXB0ID0gPFQ+KHdoZXJlOiBzdHJpbmcsIGY6ICgpID0+IFQpOiBUIHwgdW5kZWZpbmVkID0+IHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGYoKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgcGxhbi5wcm9ibGVtcy5wdXNoKGAke3doZXJlfTogJHtlcnJvclRleHQoZXJyb3IpfWApO1xuICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICB9XG4gIH07XG4gIGZvciAoY29uc3QgZm9ybSBvZiB0YWJsZS5lbnRyeS5mb3Jtcykge1xuICAgIGNvbnN0IG91dDogRW50cnlQbGFuW1wiZm9ybXNcIl1bbnVtYmVyXSA9IHsgaWQ6IGZvcm0uaWQsIGZpZWxkczoge30gfTtcbiAgICBpZiAoZm9ybS5tZXNzYWdlKSB7XG4gICAgICBjb25zdCB0ZXh0ID0gYXR0ZW1wdChgYXNrcy4ke2Zvcm0uaWR9Lm1lc3NhZ2VgLCAoKSA9PlxuICAgICAgICByZW5kZXJUZW1wbGF0ZShmb3JtLm1lc3NhZ2UgPz8gW10sIGN0eCksXG4gICAgICApO1xuICAgICAgaWYgKHRleHQgIT09IHVuZGVmaW5lZCkgb3V0Lm1lc3NhZ2UgPSB0ZXh0O1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IFtmaWVsZCwgcGFydHNdIG9mIGZvcm0uZmllbGRzKSB7XG4gICAgICBjb25zdCB3aGVyZSA9IGBhc2tzLiR7Zm9ybS5pZH0uc2NoZW1hLnByb3BlcnRpZXMuJHtmaWVsZH0uZGVzY3JpcHRpb25gO1xuICAgICAgY29uc3QgdGV4dCA9IGF0dGVtcHQod2hlcmUsICgpID0+IHJlbmRlclRlbXBsYXRlKHBhcnRzLCBjdHgpKTtcbiAgICAgIGlmICh0ZXh0ICE9PSB1bmRlZmluZWQpIG91dC5maWVsZHNbZmllbGRdID0gdGV4dDtcbiAgICB9XG4gICAgaWYgKGZvcm0uZGVmYXVsdHMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBkZWZhdWx0czogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7fTtcbiAgICAgIGZvciAoY29uc3QgW2ZpZWxkLCBwcm9ncmFtXSBvZiBmb3JtLmRlZmF1bHRzKSB7XG4gICAgICAgIGNvbnN0IHZhbHVlID0gYXR0ZW1wdChgYXNrcy4ke2Zvcm0uaWR9LmRlZmF1bHRzLiR7ZmllbGR9YCwgKCkgPT4gZnJvbUNlbChwcm9ncmFtKGN0eCkpKTtcbiAgICAgICAgaWYgKHZhbHVlICE9PSB1bmRlZmluZWQgJiYgdmFsdWUgIT09IG51bGwpIGRlZmF1bHRzW2ZpZWxkXSA9IHZhbHVlO1xuICAgICAgfVxuICAgICAgb3V0LmRlZmF1bHRzID0gZGVmYXVsdHM7XG4gICAgfVxuICAgIHBsYW4uZm9ybXMucHVzaChvdXQpO1xuICB9XG4gIGNvbnN0IHNwYXduID0gdGFibGUuZW50cnkuc3Bhd247XG4gIGlmIChzcGF3bikge1xuICAgIGlmIChzcGF3bi5pbnRvKSBwbGFuLmludG8gPSBzcGF3bi5pbnRvO1xuICAgIGNvbnN0IGl0ZW1zOiB1bmtub3duID0gYXR0ZW1wdChcInNwYXduLmZvckVhY2hcIiwgKCkgPT4gc3Bhd24uZm9yRWFjaChjdHgpKTtcbiAgICBpZiAoaXRlbXMgIT09IHVuZGVmaW5lZCAmJiAhQXJyYXkuaXNBcnJheShpdGVtcykpIHtcbiAgICAgIHBsYW4ucHJvYmxlbXMucHVzaChgc3Bhd24uZm9yRWFjaDogZ2F2ZSAke2NlbFRleHQoaXRlbXMpfSwgbm90IGEgbGlzdGApO1xuICAgIH0gZWxzZSBpZiAoaXRlbXMpIHtcbiAgICAgIGNvbnN0IGtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICAgIChpdGVtcyBhcyB1bmtub3duW10pLmZvckVhY2goKGl0ZW0sIGkpID0+IHtcbiAgICAgICAgY29uc3QgaXRlbUN0eCA9IHsgLi4uY3R4LCBpdGVtLCBpbmRleDogQmlnSW50KGkpIH07XG4gICAgICAgIGNvbnN0IGF0ID0gYHNwYXduIChpdGVtICR7aX0pYDtcbiAgICAgICAgaWYgKHNwYXduLnNraXBJZikge1xuICAgICAgICAgIGNvbnN0IHNraXAgPSBhdHRlbXB0KGAke2F0fS5za2lwSWZgLCAoKSA9PiBzcGF3bi5za2lwSWY/LihpdGVtQ3R4KSk7XG4gICAgICAgICAgaWYgKHNraXAgPT09IHVuZGVmaW5lZCkgcmV0dXJuO1xuICAgICAgICAgIGlmICh0eXBlb2Ygc2tpcCAhPT0gXCJib29sZWFuXCIpIHtcbiAgICAgICAgICAgIHBsYW4ucHJvYmxlbXMucHVzaChgJHthdH0uc2tpcElmOiBnYXZlICR7Y2VsVGV4dChza2lwKX0sIG5vdCBhIGJvb2xgKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHNraXApIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBrZXkgPSBhdHRlbXB0KGAke2F0fS5rZXlgLCAoKSA9PiBzcGF3bi5rZXkoaXRlbUN0eCkpO1xuICAgICAgICBpZiAoa2V5ID09PSB1bmRlZmluZWQpIHJldHVybjtcbiAgICAgICAgaWYgKHR5cGVvZiBrZXkgIT09IFwic3RyaW5nXCIgfHwgIWtleSkge1xuICAgICAgICAgIHBsYW4ucHJvYmxlbXMucHVzaChgJHthdH0ua2V5OiBnYXZlICR7Y2VsVGV4dChrZXkpfSwgbm90IGEga2V5YCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChrZXlzLmhhcyhrZXkpKSB7XG4gICAgICAgICAgcGxhbi5wcm9ibGVtcy5wdXNoKGAke2F0fS5rZXk6IFwiJHtrZXl9XCIgaXMgdGhlIGtleSBvZiBhbiBlYXJsaWVyIGl0ZW1gKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAga2V5cy5hZGQoa2V5KTtcbiAgICAgICAgY29uc3QgcGFyYW1ldGVyczogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7fTtcbiAgICAgICAgZm9yIChjb25zdCBbbmFtZSwgcHJvZ3JhbV0gb2Ygc3Bhd24ucGFyYW1ldGVycykge1xuICAgICAgICAgIGNvbnN0IHZhbHVlID0gYXR0ZW1wdChgJHthdH0ucGFyYW1ldGVycy4ke25hbWV9YCwgKCkgPT4gZnJvbUNlbChwcm9ncmFtKGl0ZW1DdHgpKSk7XG4gICAgICAgICAgaWYgKHZhbHVlICE9PSB1bmRlZmluZWQpIHBhcmFtZXRlcnNbbmFtZV0gPSB2YWx1ZTtcbiAgICAgICAgfVxuICAgICAgICBwbGFuLnNwYXducy5wdXNoKHsga2V5LCBwcm9jZXNzOiBzcGF3bi5wcm9jZXNzLCBwYXJhbWV0ZXJzIH0pO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG4gIHRhYmxlLmVudHJ5LndyaXRlcy5mb3JFYWNoKCh3cml0ZSwgaSkgPT4ge1xuICAgIGlmICh3cml0ZS53aGVuKSB7XG4gICAgICBjb25zdCBob2xkcyA9IGF0dGVtcHQoYHdyaXRlWyR7aX1dLndoZW5gLCAoKSA9PiB3cml0ZS53aGVuPy4oY3R4KSk7XG4gICAgICBpZiAoaG9sZHMgIT09IHRydWUpIHtcbiAgICAgICAgaWYgKGhvbGRzICE9PSB1bmRlZmluZWQgJiYgaG9sZHMgIT09IGZhbHNlKSB7XG4gICAgICAgICAgcGxhbi5wcm9ibGVtcy5wdXNoKGB3cml0ZVske2l9XS53aGVuOiBnYXZlICR7Y2VsVGV4dChob2xkcyl9LCBub3QgYSBib29sYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBwYXRoID0gYXR0ZW1wdChgd3JpdGVbJHtpfV0ucGF0aGAsICgpID0+IHdyaXRlLnBhdGgoY3R4KSk7XG4gICAgY29uc3QgY29udGVudCA9IGF0dGVtcHQoYHdyaXRlWyR7aX1dLmNvbnRlbnRgLCAoKSA9PiB3cml0ZS5jb250ZW50KGN0eCkpO1xuICAgIGlmIChwYXRoID09PSB1bmRlZmluZWQgfHwgY29udGVudCA9PT0gdW5kZWZpbmVkKSByZXR1cm47XG4gICAgaWYgKHR5cGVvZiBwYXRoICE9PSBcInN0cmluZ1wiIHx8ICFwYXRoLnRyaW0oKSkge1xuICAgICAgcGxhbi5wcm9ibGVtcy5wdXNoKGB3cml0ZVske2l9XS5wYXRoOiBnYXZlICR7Y2VsVGV4dChwYXRoKX0sIG5vdCBhIHBhdGhgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgcGxhbi53cml0ZXMucHVzaCh7XG4gICAgICBwYXRoOiBwYXRoLnJlcGxhY2UoL15cXC8rLywgXCJcIiksXG4gICAgICBjb250ZW50OiBjZWxUZXh0KGNvbnRlbnQpLFxuICAgICAgc2hhcmVkOiB3cml0ZS5zaGFyZWQsXG4gICAgfSk7XG4gIH0pO1xuICByZXR1cm4gcGxhbjtcbn1cbiIsICJpbXBvcnQgeyBFTkdJTkVfRVZFTlRfREVTQ1JJUFRJT05TIH0gZnJvbSBcIi4vZW5naW5lLWV2ZW50cy50c1wiO1xuaW1wb3J0IHtcbiAgbm9ybWFsaXplRXZlbnRUYWJsZSxcbiAgbm9ybWFsaXplUm91bmRzLFxuICBub3JtYWxpemVUYWJsZVNwYXduLFxuICBub3JtYWxpemVUYWJsZVdyaXRlcyxcbiAgcmVhc2tGb3Jtc09mLFxuICBzZW5kQmFja0V2ZW50T2YsXG4gIHRhYmxlRXZlbnRzLFxufSBmcm9tIFwiLi9ldmVudC10YWJsZXMudHNcIjtcbmltcG9ydCB0eXBlIHtcbiAgQ2hhcnRFdmVudCxcbiAgQ2hhcnRFdmVudElucHV0LFxuICBEYXRhU3BlY3MsXG4gIFByb2Nlc3NTdGF0ZSxcbiAgU3Bhd25TcGVjLFxuICBWYXJpYWJsZVNwZWMsXG59IGZyb20gXCIuL3R5cGVzLnRzXCI7XG5cbmNvbnN0IEVWRU5UX0ZJRUxEUyA9IG5ldyBTZXQoW1wiZGVzY3JpcHRpb25cIiwgXCJsYWJlbFwiLCBcInNvdXJjZVwiLCBcImNvbmRpdGlvblwiXSk7XG5cbi8qKiBBbiBhdXRob3JlZCBldmVudCBhcyBhbiBvYmplY3Q6IGEgYmFyZSBzZW50ZW5jZSBpcyBzaG9ydGhhbmQgZm9yIGB7IGRlc2NyaXB0aW9uIH1gLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZUV2ZW50KGV2ZW50OiBDaGFydEV2ZW50SW5wdXQpOiBDaGFydEV2ZW50IHtcbiAgaWYgKHR5cGVvZiBldmVudCA9PT0gXCJzdHJpbmdcIikgcmV0dXJuIHsgZGVzY3JpcHRpb246IGV2ZW50IH07XG4gIGNvbnN0IG91dDogQ2hhcnRFdmVudCA9IHsgZGVzY3JpcHRpb246IGV2ZW50LmRlc2NyaXB0aW9uIH07XG4gIGlmIChldmVudC5sYWJlbCAhPT0gdW5kZWZpbmVkKSBvdXQubGFiZWwgPSBldmVudC5sYWJlbDtcbiAgaWYgKGV2ZW50LnNvdXJjZSAhPT0gdW5kZWZpbmVkKSBvdXQuc291cmNlID0gZXZlbnQuc291cmNlO1xuICBpZiAoZXZlbnQuY29uZGl0aW9uICE9PSB1bmRlZmluZWQpIG91dC5jb25kaXRpb24gPSBldmVudC5jb25kaXRpb247XG4gIHJldHVybiBvdXQ7XG59XG5cbi8qKiBXaHkgYW4gYXV0aG9yZWQgZXZlbnQgaXMgbWFsZm9ybWVkLCBvciB1bmRlZmluZWQgd2hlbiBpdCBpcyB3ZWxsIGZvcm1lZC4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmVudFByb2JsZW0oZXZlbnQ6IHVua25vd24pOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICBpZiAodHlwZW9mIGV2ZW50ID09PSBcInN0cmluZ1wiKSByZXR1cm4gZXZlbnQudHJpbSgpID8gdW5kZWZpbmVkIDogXCJpcyBhbiBlbXB0eSBzZW50ZW5jZVwiO1xuICBpZiAodHlwZW9mIGV2ZW50ICE9PSBcIm9iamVjdFwiIHx8IGV2ZW50ID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkoZXZlbnQpKSB7XG4gICAgcmV0dXJuIFwibXVzdCBiZSBhIHNlbnRlbmNlIG9yIGFuIG9iamVjdCB3aXRoIGEgZGVzY3JpcHRpb25cIjtcbiAgfVxuICBjb25zdCBlID0gZXZlbnQgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGlmICh0eXBlb2YgZS5kZXNjcmlwdGlvbiAhPT0gXCJzdHJpbmdcIiB8fCAhZS5kZXNjcmlwdGlvbi50cmltKCkpIHtcbiAgICByZXR1cm4gXCJoYXMgbm8gZGVzY3JpcHRpb25cIjtcbiAgfVxuICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhlKSkge1xuICAgIGlmICghRVZFTlRfRklFTERTLmhhcyhrZXkpKSByZXR1cm4gYGhhcyBhbiB1bmtub3duIGZpZWxkIFwiJHtrZXl9XCJgO1xuICAgIGlmICh0eXBlb2YgdmFsdWUgIT09IFwic3RyaW5nXCIpIHJldHVybiBgaGFzIGEgXCIke2tleX1cIiB0aGF0IGlzIG5vdCBhIHN0cmluZ2A7XG4gIH1cbiAgcmV0dXJuIHVuZGVmaW5lZDtcbn1cblxuLyoqIEFuIGF1dGhvcmVkIHNwYXduIGVudHJ5IGFzIGFuIG9iamVjdDogYSBiYXJlIG5hbWUgaXMgc2hvcnRoYW5kIGZvciBgeyBwcm9jZXNzIH1gLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZVNwYXduKHNwYXduOiB1bmtub3duKTogU3Bhd25TcGVjIHwgdW5kZWZpbmVkIHtcbiAgaWYgKHR5cGVvZiBzcGF3biA9PT0gXCJzdHJpbmdcIiAmJiBzcGF3bikgcmV0dXJuIHsgcHJvY2Vzczogc3Bhd24gfTtcbiAgaWYgKHR5cGVvZiBzcGF3biAhPT0gXCJvYmplY3RcIiB8fCBzcGF3biA9PT0gbnVsbCB8fCBBcnJheS5pc0FycmF5KHNwYXduKSkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgY29uc3QgcyA9IHNwYXduIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBpZiAodHlwZW9mIHMucHJvY2VzcyAhPT0gXCJzdHJpbmdcIiB8fCAhcy5wcm9jZXNzKSByZXR1cm4gdW5kZWZpbmVkO1xuICBmb3IgKGNvbnN0IGtleSBvZiBPYmplY3Qua2V5cyhzKSkgaWYgKGtleSAhPT0gXCJwcm9jZXNzXCIgJiYga2V5ICE9PSBcInBhcmFtZXRlcnNcIikgcmV0dXJuIHVuZGVmaW5lZDtcbiAgaWYgKHMucGFyYW1ldGVycyA9PT0gdW5kZWZpbmVkKSByZXR1cm4geyBwcm9jZXNzOiBzLnByb2Nlc3MgfTtcbiAgaWYgKHR5cGVvZiBzLnBhcmFtZXRlcnMgIT09IFwib2JqZWN0XCIgfHwgcy5wYXJhbWV0ZXJzID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkocy5wYXJhbWV0ZXJzKSkge1xuICAgIHJldHVybiB1bmRlZmluZWQ7XG4gIH1cbiAgcmV0dXJuIHsgcHJvY2Vzczogcy5wcm9jZXNzLCBwYXJhbWV0ZXJzOiBzLnBhcmFtZXRlcnMgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfTtcbn1cblxuZXhwb3J0IHR5cGUgQ2hhcnRQcm9ibGVtID0geyBwYXRoOiBzdHJpbmdbXTsgbWVzc2FnZTogc3RyaW5nIH07XG5cbi8qKiBUaGUga2V5IGVhY2gga2luZCBvZiBhIHN0YXRlJ3MgZGVjbGFyZWQgZGF0YSBpcyBuYW1lZCBieS4gKi9cbmNvbnN0IERBVEFfU1BFQ19LRVlTID0geyBmaWxlczogXCJwYXRoXCIsIHZhcmlhYmxlczogXCJuYW1lXCIgfSBhcyBjb25zdDtcblxuLyoqXG4gKiBBIHN0YXRlJ3MgYGlucHV0c2Agb3IgYG91dHB1dHNgLCBpdHMgbWFsZm9ybWVkIGVudHJpZXMgZHJvcHBlZCBhbmQgcmVwb3J0ZWQgKHN0YXRld2Fsa2VyLWZzbSM0MzQpOlxuICogYW4gb2JqZWN0IG9mIGBmaWxlc2AgKGVhY2ggYHsgcGF0aCwgXHUyMDI2IH1gKSBhbmQgYHZhcmlhYmxlc2AgKGVhY2ggYHsgbmFtZSwgXHUyMDI2IH1gKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5vcm1hbGl6ZURhdGFTcGVjcyhcbiAgc2lkZTogXCJpbnB1dHNcIiB8IFwib3V0cHV0c1wiIHwgXCJjZWxsc1wiLFxuICByYXc6IHVua25vd24sXG4pOiB7IHNwZWNzOiBEYXRhU3BlY3M7IHByb2JsZW1zOiBzdHJpbmdbXSB9IHtcbiAgY29uc3QgcHJvYmxlbXM6IHN0cmluZ1tdID0gW107XG4gIGlmICh0eXBlb2YgcmF3ICE9PSBcIm9iamVjdFwiIHx8IHJhdyA9PT0gbnVsbCB8fCBBcnJheS5pc0FycmF5KHJhdykpIHtcbiAgICByZXR1cm4geyBzcGVjczoge30sIHByb2JsZW1zOiBbYCcke3NpZGV9JyBtdXN0IGJlIGFuIG9iamVjdCB3aXRoIGZpbGVzIGFuZCB2YXJpYWJsZXNgXSB9O1xuICB9XG4gIGNvbnN0IHNwZWNzID0geyAuLi4ocmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSB9IGFzIERhdGFTcGVjcyAmIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBmb3IgKGNvbnN0IFtraW5kLCBrZXldIG9mIE9iamVjdC5lbnRyaWVzKERBVEFfU1BFQ19LRVlTKSBhcyBBcnJheTxcbiAgICBba2V5b2YgdHlwZW9mIERBVEFfU1BFQ19LRVlTLCBzdHJpbmddXG4gID4pIHtcbiAgICBjb25zdCBsaXN0ID0gKHJhdyBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilba2luZF07XG4gICAgaWYgKGxpc3QgPT09IHVuZGVmaW5lZCkgY29udGludWU7XG4gICAgaWYgKCFBcnJheS5pc0FycmF5KGxpc3QpKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKGAnJHtzaWRlfS4ke2tpbmR9JyBtdXN0IGJlIGFuIGFycmF5YCk7XG4gICAgICBkZWxldGUgc3BlY3Nba2luZF07XG4gICAgICBjb250aW51ZTtcbiAgICB9XG4gICAgY29uc3Qga2VwdDogdW5rbm93bltdID0gW107XG4gICAgbGlzdC5mb3JFYWNoKChlbnRyeSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb2sgPVxuICAgICAgICB0eXBlb2YgZW50cnkgPT09IFwib2JqZWN0XCIgJiZcbiAgICAgICAgZW50cnkgIT09IG51bGwgJiZcbiAgICAgICAgIUFycmF5LmlzQXJyYXkoZW50cnkpICYmXG4gICAgICAgIHR5cGVvZiAoZW50cnkgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pW2tleV0gPT09IFwic3RyaW5nXCI7XG4gICAgICBpZiAob2spIGtlcHQucHVzaChlbnRyeSk7XG4gICAgICBlbHNlIHtcbiAgICAgICAgcHJvYmxlbXMucHVzaChcbiAgICAgICAgICBgJHtzaWRlfS4ke2tpbmR9WyR7aX1dIG11c3QgYmUgYW4gb2JqZWN0IHdpdGggYSBzdHJpbmcgJHtrZXl9OiAke0pTT04uc3RyaW5naWZ5KGVudHJ5KX1gLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0pO1xuICAgIChzcGVjcyBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilba2luZF0gPSBrZXB0O1xuICB9XG4gIHJldHVybiB7IHNwZWNzLCBwcm9ibGVtcyB9O1xufVxuXG4vKipcbiAqIFRoZSBjaGFydCB3aXRoIGV2ZXJ5IGV2ZW50IGFuZCBzcGF3biBlbnRyeSBub3JtYWxpemVkLCBhbmQgdGhlIHByb2JsZW1zIGZvdW5kIG9uIHRoZSB3YXkuXG4gKiBNYWxmb3JtZWQgZW50cmllcyBhcmUgZHJvcHBlZCBmcm9tIHRoZSByZXN1bHQgYW5kIHJlcG9ydGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gbm9ybWFsaXplQ2hhcnQocmF3OiB1bmtub3duKTogeyBjaGFydD86IFByb2Nlc3NTdGF0ZTsgcHJvYmxlbXM6IENoYXJ0UHJvYmxlbVtdIH0ge1xuICBjb25zdCBwcm9ibGVtczogQ2hhcnRQcm9ibGVtW10gPSBbXTtcbiAgaWYgKHR5cGVvZiByYXcgIT09IFwib2JqZWN0XCIgfHwgcmF3ID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkocmF3KSkge1xuICAgIHJldHVybiB7IHByb2JsZW1zOiBbeyBwYXRoOiBbXSwgbWVzc2FnZTogXCJ0aGUgY2hhcnQgbXVzdCBiZSBhbiBvYmplY3RcIiB9XSB9O1xuICB9XG4gIGNvbnN0IHdhbGsgPSAoc3RhdGU6IFJlY29yZDxzdHJpbmcsIHVua25vd24+LCBwYXRoOiBzdHJpbmdbXSk6IFByb2Nlc3NTdGF0ZSA9PiB7XG4gICAgY29uc3Qga2V5ID0gdHlwZW9mIHN0YXRlLmtleSA9PT0gXCJzdHJpbmdcIiA/IHN0YXRlLmtleSA6IFwiXCI7XG4gICAgY29uc3QgaGVyZSA9IFsuLi5wYXRoLCBrZXldO1xuICAgIGNvbnN0IG91dCA9IHsgLi4uc3RhdGUgfSBhcyBQcm9jZXNzU3RhdGU7XG4gICAgaWYgKEFycmF5LmlzQXJyYXkoc3RhdGUuZXZlbnRzKSkge1xuICAgICAgLy8gQW4gZXZlbnRzIHRhYmxlOiBpdHMgcnVsZXMgZGVjbGFyZSB0aGUgZXZlbnRzIChldmVudC10YWJsZXMudHMpLlxuICAgICAgY29uc3Qgbm9ybWFsaXplZCA9IG5vcm1hbGl6ZUV2ZW50VGFibGUoc3RhdGUuZXZlbnRzKTtcbiAgICAgIGZvciAoY29uc3QgbWVzc2FnZSBvZiBub3JtYWxpemVkLnByb2JsZW1zKSBwcm9ibGVtcy5wdXNoKHsgcGF0aDogaGVyZSwgbWVzc2FnZSB9KTtcbiAgICAgIG91dC50YWJsZSA9IG5vcm1hbGl6ZWQudGFibGU7XG4gICAgICBvdXQuZXZlbnRzID0gbm9ybWFsaXplZC5ldmVudHM7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5ldmVudHMgIT09IHVuZGVmaW5lZCkge1xuICAgICAgY29uc3QgZXZlbnRzOiBSZWNvcmQ8c3RyaW5nLCBDaGFydEV2ZW50PiA9IHt9O1xuICAgICAgaWYgKFxuICAgICAgICB0eXBlb2Ygc3RhdGUuZXZlbnRzICE9PSBcIm9iamVjdFwiIHx8XG4gICAgICAgIHN0YXRlLmV2ZW50cyA9PT0gbnVsbCB8fFxuICAgICAgICBBcnJheS5pc0FycmF5KHN0YXRlLmV2ZW50cylcbiAgICAgICkge1xuICAgICAgICBwcm9ibGVtcy5wdXNoKHsgcGF0aDogaGVyZSwgbWVzc2FnZTogXCInZXZlbnRzJyBtdXN0IGJlIGFuIG9iamVjdFwiIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZm9yIChjb25zdCBbbmFtZSwgZXZlbnRdIG9mIE9iamVjdC5lbnRyaWVzKHN0YXRlLmV2ZW50cykpIHtcbiAgICAgICAgICBjb25zdCBwcm9ibGVtID0gZXZlbnRQcm9ibGVtKGV2ZW50KTtcbiAgICAgICAgICBpZiAocHJvYmxlbSkgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IGBldmVudCBcIiR7bmFtZX1cIiAke3Byb2JsZW19YCB9KTtcbiAgICAgICAgICBlbHNlIGV2ZW50c1tuYW1lXSA9IG5vcm1hbGl6ZUV2ZW50KGV2ZW50IGFzIENoYXJ0RXZlbnRJbnB1dCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIG91dC5ldmVudHMgPSBldmVudHM7XG4gICAgfVxuICAgIGlmIChzdGF0ZS5zcGF3bnMgIT09IHVuZGVmaW5lZCkge1xuICAgICAgY29uc3Qgc3Bhd25zOiBTcGF3blNwZWNbXSA9IFtdO1xuICAgICAgaWYgKCFBcnJheS5pc0FycmF5KHN0YXRlLnNwYXducykpIHtcbiAgICAgICAgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IFwiJ3NwYXducycgbXVzdCBiZSBhbiBhcnJheVwiIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3RhdGUuc3Bhd25zLmZvckVhY2goKGVudHJ5LCBpKSA9PiB7XG4gICAgICAgICAgY29uc3Qgc3Bhd24gPSBub3JtYWxpemVTcGF3bihlbnRyeSk7XG4gICAgICAgICAgaWYgKHNwYXduKSBzcGF3bnMucHVzaChzcGF3bik7XG4gICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgICAgICAgcGF0aDogaGVyZSxcbiAgICAgICAgICAgICAgbWVzc2FnZTogYHNwYXduICR7aX0gbXVzdCBiZSBhIHByb2Nlc3MgbmFtZSBvciB7IHByb2Nlc3MsIHBhcmFtZXRlcnM/IH1gLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIG91dC5zcGF3bnMgPSBzcGF3bnM7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc2lkZSBvZiBbXCJpbnB1dHNcIiwgXCJvdXRwdXRzXCIsIFwiY2VsbHNcIl0gYXMgY29uc3QpIHtcbiAgICAgIGlmIChzdGF0ZVtzaWRlXSA9PT0gdW5kZWZpbmVkKSBjb250aW51ZTtcbiAgICAgIGlmIChzaWRlID09PSBcImNlbGxzXCIgJiYgIUFycmF5LmlzQXJyYXkoc3RhdGUuc3RhdGVzKSkge1xuICAgICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgICBwYXRoOiBoZXJlLFxuICAgICAgICAgIG1lc3NhZ2U6IFwiJ2NlbGxzJyBiZWxvbmcgdG8gYSBjb21wb3NpdGUgc3RhdGUgb3IgdGhlIHJvb3Q6IHdoYXQgaXRzIHN1YnN0YXRlcyBzaGFyZVwiLFxuICAgICAgICB9KTtcbiAgICAgICAgZGVsZXRlIG91dC5jZWxscztcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCB7IHNwZWNzLCBwcm9ibGVtczogZm91bmQgfSA9IG5vcm1hbGl6ZURhdGFTcGVjcyhzaWRlLCBzdGF0ZVtzaWRlXSk7XG4gICAgICBmb3IgKGNvbnN0IG1lc3NhZ2Ugb2YgZm91bmQpIHByb2JsZW1zLnB1c2goeyBwYXRoOiBoZXJlLCBtZXNzYWdlIH0pO1xuICAgICAgb3V0W3NpZGVdID0gc3BlY3M7XG4gICAgfVxuICAgIG5vcm1hbGl6ZVRhYmxlU3RhdGUob3V0LCBoZXJlLCBwcm9ibGVtcyk7XG4gICAgaWYgKEFycmF5LmlzQXJyYXkoc3RhdGUuc3RhdGVzKSkge1xuICAgICAgY29uc3Qgc3RhdGVzOiBQcm9jZXNzU3RhdGVbXSA9IFtdO1xuICAgICAgc3RhdGUuc3RhdGVzLmZvckVhY2goKGNoaWxkLCBpKSA9PiB7XG4gICAgICAgIGlmICh0eXBlb2YgY2hpbGQgPT09IFwib2JqZWN0XCIgJiYgY2hpbGQgIT09IG51bGwgJiYgIUFycmF5LmlzQXJyYXkoY2hpbGQpKSB7XG4gICAgICAgICAgc3RhdGVzLnB1c2god2FsayhjaGlsZCBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiwgaGVyZSkpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHByb2JsZW1zLnB1c2goe1xuICAgICAgICAgICAgcGF0aDogaGVyZSxcbiAgICAgICAgICAgIG1lc3NhZ2U6IGBzdGF0ZXNbJHtpfV0gbXVzdCBiZSBhIHN0YXRlIG9iamVjdDogJHtKU09OLnN0cmluZ2lmeShjaGlsZCl9YCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBvdXQuc3RhdGVzID0gc3RhdGVzO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc3RhdGVzICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHByb2JsZW1zLnB1c2goeyBwYXRoOiBoZXJlLCBtZXNzYWdlOiBcIidzdGF0ZXMnIG11c3QgYmUgYW4gYXJyYXkgb2Ygc3RhdGUgb2JqZWN0c1wiIH0pO1xuICAgICAgZGVsZXRlIG91dC5zdGF0ZXM7XG4gICAgfVxuICAgIGlmIChzdGF0ZS50cmFuc2l0aW9ucyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBpZiAoIUFycmF5LmlzQXJyYXkoc3RhdGUudHJhbnNpdGlvbnMpKSB7XG4gICAgICAgIHByb2JsZW1zLnB1c2goeyBwYXRoOiBoZXJlLCBtZXNzYWdlOiBcIid0cmFuc2l0aW9ucycgbXVzdCBiZSBhbiBhcnJheVwiIH0pO1xuICAgICAgICBkZWxldGUgb3V0LnRyYW5zaXRpb25zO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdHJhbnNpdGlvbnM6IFtzdHJpbmcsIHN0cmluZywgc3RyaW5nXVtdID0gW107XG4gICAgICAgIHN0YXRlLnRyYW5zaXRpb25zLmZvckVhY2goKHQsIGkpID0+IHtcbiAgICAgICAgICBpZiAoQXJyYXkuaXNBcnJheSh0KSAmJiB0Lmxlbmd0aCA9PT0gMyAmJiB0LmV2ZXJ5KChwKSA9PiB0eXBlb2YgcCA9PT0gXCJzdHJpbmdcIikpIHtcbiAgICAgICAgICAgIHRyYW5zaXRpb25zLnB1c2godCBhcyBbc3RyaW5nLCBzdHJpbmcsIHN0cmluZ10pO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgICAgICAgcGF0aDogaGVyZSxcbiAgICAgICAgICAgICAgbWVzc2FnZTogYHRyYW5zaXRpb25zWyR7aX1dIG11c3QgYmUgW2Zyb20sIGV2ZW50LCB0b10sIHRocmVlIHN0cmluZ3M6ICR7SlNPTi5zdHJpbmdpZnkodCl9YCxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIG91dC50cmFuc2l0aW9ucyA9IHRyYW5zaXRpb25zO1xuICAgICAgfVxuICAgIH1cbiAgICBhZGRSZWFza1RyYW5zaXRpb25zKG91dCk7XG4gICAgcmV0dXJuIG91dDtcbiAgfTtcbiAgcmV0dXJuIHsgY2hhcnQ6IHdhbGsocmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+LCBbXSksIHByb2JsZW1zIH07XG59XG5cbi8qKlxuICogQSBmb3JtIGxlYWYgdGhhdCBhc2tzIGFnYWluIChldmVudC10YWJsZXMudHMsIGByZWFza0Zvcm1zT2ZgKSBnZXRzIHRoZSB0cmFuc2l0aW9uIGl0cyByZS1hc2tcbiAqIHRha2VzLCBmcm9tIHRoZSBsZWFmIHRvIGl0c2VsZiwgdW5sZXNzIGl0cyBwYXJlbnQgaGFzIG9uZSBmb3IgdGhhdCBldmVudCBmcm9tIHRoZSBsZWFmIGFscmVhZHk6XG4gKiB0aGUgYXV0aG9yIG5ldmVyIHdyaXRlcyBpdC5cbiAqL1xuZnVuY3Rpb24gYWRkUmVhc2tUcmFuc2l0aW9ucyhwYXJlbnQ6IFByb2Nlc3NTdGF0ZSkge1xuICBmb3IgKGNvbnN0IGNoaWxkIG9mIHBhcmVudC5zdGF0ZXMgPz8gW10pIHtcbiAgICBpZiAoIXJlYXNrRm9ybXNPZihjaGlsZCkubGVuZ3RoKSBjb250aW51ZTtcbiAgICBjb25zdCBldmVudCA9IHNlbmRCYWNrRXZlbnRPZihjaGlsZCk7XG4gICAgY29uc3QgdHJhbnNpdGlvbnMgPSBwYXJlbnQudHJhbnNpdGlvbnMgPz8gW107XG4gICAgaWYgKHRyYW5zaXRpb25zLnNvbWUoKFtmcm9tLCBlXSkgPT4gZnJvbSA9PT0gY2hpbGQua2V5ICYmIGUgPT09IGV2ZW50KSkgY29udGludWU7XG4gICAgcGFyZW50LnRyYW5zaXRpb25zID0gWy4uLnRyYW5zaXRpb25zLCBbY2hpbGQua2V5LCBldmVudCwgY2hpbGQua2V5XV07XG4gIH1cbn1cblxuLyoqXG4gKiBUaGUgcmVzdCBvZiBhIHRhYmxlIHN0YXRlIChldmVudC10YWJsZXMudHMpOiBpdHMgYHJvdW5kc2AgYW5kIHRoZWlyIGV2ZW50cywgaXRzIHRpbWVycycgZXZlbnRzXG4gKiBkZWNsYXJlZCwgYW5kIGFuIG91dHB1dCB2YXJpYWJsZSBgZXZlbnRgIHR5cGVkIGFzIGFuIGVudW0gb2YgdGhlIHRhYmxlJ3MgZXZlbnRzLCBzbyB0aGUgYWdlbnRcbiAqIG5hbWVzIHRoZSBldmVudCBpdCBjbGFpbXMuIGBjb25zdGFudHNgIGJlbG9uZyB0byB0aGUgcm9vdC5cbiAqL1xuZnVuY3Rpb24gbm9ybWFsaXplVGFibGVTdGF0ZShvdXQ6IFByb2Nlc3NTdGF0ZSwgaGVyZTogc3RyaW5nW10sIHByb2JsZW1zOiBDaGFydFByb2JsZW1bXSkge1xuICBpZiAob3V0LmNvbnN0YW50cyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgaWYgKGhlcmUubGVuZ3RoID4gMSkge1xuICAgICAgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IFwiJ2NvbnN0YW50cycgYmVsb25nIHRvIHRoZSBjaGFydCdzIHJvb3RcIiB9KTtcbiAgICAgIGRlbGV0ZSBvdXQuY29uc3RhbnRzO1xuICAgIH0gZWxzZSBpZiAoXG4gICAgICB0eXBlb2Ygb3V0LmNvbnN0YW50cyAhPT0gXCJvYmplY3RcIiB8fFxuICAgICAgb3V0LmNvbnN0YW50cyA9PT0gbnVsbCB8fFxuICAgICAgQXJyYXkuaXNBcnJheShvdXQuY29uc3RhbnRzKVxuICAgICkge1xuICAgICAgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IFwiJ2NvbnN0YW50cycgbXVzdCBiZSBhbiBvYmplY3RcIiB9KTtcbiAgICAgIGRlbGV0ZSBvdXQuY29uc3RhbnRzO1xuICAgIH1cbiAgfVxuICBpZiAob3V0LnJvdW5kcyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgY29uc3QgeyByb3VuZHMsIHByb2JsZW0gfSA9IG5vcm1hbGl6ZVJvdW5kcyhvdXQucm91bmRzKTtcbiAgICBpZiAoIW91dC50YWJsZSkge1xuICAgICAgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IFwiJ3JvdW5kcycgbmVlZHMgYW4gZXZlbnRzIHRhYmxlICgnZXZlbnRzJyBhcyBhIGxpc3QpXCIgfSk7XG4gICAgICBkZWxldGUgb3V0LnJvdW5kcztcbiAgICB9IGVsc2UgaWYgKHByb2JsZW0gfHwgIXJvdW5kcykge1xuICAgICAgcHJvYmxlbXMucHVzaCh7IHBhdGg6IGhlcmUsIG1lc3NhZ2U6IHByb2JsZW0gPz8gXCIncm91bmRzJyBpcyBtYWxmb3JtZWRcIiB9KTtcbiAgICAgIGRlbGV0ZSBvdXQucm91bmRzO1xuICAgIH0gZWxzZSBvdXQucm91bmRzID0gcm91bmRzO1xuICB9XG4gIGZvciAoY29uc3QgZmllbGQgb2YgW1wic3Bhd25cIiwgXCJ3cml0ZVwiXSBhcyBjb25zdCkge1xuICAgIGlmIChvdXRbZmllbGRdID09PSB1bmRlZmluZWQpIGNvbnRpbnVlO1xuICAgIGlmICghb3V0LnRhYmxlKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHtcbiAgICAgICAgcGF0aDogaGVyZSxcbiAgICAgICAgbWVzc2FnZTogYCcke2ZpZWxkfScgbmVlZHMgYW4gZXZlbnRzIHRhYmxlICgnZXZlbnRzJyBhcyBhIGxpc3QpYCxcbiAgICAgIH0pO1xuICAgICAgZGVsZXRlIG91dFtmaWVsZF07XG4gICAgICBjb250aW51ZTtcbiAgICB9XG4gICAgY29uc3Qgbm9ybWFsaXplZCA9XG4gICAgICBmaWVsZCA9PT0gXCJzcGF3blwiID8gbm9ybWFsaXplVGFibGVTcGF3bihvdXQuc3Bhd24pIDogbm9ybWFsaXplVGFibGVXcml0ZXMob3V0LndyaXRlKTtcbiAgICBpZiAobm9ybWFsaXplZC5wcm9ibGVtKSB7XG4gICAgICBwcm9ibGVtcy5wdXNoKHsgcGF0aDogaGVyZSwgbWVzc2FnZTogbm9ybWFsaXplZC5wcm9ibGVtIH0pO1xuICAgICAgZGVsZXRlIG91dFtmaWVsZF07XG4gICAgfSBlbHNlIChvdXQgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pW2ZpZWxkXSA9IG5vcm1hbGl6ZWQudmFsdWU7XG4gIH1cbiAgaWYgKCFvdXQudGFibGUpIHJldHVybjtcbiAgb3V0LmV2ZW50cyA/Pz0ge307XG4gIGNvbnN0IGV2ZW50cyA9IG91dC5ldmVudHM7XG4gIGNvbnN0IHJlYXNrcyA9IHJlYXNrRm9ybXNPZihvdXQpLmxlbmd0aCA+IDA7XG4gIGlmIChyZWFza3MpIHtcbiAgICBldmVudHNbc2VuZEJhY2tFdmVudE9mKG91dCldID8/PSB7XG4gICAgICBkZXNjcmlwdGlvbjogXCJBbiBhbnN3ZXIgc2F0aXNmaWVkIG5vIGV2ZW50J3MgY29uZGl0aW9uOiB0aGUgZm9ybSBpcyBhc2tlZCBhZ2FpblwiLFxuICAgIH07XG4gIH1cbiAgaWYgKG91dC5yb3VuZHMpIHtcbiAgICBldmVudHNbc2VuZEJhY2tFdmVudE9mKG91dCldID8/PSB7XG4gICAgICBkZXNjcmlwdGlvbjogXCJTZW50IGJhY2sgdG8gdGhlIGFnZW50OiBubyBldmVudCdzIGNvbmRpdGlvbiBoZWxkXCIsXG4gICAgfTtcbiAgICBldmVudHNbb3V0LnJvdW5kcy5vbkV4aGF1c3RlZF0gPz89IHtcbiAgICAgIGRlc2NyaXB0aW9uOiByZWFza3NcbiAgICAgICAgPyBgVGhlIGZvcm0gd2FzIGFza2VkICR7b3V0LnJvdW5kcy5tYXh9IHRpbWVzIGFuZCBubyBldmVudCdzIGNvbmRpdGlvbiBoZWxkYFxuICAgICAgICA6IGBUaGUgYWdlbnQncyAke291dC5yb3VuZHMubWF4fSByb3VuZHMgd2VyZSBzcGVudCBhbmQgbm8gZXZlbnQncyBjb25kaXRpb24gaGVsZGAsXG4gICAgfTtcbiAgfVxuICBmb3IgKGNvbnN0IHRpbWVycyBvZiBbb3V0LmFmdGVyLCBvdXQuYXRdKSB7XG4gICAgaWYgKHR5cGVvZiB0aW1lcnMgIT09IFwib2JqZWN0XCIgfHwgdGltZXJzID09PSBudWxsIHx8IEFycmF5LmlzQXJyYXkodGltZXJzKSkgY29udGludWU7XG4gICAgZm9yIChjb25zdCBbd2hlbiwgZXZlbnRdIG9mIE9iamVjdC5lbnRyaWVzKHRpbWVycykpIHtcbiAgICAgIGlmICh0eXBlb2YgZXZlbnQgPT09IFwic3RyaW5nXCIgJiYgZXZlbnQpIHtcbiAgICAgICAgZXZlbnRzW2V2ZW50XSA/Pz0geyBkZXNjcmlwdGlvbjogYFRoZSB0aW1lciAke3doZW59IGZpcmVkYCB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuICBjb25zdCBvdXRwdXRzID0gb3V0Lm91dHB1dHM/LnZhcmlhYmxlcyBhcyBWYXJpYWJsZVNwZWNbXSB8IHVuZGVmaW5lZDtcbiAgY29uc3QgY2xhaW0gPSBvdXRwdXRzPy5maW5kSW5kZXgoKHYpID0+IHYubmFtZSA9PT0gXCJldmVudFwiKSA/PyAtMTtcbiAgaWYgKG91dHB1dHMgJiYgY2xhaW0gPj0gMCkge1xuICAgIGNvbnN0IHNwZWMgPSBvdXRwdXRzW2NsYWltXTtcbiAgICBvdXQub3V0cHV0cyA9IHtcbiAgICAgIC4uLm91dC5vdXRwdXRzLFxuICAgICAgdmFyaWFibGVzOiBvdXRwdXRzLm1hcCgodiwgaSkgPT5cbiAgICAgICAgaSA9PT0gY2xhaW1cbiAgICAgICAgICA/IHtcbiAgICAgICAgICAgICAgLi4uc3BlYyxcbiAgICAgICAgICAgICAgc2NoZW1hOiB7XG4gICAgICAgICAgICAgICAgLi4uKHNwZWMuc2NoZW1hID8/IHt9KSxcbiAgICAgICAgICAgICAgICB0eXBlOiBcInN0cmluZ1wiLFxuICAgICAgICAgICAgICAgIGVudW06IHRhYmxlRXZlbnRzKG91dC50YWJsZSA/PyBbXSksXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB9XG4gICAgICAgICAgOiB2LFxuICAgICAgKSxcbiAgICB9O1xuICB9XG59XG5cbi8qKlxuICogQSBzdGF0ZSdzIGBhZ2VudGAgYmxvY2sgYXMgaXQgYXBwbGllczogZXZlcnkgYGFnZW50YCBhbG9uZyBpdHMgY2hhaW4gKHRoZSByb290IGZpcnN0KSwgbmVhcmVyXG4gKiBvbmVzIHdpbm5pbmcga2V5IGJ5IGtleS4gVGhlIG9uZSBydWxlIHRoZSBlbmdpbmUncyBhZ2VudCBjYWxscyBhbmQgdGhlIGJ1aWxkJ3MgY2hlY2tzIHNoYXJlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gYWdlbnRCbG9ja09mKGNoYWluOiByZWFkb25seSBQcm9jZXNzU3RhdGVbXSk6IFJlY29yZDxzdHJpbmcsIHVua25vd24+IHtcbiAgY29uc3Qgb3B0aW9uczogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7fTtcbiAgZm9yIChjb25zdCBjb25maWcgb2YgY2hhaW4pIHtcbiAgICBjb25zdCBhZ2VudCA9IGNvbmZpZy5hZ2VudDtcbiAgICBpZiAoYWdlbnQgJiYgdHlwZW9mIGFnZW50ID09PSBcIm9iamVjdFwiKSBPYmplY3QuYXNzaWduKG9wdGlvbnMsIGFnZW50KTtcbiAgfVxuICByZXR1cm4gb3B0aW9ucztcbn1cblxuLyoqXG4gKiBDbGF1ZGUgQ29kZSdzIHRvb2wgdGhhdCB3cml0ZXMgZmlsZXM6IGFuIGFnZW50IHN0YXRlIHdpdGggZmlsZSBvdXRwdXRzIGxpc3RzIGl0IChBMSkuIFdpdGhvdXRcbiAqIGl0IGEgQ0xJIGFnZW50IGNhbm5vdCB3cml0ZSB0aGVtLCBvciB3cml0ZXMgdGhlbSBvbmx5IHRocm91Z2ggdGhlIHNoZWxsIChgQmFzaGApIG9yIGFuIGVkaXRcbiAqIChgRWRpdGAsIGBNdWx0aUVkaXRgKSwgd2hpY2ggYSByZWFsIGFnZW50IG1heSBub3QgZG8gKHN0YXRld2Fsa2VyLWZzbSMzMzMpLiBPdGhlciBhZGFwdGVyc1xuICogKENvZGV4LCBzY3JpcHRlZCBzdGFuZC1pbnMpIHdyaXRlIHdpdGhvdXQgaXQuXG4gKi9cbmV4cG9ydCBjb25zdCBGSUxFX1dSSVRJTkdfVE9PTCA9IFwiV3JpdGVcIjtcblxuLyoqXG4gKiBDbGF1ZGUgQ29kZSdzIHRvb2wgdGhhdCByZWFkcyBhIGZpbGU6IGl0cyBXcml0ZSByZWZ1c2VzIHRvIG92ZXJ3cml0ZSBhIGZpbGUgdGhlIGFnZW50IGhhcyBub3RcbiAqIHJlYWQgaW4gdGhlIHNlc3Npb24gKEE0KS5cbiAqL1xuZXhwb3J0IGNvbnN0IEZJTEVfUkVBRElOR19UT09MID0gXCJSZWFkXCI7XG5cbi8qKiBDbGF1ZGUgQ29kZSdzIG90aGVyIHRvb2xzIHRoYXQgY2FuIGNoYW5nZSBmaWxlcywgbmFtZWQgaW4gQTEncyB3YXJuaW5nLiAqL1xuZXhwb3J0IGNvbnN0IElORElSRUNUX1dSSVRJTkdfVE9PTFMgPSBbXCJCYXNoXCIsIFwiRWRpdFwiLCBcIk11bHRpRWRpdFwiXSBhcyBjb25zdDtcblxuZXhwb3J0IHR5cGUgU3RhdGVOb2RlID0ge1xuICBjb25maWc6IFByb2Nlc3NTdGF0ZTtcbiAgcGF0aDogc3RyaW5nW107XG4gIGFuY2VzdG9yczogUHJvY2Vzc1N0YXRlW107XG4gIGlzTGVhZjogYm9vbGVhbjtcbn07XG5cbi8qKiBFdmVyeSBzdGF0ZSBvZiBhIGNoYXJ0IGV4Y2VwdCBpdHMgcm9vdCwgZGVwdGggZmlyc3QsIHdpdGggaXRzIHBhdGggYW5kIGFuY2VzdG9ycy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBpbmRleFN0YXRlcyhjaGFydDogUHJvY2Vzc1N0YXRlKTogU3RhdGVOb2RlW10ge1xuICBjb25zdCBvdXQ6IFN0YXRlTm9kZVtdID0gW107XG4gIGNvbnN0IHdhbGsgPSAoc3RhdGU6IFByb2Nlc3NTdGF0ZSwgcGF0aDogc3RyaW5nW10sIGFuY2VzdG9yczogUHJvY2Vzc1N0YXRlW10pID0+IHtcbiAgICBmb3IgKGNvbnN0IGNoaWxkIG9mIHN0YXRlLnN0YXRlcyA/PyBbXSkge1xuICAgICAgaWYgKHR5cGVvZiBjaGlsZCAhPT0gXCJvYmplY3RcIiB8fCBjaGlsZCA9PT0gbnVsbCkgY29udGludWU7XG4gICAgICBjb25zdCBjaGlsZFBhdGggPSBbLi4ucGF0aCwgY2hpbGQua2V5XTtcbiAgICAgIGNvbnN0IGNoaWxkQW5jZXN0b3JzID0gW3N0YXRlLCAuLi5hbmNlc3RvcnNdO1xuICAgICAgb3V0LnB1c2goe1xuICAgICAgICBjb25maWc6IGNoaWxkLFxuICAgICAgICBwYXRoOiBjaGlsZFBhdGgsXG4gICAgICAgIGFuY2VzdG9yczogY2hpbGRBbmNlc3RvcnMsXG4gICAgICAgIGlzTGVhZjogIWNoaWxkLnN0YXRlcz8ubGVuZ3RoLFxuICAgICAgfSk7XG4gICAgICB3YWxrKGNoaWxkLCBjaGlsZFBhdGgsIGNoaWxkQW5jZXN0b3JzKTtcbiAgICB9XG4gIH07XG4gIHdhbGsoY2hhcnQsIFtjaGFydC5rZXldLCBbXSk7XG4gIHJldHVybiBvdXQ7XG59XG5cbi8qKlxuICogVGhlIGNoYXJ0IGFzIGBAc3RhdGV3YWxrZXIvZnNtLXZhbGlkYXRvcmAgcmVhZHMgaXQ6IGV2ZW50cyBhcyB0aGVpciBkZXNjcmlwdGlvbnMsIGFuZCB0aGVcbiAqIGVuZ2luZSdzIG93biBldmVudHMgKHtAbGluayBFTkdJTkVfRVZFTlRfREVTQ1JJUFRJT05TfSkgZGVjbGFyZWQgb24gdGhlIHJvb3QsIHNvIGV2ZXJ5IHN0YXRlIG1heVxuICogcm91dGUgdGhlbS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHRvVmFsaWRhdG9yQ29uZmlnKGNoYXJ0OiBQcm9jZXNzU3RhdGUpOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiAmIHsga2V5OiBzdHJpbmcgfSB7XG4gIGNvbnN0IG91dCA9IHRvVmFsaWRhdG9yU3RhdGUoY2hhcnQpO1xuICBvdXQuZXZlbnRzID0ge1xuICAgIC4uLkVOR0lORV9FVkVOVF9ERVNDUklQVElPTlMsXG4gICAgLi4uKG91dC5ldmVudHMgYXMgUmVjb3JkPHN0cmluZywgc3RyaW5nPiB8IHVuZGVmaW5lZCksXG4gIH07XG4gIHJldHVybiBvdXQ7XG59XG5cbmZ1bmN0aW9uIHRvVmFsaWRhdG9yU3RhdGUoc3RhdGU6IFByb2Nlc3NTdGF0ZSk6IFJlY29yZDxzdHJpbmcsIHVua25vd24+ICYgeyBrZXk6IHN0cmluZyB9IHtcbiAgY29uc3Qgb3V0OiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiAmIHsga2V5OiBzdHJpbmcgfSA9IHsgLi4uc3RhdGUgfTtcbiAgaWYgKHN0YXRlLmV2ZW50cykge1xuICAgIG91dC5ldmVudHMgPSBPYmplY3QuZnJvbUVudHJpZXMoXG4gICAgICBPYmplY3QuZW50cmllcyhzdGF0ZS5ldmVudHMpLm1hcCgoW25hbWUsIGVdKSA9PiBbbmFtZSwgZS5kZXNjcmlwdGlvbl0pLFxuICAgICk7XG4gIH1cbiAgaWYgKEFycmF5LmlzQXJyYXkoc3RhdGUuc3RhdGVzKSkge1xuICAgIG91dC5zdGF0ZXMgPSBzdGF0ZS5zdGF0ZXMubWFwKChzKSA9PlxuICAgICAgdHlwZW9mIHMgPT09IFwib2JqZWN0XCIgJiYgcyAhPT0gbnVsbCA/IHRvVmFsaWRhdG9yU3RhdGUocykgOiBzLFxuICAgICk7XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7OztBQUFBLElBQU0sV0FBTixjQUF1QixNQUFNO0FBQUEsRUFDM0I7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVBLFlBQVksRUFBQyxNQUFNLE1BQU0sU0FBUyxNQUFNLE9BQU8sTUFBSyxHQUFHO0FBQ3JELFVBQU0sU0FBUyxRQUFRLEVBQUMsTUFBSyxJQUFJLE1BQVM7QUFFMUMsU0FBSyxPQUFPO0FBQ1osU0FBSyxRQUFRO0FBRWIsU0FBSyxXQUFXO0FBQ2hCLFNBQUssUUFBUTtBQUNiLFNBQUssU0FBVSxTQUFTLGVBQWUsS0FBSyxLQUFNLGVBQWUsSUFBSTtBQUVyRSxRQUFJLENBQUMsTUFBTSxNQUFPO0FBQ2xCLFNBQUssVUFBVSx5QkFBeUIsS0FBSyxVQUFVLE1BQU0sS0FBSyxNQUFNO0FBQUEsRUFDMUU7QUFBQSxFQUVBLElBQUksT0FBTztBQUNULFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFBQSxFQUVBLElBQUksT0FBTztBQUNULFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFBQSxFQUVBLElBQUksUUFBUTtBQUNWLFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFBQSxFQUVBLElBQUksVUFBVTtBQUNaLFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFBQSxFQUVBLFFBQVEsTUFBTTtBQUNaLFFBQUksS0FBSyxTQUFTLENBQUMsTUFBTSxNQUFPLFFBQU87QUFDdkMsU0FBSyxRQUFRO0FBQ2IsU0FBSyxXQUFXLGVBQWUsSUFBSTtBQUNuQyxTQUFLLFVBQVUseUJBQXlCLEtBQUssVUFBVSxNQUFNLEtBQUssTUFBTTtBQUN4RSxXQUFPO0FBQUEsRUFDVDtBQUNGO0FBRUEsU0FBUyxjQUFjLE1BQU0sYUFBYSxTQUFTLE1BQU0sT0FBTztBQUM5RCxNQUFJLE9BQU8sWUFBWSxTQUFVLFFBQU8sRUFBQyxNQUFNLE1BQU0sYUFBYSxTQUFTLE1BQU0sTUFBSztBQUV0RixRQUFNLE9BQU87QUFDYixNQUFJLE9BQU8sU0FBUyxTQUFVLE9BQU0sSUFBSSxNQUFNLGlEQUFpRDtBQUUvRixTQUFPO0FBQUEsSUFDTDtBQUFBLElBQ0EsTUFBTSxLQUFLLFFBQVE7QUFBQSxJQUNuQixTQUFTLEtBQUs7QUFBQSxJQUNkLE1BQU0sS0FBSztBQUFBLElBQ1gsT0FBTyxLQUFLO0FBQUEsSUFDWixPQUFPLEtBQUs7QUFBQSxFQUNkO0FBQ0Y7QUFFTyxJQUFNLGFBQU4sY0FBeUIsU0FBUztBQUFBLEVBQ3ZDLFlBQVksU0FBUyxNQUFNLE9BQU87QUFDaEMsVUFBTSxjQUFjLGNBQWMsZUFBZSxTQUFTLE1BQU0sS0FBSyxDQUFDO0FBQUEsRUFDeEU7QUFDRjtBQUVPLElBQU0sa0JBQU4sY0FBOEIsU0FBUztBQUFBLEVBQzVDLFlBQVksU0FBUyxNQUFNLE9BQU87QUFDaEMsVUFBTSxjQUFjLG1CQUFtQixvQkFBb0IsU0FBUyxNQUFNLEtBQUssQ0FBQztBQUFBLEVBQ2xGO0FBQ0Y7QUFFTyxJQUFNQSxhQUFOLGNBQXdCLFNBQVM7QUFBQSxFQUN0QyxZQUFZLFNBQVMsTUFBTSxPQUFPO0FBQ2hDLFVBQU0sY0FBYyxhQUFhLGNBQWMsU0FBUyxNQUFNLEtBQUssQ0FBQztBQUFBLEVBQ3RFO0FBQ0Y7QUFFTyxTQUFTLFdBQVcsTUFBTSxTQUFTLE1BQU07QUFDOUMsTUFBSSxPQUFPLFNBQVMsU0FBVSxRQUFPLElBQUksV0FBVyxJQUFJO0FBQ3hELFNBQU8sSUFBSSxXQUFXLEVBQUMsTUFBTSxTQUFTLEtBQUksQ0FBQztBQUM3QztBQUVPLFNBQVMsZ0JBQWdCLE1BQU0sU0FBUyxNQUFNO0FBQ25ELE1BQUksT0FBTyxTQUFTLFNBQVUsUUFBTyxJQUFJLGdCQUFnQixJQUFJO0FBQzdELFNBQU8sSUFBSSxnQkFBZ0IsRUFBQyxNQUFNLFNBQVMsS0FBSSxDQUFDO0FBQ2xEO0FBRU8sU0FBUyxVQUFVLE1BQU0sU0FBUyxNQUFNO0FBQzdDLE1BQUksT0FBTyxTQUFTLFNBQVUsUUFBTyxJQUFJQSxXQUFVLElBQUk7QUFDdkQsU0FBTyxJQUFJQSxXQUFVLEVBQUMsTUFBTSxTQUFTLEtBQUksQ0FBQztBQUM1QztBQUVBLFNBQVMsZUFBZSxNQUFNO0FBQzVCLFFBQU0sUUFBUSxNQUFNLE9BQU8sTUFBTTtBQUNqQyxNQUFJLE9BQU8sVUFBVSxTQUFVO0FBQy9CLFFBQU0sTUFBTSxPQUFPLEtBQUssUUFBUSxXQUFXLEtBQUssTUFBTTtBQUN0RCxTQUFPLEVBQUMsT0FBTyxJQUFHO0FBQ3BCO0FBRUEsU0FBUyx5QkFBeUIsU0FBUyxNQUFNLE9BQU87QUFDdEQsUUFBTSxNQUFNLEtBQUssT0FBTyxPQUFPO0FBQy9CLE1BQUksT0FBTyxRQUFRLFNBQVUsUUFBTztBQUVwQyxRQUFNLFFBQVEsS0FBSztBQUVuQixNQUFJLFVBQVU7QUFDZCxNQUFJLGFBQWE7QUFDakIsTUFBSSxZQUFZO0FBQ2hCLFNBQU8sYUFBYSxLQUFLO0FBQ3ZCLFFBQUksTUFBTSxVQUFVLE1BQU0sTUFBTTtBQUM5QjtBQUNBLGtCQUFZO0FBQUEsSUFDZCxPQUFPO0FBQ0w7QUFBQSxJQUNGO0FBQ0E7QUFBQSxFQUNGO0FBRUEsTUFBSSxlQUFlO0FBQ25CLE1BQUksYUFBYTtBQUNqQixTQUFPLGVBQWUsS0FBSyxNQUFNLGVBQWUsQ0FBQyxNQUFNLEtBQU07QUFDN0QsU0FBTyxhQUFhLE1BQU0sVUFBVSxNQUFNLFVBQVUsTUFBTSxLQUFNO0FBRWhFLFFBQU0sT0FBTyxNQUFNLE1BQU0sY0FBYyxVQUFVO0FBQ2pELFFBQU0sWUFBWSxLQUFLLEdBQUcsT0FBTyxHQUFHLFNBQVMsR0FBRyxHQUFHLENBQUMsTUFBTSxJQUFJO0FBQUEsRUFBSyxJQUFJLE9BQU8sSUFBSSxTQUFTLENBQUM7QUFFNUYsU0FBTyxHQUFHLE9BQU87QUFBQTtBQUFBLEVBQU8sU0FBUztBQUNuQztBQUVPLFNBQVMsZUFBZSxPQUFPLE1BQU07QUFDMUMsTUFBSSxpQkFBaUIsU0FBVSxRQUFPLE1BQU0sUUFBUSxJQUFJO0FBQ3hELFNBQU87QUFDVDs7O0FDcElPLElBQU0sV0FBTixNQUFNLFVBQVM7QUFBQSxFQUNwQjtBQUFBLEVBRUEsWUFBWSxPQUFPO0FBQ2pCLFNBQUssU0FBUztBQUFBLEVBQ2hCO0FBQUEsRUFFQSxPQUFPLEdBQUcsT0FBTztBQUNmLFFBQUksVUFBVSxPQUFXLFFBQU87QUFDaEMsV0FBTyxJQUFJLFVBQVMsS0FBSztBQUFBLEVBQzNCO0FBQUEsRUFFQSxPQUFPLE9BQU87QUFDWixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsV0FBVztBQUNULFdBQU8sS0FBSyxXQUFXO0FBQUEsRUFDekI7QUFBQSxFQUVBLFFBQVE7QUFDTixRQUFJLEtBQUssV0FBVyxRQUFXO0FBQzdCLFlBQU0sZ0JBQWdCLDBCQUEwQiwrQkFBK0I7QUFBQSxJQUNqRjtBQUNBLFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFBQSxFQUVBLEdBQUcsVUFBVTtBQUNYLFFBQUksS0FBSyxXQUFXLE9BQVcsUUFBTztBQUN0QyxRQUFJLG9CQUFvQixVQUFVLFFBQU87QUFDekMsVUFBTTtBQUFBLE1BQ0o7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLFFBQVEsY0FBYztBQUNwQixXQUFPLEtBQUssV0FBVyxTQUFZLGVBQWUsS0FBSztBQUFBLEVBQ3pEO0FBQUEsRUFFQSxLQUFLLE9BQU8sV0FBVyxJQUFJO0FBQ3pCLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxDQUFDLHVCQUFPLElBQUksNEJBQTRCLENBQUMsSUFBSTtBQUMzQyxXQUFPLEtBQUssV0FBVyxTQUNuQixzQkFDQSxxQkFBcUIsS0FBSyxVQUFVLEtBQUssTUFBTSxDQUFDO0FBQUEsRUFDdEQ7QUFDRjtBQUVPLElBQU0sZ0JBQWdCLE9BQU8sT0FBTyxJQUFJLFNBQVMsQ0FBQztBQUV6RCxJQUFNLG9CQUFOLE1BQXdCO0FBQUM7QUFDekIsSUFBTSxvQkFBb0IsSUFBSSxrQkFBa0I7QUFFekMsU0FBUyxvQkFBb0IsVUFBVSxRQUFRO0FBQ3BELFFBQU0sbUJBQW1CLFNBQVMsb0JBQW9CO0FBQ3RELFdBQVMsZUFBZSxVQUFVO0FBQ2xDLFdBQVMsaUJBQWlCLFlBQVkscUJBQXFCLGdCQUFnQjtBQUM3RTtBQUVPLFNBQVMsU0FBUyxVQUFVO0FBQ2pDLFFBQU0sT0FBTyxFQUFDLE9BQU8sTUFBSztBQUMxQixRQUFNLG1CQUFtQixDQUFDLEtBQUssWUFBWSxTQUFTLHlCQUF5QixLQUFLLFNBQVMsSUFBSTtBQUUvRixRQUFNLG1CQUFtQixTQUFTLHNCQUFzQixvQkFBb0I7QUFDNUUsV0FBUyxhQUFhLHFCQUFxQixpQkFBaUI7QUFDNUQsV0FBUyxpQkFBaUIsWUFBWSxxQkFBcUIsZ0JBQWdCO0FBQzNFLG1CQUFpQiw2QkFBNkIsQ0FBQyxNQUFNLEVBQUUsU0FBUyxDQUFDO0FBQ2pFLG1CQUFpQiwwQkFBMEIsQ0FBQyxNQUFNLEVBQUUsTUFBTSxDQUFDO0FBQzNELFdBQVMseUJBQXlCLHlDQUF5QyxNQUFNLFNBQVMsS0FBSyxDQUFDO0FBQ2hHLG1CQUFpQix3Q0FBd0MsQ0FBQyxHQUFHLFVBQVUsU0FBUyxHQUFHLEtBQUssQ0FBQztBQUN6RixXQUFTLGVBQWUsT0FBTyxLQUFLLGFBQWE7QUFDL0MsUUFBSSxpQkFBaUIsU0FBVSxRQUFPO0FBQ3RDLFVBQU0sZ0JBQWdCLHFCQUFxQixHQUFHLFdBQVcscUJBQXFCLEdBQUc7QUFBQSxFQUNuRjtBQUVBLFdBQVMsaUJBQWlCLElBQUksT0FBTyxLQUFLO0FBQ3hDLFVBQU0sSUFBSSxHQUFHLElBQUksTUFBTSxVQUFVLEdBQUc7QUFDcEMsUUFBSSxhQUFhLFFBQVMsUUFBTyxFQUFFLEtBQUssQ0FBQyxPQUFPLHVCQUF1QixJQUFJLElBQUksT0FBTyxHQUFHLENBQUM7QUFDMUYsV0FBTyx1QkFBdUIsR0FBRyxJQUFJLE9BQU8sR0FBRztBQUFBLEVBQ2pEO0FBRUEsV0FBUyx1QkFBdUIsT0FBTyxJQUFJLE9BQU8sS0FBSztBQUNyRCxVQUFNLFdBQVcsZUFBZSxPQUFPLE1BQU0sVUFBVSxHQUFHLE1BQU0sWUFBWSxXQUFXO0FBQ3ZGLFFBQUksU0FBUyxTQUFTLEVBQUcsUUFBTyxNQUFNLFdBQVcsUUFBUTtBQUN6RCxXQUFPLE1BQU0sUUFBUSxJQUFJLE9BQU8sR0FBRztBQUFBLEVBQ3JDO0FBRUEsV0FBUyxtQkFBbUIsU0FBUyxNQUFNLEtBQUssYUFBYTtBQUMzRCxVQUFNLE9BQU8sUUFBUSxNQUFNLE1BQU0sR0FBRztBQUNwQyxRQUFJLEtBQUssU0FBUyxXQUFZLFFBQU87QUFDckMsUUFBSSxLQUFLLFNBQVMsTUFBTyxRQUFPLFFBQVEsUUFBUSxVQUFVO0FBQzFELFVBQU0sUUFBUSxZQUFZLHFCQUFxQixHQUFHLFdBQVcsMkJBQTJCLElBQUksS0FBSyxJQUFJO0FBQUEsRUFDdkc7QUFFQSxXQUFTLG9CQUFvQixFQUFDLGNBQWMsVUFBQUMsV0FBVSxXQUFXLFlBQVksUUFBTyxHQUFHO0FBQ3JGLFdBQU8sQ0FBQyxFQUFDLEtBQUssTUFBTSxTQUFRLE9BQU87QUFBQSxNQUNqQztBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ1gsVUFBQUE7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFFBQU0seUJBQXlCO0FBQy9CLFFBQU0sb0JBQW9CO0FBQzFCLFFBQU0sZUFBZTtBQUNyQixXQUFTO0FBQUEsSUFDUDtBQUFBLElBQ0Esb0JBQW9CO0FBQUEsTUFDbEIsY0FBYztBQUFBLE1BQ2QsVUFBVTtBQUFBLE1BQ1YsVUFBVUMsUUFBTyxPQUFPLEtBQUs7QUFDM0IsY0FBTSxJQUFJLG1CQUFtQkEsUUFBTyxNQUFNLFVBQVUsS0FBSyxpQkFBaUI7QUFDMUUsY0FBTSxJQUFJLG1CQUFtQkEsUUFBTyxNQUFNLEtBQUssS0FBSyxZQUFZO0FBQ2hFLFlBQUksRUFBRSxNQUFNLFNBQVMsY0FBYyxNQUFNLElBQUksWUFBYSxPQUFNLElBQUksUUFBUSxTQUFTLEtBQUs7QUFFMUYsY0FBTSxVQUFVLEVBQUUsTUFBTUEsT0FBTSxVQUFVLENBQUM7QUFDekMsWUFBSSxRQUFTLFFBQU87QUFDcEIsY0FBTUEsT0FBTTtBQUFBLFVBQ1Y7QUFBQSxVQUNBLEdBQUcsTUFBTSxZQUFZLDJDQUEyQyxDQUFDLFVBQVUsQ0FBQztBQUFBLFVBQzVFLE1BQU07QUFBQSxRQUNSO0FBQUEsTUFDRjtBQUFBLE1BQ0EsWUFBWSxDQUFDLGFBQWE7QUFBQSxNQUMxQixRQUFRLElBQUksT0FBTyxLQUFLO0FBQ3RCLGNBQU0sTUFBTSxNQUFNO0FBQ2xCLGNBQU0sSUFBSSxHQUFHLElBQUksS0FBSyxHQUFHO0FBQ3pCLFlBQUksYUFBYSxRQUFTLFFBQU8sRUFBRSxLQUFLLENBQUMsT0FBTyxlQUFlLElBQUksS0FBSyxZQUFZLENBQUM7QUFDckYsZUFBTyxlQUFlLEdBQUcsS0FBSyxZQUFZO0FBQUEsTUFDNUM7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUztBQUFBLElBQ1A7QUFBQSxJQUNBLG9CQUFvQjtBQUFBLE1BQ2xCLGNBQWM7QUFBQSxNQUNkLFlBQVksQ0FBQyxrQkFBa0IsY0FBYyxNQUFNO0FBQUEsTUFDbkQsUUFBUSxJQUFJLE9BQU8sS0FBSztBQUN0QixlQUFPLEdBQUcsSUFBSSxNQUFNLEtBQUssR0FBRztBQUFBLE1BQzlCO0FBQUEsTUFDQSxVQUFVO0FBQUEsTUFDVixVQUFVQSxRQUFPLE9BQU8sS0FBSztBQUMzQixjQUFNLElBQUksbUJBQW1CQSxRQUFPLE1BQU0sVUFBVSxLQUFLLHNCQUFzQixFQUFFO0FBQ2pGLGNBQU0sSUFBSUEsT0FBTSxNQUFNLE1BQU0sS0FBSyxHQUFHO0FBQ3BDLFlBQUksRUFBRSxNQUFNLFNBQVMsY0FBYyxNQUFNLElBQUksWUFBYSxPQUFNLElBQUksUUFBUSxTQUFTLEtBQUs7QUFFMUYsY0FBTSxVQUFVLEVBQUUsTUFBTUEsT0FBTSxVQUFVLENBQUM7QUFDekMsWUFBSSxRQUFTLFFBQU87QUFDcEIsY0FBTUEsT0FBTTtBQUFBLFVBQ1Y7QUFBQSxVQUNBLEdBQUcsTUFBTSxZQUFZLDJDQUEyQyxDQUFDLFVBQVUsQ0FBQztBQUFBLFVBQzVFLE1BQU07QUFBQSxRQUNSO0FBQUEsTUFDRjtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFDRjs7O0FDdktPLElBQU0sU0FBUyxPQUFPO0FBQ3RCLElBQU0sVUFBVSxPQUFPO0FBQ3ZCLElBQU0sWUFBWSxPQUFPO0FBQ3pCLElBQU0sYUFBYSxPQUFPO0FBQzFCLElBQU0sVUFBVSxNQUFNO0FBQ3RCLElBQU0sWUFBWSxNQUFNO0FBRXhCLElBQU0sV0FBVztBQUNqQixJQUFNLFdBQVc7QUFFakIsSUFBTSxVQUFVO0FBQ2hCLElBQU0sVUFBVSxDQUFDO0FBRWpCLFNBQVMsUUFBUSxJQUFJLFVBQVU7QUFDcEMsTUFBSSxLQUFLLE9BQU8sV0FBVyxNQUFNLGdCQUFpQixRQUFPO0FBQ3pELFNBQU8sT0FBTyxhQUFhLFlBQVksV0FBVztBQUNwRDtBQUVPLElBQU0sV0FBVyxvQkFBSSxJQUFJO0FBQUEsRUFDOUI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFDRixDQUFDOzs7QUNqQ00sSUFBTSxjQUFOLE1BQWtCO0FBQUEsRUFDdkI7QUFBQSxFQUNBLFlBQVksT0FBTztBQUNqQixTQUFLLE9BQU8sT0FBTyxVQUFVLFdBQVcsUUFBUSxPQUFPLEtBQUssQ0FBQztBQUFBLEVBQy9EO0FBQUEsRUFFQSxJQUFJLFFBQVE7QUFDVixXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxVQUFVO0FBQ1IsV0FBTyxLQUFLO0FBQUEsRUFDZDtBQUFBLEVBRUEsV0FBVztBQUNULFdBQU8sR0FBRyxLQUFLLE1BQU07QUFBQSxFQUN2QjtBQUFBLEVBRUEsT0FBTyxHQUFHO0FBQ1IsUUFBSSxJQUFJLFlBQVksSUFBSSxVQUFVO0FBQ2hDLFlBQU0sZ0JBQWdCLG9CQUFvQiwyQkFBMkI7QUFBQSxJQUN2RTtBQUNBLFNBQUssU0FBUztBQUFBLEVBQ2hCO0FBQUEsRUFFQSxLQUFLLE9BQU8sV0FBVyxJQUFJO0FBQ3pCLFdBQU8sV0FBVyxLQUFLLE1BQU07QUFBQSxFQUMvQjtBQUFBLEVBRUEsQ0FBQyx1QkFBTyxJQUFJLDRCQUE0QixDQUFDLElBQUk7QUFDM0MsV0FBTyw0QkFBNEIsS0FBSyxNQUFNO0FBQUEsRUFDaEQ7QUFDRjtBQUVBLElBQU0sVUFBVTtBQUNoQixJQUFNLGdCQUFnQjtBQUV0QixJQUFNLG1CQUFtQjtBQUFBLEVBQ3ZCLEdBQUc7QUFBQSxFQUNILEdBQUc7QUFBQSxFQUNILEdBQUc7QUFBQSxFQUNILElBQUk7QUFBQSxFQUNKLElBQUk7QUFBQSxFQUNKLFNBQUk7QUFBQSxFQUNKLElBQUk7QUFDTjtBQUVPLElBQU0sV0FBTixNQUFNLFVBQVM7QUFBQSxFQUNwQjtBQUFBLEVBQ0E7QUFBQSxFQUVBLFlBQVksU0FBUyxRQUFRLEdBQUc7QUFDOUIsU0FBSyxXQUFXLE9BQU8sT0FBTztBQUM5QixTQUFLLFNBQVM7QUFBQSxFQUNoQjtBQUFBLEVBRUEsSUFBSSxVQUFVO0FBQ1osV0FBTyxLQUFLO0FBQUEsRUFDZDtBQUFBLEVBRUEsSUFBSSxRQUFRO0FBQ1YsV0FBTyxLQUFLO0FBQUEsRUFDZDtBQUFBLEVBRUEsVUFBVTtBQUNSLFdBQU8sT0FBTyxLQUFLLFFBQVEsSUFBSSxNQUFPLEtBQUssU0FBUztBQUFBLEVBQ3REO0FBQUEsRUFFQSxPQUFPLGlCQUFpQixJQUFJO0FBQzFCLFVBQU0sYUFBYSxPQUFPLEtBQUssTUFBTSxLQUFLLEdBQVMsQ0FBQztBQUNwRCxVQUFNLFVBQVUsYUFBYTtBQUM3QixVQUFNLFFBQVEsT0FBTyxhQUFhLGFBQWE7QUFDL0MsV0FBTyxJQUFJLFVBQVMsU0FBUyxLQUFLO0FBQUEsRUFDcEM7QUFBQSxFQUVBLFlBQVksT0FBTztBQUNqQixVQUFNLFFBQVEsS0FBSyxTQUFTLE1BQU07QUFDbEMsV0FBTyxJQUFJO0FBQUEsTUFDVCxLQUFLLFdBQVcsTUFBTSxVQUFVLE9BQU8sS0FBSyxNQUFNLFFBQVEsT0FBTyxDQUFDO0FBQUEsTUFDbEUsUUFBUTtBQUFBLElBQ1Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxpQkFBaUIsT0FBTztBQUN0QixVQUFNLFFBQVEsS0FBSyxTQUFTLE1BQU07QUFDbEMsV0FBTyxJQUFJO0FBQUEsTUFDVCxLQUFLLFdBQVcsTUFBTSxVQUFVLE9BQU8sS0FBSyxNQUFNLFFBQVEsT0FBTyxDQUFDO0FBQUEsT0FDakUsUUFBUSxXQUFXO0FBQUEsSUFDdEI7QUFBQSxFQUNGO0FBQUEsRUFFQSxnQkFBZ0IsSUFBSTtBQUNsQixXQUFPLElBQUk7QUFBQSxNQUNULEdBQUcsUUFBUSxJQUFJLE9BQU8sS0FBSyxRQUFRLElBQUksTUFBTyxLQUFLLE1BQU0sS0FBSyxTQUFTLEdBQVM7QUFBQSxJQUNsRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLGtCQUFrQixJQUFJO0FBQ3BCLFdBQU8sSUFBSTtBQUFBLE1BQ1QsR0FBRyxRQUFRLElBQUksT0FBTyxLQUFLLFFBQVEsSUFBSSxNQUFPLEtBQUssTUFBTSxLQUFLLFNBQVMsR0FBUztBQUFBLElBQ2xGO0FBQUEsRUFDRjtBQUFBLEVBRUEsV0FBVztBQUNULFVBQU0sUUFBUSxLQUFLLFVBQ2QsS0FBSyxTQUFTLFNBQ1osZUFBZSxTQUFTLEVBQUMsYUFBYSxPQUFPLHVCQUF1QixFQUFDLENBQUMsRUFDdEUsTUFBTSxDQUFDLElBQ1Y7QUFDSixXQUFPLEdBQUcsS0FBSyxRQUFRLEdBQUcsS0FBSztBQUFBLEVBQ2pDO0FBQUEsRUFFQSxXQUFXO0FBQ1QsV0FBTyxLQUFLLFdBQVc7QUFBQSxFQUN6QjtBQUFBLEVBRUEsYUFBYTtBQUNYLFdBQU8sS0FBSyxXQUFXO0FBQUEsRUFDekI7QUFBQSxFQUVBLGFBQWE7QUFDWCxXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxrQkFBa0I7QUFDaEIsV0FBTyxLQUFLLFdBQVcsUUFBUSxPQUFPLEtBQUssTUFBTSxLQUFLLFNBQVMsR0FBTyxDQUFDO0FBQUEsRUFDekU7QUFBQSxFQUVBLEtBQUssT0FBTyxXQUFXLElBQUk7QUFDekIsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLENBQUMsdUJBQU8sSUFBSSw0QkFBNEIsQ0FBQyxJQUFJO0FBQzNDLFdBQU8sdUNBQXVDLEtBQUssUUFBUSxZQUFZLEtBQUssTUFBTTtBQUFBLEVBQ3BGO0FBQ0Y7QUFFTyxTQUFTLGtCQUFrQixVQUFVO0FBQzFDLFFBQU0sT0FBTyxFQUFDLE9BQU8sTUFBSztBQUMxQixRQUFNLG1CQUFtQixDQUFDLEtBQUssWUFBWSxTQUFTLHlCQUF5QixLQUFLLFNBQVMsSUFBSTtBQUMvRixRQUFNQyxZQUFXLENBQUMsTUFBTTtBQUV4QixtQkFBaUIsaUJBQWlCQSxTQUFRO0FBRTFDLGFBQVcsTUFBTSxPQUFPO0FBQ3RCLFVBQU0sT0FBTyxNQUFNLEVBQUU7QUFDckIsUUFBSSxFQUFFLGdCQUFnQixNQUFPO0FBQzdCLHFCQUFpQixRQUFRLEtBQUssSUFBSSxXQUFXLE1BQU0sSUFBSTtBQUFBLEVBQ3pEO0FBRUEsbUJBQWlCLG9CQUFvQkEsU0FBUTtBQUM3QyxtQkFBaUIsc0JBQXNCLENBQUMsTUFBTTtBQUM1QyxZQUFRLEdBQUc7QUFBQSxNQUNULEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFDSCxlQUFPO0FBQUEsTUFDVCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQ0gsZUFBTztBQUFBLE1BQ1Q7QUFDRSxjQUFNO0FBQUEsVUFDSjtBQUFBLFVBQ0Esa0RBQWtELENBQUM7QUFBQSxRQUNyRDtBQUFBLElBQ0o7QUFBQSxFQUNGLENBQUM7QUFFRCxtQkFBaUIscUJBQXFCLENBQUMsTUFBTSxPQUFPLFdBQVcsQ0FBQyxDQUFDLENBQUM7QUFDbEUsbUJBQWlCLG9CQUFvQixDQUFDLE1BQU0sT0FBTyxFQUFFLE1BQU0sQ0FBQztBQUM1RCxtQkFBaUIsbUJBQW1CLENBQUMsTUFBTSxPQUFPLEVBQUUsVUFBVSxFQUFFLElBQUksQ0FBQztBQUNyRSxtQkFBaUIsa0JBQWtCLENBQUMsTUFBTSxPQUFPLGFBQWEsTUFBTSxFQUFFLE9BQU8sUUFBUSxDQUFDLEVBQUUsTUFBTSxDQUFDO0FBQy9GLG1CQUFpQixzQkFBc0IsQ0FBQyxNQUFNLE9BQU8sV0FBVyxDQUFDLENBQUMsQ0FBQztBQUNuRSxtQkFBaUIscUJBQXFCLENBQUMsTUFBTSxPQUFPLEVBQUUsTUFBTSxDQUFDO0FBQzdELG1CQUFpQixvQkFBb0IsQ0FBQyxNQUFNLE9BQU8sRUFBRSxVQUFVLEVBQUUsSUFBSSxDQUFDO0FBQ3RFLG1CQUFpQixtQkFBbUIsQ0FBQyxNQUFNLE9BQU8sYUFBYSxNQUFNLEVBQUUsT0FBTyxRQUFRLENBQUMsRUFBRSxNQUFNLENBQUM7QUFFaEcsbUJBQWlCLHdCQUF3QixDQUFDLE1BQU0sU0FBUyxXQUFXLENBQUMsQ0FBQztBQUN0RSxtQkFBaUIsdUJBQXVCQSxTQUFRO0FBRWhELG1CQUFpQiwwQkFBMEJBLFNBQVE7QUFDbkQsbUJBQWlCLHVCQUF1QixDQUFDLE1BQU0sT0FBTyxDQUFDLENBQUM7QUFDeEQsbUJBQWlCLHdCQUF3QixDQUFDLE1BQU0sT0FBTyxDQUFDLENBQUM7QUFDekQsbUJBQWlCLDBCQUEwQixDQUFDLE1BQU07QUFDaEQsUUFBSSxDQUFDLEtBQUssTUFBTSxFQUFFLEtBQUs7QUFDckIsWUFBTTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUVGLFVBQU0sSUFBSSxFQUFFLFlBQVk7QUFDeEIsWUFBUSxHQUFHO0FBQUEsTUFDVCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQ0gsZUFBTyxPQUFPO0FBQUEsTUFDaEIsS0FBSztBQUFBLE1BQ0wsS0FBSztBQUNILGVBQU8sT0FBTztBQUFBLE1BQ2hCLEtBQUs7QUFDSCxlQUFPLE9BQU87QUFBQSxNQUNoQixTQUFTO0FBQ1AsY0FBTSxTQUFTLE9BQU8sQ0FBQztBQUN2QixZQUFJLENBQUMsT0FBTyxNQUFNLE1BQU0sRUFBRyxRQUFPO0FBQ2xDLGNBQU07QUFBQSxVQUNKO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0YsQ0FBQztBQUVELG1CQUFpQixpQkFBaUJBLFNBQVE7QUFDMUMsbUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDMUMsUUFBSSxPQUFPLFNBQVMsQ0FBQyxFQUFHLFFBQU8sT0FBTyxLQUFLLE1BQU0sQ0FBQyxDQUFDO0FBQ25ELFVBQU0sZ0JBQWdCLG9CQUFvQixvQ0FBb0M7QUFBQSxFQUNoRixDQUFDO0FBRUQsbUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDMUMsUUFBSSxNQUFNLEVBQUUsS0FBSyxLQUFLLEVBQUUsU0FBUyxNQUFNLEVBQUUsU0FBUyxJQUFJLEdBQUc7QUFDdkQsWUFBTSxnQkFBZ0Isd0JBQXdCLHlDQUF5QztBQUFBLElBQ3pGO0FBRUEsUUFBSTtBQUNGLFlBQU0sTUFBTSxPQUFPLENBQUM7QUFDcEIsVUFBSSxPQUFPLFdBQVcsT0FBTyxRQUFTLFFBQU87QUFBQSxJQUMvQyxTQUFTLElBQUk7QUFBQSxJQUFDO0FBRWQsVUFBTSxnQkFBZ0Isd0JBQXdCLHlDQUF5QztBQUFBLEVBQ3pGLENBQUM7QUFFRCxtQkFBaUIsb0JBQW9CQSxTQUFRO0FBQzdDLG1CQUFpQixtQkFBbUIsQ0FBQyxNQUFNO0FBQ3pDLFFBQUk7QUFDRixhQUFPLElBQUksWUFBWSxDQUFDO0FBQUEsSUFDMUIsU0FBUyxHQUFHO0FBQ1YsWUFBTSxnQkFBZ0IseUJBQXlCLDJDQUEyQztBQUFBLElBQzVGO0FBQUEsRUFDRixDQUFDO0FBQ0QsbUJBQWlCLHNCQUFzQixDQUFDLE1BQU07QUFDNUMsUUFBSTtBQUNGLGFBQU8sSUFBSSxZQUFZLEtBQUssTUFBTSxDQUFDLENBQUM7QUFBQSxJQUN0QyxTQUFTLEdBQUc7QUFDVixZQUFNLGdCQUFnQixvQkFBb0IsOENBQThDO0FBQUEsSUFDMUY7QUFBQSxFQUNGLENBQUM7QUFFRCxtQkFBaUIsc0JBQXNCLENBQUMsTUFBTTtBQUM1QyxRQUFJLE1BQU0sRUFBRSxLQUFLLEtBQUssRUFBRSxTQUFTLE1BQU0sRUFBRSxTQUFTLElBQUksR0FBRztBQUN2RCxZQUFNLGdCQUFnQix5QkFBeUIsMkNBQTJDO0FBQUEsSUFDNUY7QUFFQSxRQUFJO0FBQ0YsYUFBTyxJQUFJLFlBQVksQ0FBQztBQUFBLElBQzFCLFNBQVMsR0FBRztBQUNWLFlBQU0sZ0JBQWdCLHlCQUF5QiwyQ0FBMkM7QUFBQSxJQUM1RjtBQUFBLEVBQ0YsQ0FBQztBQUVELG1CQUFpQiwwQkFBMEJBLFNBQVE7QUFDbkQsbUJBQWlCLHdCQUF3QixDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUU7QUFDdEQsbUJBQWlCLHVCQUF1QixDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUU7QUFDckQsbUJBQWlCLHdCQUF3QixDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUU7QUFDdEQsbUJBQWlCLHlCQUF5QixDQUFDLE1BQU0sU0FBUyxPQUFPLENBQUMsQ0FBQztBQUNuRSxtQkFBaUIsMEJBQTBCLENBQUMsTUFBTTtBQUNoRCxRQUFJLE1BQU0sU0FBVSxRQUFPO0FBQzNCLFFBQUksTUFBTSxVQUFXLFFBQU87QUFDNUIsV0FBTyxHQUFHLENBQUM7QUFBQSxFQUNiLENBQUM7QUFFRCxtQkFBaUIsbUNBQW1DLENBQUMsR0FBRyxNQUFNLEVBQUUsV0FBVyxDQUFDLENBQUM7QUFDN0UsbUJBQWlCLGlDQUFpQyxDQUFDLEdBQUcsTUFBTSxFQUFFLFNBQVMsQ0FBQyxDQUFDO0FBQ3pFLG1CQUFpQixpQ0FBaUMsQ0FBQyxHQUFHLE1BQU0sRUFBRSxTQUFTLENBQUMsQ0FBQztBQUN6RSxtQkFBaUIsK0JBQStCLENBQUMsTUFBTSxFQUFFLFlBQVksQ0FBQztBQUN0RSxtQkFBaUIsK0JBQStCLENBQUMsTUFBTSxFQUFFLFlBQVksQ0FBQztBQUN0RSxtQkFBaUIseUJBQXlCLENBQUMsTUFBTSxFQUFFLEtBQUssQ0FBQztBQUV6RDtBQUFBLElBQWlCO0FBQUEsSUFBK0IsQ0FBQyxRQUFRLFdBQ3ZELE9BQU8sT0FBTyxRQUFRLE1BQU0sQ0FBQztBQUFBLEVBQy9CO0FBQ0EsbUJBQWlCLG9DQUFvQyxDQUFDLFFBQVEsUUFBUSxjQUFjO0FBQ2xGLFFBQUksV0FBVyxHQUFJLFFBQU87QUFFMUIsZ0JBQVksT0FBTyxTQUFTO0FBQzVCLFFBQUksWUFBWSxLQUFLLGFBQWEsT0FBTyxRQUFRO0FBQy9DLFlBQU07QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPLE9BQU8sUUFBUSxRQUFRLFNBQVMsQ0FBQztBQUFBLEVBQ2pELENBQUM7QUFFRDtBQUFBLElBQWlCO0FBQUEsSUFBbUMsQ0FBQyxRQUFRLFdBQzNELE9BQU8sT0FBTyxZQUFZLE1BQU0sQ0FBQztBQUFBLEVBQ25DO0FBRUEsbUJBQWlCLHdDQUF3QyxDQUFDLFFBQVEsUUFBUSxjQUFjO0FBQ3RGLFFBQUksV0FBVyxHQUFJLFFBQU87QUFFMUIsZ0JBQVksT0FBTyxTQUFTO0FBQzVCLFFBQUksWUFBWSxLQUFLLGFBQWEsT0FBTyxRQUFRO0FBQy9DLFlBQU07QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPLE9BQU8sWUFBWSxRQUFRLFNBQVMsQ0FBQztBQUFBLEVBQ3JELENBQUM7QUFFRCxtQkFBaUIsaUNBQWlDLENBQUMsUUFBUSxVQUFVO0FBQ25FLFlBQVEsT0FBTyxLQUFLO0FBQ3BCLFFBQUksUUFBUSxLQUFLLFFBQVEsT0FBTyxRQUFRO0FBQ3RDLFlBQU07QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPLFVBQVUsS0FBSztBQUFBLEVBQy9CLENBQUM7QUFFRCxtQkFBaUIsc0NBQXNDLENBQUMsUUFBUSxPQUFPLFFBQVE7QUFDN0UsWUFBUSxPQUFPLEtBQUs7QUFDcEIsUUFBSSxRQUFRLEtBQUssUUFBUSxPQUFPLFFBQVE7QUFDdEMsWUFBTTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLE9BQU8sR0FBRztBQUNoQixRQUFJLE1BQU0sU0FBUyxNQUFNLE9BQU8sUUFBUTtBQUN0QyxZQUFNO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTyxVQUFVLE9BQU8sR0FBRztBQUFBLEVBQ3BDLENBQUM7QUFFRCxtQkFBaUIsZ0NBQWdDLENBQUMsR0FBRyxNQUFNO0FBQ3pELFFBQUk7QUFDRixhQUFPLElBQUksT0FBTyxDQUFDLEVBQUUsS0FBSyxDQUFDO0FBQUEsSUFDN0IsU0FBUyxNQUFNO0FBQ2IsWUFBTSxnQkFBZ0IsOEJBQThCLCtCQUErQixDQUFDLEVBQUU7QUFBQSxJQUN4RjtBQUFBLEVBQ0YsQ0FBQztBQUVELG1CQUFpQixzQ0FBc0MsQ0FBQyxHQUFHLFFBQVEsRUFBRSxNQUFNLEdBQUcsQ0FBQztBQUMvRSxtQkFBaUIsMkNBQTJDLENBQUMsR0FBRyxLQUFLLE1BQU07QUFDekUsUUFBSSxPQUFPLENBQUM7QUFDWixRQUFJLE1BQU0sRUFBRyxRQUFPLENBQUM7QUFDckIsVUFBTSxRQUFRLEVBQUUsTUFBTSxHQUFHO0FBQ3pCLFFBQUksSUFBSSxLQUFLLE1BQU0sVUFBVSxFQUFHLFFBQU87QUFDdkMsVUFBTSxVQUFVLE1BQU0sTUFBTSxHQUFHLElBQUksQ0FBQztBQUNwQyxZQUFRLEtBQUssTUFBTSxNQUFNLElBQUksQ0FBQyxFQUFFLEtBQUssR0FBRyxDQUFDO0FBQ3pDLFdBQU87QUFBQSxFQUNULENBQUM7QUFFRCxtQkFBaUIsK0JBQStCLENBQUMsTUFBTTtBQUNyRCxhQUFTLElBQUksR0FBRyxJQUFJLEVBQUUsUUFBUSxLQUFLO0FBQ2pDLFVBQUksT0FBTyxFQUFFLENBQUMsTUFBTSxVQUFVO0FBQzVCLGNBQU07QUFBQSxVQUNKO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFdBQU8sRUFBRSxLQUFLLEVBQUU7QUFBQSxFQUNsQixDQUFDO0FBRUQsbUJBQWlCLHFDQUFxQyxDQUFDLEdBQUcsUUFBUTtBQUNoRSxhQUFTLElBQUksR0FBRyxJQUFJLEVBQUUsUUFBUSxLQUFLO0FBQ2pDLFVBQUksT0FBTyxFQUFFLENBQUMsTUFBTSxVQUFVO0FBQzVCLGNBQU07QUFBQSxVQUNKO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFdBQU8sRUFBRSxLQUFLLEdBQUc7QUFBQSxFQUNuQixDQUFDO0FBRUQsUUFBTSxjQUFjLElBQUksWUFBWSxNQUFNO0FBQzFDLFFBQU0sY0FBYyxJQUFJLFlBQVksTUFBTTtBQUMxQyxRQUFNLFdBQ0osT0FBTyxXQUFXLGNBQ2Q7QUFBQSxJQUNFLFlBQVksQ0FBQyxNQUFNLE9BQU8sV0FBVyxDQUFDO0FBQUEsSUFDdEMsWUFBWSxDQUFDLFFBQVEsT0FBTyxLQUFLLEtBQUssTUFBTTtBQUFBLElBQzVDLE9BQU8sQ0FBQyxNQUFNLE9BQU8sVUFBVSxTQUFTLEtBQUssR0FBRyxHQUFHLEVBQUUsTUFBTTtBQUFBLElBQzNELFVBQVUsQ0FBQyxNQUFNLE9BQU8sVUFBVSxZQUFZLEtBQUssR0FBRyxHQUFHLEVBQUUsTUFBTTtBQUFBLElBQ2pFLFFBQVEsQ0FBQyxNQUFNLE9BQU8sVUFBVSxVQUFVLEtBQUssR0FBRyxHQUFHLEVBQUUsTUFBTTtBQUFBLElBQzdELFdBQVcsQ0FBQyxNQUFNLEtBQUssTUFBTSxDQUFDO0FBQUEsRUFDaEMsSUFDQTtBQUFBLElBQ0UsYUFBYSxJQUFJLFlBQVksTUFBTTtBQUFBLElBQ25DLFlBQVksQ0FBQyxNQUFNLFlBQVksT0FBTyxDQUFDLEVBQUU7QUFBQSxJQUN6QyxZQUFZLENBQUMsUUFBUSxZQUFZLE9BQU8sR0FBRztBQUFBLElBQzNDLE9BQU8sV0FBVyxVQUFVLFFBQ3hCLENBQUMsTUFBTSxFQUFFLE1BQU0sSUFDZixDQUFDLE1BQU0sVUFBVSxHQUFHLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRSxFQUFFLFNBQVMsR0FBRyxHQUFHLENBQUMsRUFBRSxLQUFLLEVBQUU7QUFBQSxJQUN2RSxVQUFVLFdBQVcsVUFBVSxXQUMzQixDQUFDLE1BQU0sRUFBRSxTQUFTLElBQ2xCLENBQUMsTUFBTSxLQUFLLFVBQVUsR0FBRyxDQUFDLE1BQU0sT0FBTyxjQUFjLENBQUMsQ0FBQyxFQUFFLEtBQUssRUFBRSxDQUFDO0FBQUEsSUFDckUsUUFBUSxDQUFDLE1BQU0sWUFBWSxPQUFPLENBQUM7QUFBQSxJQUNuQyxXQUFXLENBQUMsTUFBTSxLQUFLLE1BQU0sWUFBWSxPQUFPLENBQUMsQ0FBQztBQUFBLEVBQ3BEO0FBRU4sbUJBQWlCLHFCQUFxQixTQUFTLFNBQVM7QUFDeEQsbUJBQWlCLHVCQUF1QixTQUFTLEtBQUs7QUFDdEQsbUJBQWlCLDBCQUEwQixTQUFTLE1BQU07QUFDMUQsbUJBQWlCLDBCQUEwQixTQUFTLFFBQVE7QUFDNUQsbUJBQWlCLHNCQUFzQixDQUFDLEdBQUcsVUFBVTtBQUNuRCxRQUFJLFFBQVEsS0FBSyxTQUFTLEVBQUUsUUFBUTtBQUNsQyxZQUFNLGdCQUFnQixzQkFBc0IsMEJBQTBCO0FBQUEsSUFDeEU7QUFDQSxXQUFPLE9BQU8sRUFBRSxLQUFLLENBQUM7QUFBQSxFQUN4QixDQUFDO0FBRUQsUUFBTSxLQUFLO0FBQ1gsUUFBTSxNQUFNO0FBQ1osUUFBTSxnQkFBZ0IsU0FBUyxhQUFhLElBQUksSUFBSSxFQUFFO0FBQ3RELFFBQU0sZUFBZSxTQUFTLGFBQWEsS0FBSyxRQUFRLEVBQUU7QUFDMUQsV0FBUyxpQkFBaUIsVUFBVSxrQ0FBa0M7QUFBQSxJQUNwRSxVQUFVLEVBQUMsVUFBVSxjQUFjLFdBQVcsY0FBYTtBQUFBLEVBQzdELENBQUM7QUFFRCxXQUFTLE9BQU8sR0FBRyxVQUFVO0FBQzNCLFdBQU8sSUFBSSxLQUFLLEVBQUUsZUFBZSxTQUFTLEVBQUMsU0FBUSxDQUFDLENBQUM7QUFBQSxFQUN2RDtBQUVBLFdBQVMsYUFBYSxHQUFHLElBQUk7QUFDM0IsVUFBTSxjQUFjLEtBQ2hCLE9BQU8sR0FBRyxFQUFFLElBQ1osSUFBSSxLQUFLLEVBQUUsZUFBZSxHQUFHLEVBQUUsWUFBWSxHQUFHLEVBQUUsV0FBVyxDQUFDO0FBRWhFLFVBQU0sUUFBUSxJQUFJLEtBQUssWUFBWSxZQUFZLEdBQUcsR0FBRyxDQUFDO0FBQ3RELFdBQU8sT0FBTyxLQUFLLE9BQU8sY0FBYyxTQUFTLEtBQVUsSUFBSSxDQUFDO0FBQUEsRUFDbEU7QUFFQSxtQkFBaUIsc0JBQXNCLEVBQUUsSUFBSSxDQUFDLE1BQU07QUFDbEQsUUFBSSxFQUFFLFNBQVMsTUFBTSxFQUFFLFNBQVMsSUFBSTtBQUNsQyxZQUFNLGdCQUFnQixxQkFBcUIsa0RBQWtEO0FBQUEsSUFDL0Y7QUFFQSxVQUFNLElBQUksSUFBSSxLQUFLLENBQUM7QUFDcEIsUUFBSSxLQUFLLG1CQUFtQixLQUFLLGFBQWlCLFFBQU87QUFDekQsVUFBTSxnQkFBZ0IscUJBQXFCLGtEQUFrRDtBQUFBLEVBQy9GLENBQUM7QUFFRCxtQkFBaUIsbUJBQW1CLEVBQUUsSUFBSSxDQUFDLE1BQU07QUFDL0MsUUFBSSxPQUFPLENBQUMsSUFBSTtBQUNoQixRQUFJLEtBQUssbUJBQW1CLEtBQUssYUFBaUIsUUFBTyxJQUFJLEtBQUssQ0FBQztBQUNuRSxVQUFNO0FBQUEsTUFDSjtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRixDQUFDO0FBRUQsbUJBQWlCLEdBQUcsRUFBRSxtQkFBbUIsQ0FBQyxNQUFNLE9BQU8sRUFBRSxXQUFXLENBQUMsQ0FBQztBQUN0RSxtQkFBaUIsR0FBRyxFQUFFLHlCQUF5QixDQUFDLEdBQUcsT0FBTyxPQUFPLE9BQU8sR0FBRyxFQUFFLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFDekYsbUJBQWlCLEdBQUcsRUFBRSx5QkFBeUIsQ0FBQyxNQUFNLE9BQU8sRUFBRSxXQUFXLElBQUksQ0FBQyxDQUFDO0FBQ2hGO0FBQUEsSUFBaUIsR0FBRyxFQUFFO0FBQUEsSUFBK0IsQ0FBQyxHQUFHLE9BQ3ZELE9BQU8sT0FBTyxHQUFHLEVBQUUsRUFBRSxRQUFRLElBQUksQ0FBQztBQUFBLEVBQ3BDO0FBQ0EsbUJBQWlCLEdBQUcsRUFBRSx3QkFBd0IsQ0FBQyxNQUFNLE9BQU8sRUFBRSxVQUFVLENBQUMsQ0FBQztBQUMxRSxtQkFBaUIsR0FBRyxFQUFFLDhCQUE4QixDQUFDLEdBQUcsT0FBTyxPQUFPLE9BQU8sR0FBRyxFQUFFLEVBQUUsT0FBTyxDQUFDLENBQUM7QUFDN0YsbUJBQWlCLEdBQUcsRUFBRSx3QkFBd0IsWUFBWTtBQUMxRCxtQkFBaUIsR0FBRyxFQUFFLDhCQUE4QixZQUFZO0FBQ2hFLG1CQUFpQixHQUFHLEVBQUUsdUJBQXVCLENBQUMsTUFBTSxPQUFPLEVBQUUsZUFBZSxDQUFDLENBQUM7QUFDOUUsbUJBQWlCLEdBQUcsRUFBRSw2QkFBNkIsQ0FBQyxHQUFHLE9BQU8sT0FBTyxPQUFPLEdBQUcsRUFBRSxFQUFFLFlBQVksQ0FBQyxDQUFDO0FBQ2pHLG1CQUFpQixHQUFHLEVBQUUsb0JBQW9CLENBQUMsTUFBTSxPQUFPLEVBQUUsWUFBWSxDQUFDLENBQUM7QUFDeEUsbUJBQWlCLEdBQUcsRUFBRSwwQkFBMEIsQ0FBQyxHQUFHLE9BQU8sT0FBTyxPQUFPLEdBQUcsRUFBRSxFQUFFLFNBQVMsQ0FBQyxDQUFDO0FBQzNGLG1CQUFpQixHQUFHLEVBQUUsMkJBQTJCLENBQUMsTUFBTSxPQUFPLEVBQUUsbUJBQW1CLENBQUMsQ0FBQztBQUN0RixtQkFBaUIsR0FBRyxFQUFFLGlDQUFpQyxDQUFDLE1BQU0sT0FBTyxFQUFFLG1CQUFtQixDQUFDLENBQUM7QUFDNUYsbUJBQWlCLEdBQUcsRUFBRSxzQkFBc0IsQ0FBQyxNQUFNLE9BQU8sRUFBRSxjQUFjLENBQUMsQ0FBQztBQUM1RSxtQkFBaUIsR0FBRyxFQUFFLDRCQUE0QixDQUFDLEdBQUcsT0FBTyxPQUFPLE9BQU8sR0FBRyxFQUFFLEVBQUUsV0FBVyxDQUFDLENBQUM7QUFDL0YsbUJBQWlCLEdBQUcsRUFBRSxvQkFBb0IsQ0FBQyxNQUFNLE9BQU8sRUFBRSxZQUFZLENBQUMsQ0FBQztBQUN4RSxtQkFBaUIsR0FBRyxFQUFFLDBCQUEwQixDQUFDLEdBQUcsT0FBTyxPQUFPLE9BQU8sR0FBRyxFQUFFLEVBQUUsU0FBUyxDQUFDLENBQUM7QUFDM0YsbUJBQWlCLEdBQUcsRUFBRSxzQkFBc0IsQ0FBQyxNQUFNLE9BQU8sRUFBRSxjQUFjLENBQUMsQ0FBQztBQUM1RSxtQkFBaUIsR0FBRyxFQUFFLDRCQUE0QixDQUFDLEdBQUcsT0FBTyxPQUFPLE9BQU8sR0FBRyxFQUFFLEVBQUUsV0FBVyxDQUFDLENBQUM7QUFFL0YsUUFBTSx1QkFBdUI7QUFPN0IsV0FBUyxjQUFvQyxRQUFRO0FBQ25ELFFBQUksQ0FBQyxPQUFRLE9BQU0sZ0JBQWdCLG9CQUFvQiw2QkFBNkI7QUFFcEYsVUFBTSxhQUFhLE9BQU8sQ0FBQyxNQUFNO0FBQ2pDLFFBQUksT0FBTyxDQUFDLE1BQU0sT0FBTyxPQUFPLENBQUMsTUFBTSxJQUFLLFVBQVMsT0FBTyxNQUFNLENBQUM7QUFFbkUsUUFBSSxjQUFjLE9BQU8sQ0FBQztBQUMxQixXQUFPLE1BQU07QUFDWCxZQUFNLFFBQVEscUJBQXFCLEtBQUssTUFBTTtBQUM5QyxVQUFJLENBQUMsTUFBTyxPQUFNLGdCQUFnQixvQkFBb0IsNEJBQTRCLE1BQU0sRUFBRTtBQUUxRixVQUFJLE1BQU0sVUFBVTtBQUNsQixjQUFNLGdCQUFnQixvQkFBb0IsNEJBQTRCLE1BQU0sRUFBRTtBQUNoRixlQUFTLE9BQU8sTUFBTSxNQUFNLENBQUMsRUFBRSxNQUFNO0FBRXJDLFlBQU0sWUFBWSxpQkFBaUIsTUFBTSxDQUFDLENBQUM7QUFDM0MsWUFBTSxDQUFDLFVBQVUsS0FBSyxXQUFXLEVBQUUsSUFBSSxNQUFNLENBQUMsRUFBRSxNQUFNLEdBQUc7QUFDekQsWUFBTSxTQUFTLE9BQU8sT0FBTyxJQUFJO0FBQ2pDLFlBQU0sWUFBWSxXQUNiLE9BQU8sU0FBUyxNQUFNLEdBQUcsRUFBRSxFQUFFLE9BQU8sSUFBSSxHQUFHLENBQUMsSUFBSSxZQUFhLGtCQUM5RDtBQUVKLHFCQUFlLFNBQVM7QUFDeEIsVUFBSSxXQUFXLEdBQUk7QUFBQSxJQUNyQjtBQUVBLFVBQU0sVUFBVSxlQUFlLGdCQUFnQixjQUFjLGdCQUFnQjtBQUM3RSxVQUFNLFFBQVEsT0FBTyxjQUFjLGFBQWE7QUFFaEQsUUFBSSxXQUFZLFFBQU8sSUFBSSxTQUFTLENBQUMsU0FBUyxDQUFDLEtBQUs7QUFDcEQsV0FBTyxJQUFJLFNBQVMsU0FBUyxLQUFLO0FBQUEsRUFDcEM7QUFFQSxtQkFBaUIsOENBQThDLENBQUMsTUFBTSxjQUFjLENBQUMsQ0FBQztBQUN0RixtQkFBaUIsNENBQTRDLENBQUMsTUFBTSxFQUFFLFNBQVMsQ0FBQztBQUNoRixtQkFBaUIsOENBQThDLENBQUMsTUFBTSxFQUFFLFdBQVcsQ0FBQztBQUNwRixtQkFBaUIsOENBQThDLENBQUMsTUFBTSxFQUFFLFdBQVcsQ0FBQztBQUNwRixtQkFBaUIsbURBQW1ELENBQUMsTUFBTSxFQUFFLGdCQUFnQixDQUFDO0FBQzlGLFdBQWlCLFFBQVE7QUFDM0I7QUFFQSxTQUFTLFdBQVcsS0FBSztBQUN2QixNQUFJLFFBQVE7QUFDWixhQUFXLEtBQUssSUFBSztBQUNyQixTQUFPO0FBQ1Q7OztBQ2ppQk8sSUFBTSxPQUFOLE1BQVc7QUFBQSxFQUNoQjtBQUFBLEVBQ0EsWUFBWSxNQUFNO0FBQ2hCLFNBQUssUUFBUTtBQUNiLGNBQVUsSUFBSTtBQUFBLEVBQ2hCO0FBQUEsRUFFQSxJQUFJLE9BQU87QUFDVCxXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxLQUFLLE9BQU8sV0FBVyxJQUFJO0FBQ3pCLFdBQU8sUUFBUSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUFBLEVBRUEsV0FBVztBQUNULFdBQU8sUUFBUSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUNGO0FBRU8sSUFBTSxRQUFRO0FBQUEsRUFDbkIsUUFBUSxJQUFJLEtBQUssUUFBUTtBQUFBLEVBQ3pCLE1BQU0sSUFBSSxLQUFLLE1BQU07QUFBQSxFQUNyQixLQUFLLElBQUksS0FBSyxLQUFLO0FBQUEsRUFDbkIsTUFBTSxJQUFJLEtBQUssTUFBTTtBQUFBLEVBQ3JCLFFBQVEsSUFBSSxLQUFLLFFBQVE7QUFBQSxFQUN6QixLQUFLLElBQUksS0FBSyxLQUFLO0FBQUEsRUFDbkIsTUFBTSxJQUFJLEtBQUssTUFBTTtBQUFBLEVBQ3JCLE9BQU8sSUFBSSxLQUFLLE9BQU87QUFBQSxFQUN2QixXQUFXLElBQUksS0FBSyxNQUFNO0FBQUEsRUFDMUIsTUFBTSxJQUFJLEtBQUssTUFBTTtBQUN2QjtBQUdBLElBQU0sZUFBZSxJQUFJLEtBQUssVUFBVTtBQUd4QyxJQUFNLG9CQUFvQjtBQUFBLEVBQ3hCLElBQUssR0FBRyxJQUFJO0FBRVYsWUFBUSxPQUFPLEdBQUc7QUFBQSxNQUNoQixLQUFLO0FBQUEsTUFBVSxLQUFLO0FBQUEsTUFBVSxLQUFLO0FBQUEsTUFBVSxLQUFLO0FBQVcsZUFBTztBQUFBLE1BQ3BFLEtBQUs7QUFDSCxnQkFBUSxJQUFJLEVBQUUsY0FBYyxHQUFHO0FBQUEsVUFDN0IsS0FBSztBQUFBLFVBQU0sS0FBSztBQUFBLFVBQVcsS0FBSztBQUFBLFVBQVEsS0FBSztBQUFBLFVBQUssS0FBSztBQUFBLFVBQU8sS0FBSztBQUFLLG1CQUFPO0FBQUEsVUFDL0U7QUFDRSxnQkFBSSxHQUFHLHlCQUF5QixJQUFJLEVBQUUsV0FBVyxFQUFHLFFBQU87QUFBQSxRQUMvRDtBQUFBLElBQ0o7QUFDQSxXQUFPLENBQUMsQ0FBQyxHQUFHLFVBQVUsQ0FBQztBQUFBLEVBQ3pCO0FBQUEsRUFDQSxPQUFRLEdBQUc7QUFBRSxXQUFPLE9BQU8sTUFBTTtBQUFBLEVBQVM7QUFBQSxFQUMxQyxJQUFLLEdBQUc7QUFBRSxXQUFPLE9BQU8sTUFBTTtBQUFBLEVBQVM7QUFBQSxFQUN2QyxPQUFRLEdBQUc7QUFBRSxXQUFPLE9BQU8sTUFBTTtBQUFBLEVBQVM7QUFBQSxFQUMxQyxLQUFNLEdBQUc7QUFBRSxXQUFPLE9BQU8sTUFBTTtBQUFBLEVBQVU7QUFBQSxFQUN6QyxLQUFNLEdBQUc7QUFBRSxXQUFPLE1BQU07QUFBQSxFQUFLO0FBQUEsRUFDN0IsTUFBTyxHQUFHO0FBQUUsV0FBTyxhQUFhO0FBQUEsRUFBVztBQUFBLEVBQzNDLEtBQU0sR0FBRztBQUFFLFdBQU8sYUFBYTtBQUFBLEVBQVk7QUFBQSxFQUMzQyxLQUFNLEdBQUc7QUFBRSxXQUFPLGFBQWE7QUFBQSxFQUFLO0FBQUEsRUFDcEMsS0FBTSxHQUFHO0FBQ1AsWUFBUSxHQUFHLGFBQWE7QUFBQSxNQUN0QixLQUFLO0FBQUEsTUFBTyxLQUFLO0FBQUssZUFBTztBQUFBLE1BQzdCO0FBQVMsZUFBTztBQUFBLElBQ2xCO0FBQUEsRUFDRjtBQUFBLEVBQ0EsSUFBSyxHQUFHO0FBQ04sWUFBUSxPQUFPLE1BQU0sWUFBWSxJQUFJLEVBQUUsY0FBYyxNQUFNO0FBQUEsTUFDekQsS0FBSztBQUFBLE1BQVcsS0FBSztBQUFBLE1BQVEsS0FBSztBQUFLLGVBQU87QUFBQSxNQUM5QztBQUFTLGVBQU87QUFBQSxJQUNsQjtBQUFBLEVBQ0Y7QUFBQSxFQUNBLFNBQVUsR0FBRztBQUFFLFdBQU8sYUFBYTtBQUFBLEVBQVM7QUFBQSxFQUM1QyxRQUFTLEdBQUcsSUFBSTtBQUFFLFdBQU8sU0FBUyxHQUFHLFVBQVUsQ0FBQztBQUFBLEVBQUU7QUFDcEQ7QUFFQSxrQkFBa0IsUUFBUSxrQkFBa0I7QUFFckMsSUFBTSxrQkFBTixNQUFzQjtBQUFBLEVBQzNCLGdCQUFnQixvQkFBSSxRQUFRO0FBQUEsRUFDNUIsWUFBWSxFQUFDLE1BQU0sTUFBTSxNQUFNLFNBQVMsVUFBUyxHQUFHO0FBQ2xELFNBQUssT0FBTztBQUNaLFNBQUssT0FBTztBQUNaLFNBQUssT0FBTztBQUNaLFNBQUssVUFBVTtBQUNmLFNBQUssWUFBWTtBQUVqQixTQUFLLGdCQUFnQixTQUFTLFNBQVMsWUFBWSxVQUFVLGdCQUFnQjtBQUM3RSxTQUFLLGNBQWMsU0FBUyxRQUFRLE9BQU8sZUFBZSxLQUFLLGFBQWE7QUFFNUUsU0FBSyxhQUNILEtBQUssU0FBUyxTQUFTLEtBQUssV0FBVyxjQUFjLEtBQUssU0FBUyxjQUFjO0FBRW5GLFNBQUsscUJBQ0gsS0FBSyxTQUFTLFdBQ2QsS0FBSyxTQUFTLHNCQUNkLEtBQUssV0FBVyxzQkFDaEI7QUFFRixRQUFJLFNBQVMsT0FBUSxNQUFLLFlBQVksS0FBSztBQUFBLGFBQ2xDLFNBQVMsTUFBTyxNQUFLLFlBQVksS0FBSztBQUFBLGFBQ3RDLFNBQVMsVUFBVyxNQUFLLFlBQVksS0FBSztBQUFBLGFBQzFDLFNBQVMsV0FBWSxNQUFLLFlBQVksS0FBSztBQUVwRCxTQUFLLG1CQUFtQixrQkFBa0IsSUFBSSxLQUFLLGtCQUFrQixJQUFJO0FBQ3pFLGNBQVUsSUFBSTtBQUFBLEVBQ2hCO0FBQUEsRUFFQSxjQUFjO0FBQ1osV0FBTyxLQUFLLFNBQVMsVUFBVSxLQUFLLFNBQVM7QUFBQSxFQUMvQztBQUFBLEVBRUEsVUFBVTtBQUNSLFdBQU8sS0FBSyxhQUFhLEtBQUssVUFBVSxTQUFTO0FBQUEsRUFDbkQ7QUFBQSxFQUVBLE1BQU0sR0FBRyxJQUFJO0FBQ1gsVUFBTSxLQUFLO0FBQ1gsUUFBSSxPQUFPLE1BQU0sR0FBRyxTQUFTLFNBQVMsR0FBRyxTQUFTLFFBQVMsUUFBTztBQUNsRSxRQUFJLEdBQUcsU0FBUyxTQUFTLEdBQUcsU0FBUyxRQUFTLFFBQU87QUFDckQsUUFBSSxHQUFHLFNBQVMsR0FBRyxLQUFNLFFBQU87QUFDaEMsUUFBSSxFQUFFLEdBQUcsc0JBQXNCLEdBQUcsc0JBQXNCLEdBQUcsY0FBYyxHQUFHO0FBQzFFLGFBQU87QUFFVCxVQUFNLFlBQVksR0FBRyxVQUFVLE1BQU0sR0FBRyxHQUFHLFNBQVM7QUFDcEQsUUFBSSxDQUFDLFVBQVcsUUFBTztBQUN2QixZQUFRLEdBQUcsTUFBTTtBQUFBLE1BQ2YsS0FBSztBQUNILGVBQU8sRUFBRSxnQkFBZ0IsU0FBUztBQUFBLE1BQ3BDLEtBQUs7QUFDSCxlQUFPLEVBQUUsWUFBWSxTQUFTO0FBQUEsTUFDaEMsS0FBSztBQUNILGNBQU0sVUFBVSxHQUFHLFFBQVEsTUFBTSxHQUFHLEdBQUcsT0FBTztBQUM5QyxlQUFPLFVBQVUsRUFBRSxXQUFXLFNBQVMsU0FBUyxJQUFJO0FBQUEsSUFDeEQ7QUFBQSxFQUNGO0FBQUEsRUFFQSxVQUFVLEdBQUcsTUFBTTtBQUNqQixRQUFJLENBQUMsS0FBSyxtQkFBb0IsUUFBTztBQUVyQyxZQUFRLEtBQUssTUFBTTtBQUFBLE1BQ2pCLEtBQUs7QUFDSCxlQUFPLEtBQUssVUFBVSxVQUFVLEdBQUcsSUFBSTtBQUFBLE1BQ3pDLEtBQUs7QUFDSCxlQUFPLE1BQU0sSUFBSSxLQUFLLElBQUksS0FBSztBQUFBLE1BQ2pDLEtBQUs7QUFDSCxlQUFPLEVBQUUsV0FBVyxLQUFLLFFBQVEsVUFBVSxHQUFHLElBQUksR0FBRyxLQUFLLFVBQVUsVUFBVSxHQUFHLElBQUksQ0FBQztBQUFBLE1BQ3hGLEtBQUs7QUFDSCxlQUFPLEVBQUUsWUFBWSxLQUFLLFVBQVUsVUFBVSxHQUFHLElBQUksQ0FBQztBQUFBLE1BQ3hELEtBQUs7QUFDSCxlQUFPLEVBQUUsZ0JBQWdCLEtBQUssVUFBVSxVQUFVLEdBQUcsSUFBSSxDQUFDO0FBQUEsTUFDNUQ7QUFDRSxlQUFPO0FBQUEsSUFDWDtBQUFBLEVBQ0Y7QUFBQSxFQUVBLFdBQVc7QUFDVCxXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxrQkFBa0IsS0FBSyxLQUFLLEtBQUssSUFBSTtBQUNuQyxVQUFNLGVBQWUsV0FBVyxJQUFJLFFBQVEsSUFBSTtBQUNoRCxRQUFJLFFBQVEsT0FBVyxRQUFPO0FBRTlCLFVBQU0sT0FBTyxHQUFHLFVBQVUsR0FBRztBQUM3QixRQUFJO0FBQ0YsYUFBTyxTQUFTLEdBQUcsS0FBSyxVQUFVLEtBQUssS0FBSyxLQUFLLEVBQUUsQ0FBQztBQUFBLElBQ3RELFNBQVMsR0FBRztBQUNWLFVBQUksYUFBYSxnQkFBaUIsUUFBTztBQUN6QyxZQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLGlCQUFpQixLQUFLLEtBQUssS0FBSyxJQUFJO0FBQ2xDLFVBQU0sVUFBVSxNQUFNLEdBQUcseUJBQXlCLElBQUksSUFBSSxXQUFXLElBQUk7QUFDekUsUUFBSSxDQUFDLFFBQVM7QUFFZCxVQUFNLE9BQU8sUUFBUSxTQUFTLFFBQVEsT0FBTyxHQUFHLElBQUk7QUFDcEQsUUFBSSxDQUFDLEtBQU0sUUFBTztBQUVsQixVQUFNLFFBQVEsZUFBZSxNQUFNLElBQUksSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHO0FBQ3pELFFBQUksVUFBVSxPQUFXO0FBQ3pCLFFBQUksS0FBSyxpQkFBaUIsT0FBTyxFQUFFLEVBQUcsUUFBTztBQUM3QyxVQUFNO0FBQUEsTUFDSjtBQUFBLE1BQ0EsVUFBVSxHQUFHLHFCQUFxQixJQUFJLFdBQVcsR0FBRyxVQUFVLEtBQUssQ0FBQztBQUFBLE1BQ3BFO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLGFBQWEsS0FBSyxLQUFLLEtBQUssSUFBSTtBQUU5QixVQUFNLFFBQVEsZUFBZSxNQUFNLElBQUksSUFBSSxHQUFHLElBQUksT0FBTyxPQUFPLEtBQUssR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJO0FBQ3ZGLFFBQUksVUFBVSxPQUFXO0FBQ3pCLFFBQUksS0FBSyxVQUFVLGlCQUFpQixPQUFPLEVBQUUsRUFBRyxRQUFPO0FBRXZELFVBQU07QUFBQSxNQUNKO0FBQUEsTUFDQSxVQUFVLEdBQUcscUJBQXFCLEtBQUssU0FBUyxXQUFXLEdBQUcsVUFBVSxLQUFLLENBQUM7QUFBQSxNQUM5RTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSx1QkFBdUIsTUFBTSxLQUFLO0FBQ2hDLFlBQVEsTUFBTSxhQUFhO0FBQUEsTUFDekIsS0FBSztBQUNILGVBQU8sS0FBSyxHQUFHO0FBQUEsTUFDakIsS0FBSyxLQUFLO0FBQ1IsWUFBSSxJQUFJO0FBQ1IsbUJBQVcsUUFBUSxNQUFNO0FBQ3ZCLGNBQUksUUFBUSxJQUFLO0FBQ2pCLGlCQUFPO0FBQUEsUUFDVDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUFBLEVBRUEsY0FBYyxLQUFLLEtBQUssS0FBSyxJQUFJO0FBQy9CLFFBQUksT0FBTyxRQUFRLFNBQVUsT0FBTSxPQUFPLEdBQUc7QUFBQSxhQUNwQyxPQUFPLFFBQVEsU0FBVTtBQUVsQyxVQUFNLFFBQVEsS0FBSyx1QkFBdUIsS0FBSyxHQUFHO0FBQ2xELFFBQUksVUFBVSxRQUFXO0FBQ3ZCLFVBQUksQ0FBQyxJQUFLO0FBQ1YsWUFBTTtBQUFBLFFBQ0o7QUFBQSxRQUNBLDJDQUEyQyxHQUFHLElBQzVDLE1BQU0sSUFBSSxRQUFRLFdBQVcsSUFBSSxVQUFVLElBQUksSUFBSSxFQUNyRDtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFFBQUksS0FBSyxVQUFVLGlCQUFpQixPQUFPLEVBQUUsRUFBRyxRQUFPO0FBRXZELFVBQU07QUFBQSxNQUNKO0FBQUEsTUFDQSx5QkFBeUIsR0FBRyxxQkFBcUIsS0FBSyxTQUFTLFdBQVcsR0FBRyxVQUFVLEtBQUssQ0FBQztBQUFBLE1BQzdGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLFlBQVk7QUFBQSxFQUFDO0FBQUEsRUFFYixNQUFNLEtBQUssS0FBSyxLQUFLLElBQUk7QUFDdkIsVUFBTSxJQUFJLEtBQUssVUFBVSxLQUFLLEtBQUssS0FBSyxFQUFFO0FBQzFDLFFBQUksTUFBTSxPQUFXLFFBQU87QUFDNUIsVUFBTSxnQkFBZ0IsZUFBZSxnQkFBZ0IsR0FBRyxJQUFJLEdBQUc7QUFBQSxFQUNqRTtBQUFBLEVBRUEsWUFBWSxPQUFPO0FBQ2pCLFdBQU8sS0FBSyxRQUFRLEtBQUssS0FBSyxNQUFNLFFBQVEsSUFBSTtBQUFBLEVBQ2xEO0FBQUEsRUFFQSxRQUFRLEdBQUc7QUFDVCxVQUFNLElBQUksS0FBSztBQUNmLFFBQUksRUFBRTtBQUNOLFFBQUksTUFBTSxLQUFLLEVBQUUsU0FBUyxTQUFTLEVBQUUsU0FBUyxTQUFTLEVBQUUsU0FBUyxRQUFTLFFBQU87QUFDbEYsV0FBTyxLQUFLLGNBQWMsSUFBSSxDQUFDLEtBQUssS0FBSyxjQUFjLElBQUksR0FBRyxLQUFLLFNBQVMsR0FBRyxDQUFDLENBQUMsRUFBRSxJQUFJLENBQUM7QUFBQSxFQUMxRjtBQUFBLEVBRUEsU0FBUyxHQUFHLEdBQUc7QUFDYixZQUFRLEVBQUUsTUFBTTtBQUFBLE1BQ2QsS0FBSztBQUFBLE1BQ0wsS0FBSztBQUNILGVBQU87QUFBQSxNQUNULEtBQUs7QUFDSCxlQUFPLEVBQUUsU0FBUyxVQUFVLEVBQUUsVUFBVSxRQUFRLEVBQUUsU0FBUztBQUFBLE1BQzdELEtBQUs7QUFDSCxlQUFPLEVBQUUsU0FBUyxTQUFTLEVBQUUsUUFBUSxRQUFRLEVBQUUsT0FBTyxLQUFLLEVBQUUsVUFBVSxRQUFRLEVBQUUsU0FBUztBQUFBLE1BQzVGLEtBQUs7QUFDSCxlQUFPLEVBQUUsU0FBUyxjQUFjLEVBQUUsVUFBVSxRQUFRLEVBQUUsU0FBUztBQUFBLE1BQ2pFO0FBQ0UsZUFBTyxFQUFFLFNBQVMsRUFBRTtBQUFBLElBQ3hCO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxtQkFBbUI7QUFDekIsSUFBTSxvQkFBb0I7QUFDMUIsU0FBUyxrQkFBa0IsTUFBTSxTQUFTO0FBQ3hDLFFBQU0sSUFBSSxVQUFVLElBQUk7QUFDeEIsU0FBTyxTQUFTLGNBQWMsTUFBTTtBQUNsQyxVQUFNLFFBQVEsUUFBUSxJQUFJO0FBQzFCLFFBQUksQ0FBQyxTQUFTLE9BQU8sVUFBVSxTQUFVLE9BQU0sSUFBSSxNQUFNLEdBQUcsQ0FBQyxvQkFBb0I7QUFDakYsUUFBSSxNQUFNLFFBQVMsUUFBTztBQUMxQixRQUFJLENBQUMsTUFBTSxTQUFVLE9BQU0sSUFBSSxNQUFNLEdBQUcsQ0FBQyxJQUFJLGdCQUFnQixFQUFFO0FBQy9ELFFBQUksQ0FBQyxNQUFNLFVBQVcsT0FBTSxJQUFJLE1BQU0sR0FBRyxDQUFDLElBQUksaUJBQWlCLEVBQUU7QUFDakUsV0FBTztBQUFBLEVBQ1Q7QUFDRjtBQUVPLElBQU0sc0JBQU4sTUFBMEI7QUFBQSxFQUMvQixZQUFZLE1BQU0sTUFBTSxhQUFhLE9BQU87QUFDMUMsU0FBSyxPQUFPO0FBQ1osU0FBSyxPQUFPO0FBQ1osU0FBSyxjQUFjLGVBQWU7QUFDbEMsU0FBSyxXQUFXLFVBQVU7QUFDMUIsU0FBSyxRQUFRO0FBQ2IsY0FBVSxJQUFJO0FBQUEsRUFDaEI7QUFDRjtBQUVPLElBQU0sc0JBQU4sTUFBMEI7QUFBQSxFQUMvQixZQUFZLEVBQUMsTUFBTSxjQUFjLFlBQVksU0FBUyxhQUFhLFFBQVEsTUFBSyxHQUFHO0FBQ2pGLFFBQUksT0FBTyxTQUFTLFNBQVUsT0FBTSxJQUFJLE1BQU0sdUJBQXVCO0FBQ3JFLFFBQUksT0FBTyxZQUFZLFdBQVksT0FBTSxJQUFJLE1BQU0sNEJBQTRCO0FBRS9FLFNBQUssT0FBTztBQUNaLFNBQUssUUFBUSxRQUFRLFNBQVMsS0FBSztBQUNuQyxTQUFLLGVBQWUsZ0JBQWdCO0FBQ3BDLFNBQUssYUFBYTtBQUNsQixTQUFLLGNBQWMsZUFBZTtBQUNsQyxTQUFLLFNBQVM7QUFDZCxTQUFLLFdBQVcsT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFLElBQUk7QUFDeEMsU0FBSyxRQUFRLEtBQUssU0FBUyxTQUFTLE9BQU87QUFFM0MsVUFBTSxpQkFBaUIsZUFBZSxHQUFHLFlBQVksTUFBTTtBQUMzRCxTQUFLLFlBQVksR0FBRyxjQUFjLEdBQUcsSUFBSSxJQUFJLEtBQUssU0FBUyxLQUFLLElBQUksQ0FBQyxNQUFNLFVBQVU7QUFDckYsU0FBSyxVQUFVLEtBQUssUUFBUSxrQkFBa0IsS0FBSyxXQUFXLE9BQU8sSUFBSTtBQUN6RSxTQUFLLGVBQWUsR0FBRyxlQUFlLFVBQVUsTUFBTSxJQUFJLElBQUksSUFBSSxPQUFPLE1BQU07QUFFL0UsU0FBSyxxQkFDSCxLQUFLLFdBQVcsc0JBQ2hCLEtBQUssY0FBYyxzQkFDbkIsS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsa0JBQWtCLEtBQzlDO0FBRUYsY0FBVSxJQUFJO0FBQUEsRUFDaEI7QUFBQSxFQUVBLFlBQVksVUFBVTtBQUNwQixXQUFPLFNBQVMsV0FBVyxLQUFLLFNBQVMsVUFDdkMsS0FBSyxTQUFTLE1BQU0sQ0FBQyxHQUFHLE1BQU0sRUFBRSxRQUFRLFNBQVMsQ0FBQyxDQUFDLENBQUMsSUFDbEQsT0FDQTtBQUFBLEVBQ047QUFDRjtBQUVPLElBQU0sc0JBQU4sTUFBMEI7QUFBQSxFQUMvQixZQUFZLEVBQUMsSUFBSSxVQUFVLFdBQVcsU0FBUyxZQUFZLE1BQUssR0FBRztBQUNqRSxTQUFLLFdBQVc7QUFDaEIsU0FBSyxXQUFXO0FBQ2hCLFNBQUssWUFBWSxhQUFhO0FBQzlCLFNBQUssVUFBVTtBQUNmLFNBQUssUUFBUSxRQUFRLFNBQVMsS0FBSztBQUNuQyxTQUFLLGFBQWE7QUFFbEIsUUFBSSxVQUFXLE1BQUssWUFBWSxHQUFHLFFBQVEsSUFBSSxFQUFFLElBQUksU0FBUyxLQUFLLFVBQVU7QUFBQSxRQUN4RSxNQUFLLFlBQVksR0FBRyxFQUFFLEdBQUcsUUFBUSxLQUFLLFVBQVU7QUFFckQsU0FBSyxxQkFDSCxLQUFLLFNBQVMsc0JBQXNCLEtBQUssV0FBVyxzQkFBc0I7QUFFNUUsY0FBVSxJQUFJO0FBQUEsRUFDaEI7QUFBQSxFQUVBLE9BQU8sT0FBTztBQUNaLFdBQ0UsS0FBSyxhQUFhLE1BQU0sWUFDeEIsS0FBSyxhQUFhLE1BQU0sWUFDeEIsS0FBSyxjQUFjLE1BQU07QUFBQSxFQUU3QjtBQUNGO0FBRUEsU0FBUyxnQkFBZ0IsV0FBVztBQUNsQyxTQUFPLElBQUksZ0JBQWdCO0FBQUEsSUFDekIsTUFBTTtBQUFBLElBQ04sTUFBTSxRQUFRLFNBQVM7QUFBQSxJQUN2QixNQUFNO0FBQUEsSUFDTjtBQUFBLEVBQ0YsQ0FBQztBQUNIO0FBRUEsU0FBUyxxQkFBcUIsTUFBTTtBQUNsQyxTQUFPLElBQUksZ0JBQWdCLEVBQUMsTUFBTSxhQUFhLE1BQU0sTUFBTSxLQUFJLENBQUM7QUFDbEU7QUFFQSxTQUFTLG1CQUFtQixNQUFNO0FBQ2hDLFNBQU8sSUFBSSxnQkFBZ0IsRUFBQyxNQUFNLFdBQVcsTUFBTSxNQUFNLEtBQUksQ0FBQztBQUNoRTtBQUVBLFNBQVMsZUFBZSxXQUFXO0FBQ2pDLFFBQU0sT0FBTyxZQUFZLE9BQU8sU0FBUyxNQUFNO0FBQy9DLFNBQU8sSUFBSSxnQkFBZ0IsRUFBQyxNQUFNLE9BQU8sTUFBTSxNQUFNLE1BQU0sVUFBUyxDQUFDO0FBQ3ZFO0FBRUEsU0FBUyxvQkFBb0IsV0FBVztBQUN0QyxRQUFNLE9BQU8sWUFBWSxTQUFTO0FBQ2xDLFNBQU8sSUFBSSxnQkFBZ0IsRUFBQyxNQUFNLFlBQVksTUFBTSxNQUFNLFlBQVksVUFBUyxDQUFDO0FBQ2xGO0FBRUEsU0FBUyxlQUFlLFNBQVMsV0FBVztBQUMxQyxTQUFPLElBQUksZ0JBQWdCO0FBQUEsSUFDekIsTUFBTTtBQUFBLElBQ04sTUFBTSxPQUFPLE9BQU8sS0FBSyxTQUFTO0FBQUEsSUFDbEMsTUFBTTtBQUFBLElBQ047QUFBQSxJQUNBO0FBQUEsRUFDRixDQUFDO0FBQ0g7QUFFQSxTQUFTLHVCQUF1QixNQUFNO0FBQ3BDLFNBQU8sSUFBSSxnQkFBZ0IsRUFBQyxNQUFNLFNBQVMsTUFBTSxNQUFNLEtBQUksQ0FBQztBQUM5RDtBQUdBLElBQU0sVUFBVSxlQUFlO0FBQy9CLElBQU0sVUFBVSxxQkFBcUIsS0FBSztBQUMxQyxJQUFNLFdBQVcsZ0JBQWdCLE9BQU87QUFDeEMsSUFBTSxVQUFVLGVBQWUsU0FBUyxPQUFPO0FBQ3hDLElBQU0sV0FBVztBQUFBLEVBQ3RCLFFBQVEscUJBQXFCLFFBQVE7QUFBQSxFQUNyQyxNQUFNLHFCQUFxQixNQUFNO0FBQUEsRUFDakMsS0FBSyxxQkFBcUIsS0FBSztBQUFBLEVBQy9CLE1BQU0scUJBQXFCLE1BQU07QUFBQSxFQUNqQyxRQUFRLHFCQUFxQixRQUFRO0FBQUEsRUFDckMsT0FBTyxxQkFBcUIsT0FBTztBQUFBLEVBQ25DLEtBQUs7QUFBQSxFQUNMLE1BQU0scUJBQXFCLE1BQU07QUFBQSxFQUNqQyxNQUFNLHFCQUFxQixNQUFNO0FBQUEsRUFDakMsVUFBVSxvQkFBb0IsT0FBTztBQUFBLEVBQ3JDLE1BQU07QUFBQSxFQUNOLGFBQWE7QUFBQSxFQUNiLEtBQUs7QUFBQSxFQUNMLGlCQUFpQjtBQUNuQjtBQUVBLFdBQVcsS0FBSyxDQUFDLFNBQVMsUUFBUSxTQUFTLFFBQVEsU0FBUyxHQUFHLEdBQUc7QUFDaEUsUUFBTSxPQUFPLGdCQUFnQixDQUFDO0FBQzlCLFFBQU0sTUFBTSxlQUFlLFNBQVMsUUFBUSxDQUFDO0FBQzdDLFdBQVMsS0FBSyxJQUFJLElBQUk7QUFDdEIsV0FBUyxJQUFJLElBQUksSUFBSTtBQUN2QjtBQUVBLE9BQU8sT0FBTyxRQUFRO0FBRXRCLElBQU0sYUFBTixNQUFpQjtBQUFBLEVBQ2YsYUFBYTtBQUFBLEVBQ2IsUUFBUTtBQUFBLEVBQ1IsUUFBUTtBQUFBLEVBQ1IsY0FBYztBQUFBLEVBQ2QsY0FBYztBQUFBO0FBQUEsRUFFZCxlQUFlLENBQUM7QUFBQSxFQUNoQixZQUFZLFVBQVU7QUFDcEIsU0FBSyxXQUFXO0FBQUEsRUFDbEI7QUFBQSxFQUVBLENBQUMsT0FBTyxRQUFRLElBQUk7QUFDbEIsV0FBTyxLQUFLLGFBQWEsT0FBTyxRQUFRLEVBQUU7QUFBQSxFQUM1QztBQUFBLEVBRUEsSUFBSSxNQUFNO0FBQ1IsU0FBSyxjQUNGLEtBQUssY0FBYyxLQUFLLFlBQVksTUFBTSxLQUFLLFVBQVUsS0FBSyxVQUFVLEtBQUs7QUFFaEYsUUFBSSxLQUFLLE1BQU8sTUFBSyxRQUFRO0FBQzdCLFFBQUksS0FBSyxTQUFTLENBQUMsS0FBSyxNQUFPLE1BQUssUUFBUTtBQUM1QyxTQUFLLGFBQWEsS0FBSyxJQUFJO0FBQzNCLFNBQUssYUFBYSxNQUFNO0FBQ3hCLFNBQUssYUFBYSxNQUFNO0FBQUEsRUFDMUI7QUFBQSxFQUVBLGFBQWEsVUFBVSxlQUFlLE1BQU07QUFDMUMsYUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGFBQWEsUUFBUSxLQUFLO0FBQ2pELFlBQU0sUUFBUSxLQUFLLGlCQUFpQixLQUFLLGFBQWEsQ0FBQyxHQUFHLFVBQVUsWUFBWTtBQUNoRixVQUFJLE1BQU8sUUFBTztBQUFBLElBQ3BCO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLGtCQUFrQixNQUFNO0FBQ3RCLFVBQU0sVUFBVSxLQUFLLGdCQUFnQixvQkFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQ3hELFFBQUksV0FBVyxPQUFXLFFBQU87QUFFakMsUUFBSSxRQUFRO0FBQ1osZUFBVyxRQUFRLEtBQUssY0FBYztBQUNwQyxVQUFJLEtBQUssYUFBYSxLQUFNO0FBQzVCLGNBQVE7QUFDUjtBQUFBLElBQ0Y7QUFFQSxTQUFLLFlBQVksSUFBSSxNQUFNLEtBQUs7QUFDaEMsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLG1CQUFtQixNQUFNLE9BQU87QUFDOUIsUUFBSSxLQUFLLFNBQVMsU0FBUyxLQUFLLFVBQVcsU0FBUSxNQUFNO0FBQUEsYUFDaEQsTUFBTSxTQUFTLFNBQVMsTUFBTSxVQUFXLFFBQU8sS0FBSztBQUM5RCxZQUNHLEtBQUssZ0JBQWdCLG9CQUFJLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLEtBQUssS0FDckQsS0FBSyxhQUFhLEtBQUssYUFBYSxNQUFNLE9BQU8sS0FBSyxvQkFBb0IsTUFBTSxLQUFLLENBQUM7QUFBQSxFQUUxRjtBQUFBLEVBRUEsb0JBQW9CLE1BQU0sT0FBTztBQUMvQixZQUNHLEtBQUssZ0JBQWdCLG9CQUFJLElBQUksR0FBRyxJQUFJLElBQUksR0FBRyxJQUFJLEtBQUssS0FDckQsS0FBSyxhQUFhLEtBQUssYUFBYSxNQUFNLE9BQU8sS0FBSyxxQkFBcUIsTUFBTSxLQUFLLENBQUM7QUFBQSxFQUUzRjtBQUFBLEVBRUEsYUFBYSxHQUFHLEdBQUcsR0FBRyxHQUFHO0FBQ3ZCLFlBQVMsRUFBRSxJQUFJLENBQUMsS0FBSyxFQUFFLElBQUksR0FBRyxvQkFBSSxJQUFJLENBQUMsRUFBRSxJQUFJLENBQUMsR0FBRyxJQUFJLEdBQUcsQ0FBQyxHQUFHO0FBQUEsRUFDOUQ7QUFBQSxFQUVBLG9CQUFvQixNQUFNLE9BQU87QUFDL0IsVUFBTSxNQUFNLEtBQUsscUJBQXFCLE1BQU0sS0FBSztBQUNqRCxRQUFJLElBQUksV0FBVyxFQUFHLFFBQU87QUFDN0IsUUFBSSxJQUFJLFdBQVcsRUFBRyxRQUFPLElBQUksQ0FBQztBQUNsQyxVQUFNLElBQUksTUFBTSxzQkFBc0IsSUFBSSxDQUFDLEVBQUUsU0FBUyxvQkFBb0IsSUFBSSxDQUFDLEVBQUUsU0FBUyxJQUFJO0FBQUEsRUFDaEc7QUFBQSxFQUVBLHFCQUFxQixNQUFNLE9BQU87QUFDaEMsVUFBTSxNQUFNLEtBQUsscUJBQXFCLE1BQU0sS0FBSztBQUNqRCxRQUFJLElBQUksV0FBVyxFQUFHLFFBQU87QUFDN0IsUUFBSSxLQUFLLElBQUksQ0FBQyxFQUFFO0FBQ2hCLGFBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxRQUFRLElBQUssTUFBSyxHQUFHLE1BQU0sS0FBSyxVQUFVLElBQUksQ0FBQyxFQUFFLFVBQVUsS0FBSztBQUN4RixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEscUJBQXFCLFVBQVUsV0FBVztBQUN4QyxVQUFNLGtCQUFrQixDQUFDO0FBQ3pCLGVBQVcsUUFBUSxLQUFLLGNBQWM7QUFDcEMsVUFBSSxLQUFLLGFBQWEsWUFBWSxLQUFLLGNBQWMsVUFBVyxRQUFPLENBQUMsSUFBSTtBQUM1RSxZQUFNLFlBQVksS0FBSyxxQkFBcUIsTUFBTSxVQUFVLFNBQVM7QUFDckUsVUFBSSxVQUFXLGlCQUFnQixLQUFLLFNBQVM7QUFBQSxJQUMvQztBQUVBLFFBQUksZ0JBQWdCLFdBQVcsR0FBRztBQUNoQyxZQUFNLEtBQUssS0FBSyxhQUFhLENBQUMsR0FBRztBQUNqQyxXQUFLLE9BQU8sUUFBUSxPQUFPLFNBQVMsU0FBUyxTQUFTLE9BQU87QUFDM0QsZUFBTyw0QkFBNEIsRUFBRTtBQUFBLE1BQ3ZDO0FBQUEsSUFDRjtBQUVBLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxxQkFBcUIsTUFBTSxZQUFZLGFBQWE7QUFDbEQsVUFBTSxXQUFXLEtBQUsscUJBQXFCLG9CQUFJLElBQUksSUFBSTtBQUN2RCxVQUFNLFdBQVcsS0FBSywyQkFBMkIsS0FBSyxVQUFVLFlBQVksUUFBUTtBQUNwRixRQUFJLENBQUMsU0FBVTtBQUNmLFVBQU0sWUFBWSxLQUFLLDJCQUEyQixLQUFLLFdBQVcsYUFBYSxRQUFRO0FBQ3ZGLFFBQUksQ0FBQyxVQUFXO0FBRWhCLFNBQ0csS0FBSyxhQUFhLFFBQVEsS0FBSyxhQUFhLFNBQzdDLEtBQUssU0FBUyxTQUFTLFNBQ3ZCLEtBQUssU0FBUyxhQUNkLFdBQVcsU0FBUyxTQUNwQixZQUFZLFNBQVM7QUFFckIsYUFBTztBQUVULFdBQU8sS0FBSyxxQkFDUjtBQUFBLE1BQ0UsT0FBTyxLQUFLO0FBQUEsTUFDWixXQUFXLEtBQUs7QUFBQSxNQUNoQixTQUFTLEtBQUs7QUFBQSxNQUNkO0FBQUEsTUFDQTtBQUFBLE1BQ0EsWUFBWSxLQUFLLFdBQVcsVUFBVSxLQUFLLFVBQVUsUUFBUTtBQUFBLElBQy9ELElBQ0E7QUFBQSxFQUNOO0FBQUEsRUFFQSxpQkFBaUIsSUFBSSxVQUFVLGNBQWM7QUFDM0MsUUFBSSxHQUFHLG1CQUFvQixRQUFPLEtBQUssdUJBQXVCLElBQUksVUFBVSxZQUFZO0FBQ3hGLFFBQUksZ0JBQWdCLEdBQUcsZ0JBQWdCLENBQUMsYUFBYSxRQUFRLEdBQUcsWUFBWSxFQUFHO0FBQy9FLFdBQU8sR0FBRyxZQUFZLFFBQVE7QUFBQSxFQUNoQztBQUFBLEVBRUEsdUJBQXVCLElBQUksVUFBVSxjQUFjO0FBQ2pELFVBQU0sV0FBVyxvQkFBSSxJQUFJO0FBQ3pCLFFBQUksZ0JBQWdCLEdBQUcsY0FBYztBQUNuQyxVQUFJLENBQUMsS0FBSywyQkFBMkIsR0FBRyxjQUFjLGNBQWMsUUFBUSxHQUFHO0FBQzdFLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLGFBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRLEtBQUs7QUFDeEMsVUFBSSxDQUFDLEtBQUssMkJBQTJCLEdBQUcsU0FBUyxDQUFDLEdBQUcsU0FBUyxDQUFDLEdBQUcsUUFBUSxHQUFHO0FBQzNFLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLFdBQU87QUFBQSxNQUNMLE9BQU8sR0FBRztBQUFBLE1BQ1YsU0FBUyxHQUFHO0FBQUEsTUFDWixXQUFXLEdBQUc7QUFBQSxNQUNkLFlBQVksR0FBRyxXQUFXLFVBQVUsS0FBSyxVQUFVLFFBQVE7QUFBQSxJQUM3RDtBQUFBLEVBQ0Y7QUFBQSxFQUVBLDJCQUEyQixVQUFVLFFBQVEsVUFBVTtBQUNyRCxRQUFJLENBQUMsU0FBUyxtQkFBb0IsUUFBTyxPQUFPLFFBQVEsUUFBUSxJQUFJLFNBQVM7QUFFN0UsVUFBTSxhQUFhLE9BQU8sU0FBUztBQUNuQyxRQUFJLENBQUMsS0FBSyw0QkFBNEIsVUFBVSxRQUFRLFVBQVUsVUFBVSxFQUFHLFFBQU87QUFDdEYsUUFBSSxXQUFZLFFBQU87QUFDdkIsV0FBTyxPQUFPLFFBQVEsU0FBUyxVQUFVLEtBQUssVUFBVSxRQUFRLENBQUMsSUFBSSxTQUFTO0FBQUEsRUFDaEY7QUFBQSxFQUVBLDRCQUE0QixLQUFLLEtBQUssTUFBTSxVQUFVLE9BQU87QUFDM0QsUUFBSSxDQUFDLElBQUksbUJBQW9CLFFBQU87QUFDcEMsUUFBSSxDQUFDLElBQUssUUFBTztBQUVqQixVQUFNLFFBQVEsV0FBVyxJQUFJLFNBQVM7QUFDdEMsVUFBTSxJQUFJO0FBRVYsWUFBUSxJQUFJLE1BQU07QUFBQSxNQUNoQixLQUFLLFNBQVM7QUFDWixjQUFNLE9BQU8sUUFBUSxVQUFVO0FBQy9CLGNBQU0sV0FBVyxLQUFLLElBQUksSUFBSSxJQUFJO0FBQ2xDLFlBQUksQ0FBQyxTQUFVLFFBQU8sS0FBSyxJQUFJLElBQUksTUFBTSxJQUFJLEtBQUs7QUFDbEQsZUFBTyxTQUFTLFNBQVMsU0FBUyxLQUFLLFNBQVMsUUFBUSxPQUFPLFNBQVMsWUFBWSxJQUFJO0FBQUEsTUFDMUY7QUFBQSxNQUNBLEtBQUssUUFBUTtBQUNYLFlBQUksSUFBSSxTQUFTLE1BQU8sT0FBTTtBQUM5QixZQUFJLElBQUksU0FBUyxPQUFRLFFBQU87QUFDaEMsZUFBTyxLQUFLLDRCQUE0QixJQUFJLFdBQVcsSUFBSSxXQUFXLE1BQU0sS0FBSztBQUFBLE1BQ25GO0FBQUEsTUFDQSxLQUFLLE9BQU87QUFDVixZQUFJLElBQUksU0FBUyxNQUFPLE9BQU07QUFDOUIsWUFBSSxJQUFJLFNBQVMsTUFBTyxRQUFPO0FBQy9CLGVBQ0UsS0FBSyw0QkFBNEIsSUFBSSxTQUFTLElBQUksU0FBUyxNQUFNLEtBQUssS0FDdEUsS0FBSyw0QkFBNEIsSUFBSSxXQUFXLElBQUksV0FBVyxNQUFNLEtBQUs7QUFBQSxNQUU5RTtBQUFBLE1BQ0EsS0FBSyxZQUFZO0FBQ2YsWUFBSSxJQUFJLFNBQVMsTUFBTyxPQUFNO0FBQzlCLFlBQUksSUFBSSxTQUFTLFdBQVksUUFBTztBQUNwQyxlQUFPLEtBQUssNEJBQTRCLElBQUksV0FBVyxJQUFJLFdBQVcsTUFBTSxLQUFLO0FBQUEsTUFDbkY7QUFBQSxJQUNGO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFDRjtBQUdBLFNBQVMsYUFBYSxLQUFLO0FBQ3pCLFFBQU0sUUFBUSxDQUFDO0FBQ2YsTUFBSSxVQUFVO0FBQ2QsTUFBSSxRQUFRO0FBRVosYUFBVyxRQUFRLEtBQUs7QUFDdEIsUUFBSSxTQUFTLElBQUs7QUFBQSxhQUNULFNBQVMsSUFBSztBQUFBLGFBQ2QsU0FBUyxPQUFPLFVBQVUsR0FBRztBQUNwQyxZQUFNLEtBQUssUUFBUSxLQUFLLENBQUM7QUFDekIsZ0JBQVU7QUFDVjtBQUFBLElBQ0Y7QUFDQSxlQUFXO0FBQUEsRUFDYjtBQUVBLE1BQUksUUFBUyxPQUFNLEtBQUssUUFBUSxLQUFLLENBQUM7QUFDdEMsU0FBTztBQUNUO0FBRUEsSUFBTSxnQkFBZ0I7QUFBQSxFQUNwQixDQUFDLGFBQWEsUUFBUSxNQUFNLE1BQU0sU0FBUyxJQUFJO0FBQUEsRUFDL0MsQ0FBQyxNQUFNLFFBQVEsTUFBTSxNQUFNLFNBQVMsSUFBSTtBQUFBLEVBQ3hDLENBQUMsVUFBVSxZQUFZLGNBQWMsU0FBUyxRQUFRO0FBQUEsRUFDdEQsQ0FBQyxZQUFZLFNBQVMsTUFBTSxPQUFPLFNBQVMsS0FBSztBQUFBLEVBQ2pELEdBQUksT0FBTyxXQUFXLGNBQWMsQ0FBQyxDQUFDLFFBQVEsU0FBUyxNQUFNLE9BQU8sU0FBUyxLQUFLLENBQUMsSUFBSSxDQUFDO0FBQzFGLEVBQUUsSUFBSSxDQUFDLENBQUMsTUFBTSxNQUFNLFVBQVUsSUFBSSxNQUFNLE9BQU8sT0FBTyxFQUFDLE1BQU0sVUFBVSxNQUFNLEtBQUksQ0FBQyxDQUFDO0FBRW5GLElBQU0sV0FBVyxjQUFjLElBQUksQ0FBQyxNQUFNLENBQUMsRUFBRSxNQUFNLENBQUMsQ0FBQztBQUNyRCxJQUFNLGVBQWUsY0FBYyxJQUFJLENBQUMsTUFBTSxDQUFDLEVBQUUsTUFBTSxDQUFDLENBQUM7QUFFekQsSUFBTSxhQUFhLENBQUMsWUFBWSxJQUFJLE1BQU0saUNBQWlDLE9BQU8sRUFBRTtBQUNwRixJQUFNLGNBQWMsQ0FBQyxZQUFZLElBQUksTUFBTSw2QkFBNkIsT0FBTyxFQUFFO0FBRWpGLElBQU0sOEJBQThCO0FBQUEsRUFDbEMsTUFBTSxDQUFDLEVBQUMsU0FBUyxDQUFDLEdBQUcsTUFBTSxNQUFNLEdBQUcsWUFBWSxTQUFTLEtBQUksQ0FBQztBQUFBLEVBQzlELE1BQU0sQ0FBQyxFQUFDLFNBQVMsQ0FBQyxHQUFHLE1BQU0sTUFBTSxHQUFHLFlBQVksU0FBUyxLQUFJLENBQUM7QUFDaEU7QUFFTyxJQUFNLFdBQU4sTUFBTSxVQUFTO0FBQUEsRUFDcEIsVUFBVTtBQUFBLEVBQ1Y7QUFBQSxFQUVBLGlCQUFpQjtBQUFBLEVBQ2pCLGFBQWE7QUFBQSxFQUNiLGFBQWE7QUFBQSxFQUNiLGlCQUFpQjtBQUFBLEVBQ2pCLGtCQUFrQjtBQUFBLEVBQ2xCLGFBQWE7QUFBQSxFQUNiLFlBQVk7QUFBQSxFQUNaLGlCQUFpQjtBQUFBLEVBQ2pCLFVBQVU7QUFBQSxFQUVWLFVBQVU7QUFBQSxFQUVWLFlBQVksT0FBTyxDQUFDLEdBQUc7QUFDckIsU0FBSyxzQkFBc0IsS0FBSyx1QkFBdUI7QUFDdkQsU0FBSywwQkFBMEIsS0FBSywyQkFBMkI7QUFFL0QsVUFBTSxTQUFTLEtBQUssa0JBQWtCLFlBQVcsS0FBSyxTQUFTO0FBQy9ELFFBQUksUUFBUTtBQUNWLFdBQUssVUFBVTtBQUVmLFVBQUksV0FBVztBQUNmLGFBQU8sWUFBWSxDQUFDLFNBQVMsV0FBWSxZQUFXLFNBQVM7QUFFN0QsVUFBSSxXQUFXO0FBQ2YsYUFBTyxZQUFZLENBQUMsU0FBUyxXQUFZLFlBQVcsU0FBUztBQUU3RCxXQUFLLGlCQUFpQixPQUFPO0FBQzdCLFdBQUssa0JBQWtCLE9BQU87QUFDOUIsV0FBSyxVQUFVLEVBQUMsV0FBVyxTQUFTLFlBQVksV0FBVyxTQUFTLFdBQVU7QUFFOUUsV0FBSyxjQUFjLElBQUksSUFBSSxPQUFPLFdBQVc7QUFDN0MsV0FBSywyQkFBMkIsSUFBSSxJQUFJLE9BQU8sd0JBQXdCO0FBQ3ZFLFdBQUssWUFBWSxPQUFPO0FBQ3hCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssb0JBQW9CLE9BQU87QUFDaEMsV0FBSyxhQUFhLE9BQU87QUFDekIsV0FBSyxZQUFZLE9BQU87QUFDeEIsV0FBSyxpQkFBaUIsT0FBTztBQUU3QixVQUNFLEtBQUssd0JBQXdCLE9BQU8sdUJBQ3BDLEtBQUssNEJBQTRCLE9BQU8seUJBQ3hDO0FBQ0EsNEJBQW9CLE1BQU0sS0FBSyxtQkFBbUI7QUFBQSxNQUNwRDtBQUFBLElBQ0YsT0FBTztBQUNMLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssYUFBYSxDQUFDO0FBQ25CLFdBQUssY0FBYyxJQUFJLElBQUksUUFBUTtBQUNuQyxXQUFLLDJCQUEyQixJQUFJLElBQUksWUFBWTtBQUNwRCxXQUFLLG9CQUFvQixJQUFJLElBQUksV0FBVyxRQUFRLENBQUM7QUFDckQsV0FBSyxhQUFhLG9CQUFJLElBQUk7QUFDMUIsV0FBSyxZQUFZLG9CQUFJLElBQUk7QUFDekIsV0FBSyxpQkFBaUIsb0JBQUksSUFBSTtBQUM5QixXQUFLLFlBQVksb0JBQUksSUFBSTtBQUN6QixXQUFLLFVBQVUsTUFBTSxLQUFLO0FBQzFCLGlCQUFXLEtBQUssTUFBTyxNQUFLLGlCQUFpQixHQUFHLFFBQVEsTUFBTSxDQUFDLENBQUM7QUFBQSxJQUNsRTtBQUFBLEVBQ0Y7QUFBQSxFQUVBLHNCQUFzQjtBQUNwQixRQUFJLEtBQUssZUFBZ0I7QUFDekIsU0FBSyxZQUFZLElBQUksSUFBSSxLQUFLLFNBQVM7QUFDdkMsU0FBSyxVQUFVLE1BQU0sS0FBSztBQUMxQixTQUFLLGlCQUFpQjtBQUFBLEVBQ3hCO0FBQUE7QUFBQSxFQUdBLGVBQWUsTUFBTTtBQUNuQixTQUFLLG9CQUFvQjtBQUN6QixTQUFLLFVBQVUsT0FBTyxJQUFJO0FBQUEsRUFDNUI7QUFBQSxFQUVBLGNBQWMsTUFBTTtBQUNsQixRQUFJLENBQUMsS0FBSyxXQUFZLE1BQUssaUJBQWlCO0FBQzVDLFNBQUssbUJBQW1CLEtBQUssUUFBUSxFQUFFLElBQUksSUFBSTtBQUMvQyxTQUFLLFdBQVcsS0FBSyxJQUFJO0FBQUEsRUFDM0I7QUFBQSxFQUVBLGNBQWMsTUFBTTtBQUNsQixRQUFJLENBQUMsS0FBSyxXQUFZLE1BQUssa0JBQWtCO0FBQzdDLFNBQUssb0JBQW9CLEtBQUssWUFBWSxFQUFFLElBQUksSUFBSTtBQUNwRCxTQUFLLFdBQVcsS0FBSyxJQUFJO0FBQUEsRUFDM0I7QUFBQSxFQUVBLGdCQUFnQixHQUFHLEtBQUs7QUFDdEIsV0FBTyxFQUFFLElBQUksR0FBRyxLQUFLLEVBQUUsSUFBSSxLQUFLLElBQUksV0FBVyxJQUFJLENBQUMsRUFBRSxJQUFJLEdBQUc7QUFBQSxFQUMvRDtBQUFBLEVBRUEsZ0JBQWdCO0FBQ2QsUUFBSSxLQUFLLFdBQVksUUFBTyxLQUFLO0FBQ2pDLFdBQVEsS0FBSyxhQUFhLENBQUMsR0FBRyxLQUFLLFFBQVEsU0FBUztBQUFBLEVBQ3REO0FBQUEsRUFFQSxnQkFBZ0I7QUFDZCxRQUFJLEtBQUssV0FBWSxRQUFPLEtBQUs7QUFDakMsV0FBUSxLQUFLLGFBQWEsQ0FBQyxHQUFHLEtBQUssUUFBUSxTQUFTO0FBQUEsRUFDdEQ7QUFBQSxFQUVBLG1CQUFtQixJQUFJO0FBQ3JCLFFBQUksS0FBSyxlQUFnQixRQUFPLEtBQUssZ0JBQWdCLEtBQUssZ0JBQWdCLEVBQUU7QUFDNUUsVUFBTSxJQUFLLEtBQUssaUJBQWlCLG9CQUFJLElBQUk7QUFDekMsZUFBVyxRQUFRLEtBQUssY0FBYyxFQUFHLE1BQUssZ0JBQWdCLEdBQUcsS0FBSyxRQUFRLEVBQUUsSUFBSSxJQUFJO0FBQ3hGLFdBQU8sS0FBSyxnQkFBZ0IsR0FBRyxFQUFFO0FBQUEsRUFDbkM7QUFBQSxFQUVBLG1CQUFtQixLQUFLLE1BQU0sUUFBUTtBQUNwQyxXQUFPLEtBQUssb0JBQW9CLEdBQUcsTUFBTSxVQUFVLE1BQU0sSUFBSSxJQUFJLElBQUksTUFBTSxFQUFFO0FBQUEsRUFDL0U7QUFBQSxFQUVBLG9CQUFvQixLQUFLO0FBQ3ZCLFFBQUksS0FBSyxnQkFBaUIsUUFBTyxLQUFLLGdCQUFnQixLQUFLLGlCQUFpQixHQUFHO0FBQy9FLFVBQU0sSUFBSyxLQUFLLGtCQUFrQixvQkFBSSxJQUFJO0FBQzFDLGVBQVcsUUFBUSxLQUFLLGNBQWMsRUFBRyxNQUFLLGdCQUFnQixHQUFHLEtBQUssWUFBWSxFQUFFLElBQUksSUFBSTtBQUM1RixXQUFPLEtBQUssZ0JBQWdCLEdBQUcsR0FBRztBQUFBLEVBQ3BDO0FBQUEsRUFFQSxpQkFBaUIsTUFBTSxNQUFNLE1BQU07QUFDakMsUUFBSSxLQUFLLFFBQVMsT0FBTSxJQUFJLE1BQU0sK0JBQStCO0FBQ2pFLFFBQUksY0FBYyxNQUFNO0FBQ3hCLFFBQUk7QUFDSixRQUNFLE9BQU8sU0FBUyxZQUNoQixPQUFPLFNBQVMsWUFDaEIsRUFBRSxnQkFBZ0Isa0JBQ2xCO0FBQ0Esb0JBQWMsS0FBSztBQUNuQixjQUFRLEtBQUs7QUFDYixVQUFJLEtBQUssT0FBUSxRQUFPLEtBQUssYUFBYSxFQUFDLE1BQU0sSUFBSSxJQUFJLElBQUksUUFBUSxLQUFLLE9BQU0sQ0FBQyxFQUFFO0FBQUEsVUFDOUUsUUFBTyxLQUFLO0FBQUEsSUFDbkIsV0FBVyxPQUFPLFNBQVMsVUFBVTtBQUNuQyxVQUFJLEtBQUssT0FBUSxRQUFPLEtBQUssYUFBYSxFQUFDLE1BQU0sSUFBSSxLQUFLLElBQUksSUFBSSxRQUFRLEtBQUssT0FBTSxDQUFDLEVBQUU7QUFBQSxVQUNuRixRQUFPLEtBQUs7QUFDakIsb0JBQWMsS0FBSztBQUNuQixjQUFRLEtBQUs7QUFDYixhQUFPLEtBQUs7QUFBQSxJQUNkO0FBRUEsUUFBSSxPQUFPLFNBQVMsWUFBWSxDQUFDLEtBQU0sT0FBTSxXQUFXLHVCQUF1QjtBQUMvRSxRQUFJLFNBQVMsSUFBSSxJQUFJLEVBQUcsT0FBTSxXQUFXLElBQUksSUFBSSxzQkFBc0I7QUFDdkUsUUFBSSxLQUFLLFVBQVUsSUFBSSxJQUFJLE1BQU0sT0FBVyxPQUFNLFdBQVcsSUFBSSxJQUFJLHlCQUF5QjtBQUU5RixRQUFJLE9BQU8sU0FBUyxTQUFVLFFBQU8sS0FBSyxRQUFRLElBQUk7QUFBQSxhQUM3QyxFQUFFLGdCQUFnQixpQkFBa0IsT0FBTSxXQUFXLGtCQUFrQjtBQUVoRixTQUFLLG9CQUFvQjtBQUN6QixTQUFLLFVBQVUsSUFBSSxNQUFNLElBQUksb0JBQW9CLE1BQU0sTUFBTSxhQUFhLEtBQUssQ0FBQztBQUNoRixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsc0JBQXNCLE1BQU0sUUFBUTtBQUNsQyxVQUFNLFNBQVMsdUJBQU8sT0FBTyxJQUFJO0FBQ2pDLGVBQVcsT0FBTyxRQUFRLE1BQU0sR0FBRztBQUNqQyxZQUFNLE1BQU0sT0FBTyxHQUFHO0FBQ3RCLFVBQUksT0FBTyxRQUFRLFlBQVksS0FBSztBQUNsQyxlQUFPLEdBQUcsSUFBSSxLQUFLLGFBQWEsRUFBQyxNQUFNLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxRQUFRLElBQUcsQ0FBQyxFQUFFLEtBQUs7QUFBQSxNQUM5RSxXQUFXLE9BQU8sUUFBUSxVQUFVO0FBQ2xDLGVBQU8sR0FBRyxJQUFJO0FBQUEsTUFDaEIsT0FBTztBQUNMLGNBQU0sSUFBSSxNQUFNLGlDQUFpQyxJQUFJLElBQUksR0FBRyxHQUFHO0FBQUEsTUFDakU7QUFBQSxJQUNGO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLGlCQUFpQixNQUFNLE1BQU0sT0FBTztBQUNsQyxRQUFJLE9BQU8sU0FBUyxTQUFVLE1BQUssaUJBQWlCLElBQUk7QUFBQSxRQUNuRCxNQUFLLGlCQUFpQixFQUFDLE1BQU0sTUFBTSxNQUFLLENBQUM7QUFDOUMsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLFFBQVEsVUFBVTtBQUNoQixXQUFPLEtBQUssaUJBQWlCLFVBQVUsSUFBSTtBQUFBLEVBQzdDO0FBQUEsRUFFQSxZQUFZLE1BQU07QUFDaEIsV0FDRSxLQUFLLFdBQVcsSUFBSSxJQUFJLEtBQ3hCLEtBQUssV0FBVyxJQUFJLE1BQU0sS0FBSyxpQkFBaUIsUUFBUSxJQUFJLEtBQUssSUFBSSxDQUFDLEVBQUUsSUFBSSxJQUFJO0FBQUEsRUFFcEY7QUFBQSxFQUVBLFdBQVcsR0FBRyxHQUFHO0FBQ2YsV0FDRSxLQUFLLFVBQVUsSUFBSSxDQUFDLEdBQUcsSUFBSSxDQUFDLE1BQzNCLEtBQUssVUFBVSxJQUFJLENBQUMsS0FBSyxLQUFLLFVBQVUsSUFBSSxHQUFHLG9CQUFJLElBQUksQ0FBQyxFQUFFLElBQUksQ0FBQyxHQUM3RCxJQUFJLEdBQUcsS0FBSyxpQkFBaUIsT0FBTyxDQUFDLEtBQUssQ0FBQyxLQUFLLElBQUksQ0FBQyxFQUNyRCxJQUFJLENBQUM7QUFBQSxFQUVaO0FBQUEsRUFFQSxnQkFBZ0IsTUFBTTtBQUNwQixXQUNFLEtBQUssZUFBZSxJQUFJLElBQUksS0FDNUIsS0FBSyxlQUFlLElBQUksTUFBTSxLQUFLLGlCQUFpQixZQUFZLElBQUksS0FBSyxJQUFJLENBQUMsRUFBRSxJQUFJLElBQUk7QUFBQSxFQUU1RjtBQUFBLEVBRUEsV0FBVyxVQUFVLE1BQU0sV0FBVztBQUNwQyxRQUFJO0FBQ0YsYUFBTyxLQUFLLGlCQUFpQixVQUFVLElBQUk7QUFBQSxJQUM3QyxTQUFTLEdBQUc7QUFDVixRQUFFLFVBQVUsV0FBVyxJQUFJLEtBQUssRUFBRSxlQUFlLFFBQVEsU0FBUyxTQUFTO0FBQzNFLFlBQU07QUFBQSxJQUNSO0FBQUEsRUFDRjtBQUFBLEVBRUEsZ0JBQWdCLFVBQVU7QUFDeEIsUUFBSSxhQUFhLE1BQU8sUUFBTztBQUMvQixVQUFNLElBQUksS0FBSyxpQkFBaUIsVUFBVSxJQUFJO0FBQzlDLFFBQUksRUFBRSxTQUFTLFNBQVMsRUFBRSxVQUFXLE9BQU0sSUFBSSxNQUFNLFNBQVMsRUFBRSxJQUFJLG9CQUFvQjtBQUN4RixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsYUFBYSxNQUFNLElBQUk7QUFDckIsUUFBSSxLQUFLLFFBQVMsT0FBTSxJQUFJLE1BQU0sK0JBQStCO0FBQ2pFLFFBQUksT0FBTyxTQUFTLFNBQVUsQ0FBRSxLQUFLLE1BQVEsT0FBTyxHQUFHLFlBQVksR0FBRyxRQUFRLEdBQUcsTUFBTTtBQUN2RixRQUFJLE9BQU8sU0FBUyxZQUFZLEtBQUssQ0FBQyxNQUFNLElBQUssUUFBTyxLQUFLLE1BQU0sQ0FBQztBQUNwRSxRQUFJLE9BQU8sU0FBUyxZQUFZLEtBQUssU0FBUyxLQUFLLFNBQVMsSUFBSSxJQUFJLEdBQUc7QUFDckUsWUFBTSxZQUFZLFNBQVMsSUFBSSxnQkFBZ0I7QUFBQSxJQUNqRDtBQUVBLFFBQUksS0FBSyxZQUFZLElBQUksSUFBSSxFQUFHLE9BQU0sWUFBWSxTQUFTLElBQUksc0JBQXNCO0FBRXJGLFVBQU0sT0FBTyxLQUFLLGlCQUFpQixNQUFNLEtBQUs7QUFDOUMsUUFBSSxLQUFLLFNBQVMsVUFBVyxPQUFNLFlBQVksU0FBUyxJQUFJLGdCQUFnQjtBQUU1RSxVQUFNLE9BQU87QUFBQSxNQUNYO0FBQUEsTUFDQSxVQUFVLElBQUksS0FBSyxJQUFJO0FBQUEsTUFDdkI7QUFBQSxNQUNBLE1BQU0sT0FBTyxPQUFPLGFBQWEsS0FBSyxJQUFJO0FBQUEsTUFDMUMsU0FBUyxPQUFPLE9BQU8sYUFBYSxTQUFZLElBQUk7QUFBQSxNQUNwRCxRQUNFLE9BQU8sSUFBSSxXQUFXLFdBQ2xCLEtBQUssaUJBQWlCLE1BQU0sS0FBSyxzQkFBc0IsTUFBTSxHQUFHLE1BQU0sQ0FBQyxJQUN2RSxLQUFLLGlCQUFpQixNQUFNLE9BQU8sT0FBTyxhQUFhLFNBQVksSUFBSSxNQUFNO0FBQUEsSUFDckY7QUFFQSxRQUFJLE9BQU8sS0FBSyxTQUFTLFlBQVk7QUFDbkMsVUFBSSxDQUFDLEtBQUssT0FBUSxPQUFNLFlBQVksU0FBUyxJQUFJLG9DQUFvQztBQUNyRixhQUFPLE9BQU8sTUFBTSxLQUFLLHNCQUFzQixNQUFNLEtBQUssTUFBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxTQUFLLFlBQVksSUFBSSxNQUFNLE9BQU8sT0FBTyxJQUFJLENBQUM7QUFDOUMsU0FBSyx5QkFBeUIsSUFBSSxLQUFLLE1BQU0sSUFBSTtBQUNqRCxTQUFLLHlCQUF5QixRQUFRLElBQUksV0FBVyxNQUFNLEtBQUssVUFBVSxFQUFDLE9BQU8sTUFBSyxDQUFDO0FBQ3hGLFdBQU87QUFBQSxFQUNUO0FBQUE7QUFBQSxFQUdBLGlCQUFpQixTQUFTLG9CQUFvQixNQUFNO0FBQ2xELFFBQUksUUFBUSxLQUFLLGtCQUFrQixJQUFJLE9BQU87QUFDOUMsUUFBSSxNQUFPLFFBQU87QUFFbEIsUUFBSSxPQUFPLFlBQVksWUFBWSxDQUFDLFFBQVEsUUFBUTtBQUNsRCxZQUFNLElBQUksTUFBTSxnQ0FBZ0M7QUFBQSxJQUNsRDtBQUVBLFlBQVEsUUFBUSxNQUFNLFNBQVM7QUFDL0IsUUFBSSxNQUFPLFFBQU8sS0FBSyxtQkFBbUIsd0JBQXdCLFNBQVMsT0FBTztBQUVsRixZQUFRLFFBQVEsTUFBTSxpQ0FBaUM7QUFDdkQsUUFBSSxDQUFDLE9BQU87QUFDVixVQUFJLG1CQUFtQjtBQUNyQixjQUFNLE1BQU0sSUFBSSxNQUFNLGlCQUFpQixPQUFPLEVBQUU7QUFDaEQsWUFBSSxjQUFjO0FBQ2xCLGNBQU07QUFBQSxNQUNSO0FBQ0EsYUFBTyxLQUFLLG1CQUFtQixvQkFBb0IsU0FBUyxPQUFPO0FBQUEsSUFDckU7QUFFQSxVQUFNLE9BQU8sTUFBTSxDQUFDO0FBQ3BCLFVBQU0sUUFBUSxNQUFNLENBQUMsRUFBRSxLQUFLO0FBQzVCLFlBQVEsTUFBTTtBQUFBLE1BQ1osS0FBSyxPQUFPO0FBQ1YsY0FBTSxPQUFPLEtBQUssaUJBQWlCLE9BQU8saUJBQWlCLEVBQUU7QUFDN0QsYUFBSyxrQkFBa0IsSUFBSSxLQUFLLE1BQU0sSUFBSTtBQUMxQyxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsS0FBSyxRQUFRO0FBQ1gsY0FBTSxRQUFRLEtBQUssaUJBQWlCLE9BQU8saUJBQWlCO0FBQzVELGVBQU8sS0FBSyxtQkFBbUIsaUJBQWlCLFFBQVEsS0FBSyxLQUFLLEtBQUs7QUFBQSxNQUN6RTtBQUFBLE1BQ0EsS0FBSyxPQUFPO0FBQ1YsY0FBTSxRQUFRLGFBQWEsS0FBSztBQUNoQyxZQUFJLE1BQU0sV0FBVyxFQUFHLE9BQU0sSUFBSSxNQUFNLHFCQUFxQixPQUFPLEVBQUU7QUFDdEUsY0FBTSxRQUFRLEtBQUssaUJBQWlCLE1BQU0sQ0FBQyxHQUFHLGlCQUFpQjtBQUMvRCxjQUFNLFFBQVEsS0FBSyxpQkFBaUIsTUFBTSxDQUFDLEdBQUcsaUJBQWlCO0FBQy9ELGVBQU8sS0FBSyxtQkFBbUIsZ0JBQWdCLE9BQU8sS0FBSyxLQUFLLEtBQUssS0FBSyxPQUFPLEtBQUs7QUFBQSxNQUN4RjtBQUFBLE1BQ0EsS0FBSyxZQUFZO0FBQ2YsY0FBTSxRQUFRLEtBQUssaUJBQWlCLE9BQU8saUJBQWlCO0FBQzVELGVBQU8sS0FBSyxtQkFBbUIscUJBQXFCLFlBQVksS0FBSyxLQUFLLEtBQUs7QUFBQSxNQUNqRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxtQkFBbUIsU0FBUyxRQUFRLE1BQU07QUFDeEMsV0FDRSxLQUFLLGtCQUFrQixJQUFJLEdBQUcsS0FBSyxLQUFLLGtCQUFrQixJQUFJLEtBQUssUUFBUSxHQUFHLElBQUksQ0FBQyxFQUFFLElBQUksR0FBRztBQUFBLEVBRWhHO0FBQUEsRUFFQSxVQUFVLE1BQU0sYUFBYSxRQUFRO0FBQ25DLFdBQU8sS0FBSyxtQkFBbUIsYUFBYSxNQUFNLE1BQU0sRUFBRTtBQUFBLEVBQzVEO0FBQUEsRUFFQSxrQkFBa0IsSUFBSSxNQUFNO0FBQzFCLFdBQU8sS0FBSyxtQkFBbUIsRUFBRSxFQUFFLGtCQUFrQixJQUFJO0FBQUEsRUFDM0Q7QUFBQSxFQUVBLG1CQUFtQixJQUFJLE1BQU0sT0FBTztBQUNsQyxXQUFPLEtBQUssbUJBQW1CLEVBQUUsRUFBRSxtQkFBbUIsTUFBTSxLQUFLO0FBQUEsRUFDbkU7QUFBQSxFQUVBLGdCQUFnQixPQUFPO0FBQ3JCLFFBQUksT0FBTyxVQUFVLFNBQVUsUUFBTyxFQUFDLE1BQU0sTUFBSztBQUNsRCxRQUFJLE1BQU0sR0FBSSxRQUFPLHlCQUF5QixLQUFLO0FBQ25ELFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSx1QkFBdUIsVUFBVSxRQUFRLEdBQUcsb0JBQW9CLE9BQU87QUFDckUsUUFBSTtBQUNGLFlBQU0sUUFBUSxLQUFLLGdCQUFnQixPQUFPLENBQUMsQ0FBQztBQUM1QyxVQUFJLE9BQU8sT0FBTyxTQUFTLFNBQVUsT0FBTSxJQUFJLE1BQU0seUJBQXlCO0FBQzlFLGFBQU8sS0FBSyxpQkFBaUIsTUFBTSxNQUFNLGlCQUFpQjtBQUFBLElBQzVELFNBQVMsR0FBRztBQUNWLFFBQUUsVUFDQSxVQUFVLENBQUMsY0FBYyxRQUFRLGtDQUM5QixLQUFLLFVBQVUsT0FBTyxDQUFDLENBQUMsQ0FBQztBQUM5QixZQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLGlCQUFpQixVQUFVLFFBQVE7QUFDakMsUUFBSSxDQUFDLE9BQVE7QUFDYixVQUFNLE1BQU0sdUJBQU8sT0FBTyxJQUFJO0FBQzlCLGVBQVcsS0FBSyxRQUFRLE1BQU0sRUFBRyxLQUFJLENBQUMsSUFBSSxLQUFLLHVCQUF1QixVQUFVLFFBQVEsQ0FBQztBQUN6RixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsc0JBQXNCLE1BQU0sUUFBUTtBQUNsQyxVQUFNLE9BQU8sUUFBUSxNQUFNO0FBRTNCLFVBQU0sY0FBYyx1QkFBTyxPQUFPLElBQUk7QUFDdEMsZUFBVyxLQUFLLE1BQU07QUFDcEIsWUFBTSxPQUFPLE9BQU8sQ0FBQztBQUNyQixZQUFNLE9BQU8sS0FBSyxTQUFTLGFBQWEsS0FBSyxZQUFZLElBQUksS0FBSyxJQUFJO0FBQ3RFLFVBQUksU0FBUyxNQUFPLGFBQVksQ0FBQyxJQUFJO0FBQUEsVUFDaEMsYUFBWSxDQUFDLElBQUksS0FBSyxVQUFVLE9BQU87QUFBQSxJQUM5QztBQUVBLFVBQU0sT0FBTztBQUFBLE1BQ1gsQ0FBQyxJQUFJLEdBQUcsY0FBYyxJQUFJO0FBQUEsUUFDeEI7QUFBQSxRQUNBLFlBQVksR0FBRztBQUNiLGdCQUFNO0FBQ04sZUFBSyxPQUFPO0FBQUEsUUFDZDtBQUFBLFFBRUEsQ0FBQyxPQUFPLFFBQVEsSUFBSTtBQUNsQixjQUFJLEtBQUssU0FBUyxLQUFLLE9BQVEsWUFBVyxLQUFLLEtBQU0sTUFBSyxJQUFJLENBQUM7QUFDL0QsaUJBQU8sTUFBTSxPQUFPLFFBQVEsRUFBRTtBQUFBLFFBQ2hDO0FBQUEsUUFFQSxJQUFJLE9BQU87QUFDVCxjQUFJLElBQUksTUFBTSxJQUFJLEtBQUs7QUFDdkIsY0FBSSxNQUFNLFVBQWEsS0FBSyxJQUFJLEtBQUssRUFBRyxRQUFPO0FBRS9DLGdCQUFNLE1BQU0sWUFBWSxLQUFLO0FBQzdCLGNBQUksUUFBUSxPQUFXO0FBRXZCLGNBQUksS0FBSyxnQkFBZ0IsTUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLEtBQUs7QUFDdkUsY0FBSSxPQUFPLEtBQUssT0FBTyxNQUFNLFVBQVU7QUFDckMsb0JBQVEsRUFBRSxhQUFhO0FBQUEsY0FDckIsS0FBSztBQUFBLGNBQ0wsS0FBSztBQUFBLGNBQ0wsS0FBSztBQUNILG9CQUFJLElBQUksUUFBUSxDQUFDO0FBQUEsWUFDckI7QUFBQSxVQUNGO0FBQ0EsaUJBQVEsTUFBTSxJQUFJLE9BQU8sQ0FBQyxHQUFHO0FBQUEsUUFDL0I7QUFBQSxNQUNGO0FBQUEsSUFDRixFQUFFLElBQUk7QUFFTixXQUFPO0FBQUEsTUFDTCxNQUFNO0FBQUEsTUFDTixRQUFRLEdBQUc7QUFDVCxZQUFJLENBQUMsRUFBRztBQUNSLFlBQUksRUFBRSxnQkFBZ0IsS0FBTSxRQUFPO0FBQ25DLGVBQU8sSUFBSSxLQUFLLENBQUM7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxNQUFNLE1BQU07QUFDVixTQUFLLFVBQVU7QUFDZixXQUFPLElBQUksVUFBUztBQUFBLE1BQ2xCLFFBQVE7QUFBQSxNQUNSLHlCQUF5QixLQUFLO0FBQUEsTUFDOUIscUJBQXFCLEtBQUs7QUFBQSxJQUM1QixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRUEsaUJBQWlCO0FBQ2YsVUFBTSxZQUFZLENBQUM7QUFDbkIsVUFBTSxZQUFZLENBQUM7QUFDbkIsZUFBVyxDQUFDLEVBQUUsT0FBTyxLQUFLLEtBQUssV0FBVztBQUN4QyxVQUFJLENBQUMsUUFBUztBQUNkLGdCQUFVLEtBQUs7QUFBQSxRQUNiLE1BQU0sUUFBUTtBQUFBLFFBQ2QsYUFBYSxRQUFRLGVBQWU7QUFBQSxRQUNwQyxNQUFNLFFBQVEsS0FBSztBQUFBLE1BQ3JCLENBQUM7QUFBQSxJQUNIO0FBRUEsZUFBVyxRQUFRLEtBQUssY0FBYyxHQUFHO0FBQ3ZDLGdCQUFVLEtBQUs7QUFBQSxRQUNiLFdBQVcsS0FBSztBQUFBLFFBQ2hCLE1BQU0sS0FBSztBQUFBLFFBQ1gsYUFBYSxLQUFLO0FBQUEsUUFDbEIsY0FBYyxLQUFLLGVBQWUsS0FBSyxhQUFhLE9BQU87QUFBQSxRQUMzRCxZQUFZLEtBQUssV0FBVztBQUFBLFFBQzVCLFFBQVEsS0FBSyxPQUFPLElBQUksQ0FBQyxPQUFPO0FBQUEsVUFDOUIsTUFBTSxFQUFFO0FBQUEsVUFDUixNQUFNLEVBQUUsS0FBSztBQUFBLFVBQ2IsYUFBYSxFQUFFO0FBQUEsUUFDakIsRUFBRTtBQUFBLE1BQ0osQ0FBQztBQUFBLElBQ0g7QUFFQSxXQUFPLEVBQUMsV0FBVyxVQUFTO0FBQUEsRUFDOUI7QUFBQSxFQUVBLGdCQUFnQixXQUFXO0FBQ3pCLFFBQUksT0FBTyxjQUFjLFNBQVUsT0FBTSxJQUFJLE1BQU0scUNBQXFDO0FBQ3hGLFVBQU0sUUFBUSxVQUFVLE1BQU0saURBQWlEO0FBQy9FLFFBQUksQ0FBQyxNQUFPLE9BQU0sSUFBSSxNQUFNLHNCQUFzQixTQUFTLEVBQUU7QUFDN0QsVUFBTSxhQUFhLE1BQU0sQ0FBQyxFQUFFLEtBQUs7QUFDakMsUUFBSSxDQUFDLFdBQVksT0FBTSxJQUFJLE1BQU0sc0JBQXNCLFNBQVMsRUFBRTtBQUNsRSxXQUFPO0FBQUEsTUFDTCxjQUFjLE1BQU0sQ0FBQyxLQUFLO0FBQUEsTUFDMUIsTUFBTSxNQUFNLENBQUM7QUFBQSxNQUNiLFVBQVUsYUFBYSxNQUFNLENBQUMsQ0FBQztBQUFBLE1BQy9CO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLEVBTUEsMkJBQTJCLEdBQUcsR0FBRztBQUMvQixRQUFJLEVBQUUsU0FBUyxFQUFFLEtBQU0sUUFBTztBQUM5QixRQUFJLEVBQUUsU0FBUyxXQUFXLEVBQUUsU0FBUyxPQUFRLFFBQU87QUFDcEQsU0FBSyxFQUFFLGdCQUFnQixFQUFFLGtCQUFrQixDQUFDLEVBQUUsZ0JBQWdCLENBQUMsRUFBRSxjQUFlLFFBQU87QUFFdkYsVUFBTSxzQkFDSixFQUFFLGlCQUFpQixFQUFFLGdCQUFnQixFQUFFLGlCQUFpQixXQUFXLEVBQUUsaUJBQWlCO0FBRXhGLFdBQ0UsQ0FBQyx3QkFDQSxFQUFFLFNBQ0QsRUFBRSxTQUNGLEVBQUUsU0FBUyxNQUFNLENBQUMsR0FBRyxNQUFNO0FBQ3pCLFlBQU0sSUFBSSxFQUFFLFNBQVMsQ0FBQztBQUN0QixhQUFPLE1BQU0sS0FBSyxNQUFNLFdBQVcsTUFBTTtBQUFBLElBQzNDLENBQUM7QUFBQSxFQUVQO0FBQUE7QUFBQSxFQUdBLDRCQUE0QixRQUFRO0FBQ2xDLGVBQVcsUUFBUSxLQUFLLG9CQUFvQixPQUFPLFlBQVksR0FBRztBQUNoRSxVQUFJLENBQUMsS0FBSywyQkFBMkIsTUFBTSxNQUFNLEVBQUc7QUFDcEQsWUFBTSxJQUFJO0FBQUEsUUFDUix1QkFBdUIsT0FBTyxTQUFTLHNDQUFzQyxLQUFLLFNBQVM7QUFBQSxNQUM3RjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxnQkFBZ0IsR0FBRyxPQUFPLE9BQU87QUFDL0IsUUFBSSxDQUFDLE1BQU8sUUFBTyxFQUFDLE1BQU0sS0FBSyxnQkFBZ0IsS0FBSyxHQUFHLE1BQU0sTUFBTSxDQUFDLElBQUksYUFBYSxLQUFJO0FBRXpGLFVBQU0sT0FBTyxNQUFNLFFBQVE7QUFDM0IsUUFBSSxDQUFDLEtBQU0sT0FBTSxJQUFJLE1BQU0sVUFBVSxDQUFDLG9CQUFvQjtBQUMxRCxRQUFJLFNBQVMsU0FBUyxNQUFPLE9BQU0sSUFBSSxNQUFNLFVBQVUsQ0FBQyxvQ0FBb0M7QUFDNUYsV0FBTztBQUFBLE1BQ0wsTUFBTSxNQUFNLFFBQVEsTUFBTSxDQUFDO0FBQUEsTUFDM0IsTUFBTSxLQUFLLGdCQUFnQixJQUFJO0FBQUEsTUFDL0IsYUFBYSxNQUFNLGVBQWU7QUFBQSxJQUNwQztBQUFBLEVBQ0Y7QUFBQSxFQUVBLHlCQUF5QixHQUFHLFNBQVMsTUFBTTtBQUN6QyxRQUFJLEtBQUssUUFBUyxPQUFNLElBQUksTUFBTSwrQkFBK0I7QUFDakUsUUFBSSxPQUFPLE1BQU0sU0FBVSxRQUFPO0FBQUEsYUFDekIsT0FBTyxZQUFZLFNBQVUsUUFBTztBQUFBLGFBQ3BDLENBQUMsS0FBTSxRQUFPLENBQUM7QUFFeEIsVUFBTSxNQUFNLE9BQU8sTUFBTSxXQUFXLElBQUssS0FBSyxhQUFhO0FBQzNELFVBQU0sU0FBUyxRQUFRLFNBQVksS0FBSyxnQkFBZ0IsR0FBRyxJQUFJO0FBQy9ELFVBQU0sT0FBTyxRQUFRLFFBQVEsS0FBSztBQUNsQyxVQUFNLGVBQWUsUUFBUSxnQkFBZ0IsS0FBSztBQUNsRCxVQUFNLFdBQVcsUUFBUTtBQUN6QixVQUFNLGFBQWEsUUFBUSxjQUFjLEtBQUs7QUFDOUMsVUFBTSxTQUFTLEtBQUs7QUFDcEIsY0FBVSxPQUFPLFlBQVksYUFBYSxVQUFVLEtBQUs7QUFFekQsUUFBSTtBQUNKLFFBQUk7QUFDRixVQUFJLENBQUMsS0FBTSxPQUFNLElBQUksTUFBTSxnQ0FBZ0M7QUFDM0QsVUFBSSxDQUFDLFdBQVksT0FBTSxJQUFJLE1BQU0sd0JBQXdCO0FBRXpELFVBQUksUUFBUTtBQUNWLFlBQUksWUFBWSxPQUFPLFdBQVcsU0FBUyxRQUFRO0FBQ2pELGdCQUFNLElBQUksTUFBTSxtREFBbUQ7QUFBQSxRQUNyRTtBQUFBLE1BQ0YsV0FBVyxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sa0NBQWtDO0FBRXhFLFlBQU0sSUFBSSxvQkFBb0I7QUFBQSxRQUM1QjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQUEsUUFDYixjQUFjLGVBQWUsS0FBSyxRQUFRLFlBQVksSUFBSTtBQUFBLFFBQzFELFlBQVksS0FBSyxRQUFRLFVBQVU7QUFBQSxRQUNuQztBQUFBLFFBQ0EsYUFBYSxLQUFLO0FBQUEsUUFDbEIsU0FBUyxZQUFZLFFBQVE7QUFBQSxVQUFJLENBQUMsR0FBRyxNQUNuQyxLQUFLLGdCQUFnQixHQUFHLFdBQVcsQ0FBQyxHQUFHLFNBQVMsQ0FBQyxDQUFDO0FBQUEsUUFDcEQ7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNILFNBQVMsR0FBRztBQUNWLFVBQUksT0FBTyxRQUFRLFNBQVUsR0FBRSxVQUFVLGlDQUFpQyxHQUFHLE1BQU0sRUFBRSxPQUFPO0FBQUEsZUFDbkYsS0FBTSxHQUFFLFVBQVUsaUNBQWlDLElBQUksTUFBTSxFQUFFLE9BQU87QUFBQSxVQUMxRSxHQUFFLFVBQVUsaUNBQWlDLEVBQUUsT0FBTztBQUMzRCxZQUFNO0FBQUEsSUFDUjtBQUVBLFNBQUssNEJBQTRCLEdBQUc7QUFDcEMsU0FBSyxjQUFjLEdBQUc7QUFBQSxFQUN4QjtBQUFBLEVBRUEseUJBQXlCLFFBQVEsU0FBUyxNQUFNO0FBRTlDLFVBQU0sYUFBYSxPQUFPLE1BQU0sdUNBQXVDO0FBQ3ZFLFFBQUksWUFBWTtBQUNkLFlBQU0sQ0FBQyxFQUFFQyxLQUFJLGFBQWFDLFdBQVUsSUFBSTtBQUN4QyxhQUFPLEtBQUssY0FBY0QsS0FBSSxhQUFhLFNBQVNDLGFBQVksTUFBTSxLQUFLO0FBQUEsSUFDN0U7QUFFQSxVQUFNLFFBQVEsT0FBTztBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUNBLFFBQUksQ0FBQyxNQUFPLE9BQU0sSUFBSSxNQUFNLDhCQUE4QixNQUFNLEVBQUU7QUFDbEUsVUFBTSxDQUFDLEVBQUUsVUFBVSxJQUFJLFdBQVcsVUFBVSxJQUFJO0FBQ2hELFdBQU8sS0FBSyxlQUFlLFVBQVUsSUFBSSxXQUFXLFNBQVMsVUFBVTtBQUFBLEVBQ3pFO0FBQUEsRUFFQSxjQUFjLElBQUksU0FBUyxTQUFTLGVBQWUsT0FBTztBQUN4RCxRQUFJLEtBQUssUUFBUyxPQUFNLElBQUksTUFBTSwrQkFBK0I7QUFDakUsVUFBTSxXQUFXLEtBQUssV0FBVyxTQUFTLFFBQVEsR0FBRyxFQUFFLEdBQUcsT0FBTyxFQUFFO0FBQ25FLFVBQU0sYUFBYSxLQUFLO0FBQUEsTUFDdEIsaUJBQWlCO0FBQUEsTUFDakI7QUFBQSxNQUNBLEdBQUcsRUFBRSxHQUFHLE9BQU8sS0FBSyxpQkFBaUIsT0FBTztBQUFBLElBQzlDO0FBRUEsVUFBTSxJQUFJLElBQUksb0JBQW9CLEVBQUMsSUFBSSxHQUFHLEVBQUUsS0FBSyxVQUFVLFlBQVksU0FBUyxNQUFLLENBQUM7QUFDdEYsU0FBSyxjQUFjLEtBQUssZ0JBQWdCLENBQUMsQ0FBQztBQUFBLEVBQzVDO0FBQUEsRUFFQSxhQUFhLEdBQUc7QUFDZCxlQUFXLEtBQUssS0FBSyxtQkFBbUIsRUFBRSxRQUFRLEVBQUcsS0FBSSxFQUFFLE9BQU8sQ0FBQyxFQUFHLFFBQU87QUFDN0UsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLGdCQUFnQixNQUFNO0FBQ3BCLFFBQUksQ0FBQyxLQUFLLGFBQWEsSUFBSSxFQUFHLFFBQU87QUFDckMsVUFBTSxJQUFJLE1BQU0seUNBQXlDLEtBQUssU0FBUyxFQUFFO0FBQUEsRUFDM0U7QUFBQSxFQUVBLGVBQWUsYUFBYSxJQUFJLGNBQWMsU0FBUyxlQUFlLE9BQU87QUFDM0UsUUFBSSxLQUFLLFFBQVMsT0FBTSxJQUFJLE1BQU0sK0JBQStCO0FBQ2pFLHNCQUFrQixhQUFhLElBQUksRUFBRSxJQUFJLFNBQVM7QUFFbEQsVUFBTSxNQUFNLEdBQUcsV0FBVyxJQUFJLEVBQUUsSUFBSSxZQUFZLEtBQUssYUFBYTtBQUNsRSxRQUFJLFdBQVcsS0FBSyxXQUFXLGFBQWEsYUFBYSxHQUFHO0FBQzVELFFBQUksWUFBWSxLQUFLLFdBQVcsY0FBYyxjQUFjLEdBQUc7QUFDL0QsVUFBTSxhQUFhLEtBQUssV0FBVyxlQUFlLGVBQWUsR0FBRztBQUdwRSxRQUFJLFNBQVMsU0FBUyxTQUFTLFNBQVMsVUFBVyxhQUFZLFVBQVU7QUFBQSxhQUNoRSxVQUFVLFNBQVMsU0FBUyxVQUFVLFVBQVcsWUFBVyxTQUFTO0FBRTlFLFFBQUksYUFBYSxJQUFJLEVBQUUsS0FBSyxXQUFXLFNBQVMsUUFBUTtBQUN0RCxZQUFNLElBQUksTUFBTSx3QkFBd0IsRUFBRSw4QkFBOEIsV0FBVyxJQUFJLEdBQUc7QUFBQSxJQUM1RjtBQUVBLFVBQU0sTUFBTSxJQUFJLG9CQUFvQixFQUFDLElBQUksVUFBVSxXQUFXLFlBQVksU0FBUyxNQUFLLENBQUM7QUFDekYsUUFBSSxJQUFJLHNCQUFzQixFQUFFLFVBQVUsc0JBQXNCLFNBQVMscUJBQXFCO0FBQzVGLFlBQU0sSUFBSTtBQUFBLFFBQ1IsbUZBQW1GLEdBQUc7QUFBQSxNQUN4RjtBQUFBLElBQ0Y7QUFFQSxTQUFLLGdCQUFnQixHQUFHO0FBQ3hCLFFBQUksT0FBTyxNQUFNO0FBQ2YsWUFBTSxlQUFlO0FBQUEsUUFDbkIsSUFBSSxvQkFBb0I7QUFBQSxVQUN0QixJQUFJO0FBQUEsVUFDSjtBQUFBLFVBQ0E7QUFBQSxVQUNBLFFBQVEsR0FBRyxHQUFHLEtBQUssSUFBSTtBQUNyQixtQkFBTyxDQUFDLFFBQVEsR0FBRyxHQUFHLEtBQUssRUFBRTtBQUFBLFVBQy9CO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBRUEsVUFBSSxhQUFhLFdBQVc7QUFDMUIscUJBQWE7QUFBQSxVQUNYLElBQUksb0JBQW9CO0FBQUEsWUFDdEIsSUFBSTtBQUFBLFlBQ0osVUFBVTtBQUFBLFlBQ1YsV0FBVztBQUFBLFlBQ1gsUUFBUSxHQUFHLEdBQUcsS0FBSyxJQUFJO0FBQ3JCLHFCQUFPLFFBQVEsR0FBRyxHQUFHLEtBQUssRUFBRTtBQUFBLFlBQzlCO0FBQUEsWUFDQTtBQUFBLFlBQ0E7QUFBQSxVQUNGLENBQUM7QUFBQSxVQUNELElBQUksb0JBQW9CO0FBQUEsWUFDdEIsSUFBSTtBQUFBLFlBQ0osVUFBVTtBQUFBLFlBQ1YsV0FBVztBQUFBLFlBQ1gsUUFBUSxHQUFHLEdBQUcsS0FBSyxJQUFJO0FBQ3JCLHFCQUFPLENBQUMsUUFBUSxHQUFHLEdBQUcsS0FBSyxFQUFFO0FBQUEsWUFDL0I7QUFBQSxZQUNBO0FBQUEsWUFDQTtBQUFBLFVBQ0YsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGO0FBRUEsaUJBQVcsUUFBUSxhQUFjLE1BQUssZ0JBQWdCLElBQUk7QUFDMUQsaUJBQVcsUUFBUSxhQUFjLE1BQUssY0FBYyxJQUFJO0FBQUEsSUFDMUQ7QUFFQSxTQUFLLGNBQWMsR0FBRztBQUFBLEVBQ3hCO0FBQ0Y7QUFFQSxJQUFNLGVBQWUsb0JBQUksSUFBSSxDQUFDLEtBQUssTUFBTSxLQUFLLE1BQU0sTUFBTSxNQUFNLElBQUksQ0FBQztBQUU5RCxTQUFTLGVBQWUsTUFBTTtBQUNuQyxTQUFPLElBQUksU0FBUyxJQUFJO0FBQzFCO0FBRU8sSUFBTSxjQUFOLE1BQWtCO0FBQUEsRUFDdkI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBLFlBQVksVUFBVSxTQUFTO0FBQzdCLFNBQUssUUFBUSxTQUFTO0FBQ3RCLFFBQUksWUFBWSxVQUFhLFlBQVksS0FBTTtBQUMvQyxRQUFJLE9BQU8sWUFBWSxVQUFVO0FBQy9CLFlBQU0sZ0JBQWdCLG1CQUFtQiwyQkFBMkI7QUFBQSxJQUN0RTtBQUNBLFFBQUksbUJBQW1CLElBQUssTUFBSyxjQUFjO0FBQUEsUUFDMUMsTUFBSyxjQUFjO0FBQUEsRUFDMUI7QUFBQSxFQUVBLFNBQVMsS0FBSztBQUNaLFdBQ0UsS0FBSyxlQUFlLElBQUksR0FBRyxNQUMxQixLQUFLLGNBQWMsS0FBSyxZQUFZLEdBQUcsSUFBSSxLQUFLLGFBQWEsSUFBSSxHQUFHO0FBQUEsRUFFekU7QUFBQSxFQUVBLFlBQVksTUFBTTtBQUNoQixXQUNFLEtBQUssTUFBTSxJQUFJLElBQUksTUFDbEIsS0FBSyxNQUFNLE9BQU8sQ0FBQyxTQUFTLElBQUksSUFBSSxJQUFJLElBQUksb0JBQW9CLE1BQU0sT0FBTyxJQUFJO0FBQUEsRUFFdEY7QUFBQSxFQUVBLGdCQUFnQixJQUFJLEtBQUs7QUFDdkIsVUFBTSxJQUFJLEtBQUssU0FBUyxJQUFJLElBQUk7QUFDaEMsUUFBSSxNQUFNLE9BQVcsT0FBTSxHQUFHLFlBQVksb0JBQW9CLHFCQUFxQixJQUFJLElBQUksSUFBSSxHQUFHO0FBQ2xHLFFBQUksSUFBSSxZQUFZLGlCQUFpQixHQUFHLEVBQUUsRUFBRyxRQUFPO0FBRXBELFVBQU0sT0FBTyxJQUFJO0FBQ2pCLFVBQU0sWUFBWSxHQUFHLFVBQVUsQ0FBQztBQUVoQyxRQUFJLEtBQUssU0FBUyxhQUFhLFVBQVUsU0FBUyxPQUFPO0FBQ3ZELFlBQU0sSUFBSSxHQUFHLFlBQVksSUFBSSxLQUFLLElBQUksR0FBRyxVQUFVLENBQUM7QUFDcEQsVUFBSSxFQUFHLFNBQVMsS0FBSyxrQkFBa0Isb0JBQUksSUFBSSxHQUFHLElBQUksSUFBSSxNQUFNLENBQUMsR0FBRztBQUFBLElBQ3RFO0FBRUEsVUFBTSxHQUFHO0FBQUEsTUFDUDtBQUFBLE1BQ0EsYUFBYSxJQUFJLElBQUkscUJBQXFCLElBQUksV0FBVyxTQUFTO0FBQUEsTUFDbEU7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUFBLEVBRUEsaUJBQWlCLFNBQVMsVUFBVTtBQUNsQyxXQUFPLElBQUksZUFBZSxNQUFNLFNBQVMsUUFBUTtBQUFBLEVBQ25EO0FBQ0Y7QUFFQSxJQUFNLGlCQUFOLE1BQU0sZ0JBQWU7QUFBQSxFQUNuQjtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0EsWUFBWSxRQUFRLFNBQVMsVUFBVTtBQUNyQyxTQUFLLFVBQVU7QUFDZixTQUFLLFVBQVU7QUFDZixTQUFLLFdBQVc7QUFBQSxFQUNsQjtBQUFBLEVBRUEsaUJBQWlCLFNBQVMsVUFBVTtBQUNsQyxXQUFPLElBQUksZ0JBQWUsTUFBTSxTQUFTLFFBQVE7QUFBQSxFQUNuRDtBQUFBLEVBRUEsTUFBTSxRQUFRO0FBQ1osUUFBSSxDQUFDLEtBQUssTUFBTyxRQUFTLEtBQUssVUFBVSxRQUFTO0FBQ2xELFVBQU0sTUFBTSxJQUFJLGdCQUFlLFFBQVEsS0FBSyxTQUFTLEtBQUssUUFBUTtBQUNsRSxRQUFJLFdBQVcsS0FBSztBQUNwQixXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsYUFBYSxHQUFHLElBQUk7QUFDbEIsUUFBSSxLQUFLLFNBQVMsaUJBQWlCLEdBQUcsRUFBRSxFQUFHLFFBQVMsS0FBSyxZQUFZLEdBQUk7QUFFekUsVUFBTSxPQUFPLEtBQUs7QUFDbEIsVUFBTSxZQUFZLEdBQUcsVUFBVSxDQUFDO0FBRWhDLFFBQUksS0FBSyxTQUFTLGFBQWEsVUFBVSxTQUFTLE9BQU87QUFDdkQsWUFBTSxJQUFJLEdBQUcsWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHLFVBQVUsQ0FBQztBQUNwRCxVQUFJLEVBQUcsUUFBUyxLQUFLLFlBQVksR0FBSTtBQUFBLElBQ3ZDO0FBRUEsVUFBTSxHQUFHO0FBQUEsTUFDUDtBQUFBLE1BQ0EsYUFBYSxLQUFLLE9BQU8scUJBQXFCLElBQUksV0FBVyxTQUFTO0FBQUEsSUFDeEU7QUFBQSxFQUNGO0FBQUEsRUFFQSxZQUFZLE1BQU07QUFDaEIsV0FBUyxLQUFLLFdBQVcsTUFBTztBQUFBLEVBQ2xDO0FBQUEsRUFFQSxhQUFhLEdBQUc7QUFDZCxXQUFTLEtBQUssWUFBWSxHQUFJO0FBQUEsRUFDaEM7QUFBQSxFQUVBLFNBQVMsS0FBSztBQUNaLFdBQU8sS0FBSyxZQUFZLE1BQU0sS0FBSyxZQUFZLEtBQUssUUFBUSxTQUFTLEdBQUc7QUFBQSxFQUMxRTtBQUFBLEVBRUEsZ0JBQWdCLElBQUksS0FBSztBQUN2QixRQUFJLEtBQUssWUFBWSxJQUFJLEtBQU0sUUFBTyxLQUFLO0FBQzNDLFdBQU8sS0FBSyxRQUFRLGdCQUFnQixJQUFJLEdBQUc7QUFBQSxFQUM3QztBQUFBLEVBRUEsWUFBWSxNQUFNO0FBQ2hCLFFBQUksS0FBSyxZQUFZLEtBQU0sUUFBTyxJQUFJLG9CQUFvQixNQUFNLEtBQUssUUFBUTtBQUM3RSxXQUFPLEtBQUssUUFBUSxZQUFZLElBQUk7QUFBQSxFQUN0QztBQUNGO0FBUUEsU0FBUyx5QkFBeUIsT0FBTztBQUN2QyxNQUFJO0FBQ0osTUFBSSxNQUFNLEtBQUs7QUFDYixVQUFNLFVBQVUsd0JBQXdCLE1BQU0sU0FBUyxNQUFNLGVBQWU7QUFDNUUsVUFBTSxZQUFZLHdCQUF3QixNQUFNLE1BQU0sTUFBTSxZQUFZO0FBQ3hFLGdCQUFZLE9BQU8sT0FBTyxLQUFLLFNBQVM7QUFBQSxFQUMxQyxPQUFPO0FBQ0wsZ0JBQVksd0JBQXdCLE1BQU0sTUFBTSxNQUFNLFlBQVk7QUFBQSxFQUNwRTtBQUNBLFNBQU8sRUFBQyxNQUFNLE1BQU0sV0FBVyxRQUFRLFNBQVMsTUFBTSxVQUFTO0FBQ2pFO0FBUUEsU0FBUyx3QkFBd0IsV0FBVyxjQUFjO0FBQ3hELFVBQVEsV0FBVztBQUFBLElBQ2pCLEtBQUs7QUFDSCxhQUFPO0FBQUEsSUFDVCxLQUFLO0FBQ0gsYUFBTztBQUFBLElBQ1QsS0FBSztBQUNILGFBQU87QUFBQTtBQUFBLElBRVQsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUFBLElBQ0wsS0FBSztBQUNILGFBQU87QUFBQSxJQUNUO0FBQ0UsY0FBUSxjQUFjLFlBQVksTUFBTTtBQUFBLFFBQ3RDLEtBQUs7QUFDSCxpQkFBTyxhQUFhLFNBQVMsTUFBTSxDQUFDO0FBQUEsUUFDdEMsS0FBSztBQUNILGlCQUFPO0FBQUEsTUFDWDtBQUVBLFVBQUksV0FBVyxTQUFTLEdBQUcsRUFBRyxRQUFPO0FBR3JDLGFBQU87QUFBQSxFQUNYO0FBQ0Y7OztBQ3AvQ0EsSUFBTUMsV0FBVSxTQUFTO0FBRWxCLElBQU0sT0FBTixNQUFXO0FBQUEsRUFDaEIsVUFBVSxTQUFTO0FBQUEsRUFDbkIsZUFBZSxTQUFTO0FBQUEsRUFDeEIsYUFBYSxTQUFTO0FBQUEsRUFDdEIsVUFBVSxTQUFTO0FBQUEsRUFDbkIsYUFBYSxTQUFTO0FBQUEsRUFDdEIsV0FBVyxTQUFTO0FBQUEsRUFDcEIsV0FBVyxTQUFTO0FBQUEsRUFDcEIsV0FBVyxTQUFTO0FBQUEsRUFDcEIsVUFBVSxTQUFTO0FBQUEsRUFFbkIsWUFBWSxNQUFNO0FBQ2hCLFNBQUssT0FBTyxLQUFLO0FBQ2pCLFNBQUssV0FBVyxLQUFLO0FBQ3JCLFNBQUssY0FBYyxLQUFLLFNBQVM7QUFDakMsU0FBSywyQkFBMkIsS0FBSyxTQUFTO0FBQUEsRUFDaEQ7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsRUFPQSxRQUFRQyxXQUFVO0FBQ2hCLFdBQU8sS0FBSyxTQUFTLFFBQVFBLFNBQVE7QUFBQSxFQUN2QztBQUFBLEVBRUEsVUFBVSxHQUFHO0FBQ1gsWUFBUSxPQUFPLEdBQUc7QUFBQSxNQUNoQixLQUFLO0FBQ0gsZUFBTyxLQUFLO0FBQUEsTUFDZCxLQUFLO0FBQ0gsZUFBTyxLQUFLO0FBQUEsTUFDZCxLQUFLO0FBQ0gsZUFBTyxLQUFLO0FBQUEsTUFDZCxLQUFLO0FBQ0gsZUFBTyxLQUFLO0FBQUEsTUFDZCxLQUFLO0FBQ0gsWUFBSSxNQUFNLEtBQU0sUUFBTyxLQUFLO0FBQzVCLGdCQUFRLEVBQUUsYUFBYTtBQUFBLFVBQ3JCLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFDSCxtQkFBTyxLQUFLO0FBQUEsVUFDZCxLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQ0gsbUJBQU8sS0FBSztBQUFBLFVBQ2Q7QUFDRSxtQkFDRSxLQUFLLHlCQUF5QixJQUFJLEVBQUUsV0FBVyxHQUFHLFFBQ2xELGdCQUFnQixNQUFNLEVBQUUsYUFBYSxRQUFRLE9BQU8sQ0FBQztBQUFBLFFBRTNEO0FBQUEsTUFDRjtBQUNFLHdCQUFnQixNQUFNLE9BQU8sQ0FBQztBQUFBLElBQ2xDO0FBQUEsRUFDRjtBQUNGO0FBRUEsU0FBUyxnQkFBZ0IsTUFBTSxNQUFNO0FBQ25DLFFBQU0sS0FBSyxZQUFZLG9CQUFvQixxQkFBcUIsSUFBSSxFQUFFO0FBQ3hFO0FBRUEsSUFBTSxrQkFBa0IsQ0FBQyxNQUFPLE1BQU0sUUFBUSxDQUFDLElBQUksRUFBRSxLQUFLLENBQUMsTUFBTSxFQUFFLFVBQVUsSUFBSTtBQUVqRixTQUFTLFdBQVcsR0FBRyxHQUFHLEdBQUc7QUFDM0IsTUFBSSxNQUFNLFFBQVMsTUFBTSxHQUFHLGNBQWMsZ0JBQWdCLENBQUMsR0FBSyxRQUFPLGVBQWUsQ0FBQztBQUN2RixNQUFJLE1BQU0sUUFBUyxNQUFNLEdBQUcsY0FBYyxnQkFBZ0IsQ0FBQyxHQUFLLFFBQU8sZ0JBQWdCLENBQUM7QUFDeEYsU0FBTztBQUNUO0FBRUEsU0FBUyxlQUFlLFNBQVM7QUFDL0IsU0FBUSxRQUFRLGdCQUFnQixTQUFTLE9BQU8sR0FBRyxHQUFHLEdBQUcsR0FBRztBQUMxRCxRQUFJLEVBQUUsYUFBYSxXQUFXLGFBQWEsU0FBVSxRQUFPLFFBQVEsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUM5RSxRQUFJLEVBQUUsYUFBYSxTQUFVLFFBQU8sRUFBRSxLQUFLLENBQUMsT0FBTyxRQUFRLElBQUksR0FBRyxHQUFHLENBQUMsQ0FBQztBQUN2RSxRQUFJLEVBQUUsYUFBYSxTQUFVLFFBQU8sRUFBRSxLQUFLLENBQUMsT0FBTyxRQUFRLEdBQUcsSUFBSSxHQUFHLENBQUMsQ0FBQztBQUN2RSxXQUFPLFFBQVEsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLEVBQUUsS0FBSyxDQUFDLE1BQU0sUUFBUSxFQUFFLENBQUMsR0FBRyxFQUFFLENBQUMsR0FBRyxHQUFHLENBQUMsQ0FBQztBQUFBLEVBQ2xFO0FBQ0Y7QUFFQSxTQUFTLGdCQUFnQixTQUFTO0FBQ2hDLFNBQVEsUUFBUSxpQkFBaUIsU0FBUyxPQUFPLEdBQUcsR0FBRyxHQUFHLEdBQUc7QUFDM0QsUUFBSSxhQUFhLFFBQVMsUUFBTyxFQUFFLEtBQUssQ0FBQyxPQUFPLFFBQVEsSUFBSSxHQUFHLEdBQUcsQ0FBQyxDQUFDO0FBQ3BFLFdBQU8sUUFBUSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsRUFDM0I7QUFDRjtBQUVBLFNBQVMsZ0JBQWdCLEtBQUssS0FBSyxLQUFLO0FBQ3RDLE1BQUksUUFBUSxJQUFJLEtBQUssQ0FBQztBQUN0QixRQUFNLFdBQVcsSUFBSSxNQUFPLElBQUksT0FBTyxJQUFJLEtBQUssQ0FBQyxHQUFJLEdBQUc7QUFDeEQsTUFBSSxJQUFJLE9BQU8sS0FBTSxLQUFJLE1BQU0sSUFBSSxPQUFPLEdBQUc7QUFFN0MsTUFBSSxTQUFTO0FBQUEsSUFDWCxJQUFJO0FBQUEsSUFDSixJQUFJLE9BQU8sT0FBTyxJQUFJLFFBQVE7QUFBQSxJQUM5QixhQUFhRCxXQUFVLG9CQUFvQjtBQUFBLEVBQzdDO0FBRUEsTUFBSSxTQUFTLFNBQVMsV0FBWSxRQUFPLElBQUksa0JBQWtCLEtBQUssS0FBSyxRQUFRO0FBQ2pGLFNBQU8sSUFBSSxTQUFTLGdCQUFnQixJQUFJLGtCQUFrQixLQUFLLEtBQUssU0FBUyxXQUFXLElBQUksQ0FBQztBQUMvRjtBQUVBLFNBQVMsd0JBQXdCLEtBQUssS0FBSyxLQUFLO0FBQzlDLE1BQUksUUFBUSxJQUFJLEtBQUssQ0FBQztBQUN0QixRQUFNLFdBQVcsSUFBSSxNQUFPLElBQUksT0FBTyxJQUFJLEtBQUssQ0FBQyxHQUFJLEdBQUc7QUFDeEQsTUFBSSxJQUFJLE9BQU8sTUFBTyxLQUFJLE1BQU0sSUFBSSxPQUFPLEdBQUc7QUFFOUMsTUFBSSxTQUFTLFdBQVcsSUFBSSxNQUFNLElBQUksT0FBTyxRQUFRLElBQUksUUFBUSxPQUFPLFlBQVk7QUFFcEYsUUFBTSxhQUFhLFNBQVMsU0FBUyxhQUFhLFNBQVMsWUFBWTtBQUN2RSxTQUFPLElBQUksU0FBUyxnQkFBZ0IsSUFBSSxrQkFBa0IsS0FBSyxLQUFLLFlBQVksSUFBSSxDQUFDO0FBQ3ZGO0FBRUEsSUFBTSxxQkFBcUI7QUFBQSxFQUN6Qiw0QkFBNEI7QUFBQSxFQUM1Qix1QkFBdUI7QUFBQSxFQUN2Qix5QkFBeUI7QUFDM0I7QUFFQSxTQUFTLHVCQUF1QixLQUFLLEtBQUssVUFBVSxJQUFJLE1BQU07QUFDNUQsUUFBTSxPQUFPLElBQUksTUFBTSxJQUFJLEdBQUc7QUFDOUIsTUFBSSxTQUFTLFlBQVksU0FBUyxRQUFRLEVBQUcsUUFBTztBQUNwRCxNQUFJLEtBQUssUUFBUSxFQUFHLFFBQU87QUFDM0IsUUFBTSxJQUFJO0FBQUEsSUFDUjtBQUFBLElBQ0EsR0FBRyxtQkFBbUIsSUFBSSxDQUFDLG1CQUFtQixJQUFJLFdBQVcsUUFBUSxDQUFDLGdCQUFnQixJQUFJLFdBQVcsSUFBSSxDQUFDO0FBQUEsSUFDMUc7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxTQUFTLGFBQWEsS0FBSyxLQUFLLFVBQVUsSUFBSTtBQUM1QyxTQUFPLFNBQVMsTUFBTSxJQUFJLFVBQVUsSUFBSSxNQUFNLElBQUksR0FBRyxDQUFDLEtBQUtBO0FBQzdEO0FBRUEsU0FBUyxzQkFBc0IsSUFBSSxPQUFPLE1BQU07QUFDOUMsUUFBTSxPQUFPLEdBQUcsaUJBQWlCLEtBQUs7QUFDdEMsU0FBTyxHQUFHO0FBQUEsSUFDUjtBQUFBLElBQ0EsR0FBRyxLQUFLLEtBQUssU0FBUyxnQ0FBZ0MsVUFBVSxJQUFJO0FBQUEsSUFDcEU7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxTQUFTLGNBQWMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUN0QyxNQUFJLE1BQU0sS0FBTSxRQUFPLEdBQUcsSUFBSSxJQUFJLE1BQU0sR0FBRztBQUMzQyxNQUFJLE1BQU0sTUFBTyxRQUFPLEdBQUcsSUFBSSxJQUFJLE9BQU8sR0FBRztBQUM3QyxRQUFNLHNCQUFzQixJQUFJLEdBQUcsSUFBSSxTQUFTO0FBQ2xEO0FBRUEsU0FBUyxvQkFBb0IsSUFBSSxPQUFPLE1BQU07QUFDNUMsUUFBTSxPQUFPLEdBQUcsaUJBQWlCLEtBQUs7QUFDdEMsU0FBTyxHQUFHO0FBQUEsSUFDUjtBQUFBLElBQ0EsaURBQWlELElBQUk7QUFBQSxJQUNyRDtBQUFBLEVBQ0Y7QUFDRjtBQUVBLFNBQVMsa0JBQWtCLElBQUksR0FBRyxNQUFNO0FBQ3RDLE1BQUksYUFBYSxNQUFPLFFBQU87QUFDL0IsU0FBTyxvQkFBb0IsSUFBSSxHQUFHLElBQUk7QUFDeEM7QUFFQSxTQUFTLFdBQVcsS0FBSyxJQUFJLEtBQUssTUFBTSxPQUFPO0FBQzdDLE1BQUksVUFBVSxJQUFLLFFBQU87QUFDMUIsTUFBSSxVQUFVLENBQUMsS0FBSztBQUNsQixRQUFJLFNBQVMsTUFBTyxRQUFPO0FBQzNCLFVBQU0sa0JBQWtCLElBQUksTUFBTSxJQUFJLElBQUk7QUFBQSxFQUM1QztBQUNBLE1BQUksaUJBQWlCLFFBQVMsUUFBTyxNQUFNLEtBQUssQ0FBQyxNQUFNLGdCQUFnQixLQUFLLElBQUksS0FBSyxNQUFNLENBQUMsQ0FBQztBQUM3RixRQUFNLG9CQUFvQixJQUFJLE9BQU8sSUFBSSxJQUFJO0FBQy9DO0FBRUEsU0FBUyxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssTUFBTSxPQUFPO0FBQ2xELE1BQUksVUFBVSxJQUFLLFFBQU87QUFDMUIsTUFBSSxPQUFPLFVBQVUsVUFBVyxPQUFNLG9CQUFvQixJQUFJLE9BQU8sSUFBSSxLQUFLO0FBQzlFLE1BQUksT0FBTyxTQUFTLFVBQVcsT0FBTSxrQkFBa0IsSUFBSSxNQUFNLElBQUksSUFBSTtBQUN6RSxTQUFPLENBQUM7QUFDVjtBQUVBLFNBQVMsZUFBZSxLQUFLLEtBQUssS0FBSztBQUNyQyxRQUFNLFdBQVcsSUFBSSxNQUFPLElBQUksT0FBTyxJQUFJLEtBQUssQ0FBQyxHQUFJLEdBQUc7QUFDeEQsUUFBTSxZQUFZLElBQUksTUFBTyxJQUFJLFFBQVEsSUFBSSxLQUFLLENBQUMsR0FBSSxHQUFHO0FBRTFELE1BQUksQ0FBQyxTQUFTLFlBQVksR0FBRztBQUMzQixVQUFNLElBQUk7QUFBQSxNQUNSO0FBQUEsTUFDQSxpREFBaUQsSUFBSSxXQUFXLFFBQVEsQ0FBQztBQUFBLE1BQ3pFO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDQSxNQUFJLENBQUMsVUFBVSxZQUFZLEdBQUc7QUFDNUIsVUFBTSxJQUFJO0FBQUEsTUFDUjtBQUFBLE1BQ0EsaURBQWlELElBQUksV0FBVyxTQUFTLENBQUM7QUFBQSxNQUMxRTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsU0FBTyxJQUFJO0FBQ2I7QUFFQSxTQUFTLFdBQVcsS0FBSyxLQUFLLEtBQUs7QUFDakMsUUFBTSxLQUFLLElBQUk7QUFDZixRQUFNLFFBQVEsSUFBSSxNQUFNLElBQUksTUFBTSxHQUFHO0FBQ3JDLE1BQUksYUFBYSxJQUFJLFNBQVMsbUJBQW1CLEVBQUU7QUFFbkQsTUFBSSxNQUFNLFNBQVMsT0FBTztBQUN4QixRQUFJLFNBQVMsV0FBVyxJQUFJLE1BQU0sT0FBTyxXQUFXO0FBQ3BELFdBQU8sSUFBSSxXQUFXO0FBQUEsRUFDeEI7QUFFQSxRQUFNLFdBQVcsSUFBSSxXQUFXLGtCQUFrQixLQUFLO0FBQ3ZELE1BQUksQ0FBQyxVQUFVO0FBQ2IsVUFBTSxJQUFJO0FBQUEsTUFDUjtBQUFBLE1BQ0EscUJBQXFCLEdBQUcsQ0FBQyxDQUFDLEdBQUcsSUFBSSxXQUFXLEtBQUssQ0FBQztBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxNQUFJLFNBQVMsV0FBVyxJQUFJLE1BQU0sT0FBTyxTQUFTLE9BQU87QUFDekQsU0FBTyxTQUFTO0FBQ2xCO0FBRUEsU0FBUyxZQUFZLE1BQU0sS0FBSyxJQUFJO0FBQ2xDLFFBQU0sV0FBVyxHQUFHLGlCQUFpQixNQUFNLElBQUksS0FBSyxXQUFXO0FBQy9ELFFBQU0sV0FBVyxJQUFJLFdBQVcsa0JBQWtCLFFBQVE7QUFDMUQsTUFBSSxTQUFVLFFBQU8sU0FBUyxRQUFRLElBQUk7QUFDMUMsUUFBTSxHQUFHLFlBQVksb0JBQW9CLHFCQUFxQixJQUFJLEdBQUcsQ0FBQyxDQUFDLEdBQUcsUUFBUSxJQUFJLEdBQUc7QUFDM0Y7QUFFQSxTQUFTLGNBQWMsSUFBSSxLQUFLLEtBQUs7QUFDbkMsU0FBTyxJQUFJLE9BQU8sR0FBRyxJQUFJLElBQUksTUFBTSxHQUFHLEdBQUcsS0FBSyxFQUFFO0FBQ2xEO0FBRUEsU0FBUyxZQUFZLEtBQUssS0FBSyxLQUFLO0FBQ2xDLFFBQU0sS0FBSyxJQUFJO0FBQ2YsUUFBTSxPQUFPLElBQUksTUFBTyxJQUFJLE9BQU8sSUFBSSxLQUFLLENBQUMsR0FBSSxHQUFHO0FBQ3BELFFBQU0sUUFBUSxJQUFJLE1BQU8sSUFBSSxRQUFRLElBQUksS0FBSyxDQUFDLEdBQUksR0FBRztBQUN0RCxNQUFJLGFBQWEsSUFBSSxTQUFTLG1CQUFtQixFQUFFO0FBRW5ELFFBQU0sV0FDSixLQUFLLGNBQWMsTUFBTSxhQUFhLFNBQVksSUFBSSxXQUFXLG1CQUFtQixNQUFNLEtBQUs7QUFFakcsTUFBSSxTQUFTLFdBQVcsSUFBSSxNQUFNLElBQUksT0FBTyxVQUFVLFdBQVcsWUFBWTtBQUM5RSxNQUFJLFNBQVUsUUFBTyxTQUFTO0FBRTlCLFFBQU0sT0FBTyxJQUFJLFdBQVcsb0JBQW9CLE1BQU0sS0FBSztBQUMzRCxNQUFJLENBQUMsS0FBSyxXQUFZLEtBQUksaUJBQWlCO0FBQzNDLE1BQUksQ0FBQyxNQUFNLFdBQVksS0FBSSxrQkFBa0I7QUFDN0MsTUFBSSxLQUFNLFFBQU87QUFFakIsUUFBTSxJQUFJO0FBQUEsSUFDUjtBQUFBLElBQ0EscUJBQXFCLElBQUksV0FBVyxJQUFJLENBQUMsSUFBSSxFQUFFLElBQUksSUFBSSxXQUFXLEtBQUssQ0FBQztBQUFBLElBQ3hFO0FBQUEsRUFDRjtBQUNGO0FBRUEsU0FBUyxlQUFlLElBQUksS0FBSyxLQUFLO0FBQ3BDLFNBQU8sSUFBSSxPQUFPLEdBQUcsSUFBSSxJQUFJLE1BQU0sR0FBRyxHQUFHLEdBQUcsSUFBSSxJQUFJLE9BQU8sR0FBRyxHQUFHLEtBQUssRUFBRTtBQUMxRTtBQUVBLFNBQVMsb0JBQW9CLElBQUksS0FBSyxLQUFLO0FBQ3pDLFNBQU8sSUFBSSxPQUFPLEdBQUcsSUFBSSxJQUFJLE1BQU0sR0FBRyxHQUFHLElBQUksT0FBTyxLQUFLLEVBQUU7QUFDN0Q7QUFFQSxTQUFTLGFBQWEsTUFBTSxPQUFPLEtBQUssSUFBSTtBQUMxQyxRQUFNLFdBQVcsSUFBSSxrQkFBa0IsR0FBRyxjQUFjLElBQUksRUFBRTtBQUM5RCxRQUFNLFlBQVksSUFBSSxtQkFBbUIsR0FBRyxjQUFjLEtBQUssRUFBRTtBQUNqRSxRQUFNLFdBQVcsSUFBSSxXQUFXLG1CQUFtQixVQUFVLFNBQVM7QUFDdEUsTUFBSSxTQUFVLFFBQU8sU0FBUyxRQUFRLE1BQU0sT0FBTyxLQUFLLEVBQUU7QUFDMUQsUUFBTSxHQUFHO0FBQUEsSUFDUDtBQUFBLElBQ0EscUJBQXFCLFFBQVEsSUFBSSxJQUFJLEVBQUUsSUFBSSxTQUFTO0FBQUEsSUFDcEQ7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxTQUFTLG9CQUFvQixTQUFTLElBQUksTUFBTSxLQUFLO0FBQ25ELE1BQUk7QUFDRixVQUFNLFNBQVMsUUFBUSxNQUFNLElBQUksSUFBSTtBQUNyQyxRQUFJLGtCQUFrQixTQUFTO0FBQzdCLGFBQU8sT0FBTyxNQUFNLENBQUMsVUFBVTtBQUM3QixjQUFNLGVBQWUsT0FBTyxHQUFHO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFDQSxXQUFPO0FBQUEsRUFDVCxTQUFTLE9BQU87QUFDZCxVQUFNLGVBQWUsT0FBTyxHQUFHO0FBQUEsRUFDakM7QUFDRjtBQUVBLFNBQVMsT0FBTyxNQUFNLEtBQUssSUFBSTtBQUM3QixRQUFNLFNBQVMsSUFBSSxLQUFLLENBQUM7QUFDekIsUUFBTSxRQUFRLElBQUk7QUFDbEIsTUFBSSxJQUFJLE9BQU87QUFDZixTQUFPLElBQUssT0FBTSxDQUFDLElBQUksR0FBRyxpQkFBaUIsS0FBSyxDQUFDLEdBQUcsT0FBTyxDQUFDLEVBQUUsV0FBVztBQUV6RSxRQUFNLE9BQU8sSUFBSSxXQUFXLGFBQWEsS0FBSztBQUM5QyxNQUFJLEtBQU0sUUFBTyxvQkFBb0IsS0FBSyxTQUFTLElBQUksTUFBTSxHQUFHO0FBQ2hFLFFBQU0sR0FBRztBQUFBLElBQ1A7QUFBQSxJQUNBLG1DQUFtQyxJQUFJLEtBQUssQ0FBQyxDQUFDLElBQUksTUFDL0MsSUFBSSxDQUFDLE1BQU0sRUFBRSxhQUFhLEVBQzFCLEtBQUssSUFBSSxDQUFDO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFDRjtBQUVBLFNBQVMsVUFBVSxNQUFNLElBQUksS0FBSztBQUNoQyxRQUFNLENBQUMsRUFBRSxhQUFhLE1BQU0sSUFBSSxJQUFJO0FBQ3BDLFFBQU0sUUFBUSxJQUFJO0FBQ2xCLFdBQVMsSUFBSSxHQUFHLElBQUksTUFBTSxRQUFRO0FBQ2hDLFVBQU0sQ0FBQyxJQUFJLEdBQUcsaUJBQWlCLEtBQUssSUFBSSxDQUFDLEdBQUcsT0FBTyxDQUFDLEVBQUUsV0FBVztBQUVuRSxRQUFNLGVBQWUsR0FBRyxpQkFBaUIsS0FBSyxDQUFDLEdBQUcsWUFBWSxXQUFXO0FBQ3pFLFFBQU0sT0FBTyxJQUFJLFdBQVcsYUFBYSxPQUFPLFlBQVk7QUFDNUQsTUFBSSxLQUFNLFFBQU8sb0JBQW9CLEtBQUssU0FBUyxJQUFJLE1BQU0sR0FBRztBQUVoRSxRQUFNLEdBQUc7QUFBQSxJQUNQO0FBQUEsSUFDQSxtQ0FBbUMsYUFBYSxJQUFJLElBQUksSUFBSSxLQUFLLENBQUMsQ0FBQyxJQUFJLE1BQ3BFLElBQUksQ0FBQyxNQUFNLEVBQUUsYUFBYSxFQUMxQixLQUFLLElBQUksQ0FBQztBQUFBLElBQ2I7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxTQUFTLGdCQUFnQixJQUFJLFVBQVUsS0FBSyxJQUFJLFNBQVMsUUFBUTtBQUMvRCxNQUFJLE1BQU0sRUFBRyxRQUFPLENBQUM7QUFFckIsTUFBSTtBQUNKLFFBQU0sVUFBVSxJQUFJLE1BQU0sQ0FBQztBQUMzQixTQUFPLElBQUssTUFBSyxRQUFRLENBQUMsSUFBSSxHQUFHLElBQUksU0FBUyxDQUFDLEdBQUcsR0FBRyxjQUFjLFFBQVMsV0FBVTtBQUN0RixTQUFPLFFBQVEsUUFBUSxJQUFJLE9BQU8sSUFBSTtBQUN4QztBQUVBLFNBQVMsZ0JBQWdCLFNBQVM7QUFDaEMsUUFBTSxNQUFNLENBQUM7QUFDYixXQUFTLElBQUksR0FBRyxJQUFJLFFBQVEsUUFBUSxLQUFLO0FBQ3ZDLFVBQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxRQUFRLENBQUM7QUFDeEIsUUFBSSxNQUFNLGVBQWUsTUFBTSxpQkFBaUIsTUFBTSxZQUFhO0FBQ25FLFFBQUksQ0FBQyxJQUFJO0FBQUEsRUFDWDtBQUNBLFNBQU87QUFDVDtBQUVBLFNBQVMseUJBQXlCLEtBQUssVUFBVSxLQUFLO0FBQ3BELFFBQU0sV0FBVyxJQUFJLE1BQU0sVUFBVSxHQUFHO0FBQ3hDLE1BQUksU0FBUyxTQUFTLE1BQU8sUUFBTztBQUNwQyxNQUFJLFNBQVMsU0FBUyxPQUFRLFFBQU8sU0FBUztBQUM5QyxNQUFJLFNBQVMsU0FBUyxNQUFPLFFBQU8sU0FBUztBQUM3QyxRQUFNLElBQUk7QUFBQSxJQUNSO0FBQUEsSUFDQSx1QkFBdUIsSUFBSTtBQUFBLE1BQ3pCO0FBQUEsSUFDRixDQUFDO0FBQUEsSUFDRDtBQUFBLEVBQ0Y7QUFDRjtBQUVBLFNBQVMsV0FBVyxJQUFJLE1BQU0sTUFBTTtBQUNsQyxNQUFJLGdCQUFnQixJQUFLLFFBQU8sQ0FBQyxHQUFHLElBQUk7QUFDeEMsTUFBSSxnQkFBZ0IsSUFBSyxRQUFPLENBQUMsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvQyxNQUFJLFFBQVEsT0FBTyxTQUFTLFNBQVUsUUFBTyxRQUFRLElBQUk7QUFDekQsUUFBTSxHQUFHO0FBQUEsSUFDUDtBQUFBLElBQ0EsdUJBQXVCLEdBQUc7QUFBQSxNQUN4QjtBQUFBLElBQ0YsQ0FBQztBQUFBLElBQ0QsS0FBSztBQUFBLEVBQ1A7QUFDRjtBQUVBLFNBQVMsYUFBYSxPQUFPLE1BQU0sSUFBSSxLQUFLO0FBQzFDLE1BQUksQ0FBQyxRQUFRLEtBQUssRUFBRyxTQUFRLFdBQVcsSUFBSSxNQUFNLEtBQUs7QUFDdkQsUUFBTSxPQUFPLEdBQUcsSUFBSSxLQUFLLE1BQU8sTUFBTSxLQUFLLFFBQVEsTUFBTSxHQUFHLENBQUU7QUFDOUQsTUFBSSxZQUFZO0FBQ2hCLE1BQUksUUFBUSxLQUFLLFFBQVMsUUFBTyxrQkFBa0IsSUFBSSxLQUFLLE1BQU0sT0FBTyxNQUFNLENBQUM7QUFDaEYsU0FBTyxtQkFBbUIsSUFBSSxLQUFLLE1BQU0sT0FBTyxNQUFNLENBQUM7QUFDekQ7QUFFQSxTQUFTLGlCQUFpQixPQUFPLE1BQU0sSUFBSSxLQUFLO0FBQzlDLE1BQUksQ0FBQyxRQUFRLEtBQUssRUFBRyxTQUFRLFdBQVcsSUFBSSxNQUFNLEtBQUs7QUFDdkQsUUFBTSxPQUFPLEdBQUcsSUFBSSxLQUFLLE1BQU8sTUFBTSxLQUFLLFFBQVEsTUFBTSxHQUFHLENBQUU7QUFDOUQsTUFBSSxZQUFZO0FBQ2hCLE1BQUksUUFBUSxLQUFLLFFBQVMsUUFBTyxZQUFZLElBQUksS0FBSyxNQUFNLE9BQU8sTUFBTSxDQUFDO0FBQzFFLFNBQU8sYUFBYSxJQUFJLEtBQUssTUFBTSxPQUFPLE1BQU0sQ0FBQztBQUNuRDtBQUVBLFNBQVMsWUFBWSxJQUFJLEtBQUssTUFBTSxPQUFPLE1BQU0sR0FBRztBQUNsRCxRQUFNLFlBQVksS0FBSztBQUN2QixRQUFNLE9BQU8sS0FBSztBQUNsQixRQUFNLE1BQU0sTUFBTTtBQUNsQixTQUFPLElBQUksS0FBSztBQUNkLFFBQUksYUFBYSxDQUFDLFVBQVUsSUFBSSxFQUFHO0FBQ25DLFdBQU8sR0FBRyxJQUFJLE1BQU0sSUFBSSxhQUFhLE1BQU0sR0FBRyxHQUFHLEVBQUUsQ0FBQztBQUNwRCxRQUFJLGdCQUFnQixRQUFTLFFBQU8sYUFBYSxJQUFJLEtBQUssTUFBTSxPQUFPLE1BQU0sQ0FBQztBQUFBLEVBQ2hGO0FBQ0EsU0FBTyxLQUFLLE9BQU8sSUFBSTtBQUN6QjtBQUVBLGVBQWUsYUFBYSxJQUFJLEtBQUssTUFBTSxPQUFPLE1BQU0sR0FBRztBQUN6RCxNQUFJLFFBQVEsS0FBSyxRQUFTLEtBQUksUUFBUTtBQUN0QyxRQUFNLFlBQVksS0FBSztBQUN2QixRQUFNLE9BQU8sS0FBSztBQUNsQixRQUFNLE1BQU0sTUFBTTtBQUNsQixTQUFPLE1BQU07QUFDYixTQUFPLElBQUksS0FBSztBQUNkLFFBQUksYUFBYSxDQUFDLFVBQVUsSUFBSSxFQUFHLFFBQU8sS0FBSyxPQUFPLElBQUk7QUFDMUQsV0FBTyxHQUFHLElBQUksTUFBTSxJQUFJLGFBQWEsTUFBTSxHQUFHLEdBQUcsRUFBRSxDQUFDO0FBQ3BELFFBQUksZ0JBQWdCLFFBQVMsUUFBTyxNQUFNO0FBQUEsRUFDNUM7QUFDQSxTQUFPLEtBQUssT0FBTyxJQUFJO0FBQ3pCO0FBRUEsU0FBUyxrQkFBa0IsSUFBSSxLQUFLLE1BQU0sT0FBTyxNQUFNLEdBQUcsT0FBTyxLQUFLO0FBQ3BFLFFBQU0sWUFBWSxLQUFLO0FBQ3ZCLFFBQU0sT0FBTyxLQUFLO0FBQ2xCLFFBQU0sTUFBTSxNQUFNO0FBQ2xCLFNBQU8sSUFBSSxLQUFLO0FBQ2QsUUFBSSxDQUFDLFVBQVUsSUFBSSxFQUFHLFFBQU8sS0FBSyxPQUFPLElBQUk7QUFDN0MsVUFBTSxHQUFHLFFBQVEsTUFBTSxJQUFJLGFBQWEsTUFBTSxHQUFHLEdBQUcsRUFBRSxDQUFDO0FBQ3ZELFFBQUksZUFBZSxRQUFTLFFBQU8sbUJBQW1CLElBQUksS0FBSyxNQUFNLE9BQU8sTUFBTSxHQUFHLE9BQU8sR0FBRztBQUMvRixRQUFJLGVBQWUsVUFBVSxVQUFVLEtBQU07QUFDN0MsV0FBTztBQUFBLEVBQ1Q7QUFFQSxNQUFJLFNBQVMsVUFBVSxJQUFJLEVBQUcsT0FBTTtBQUNwQyxTQUFPLEtBQUssT0FBTyxJQUFJO0FBQ3pCO0FBRUEsZUFBZSxtQkFBbUIsSUFBSSxLQUFLLE1BQU0sT0FBTyxNQUFNLEdBQUcsT0FBTyxLQUFLO0FBQzNFLE1BQUksUUFBUSxLQUFLLFFBQVMsS0FBSSxRQUFRO0FBQ3RDLFFBQU0sWUFBWSxLQUFLO0FBQ3ZCLFFBQU0sT0FBTyxLQUFLO0FBQ2xCLFFBQU0sTUFBTSxNQUFNO0FBRWxCLFFBQU0sTUFBTTtBQUNaLE1BQUksZUFBZSxNQUFPLFdBQVU7QUFBQSxNQUMvQixRQUFPO0FBRVosU0FBTyxJQUFJLEtBQUs7QUFDZCxRQUFJLENBQUMsVUFBVSxJQUFJLEVBQUcsUUFBTyxLQUFLLE9BQU8sSUFBSTtBQUM3QyxVQUFNLEdBQUcsUUFBUSxNQUFNLElBQUksYUFBYSxNQUFNLEdBQUcsR0FBRyxFQUFFLENBQUM7QUFDdkQsUUFBSSxlQUFlLFFBQVMsT0FBTSxNQUFNO0FBQ3hDLFFBQUksZUFBZSxVQUFVLFVBQVUsS0FBTTtBQUM3QyxXQUFPO0FBQUEsRUFDVDtBQUNBLE1BQUksU0FBUyxVQUFVLElBQUksRUFBRyxPQUFNO0FBQ3BDLFNBQU8sS0FBSyxPQUFPLElBQUk7QUFDekI7QUFFQSxTQUFTLGFBQWEsTUFBTSxPQUFPLEtBQUssSUFBSTtBQUMxQyxTQUFPLEdBQUcsYUFBYSxNQUFNLE1BQU0sT0FBTyxLQUFLLEVBQUU7QUFDbkQ7QUFFQSxTQUFTLGtCQUFrQixNQUFNLE9BQU8sS0FBSyxJQUFJO0FBQy9DLFNBQU8sSUFBSSxLQUFLLFlBQVksTUFBTSxNQUFNLE9BQU8sS0FBSyxFQUFFO0FBQ3hEO0FBRUEsSUFBTSxRQUFRLHVCQUFPLE9BQU8sSUFBSTtBQUNoQyxTQUFTLFlBQVksTUFBTSxPQUFPLEtBQUssSUFBSTtBQUN6QyxVQUFRLE1BQU0sYUFBYTtBQUFBLElBQ3pCLEtBQUs7QUFBQSxJQUNMLEtBQUssUUFBUTtBQUNYLFlBQU0sSUFBSSxPQUFPLFFBQVEsT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUk7QUFDdkQsVUFBSSxNQUFNLE9BQVcsUUFBUSxHQUFHLFVBQVUsQ0FBQyxHQUFHO0FBQzlDO0FBQUEsSUFDRjtBQUFBLElBQ0EsS0FBSyxLQUFLO0FBQ1IsWUFBTSxJQUFJLEtBQUssSUFBSSxLQUFLO0FBQ3hCLFVBQUksTUFBTSxPQUFXLFFBQVEsR0FBRyxVQUFVLENBQUMsR0FBRztBQUM5QztBQUFBLElBQ0Y7QUFBQSxJQUNBLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFDSCxhQUFPLEdBQUcsU0FBUyxNQUFNLE1BQU0sT0FBTyxLQUFLLEVBQUU7QUFBQSxJQUMvQztBQUNFLFlBQU0sSUFBSSxHQUFHLHlCQUF5QixJQUFJLEtBQUssV0FBVztBQUMxRCxVQUFJLEVBQUcsUUFBTyxFQUFFLEtBQUssTUFBTSxNQUFNLE9BQU8sS0FBSyxFQUFFO0FBQUEsZUFDdEMsT0FBTyxTQUFTLFNBQVUsaUJBQWdCLElBQUksS0FBSyxZQUFZLElBQUk7QUFBQSxFQUNoRjtBQUNBLFFBQU0sR0FBRyxZQUFZLGVBQWUsZ0JBQWdCLEtBQUssSUFBSSxHQUFHO0FBQ2xFO0FBRUEsSUFBTSxZQUFZLE1BQU0sQ0FBQztBQUN6QixJQUFNLFdBQVcsT0FBTyxDQUFDO0FBRWxCLElBQU0sWUFBWTtBQUFBLEVBQ3ZCLE9BQU87QUFBQSxJQUNMLE1BQU0sS0FBSyxLQUFLO0FBQ2QsYUFBTyxJQUFJLFVBQVUsSUFBSSxJQUFJO0FBQUEsSUFDL0I7QUFBQSxJQUNBLFNBQVMsS0FBSyxLQUFLO0FBQ2pCLGFBQU8sSUFBSTtBQUFBLElBQ2I7QUFBQSxFQUNGO0FBQUEsRUFDQSxJQUFJO0FBQUEsSUFDRixNQUFNLEtBQUssS0FBSyxLQUFLO0FBQ25CLFlBQU0sV0FBVyxJQUFJLFlBQVksSUFBSSxJQUFJO0FBQ3pDLFVBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxZQUFZLG9CQUFvQixxQkFBcUIsSUFBSSxJQUFJLElBQUksR0FBRztBQUM3RixVQUFJLFNBQVMsVUFBVTtBQUNyQixjQUFNLFlBQVksSUFBSSxNQUFNLFVBQVUsT0FBTyxTQUFTLEtBQUs7QUFDM0QsWUFBSSxRQUFRLGFBQWEsU0FBUztBQUNsQyxlQUFPLElBQUksTUFBTSxXQUFXLEdBQUc7QUFBQSxNQUNqQztBQUNBLGFBQU8sU0FBUztBQUFBLElBQ2xCO0FBQUEsSUFDQSxTQUFTLElBQUksS0FBSyxLQUFLO0FBQ3JCLGFBQU8sSUFBSSxnQkFBZ0IsSUFBSSxHQUFHO0FBQUEsSUFDcEM7QUFBQSxFQUNGO0FBQUEsRUFDQSxLQUFLO0FBQUEsSUFDSCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxVQUFVO0FBQUEsRUFDWjtBQUFBLEVBQ0EsTUFBTTtBQUFBLElBQ0osT0FBTztBQUFBLElBQ1AsT0FBTztBQUFBLElBQ1AsVUFBVTtBQUFBLEVBQ1o7QUFBQSxFQUNBLE1BQU07QUFBQSxJQUNKLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLFVBQVU7QUFBQSxFQUNaO0FBQUEsRUFDQSxPQUFPO0FBQUEsSUFDTCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxVQUFVO0FBQUEsRUFDWjtBQUFBLEVBQ0EsTUFBTTtBQUFBLElBQ0osTUFBTSxLQUFLLEtBQUssS0FBSztBQUNuQixZQUFNLENBQUMsY0FBYyxJQUFJLElBQUksSUFBSTtBQUNqQyxZQUFNLGFBQWMsSUFBSSxhQUFhLElBQUksU0FBUztBQUFBLFFBQ2hEO0FBQUEsUUFDQTtBQUFBLFFBQ0EsS0FBSztBQUFBLE1BQ1A7QUFFQSxZQUFNLFdBQVksSUFBSSxXQUFXLEtBQUssSUFBSSxDQUFDLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxDQUFDO0FBQ2xFLFlBQU0sT0FBTyxXQUFXLGFBQWEsUUFBUTtBQUU3QyxVQUFJLENBQUMsTUFBTTtBQUNULGNBQU0sSUFBSTtBQUFBLFVBQ1I7QUFBQSxVQUNBLG1DQUFtQyxZQUFZLElBQUksSUFBSSxlQUFlLFFBQVEsQ0FBQztBQUFBLFVBQy9FO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLFNBQVMsU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLFVBQVUsSUFDNUMsU0FDQyxLQUFLLFFBQVEsYUFBYSxDQUFDLEdBQUcsTUFBTSxNQUFNLG9CQUFvQixLQUFLLFNBQVMsR0FBRyxHQUFHLElBQUk7QUFFM0YsVUFBSSxTQUFTLFdBQVcsTUFBTSxPQUFPLE1BQU07QUFDM0MsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBQ0EsU0FBUyxJQUFJLEtBQUssS0FBSztBQUNyQixhQUFPLElBQUksT0FBTyxnQkFBZ0IsSUFBSSxJQUFJLEtBQUssQ0FBQyxHQUFHLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxJQUNsRTtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE9BQU87QUFBQSxJQUNMLE1BQU0sS0FBSyxLQUFLLEtBQUs7QUFDbkIsWUFBTSxDQUFDLFlBQVksVUFBVSxJQUFJLElBQUksSUFBSTtBQUN6QyxZQUFNLGVBQWUsSUFBSSxNQUFNLFVBQVUsR0FBRztBQUM1QyxZQUFNLGFBQWMsSUFBSSxhQUFhLElBQUksU0FBUztBQUFBLFFBQ2hEO0FBQUEsUUFDQTtBQUFBLFFBQ0EsS0FBSztBQUFBLE1BQ1A7QUFFQSxZQUFNLFdBQVksSUFBSSxXQUFXLEtBQUssSUFBSSxDQUFDLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxDQUFDO0FBQ2xFLFVBQUksbUJBQW1CLENBQUMsVUFBVSxHQUFHLElBQUk7QUFDekMsVUFBSSxTQUFTLFdBQVcsSUFBSSxrQkFBa0IsT0FBTyxTQUFTO0FBRTlELFVBQUksYUFBYSxTQUFTLFNBQVMsV0FBVyxXQUFZLFFBQU8sV0FBVztBQUM1RSxZQUFNLE9BQU8sV0FBVyxhQUFhLFVBQVUsWUFBWTtBQUUzRCxVQUFJLENBQUMsTUFBTTtBQUNULGNBQU0sSUFBSTtBQUFBLFVBQ1I7QUFBQSxVQUNBLG1DQUFtQyxhQUFhLElBQUksSUFBSSxVQUFVLElBQUksSUFBSTtBQUFBLFlBQ3hFO0FBQUEsVUFDRixDQUFDO0FBQUEsVUFDRDtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsVUFBSSxDQUFDLGFBQWEsc0JBQXNCLENBQUMsU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLFVBQVUsR0FBRztBQUMzRSxjQUFNLEtBQUssS0FBSztBQUNoQixjQUFNLFNBQVUsR0FBRyxhQUFhLENBQUMsR0FBRyxJQUFJLFNBQVMsb0JBQW9CLElBQUksSUFBSSxHQUFHLElBQUk7QUFDcEYsWUFBSSxTQUFTLFdBQVcsSUFBSSxrQkFBa0IsT0FBTyxNQUFNO0FBQUEsTUFDN0Q7QUFFQSxhQUFPLEtBQUs7QUFBQSxJQUNkO0FBQUEsSUFDQSxTQUFTLElBQUksS0FBSyxLQUFLO0FBQ3JCLGFBQU8sSUFBSSxPQUFPLGdCQUFnQixJQUFJLElBQUksa0JBQWtCLEdBQUcsR0FBRyxJQUFJLEdBQUc7QUFBQSxJQUMzRTtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE1BQU07QUFBQSxJQUNKLE1BQU0sS0FBSyxLQUFLLEtBQUs7QUFDbkIsWUFBTSxNQUFNLElBQUk7QUFDaEIsWUFBTSxTQUFTLElBQUk7QUFDbkIsVUFBSSxXQUFXLEVBQUcsUUFBTyxJQUFJLFFBQVEsWUFBWSxTQUFTLEtBQUssSUFBSSxRQUFRLFNBQVM7QUFFcEYsVUFBSSxZQUFZLElBQUksTUFBTSxJQUFJLENBQUMsR0FBRyxHQUFHO0FBQ3JDLFlBQU1FLFNBQVEsSUFBSSxLQUFLLCtCQUErQix5QkFBeUI7QUFFL0UsZUFBUyxJQUFJLEdBQUcsSUFBSSxRQUFRO0FBQzFCLG9CQUFZQSxPQUFNLEtBQUssS0FBSyxXQUFXLElBQUksQ0FBQyxHQUFHLDRCQUE0QjtBQUM3RSxhQUFPLElBQUksU0FBUyxZQUFZLFNBQVM7QUFBQSxJQUMzQztBQUFBLElBQ0EsU0FBUyxJQUFJLEtBQUssS0FBSztBQUNyQixhQUFPLGdCQUFnQixJQUFJLElBQUksTUFBTSxHQUFHO0FBQUEsSUFDMUM7QUFBQSxFQUNGO0FBQUEsRUFDQSxLQUFLO0FBQUEsSUFDSCxNQUFNLEtBQUssS0FBSyxLQUFLO0FBQ25CLFlBQU0sTUFBTSxJQUFJO0FBQ2hCLFlBQU0sU0FBUyxJQUFJO0FBQ25CLFVBQUksV0FBVyxFQUFHLFFBQU8sSUFBSSxRQUFRLFlBQVksUUFBUSxLQUFLLElBQUksUUFBUSxXQUFXO0FBRXJGLFlBQU1BLFNBQVEsSUFBSSxLQUFLLCtCQUErQix5QkFBeUI7QUFDL0UsVUFBSSxVQUFVLElBQUksTUFBTSxJQUFJLENBQUMsRUFBRSxDQUFDLEdBQUcsR0FBRztBQUN0QyxVQUFJLFlBQVksSUFBSSxNQUFNLElBQUksQ0FBQyxFQUFFLENBQUMsR0FBRyxHQUFHO0FBQ3hDLGVBQVMsSUFBSSxHQUFHLElBQUksUUFBUSxLQUFLO0FBQy9CLGNBQU0sSUFBSSxJQUFJLENBQUM7QUFDZixrQkFBVUEsT0FBTSxLQUFLLEtBQUssU0FBUyxFQUFFLENBQUMsR0FBRyx1QkFBdUI7QUFDaEUsb0JBQVlBLE9BQU0sS0FBSyxLQUFLLFdBQVcsRUFBRSxDQUFDLEdBQUcseUJBQXlCO0FBQUEsTUFDeEU7QUFDQSxhQUFPLElBQUksU0FBUyxXQUFXLFNBQVMsU0FBUztBQUFBLElBQ25EO0FBQUEsSUFDQSxTQUFTLElBQUksS0FBSyxLQUFLO0FBQ3JCLFlBQU0sYUFBYSxJQUFJO0FBQ3ZCLFlBQU0sTUFBTSxXQUFXO0FBQ3ZCLFlBQU0sVUFBVSxJQUFJLE1BQU0sR0FBRztBQUM3QixVQUFJO0FBQ0osZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDNUIsY0FBTSxJQUFJLFdBQVcsQ0FBQztBQUN0QixjQUFNLElBQUksR0FBRyxJQUFJLEVBQUUsQ0FBQyxHQUFHLEdBQUc7QUFDMUIsY0FBTSxJQUFJLEdBQUcsSUFBSSxFQUFFLENBQUMsR0FBRyxHQUFHO0FBQzFCLFlBQUksYUFBYSxXQUFXLGFBQWEsU0FBUztBQUNoRCxrQkFBUSxDQUFDLElBQUksUUFBUSxJQUFJLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDL0Isb0JBQVU7QUFBQSxRQUNaLE9BQU87QUFDTCxrQkFBUSxDQUFDLElBQUksQ0FBQyxHQUFHLENBQUM7QUFBQSxRQUNwQjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLE1BQU8sUUFBTyxRQUFRLElBQUksT0FBTyxFQUFFLEtBQUssZUFBZTtBQUMzRCxhQUFPLGdCQUFnQixPQUFPO0FBQUEsSUFDaEM7QUFBQSxFQUNGO0FBQUEsRUFDQSxlQUFlO0FBQUEsSUFDYixNQUFNLEtBQUssS0FBSyxLQUFLO0FBQ25CLFlBQU0sT0FBTyxJQUFJO0FBQ2pCLFdBQUssVUFBVSxJQUNaLGlCQUFpQixLQUFLLGFBQWEseUJBQXlCLEtBQUssS0FBSyxVQUFVLEdBQUcsQ0FBQyxFQUNwRixZQUFZLElBQUksTUFBTSxLQUFLLE1BQU0sR0FBRyxDQUFDO0FBRXhDLFlBQU0sV0FBVyxJQUFJLE1BQU0sS0FBSyxNQUFNLEtBQUssT0FBTztBQUNsRCxZQUFNLFVBQVUsS0FBSyxpQkFBaUIsbUJBQW1CO0FBQ3pELFVBQUksU0FBUyxXQUFXLEtBQUssVUFBVSxPQUFPLE9BQU87QUFDckQsVUFBSSxLQUFLLFNBQVMsYUFBYyxRQUFPLElBQUk7QUFDM0MsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUNBLFNBQVMsSUFBSSxLQUFLLEtBQUs7QUFDckIsYUFBTyxJQUFJLE9BQU8sR0FBRyxJQUFJLElBQUksS0FBSyxVQUFVLEdBQUcsR0FBRyxJQUFJLE1BQU0sSUFBSSxHQUFHO0FBQUEsSUFDckU7QUFBQSxFQUNGO0FBQUEsRUFDQSxXQUFXO0FBQUEsSUFDVCxNQUFNLE1BQU0sTUFBTSxLQUFLO0FBQ3JCLGFBQU8sSUFBSTtBQUFBLElBQ2I7QUFBQSxJQUNBLFNBQVMsS0FBSyxNQUFNLEtBQUs7QUFDdkIsYUFBTyxJQUFJO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNQLE1BQU0sTUFBTSxNQUFNLEtBQUs7QUFDckIsYUFBTyxJQUFJO0FBQUEsSUFDYjtBQUFBLElBQ0EsU0FBUyxLQUFLLE1BQU0sS0FBSztBQUN2QixhQUFRLElBQUksYUFBYTtBQUFBLElBQzNCO0FBQUEsRUFDRjtBQUFBLEVBQ0EsVUFBVTtBQUFBLElBQ1IsTUFBTSxLQUFLLEtBQUssS0FBSztBQUNuQixZQUFNQyxZQUFXLElBQUk7QUFDckIsWUFBTSxXQUFXLElBQUksTUFBTSxJQUFJLE1BQU0sR0FBRztBQUN4QyxVQUFJLENBQUMsSUFBSSxLQUFLLFdBQVksS0FBSSxRQUFRLFlBQVksVUFBVSxTQUFTLFlBQVk7QUFDakYsVUFBSUEsVUFBUyxTQUFTLFVBQVVBLFVBQVMsVUFBVSxTQUFTLFFBQVMsUUFBT0E7QUFDNUUsYUFBTyxJQUFJLFNBQVMsWUFBWSxRQUFRO0FBQUEsSUFDMUM7QUFBQSxJQUNBLGFBQWEsSUFBSSxLQUFLLEtBQUs7QUFDekIsYUFBUSxJQUFJLFVBQVUsS0FBSyxHQUFHLElBQUksSUFBSSxNQUFNLEdBQUcsQ0FBQyxHQUFHLElBQUk7QUFBQSxJQUN6RDtBQUFBLElBQ0EsU0FBUyxJQUFJLEtBQUssS0FBSztBQUNyQixZQUFNLE1BQU0sSUFBSTtBQUNoQixZQUFNLEtBQUssR0FBRyxJQUFJLElBQUksTUFBTSxHQUFHO0FBQy9CLFVBQUksY0FBYyxRQUFTLFFBQU8sR0FBRyxLQUFLLENBQUMsT0FBTyxJQUFJLEtBQUssRUFBRSxLQUFLLEdBQUc7QUFDckUsVUFBSSxLQUFLLEVBQUU7QUFDWCxhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE1BQU07QUFBQSxJQUNKLE9BQU87QUFBQSxJQUNQLE1BQU0sS0FBSyxLQUFLLEtBQUs7QUFDbkIsWUFBTSxVQUFXLElBQUksWUFBWSxJQUFJLEtBQUssQ0FBQztBQUMzQyxZQUFNLFVBQVcsSUFBSSxPQUFPLElBQUksS0FBSyxDQUFDO0FBQ3RDLFlBQU0sV0FBWSxJQUFJLFFBQVEsSUFBSSxLQUFLLENBQUM7QUFDeEMsWUFBTSxXQUFXLElBQUksTUFBTSxTQUFTLEdBQUc7QUFDdkMsVUFBSSxDQUFDLFNBQVMsWUFBWSxHQUFHO0FBQzNCLGNBQU0sSUFBSTtBQUFBLFVBQ1I7QUFBQSxVQUNBLEdBQUcsUUFBUSxLQUFLLFNBQVMsZ0NBQWdDLFVBQVUsSUFBSSxXQUFXLFFBQVEsQ0FBQztBQUFBLFVBQzNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLFdBQVcsSUFBSSxNQUFNLFNBQVMsR0FBRztBQUN2QyxZQUFNLFlBQVksSUFBSSxNQUFNLFVBQVUsR0FBRztBQUN6QyxZQUFNLFVBQVUsU0FBUyxNQUFNLElBQUksVUFBVSxTQUFTO0FBRXRELFVBQUksU0FBUyxXQUFXLFNBQVMsT0FBTyxhQUFhO0FBQ3JELFVBQUksUUFBUyxRQUFPO0FBRXBCLFlBQU0sSUFBSTtBQUFBLFFBQ1I7QUFBQSxRQUNBLGtEQUFrRCxJQUFJO0FBQUEsVUFDcEQ7QUFBQSxRQUNGLENBQUMsVUFBVSxJQUFJLFdBQVcsU0FBUyxDQUFDO0FBQUEsUUFDcEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0EsU0FBUyxJQUFJLEtBQUssS0FBSztBQUNyQixhQUFPLElBQUksT0FBTyxHQUFHLElBQUksSUFBSSxXQUFXLEdBQUcsR0FBRyxJQUFJLEtBQUssR0FBRztBQUFBLElBQzVEO0FBQUEsRUFDRjtBQUFBLEVBQ0EsTUFBTTtBQUFBLElBQ0osT0FBTztBQUFBLElBQ1AsU0FBUyxJQUFJLEtBQUssS0FBSztBQUNyQixZQUFNLElBQUksR0FBRyxRQUFRLElBQUksTUFBTSxHQUFHO0FBQ2xDLFVBQUksTUFBTSxLQUFNLFFBQU87QUFDdkIsVUFBSSxNQUFNLE9BQU87QUFDZixjQUFNLFFBQVEsR0FBRyxJQUFJLElBQUksT0FBTyxHQUFHO0FBQ25DLFlBQUksT0FBTyxVQUFVLFVBQVcsUUFBTztBQUN2QyxlQUFPLFdBQVcsTUFBTSxJQUFJLEtBQUssR0FBRyxLQUFLO0FBQUEsTUFDM0M7QUFDQSxVQUFJLGFBQWE7QUFDZixlQUFPLEVBQUU7QUFBQSxVQUFLLENBQUMsT0FDYixPQUFPLE9BQU8sS0FBSyxXQUFXLE1BQU0sSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxRQUN6RTtBQUNGLGFBQU8sV0FBVyxNQUFNLElBQUksS0FBSyxHQUFHLEdBQUcsSUFBSSxJQUFJLE9BQU8sR0FBRyxDQUFDO0FBQUEsSUFDNUQ7QUFBQSxFQUNGO0FBQUEsRUFDQSxNQUFNO0FBQUEsSUFDSixPQUFPO0FBQUEsSUFDUCxTQUFTLElBQUksS0FBSyxLQUFLO0FBQ3JCLFlBQU0sSUFBSSxHQUFHLFFBQVEsSUFBSSxNQUFNLEdBQUc7QUFDbEMsVUFBSSxNQUFNLE1BQU8sUUFBTztBQUN4QixVQUFJLE1BQU0sTUFBTTtBQUNkLGNBQU0sUUFBUSxHQUFHLElBQUksSUFBSSxPQUFPLEdBQUc7QUFDbkMsWUFBSSxPQUFPLFVBQVUsVUFBVyxRQUFPO0FBQ3ZDLGVBQU8sV0FBVyxPQUFPLElBQUksS0FBSyxHQUFHLEtBQUs7QUFBQSxNQUM1QztBQUNBLFVBQUksYUFBYTtBQUNmLGVBQU8sRUFBRTtBQUFBLFVBQUssQ0FBQyxPQUNiLE9BQU8sUUFBUSxLQUFLLFdBQVcsT0FBTyxJQUFJLEtBQUssSUFBSSxHQUFHLElBQUksSUFBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzNFO0FBQ0YsYUFBTyxXQUFXLE9BQU8sSUFBSSxLQUFLLEdBQUcsR0FBRyxJQUFJLElBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxJQUM3RDtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE1BQU0sRUFBQyxPQUFPLFlBQVksT0FBTyxZQUFZLFVBQVUsY0FBYTtBQUFBLEVBQ3BFLE1BQU0sRUFBQyxPQUFPLGNBQWMsT0FBTyxZQUFZLFVBQVUsY0FBYTtBQUN4RTtBQUVBLElBQU0sa0JBQWtCLENBQUMsTUFBTSxNQUFNLE1BQU0sS0FBSyxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssTUFBTSxLQUFLLElBQUk7QUFDeEYsV0FBVyxNQUFNLGdCQUFpQixXQUFVLEVBQUUsSUFBSSxFQUFDLE9BQU8sYUFBYSxVQUFVLGVBQWM7QUFDL0YsV0FBVyxNQUFNLFFBQVEsU0FBUyxHQUFHO0FBQ25DLFFBQU0sTUFBTSxVQUFVLEVBQUU7QUFDeEIsTUFBSSxPQUFPO0FBQ1gsTUFBSSxJQUFJLE1BQU8sV0FBVSxJQUFJLEtBQUssSUFBSTtBQUN4Qzs7O0FDdnhCQSxJQUFNLFdBQVcsQ0FBQyxNQUFNO0FBRXhCLFNBQVMsaUJBQWlCLE1BQU0sU0FBUztBQUN2QyxNQUFJLEtBQUssT0FBTyxLQUFNLFFBQU8sS0FBSztBQUNsQyxRQUFNLFdBQVcsMEJBQTBCLFNBQVMsSUFBSTtBQUMxRDtBQUVBLFNBQVMsa0JBQWtCLFdBQVc7QUFDcEMsUUFBTSxlQUFlLFlBQVksZ0NBQWdDO0FBQ2pFLFFBQU0sYUFBYSxHQUFHLFlBQVk7QUFDbEMsUUFBTSxRQUFRLEdBQUcsWUFBWTtBQUU3QixTQUFPLENBQUMsRUFBQyxNQUFNLFVBQVUsS0FBSyxRQUFPLE1BQU07QUFDekMsVUFBTSxDQUFDLFNBQVMsV0FBVyxTQUFTLElBQUksWUFBWSxPQUFPLENBQUMsS0FBSyxDQUFDLEdBQUcsTUFBTSxLQUFLLENBQUMsQ0FBQztBQUVsRixRQUFJLE9BQU8sVUFBVSxNQUFNLFVBQUksVUFBVSxTQUFTO0FBQ2xELFFBQUksV0FBVztBQUNiLFlBQU0sWUFBWSxVQUFVLE1BQU0sVUFBSSxTQUFTO0FBQy9DLGFBQU8sVUFBVSxNQUFNLFVBQUksU0FBUyxDQUFDLFVBQVUsUUFBUSxTQUFTLEtBQUssR0FBRyxNQUFNLFNBQVMsQ0FBQztBQUFBLElBQzFGO0FBRUEsV0FBTztBQUFBLE1BQ0wsU0FBUyxRQUFRLE1BQU0sVUFBSSxlQUFlO0FBQUEsUUFDeEMsZ0JBQWdCO0FBQUEsUUFDaEIsVUFBVTtBQUFBLFFBQ1YsYUFBYSxpQkFBaUIsU0FBUyxVQUFVO0FBQUEsUUFDakQsTUFBTSxRQUFRLE1BQU0sVUFBSSxNQUFNLENBQUMsQ0FBQztBQUFBLFFBQ2hDO0FBQUEsUUFDQSxRQUFRO0FBQUEsTUFDVixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFDRjtBQUVBLFNBQVMsdUJBQXVCO0FBQzlCLFFBQU0sZUFBZTtBQUNyQixRQUFNLGFBQWEsR0FBRyxZQUFZO0FBQ2xDLFFBQU0sUUFBUSxHQUFHLFlBQVk7QUFFN0IsU0FBTyxDQUFDLEVBQUMsTUFBTSxVQUFVLEtBQUssUUFBTyxNQUFNO0FBQ3pDLFVBQU0sY0FBYyxpQkFBaUIsS0FBSyxDQUFDLEdBQUcsVUFBVTtBQUN4RCxVQUFNLFlBQVksUUFBUSxNQUFNLFVBQUksU0FBUztBQUM3QyxVQUFNLFlBQVksS0FBSyxDQUFDLEVBQUUsUUFBUSxTQUFTLEtBQUs7QUFDaEQsVUFBTSxhQUFhLFFBQVEsTUFBTSxVQUFJLFVBQVUsUUFBUSxNQUFNLFVBQUksSUFBSSxXQUFXLENBQUM7QUFDakYsVUFBTSxPQUFPLFVBQVUsTUFBTSxVQUFJLFNBQVMsQ0FBQyxXQUFXLFlBQVksU0FBUyxDQUFDO0FBRTVFLFdBQU87QUFBQSxNQUNMLFNBQVMsUUFBUSxNQUFNLFVBQUksZUFBZTtBQUFBLFFBQ3hDLGdCQUFnQjtBQUFBLFFBQ2hCLFVBQVU7QUFBQSxRQUNWO0FBQUEsUUFDQSxNQUFNLFFBQVEsTUFBTSxVQUFJLE1BQU0sQ0FBQyxDQUFDO0FBQUEsUUFDaEM7QUFBQSxRQUNBLFFBQVE7QUFBQSxNQUNWLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUNGO0FBRUEsU0FBUyx5QkFBeUIsTUFBTTtBQUN0QyxRQUFNLGFBQWEsR0FBRyxLQUFLLElBQUk7QUFDL0IsUUFBTSxRQUFRLEdBQUcsS0FBSyxJQUFJO0FBQzFCLFNBQU8sQ0FBQyxFQUFDLE1BQU0sVUFBVSxLQUFLLFFBQU8sTUFBTTtBQUN6QyxVQUFNLFlBQVksS0FBSyxDQUFDLEVBQUUsUUFBUSxTQUFTLEtBQUs7QUFDaEQsVUFBTSxZQUFZLEtBQUssVUFBVSxFQUFDLE1BQU0sS0FBSyxTQUFTLFdBQVcsS0FBSSxDQUFDO0FBRXRFLFdBQU87QUFBQSxNQUNMLFNBQVMsUUFBUSxNQUFNLFVBQUksZUFBZTtBQUFBLFFBQ3hDLE1BQU07QUFBQSxRQUNOLGdCQUFnQixLQUFLLGtCQUFrQjtBQUFBLFFBQ3ZDLFVBQVU7QUFBQSxRQUNWLGFBQWEsaUJBQWlCLEtBQUssQ0FBQyxHQUFHLFVBQVU7QUFBQSxRQUNqRCxNQUFNLFVBQVU7QUFBQSxRQUNoQixXQUFXLFVBQVU7QUFBQSxRQUNyQixNQUFNLFVBQVU7QUFBQSxRQUNoQixRQUFRLFVBQVUsVUFBVTtBQUFBLE1BQzlCLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUNGO0FBRUEsU0FBUyxvQkFBb0I7QUFDM0IsUUFBTSxxQkFBcUI7QUFFM0IsV0FBU0MsVUFBUyxJQUFJLE9BQU8sS0FBSztBQUNoQyxVQUFNLFFBQVEsTUFBTTtBQUNwQixRQUFJLElBQUksTUFBTTtBQUNkLFFBQUksTUFBTSxHQUFHLElBQUksTUFBTSxFQUFFLENBQUMsR0FBRyxHQUFHO0FBQ2hDLFFBQUk7QUFDSixXQUFPLEtBQUs7QUFDVixZQUFNLE9BQU8sTUFBTSxDQUFDO0FBQ3BCLFVBQUksS0FBSyxPQUFPLEtBQU0sdUJBQXNCO0FBQzVDLFlBQU0sR0FBRyxVQUFVLEdBQUcsRUFBRSxVQUFVLEtBQUssS0FBSyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUU7QUFDN0QsVUFBSSxRQUFRLE9BQVc7QUFDdkIsVUFBSSxFQUFFLENBQUMscUJBQXFCLEtBQUssS0FBSyxPQUFPLEtBQU07QUFDbkQsWUFBTSxnQkFBZ0IsZUFBZSxnQkFBZ0IsS0FBSyxLQUFLLENBQUMsQ0FBQyxJQUFJLElBQUk7QUFBQSxJQUMzRTtBQUNBLFdBQU8sUUFBUTtBQUFBLEVBQ2pCO0FBRUEsV0FBUyxVQUFVLFNBQVMsT0FBTyxLQUFLO0FBQ3RDLFFBQUksT0FBTyxNQUFNLEtBQUssQ0FBQztBQUN2QixRQUFJLEtBQUssT0FBTyxJQUFLLE9BQU0sUUFBUSxZQUFZLDBCQUEwQixvQkFBb0IsSUFBSTtBQUNqRyxRQUFJLENBQUMsTUFBTSxlQUFlO0FBQ3hCLFlBQU0sUUFBUSxDQUFDO0FBQ2YsYUFBTyxLQUFLLE9BQU8sT0FBTyxLQUFLLE9BQU8sS0FBTSxRQUFPLE1BQU0sS0FBSyxJQUFJLEtBQUssS0FBSyxLQUFLLENBQUM7QUFDbEYsVUFBSSxLQUFLLE9BQU8sS0FBTSxPQUFNLFFBQVEsWUFBWSwwQkFBMEIsb0JBQW9CLElBQUk7QUFDbEcsY0FBUSxNQUFNLE1BQU0sR0FBRztBQUN2QixZQUFNLEtBQUssSUFBSTtBQUNmLFlBQU0sZ0JBQWdCO0FBQUEsSUFDeEI7QUFDQSxXQUFPLFFBQVEsUUFBUSxNQUFNO0FBQUEsRUFDL0I7QUFFQSxTQUFPLFNBQVUsRUFBQyxLQUFJLEdBQUc7QUFDdkIsV0FBTyxFQUFDLE1BQU0sVUFBQUEsV0FBVSxXQUFXLE9BQU8sTUFBSztBQUFBLEVBQ2pEO0FBQ0Y7QUFFTyxTQUFTLGVBQWUsVUFBVTtBQUN2QyxRQUFNLG1CQUFtQixDQUFDLEtBQUssWUFBWSxTQUFTLHlCQUF5QixLQUFLLE9BQU87QUFFekYsbUJBQWlCLGtCQUFrQixrQkFBa0IsQ0FBQztBQUV0RDtBQUFBLElBQ0U7QUFBQSxJQUNBLHlCQUF5QjtBQUFBLE1BQ3ZCLE1BQU07QUFBQSxNQUNOLFVBQVUsRUFBQyxLQUFLLFNBQVMsV0FBVyxLQUFJLEdBQUc7QUFDekMsZUFBTztBQUFBLFVBQ0wsTUFBTSxRQUFRLE1BQU0sVUFBSSxPQUFPLElBQUk7QUFBQSxVQUNuQyxXQUFXO0FBQUEsVUFDWCxNQUFNLFVBQVUsTUFBTSxVQUFJLFNBQVM7QUFBQSxZQUNqQztBQUFBLFlBQ0EsVUFBVSxNQUFNLFVBQUksT0FBTyxJQUFJO0FBQUEsWUFDL0IsVUFBVSxNQUFNLFVBQUksT0FBTyxLQUFLO0FBQUEsVUFDbEMsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUVBO0FBQUEsSUFDRTtBQUFBLElBQ0EseUJBQXlCO0FBQUEsTUFDdkIsTUFBTTtBQUFBLE1BQ04sVUFBVSxNQUFNO0FBQ2QsZUFBTyxDQUFDO0FBQUEsTUFDVjtBQUFBLE1BQ0EsVUFBVSxFQUFDLEtBQUssU0FBUyxXQUFXLEtBQUksR0FBRztBQUN6QyxlQUFPO0FBQUEsVUFDTCxNQUFNLFFBQVEsTUFBTSxVQUFJLE9BQU8sS0FBSztBQUFBLFVBQ3BDLFdBQVcsS0FBSztBQUFBLFVBQ2hCLE1BQU0sVUFBVSxNQUFNLFVBQUksU0FBUztBQUFBLFlBQ2pDO0FBQUEsWUFDQSxVQUFVLE1BQU0sVUFBSSxPQUFPLElBQUk7QUFBQSxZQUMvQixVQUFVLE1BQU0sVUFBSSxPQUFPLEtBQUs7QUFBQSxVQUNsQyxDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0Y7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBRUE7QUFBQSxJQUNFO0FBQUEsSUFDQSx5QkFBeUI7QUFBQSxNQUN2QixNQUFNO0FBQUEsTUFDTixnQkFBZ0I7QUFBQSxNQUNoQixPQUFPLE1BQU07QUFDWCxlQUFPLFNBQVM7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsVUFBVSxFQUFDLEtBQUssU0FBUyxXQUFXLEtBQUksR0FBRztBQUN6QyxjQUFNLFlBQVksUUFBUSxNQUFNLFVBQUksU0FBUztBQUM3QyxlQUFPO0FBQUEsVUFDTCxNQUFNLFFBQVEsTUFBTSxVQUFJLE9BQU8sQ0FBQztBQUFBLFVBQ2hDLE1BQU0sVUFBVSxNQUFNLFVBQUksU0FBUyxDQUFDLFdBQVcsUUFBUSxNQUFNLFVBQUksT0FBTyxHQUFHLFNBQVMsQ0FBQztBQUFBLFVBQ3JGLFFBQVEsS0FBSztBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUVBLG1CQUFpQixpQ0FBaUMsa0JBQWtCLEtBQUssQ0FBQztBQUMxRSxtQkFBaUIsc0NBQXNDLGtCQUFrQixJQUFJLENBQUM7QUFDOUUsbUJBQWlCLG9DQUFvQyxxQkFBcUIsQ0FBQztBQUFBLEVBRTNFLE1BQU0sYUFBYTtBQUFBLEVBQUM7QUFDcEIsUUFBTSxlQUFlLElBQUksYUFBYTtBQUN0QyxXQUFTLGFBQWEsZ0JBQWdCLFlBQVk7QUFDbEQsV0FBUyxpQkFBaUIsT0FBTyxnQkFBZ0IsWUFBWTtBQUU3RCxXQUFTLGNBQWMsU0FBUyxHQUFHLEtBQUs7QUFDdEMsTUFBRSxVQUFVLElBQUksaUJBQWlCLEVBQUUsS0FBSyxRQUFRLE1BQU0sRUFBRSxLQUFLLEdBQUcsQ0FBQztBQUNqRSxVQUFNLE9BQU8sUUFBUSxNQUFNLEVBQUUsS0FBSyxFQUFFLE9BQU87QUFDM0MsUUFBSSxFQUFFLElBQUksY0FBYyxFQUFFLElBQUksV0FBWSxRQUFPO0FBQ2pELE1BQUUsSUFBSSxRQUFRLFNBQVMsS0FBSztBQUM1QixNQUFFLFdBQVc7QUFDYixXQUFPO0FBQUEsRUFDVDtBQUVBLFdBQVMscUJBQXFCLElBQUksS0FBSyxTQUFTLEtBQUssWUFBWTtBQUMvRCxVQUFNLE1BQU0sR0FBRyxJQUFJLEtBQU0sTUFBTSxRQUFRLE1BQU0sR0FBRyxFQUFFLGFBQWEsWUFBWSxFQUFFLENBQUU7QUFDL0UsUUFBSSxlQUFlLFdBQVcsUUFBUSxRQUFTLEtBQUksUUFBUTtBQUMzRCxXQUFPO0FBQUEsRUFDVDtBQUVBLFdBQVMsYUFBYSxJQUFJLEVBQUMsS0FBSyxLQUFLLFFBQU8sR0FBRyxLQUFLO0FBQ2xELFVBQU0sSUFBSSxHQUFHLElBQUksS0FBSyxHQUFHO0FBQ3pCLFFBQUksYUFBYSxRQUFTLFFBQU8sRUFBRSxLQUFLLENBQUMsT0FBTyxxQkFBcUIsSUFBSSxLQUFLLFNBQVMsS0FBSyxFQUFFLENBQUM7QUFDL0YsV0FBTyxxQkFBcUIsSUFBSSxLQUFLLFNBQVMsS0FBSyxDQUFDO0FBQUEsRUFDdEQ7QUFFQSxXQUFTLGlCQUFpQixJQUFJLEVBQUMsS0FBSyxLQUFLLFFBQU8sR0FBRyxLQUFLO0FBQ3RELFdBQU8sR0FBRyxJQUFJLEtBQUssUUFBUSxNQUFNLEdBQUcsRUFBRSxhQUFhLEdBQUcsSUFBSSxLQUFLLEdBQUcsR0FBRyxFQUFFLENBQUM7QUFBQSxFQUMxRTtBQUVBLG1CQUFpQix5Q0FBeUMsQ0FBQyxFQUFDLEtBQUssS0FBSSxNQUFNO0FBQ3pFLFdBQU87QUFBQSxNQUNMO0FBQUEsTUFDQSxLQUFLLGlCQUFpQixLQUFLLENBQUMsR0FBRywyQkFBMkI7QUFBQSxNQUMxRCxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ1gsS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxJQUNaO0FBQUEsRUFDRixDQUFDO0FBQ0g7OztBQ2pPTyxTQUFTLGtCQUFrQixVQUFVO0FBQzFDLFFBQU0sZ0JBQWdCLENBQUMsSUFBSSxHQUFHLEdBQUcsUUFBUSxTQUFTLGNBQWMsSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLO0FBQ3BGLFFBQU0saUJBQWlCLENBQUMsR0FBRyxJQUFJLEdBQUcsR0FBRyxRQUFRLFNBQVMsZUFBZSxHQUFHLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSztBQUU1RixXQUFTLGNBQWMsR0FBRyxLQUFLO0FBQzdCLFFBQUksS0FBSyxXQUFXLEtBQUssUUFBUyxRQUFPO0FBQ3pDLFVBQU0sZ0JBQWdCLG9CQUFvQixxQkFBcUIsQ0FBQyxJQUFJLEdBQUc7QUFBQSxFQUN6RTtBQUVBLFdBQVMsb0JBQW9CLEtBQUs7QUFDaEMsVUFBTSxnQkFBZ0Isb0JBQW9CLG9CQUFvQixHQUFHO0FBQUEsRUFDbkU7QUFFQSxXQUFTLGtCQUFrQixLQUFLO0FBQzlCLFVBQU0sZ0JBQWdCLGtCQUFrQixrQkFBa0IsR0FBRztBQUFBLEVBQy9EO0FBRUEsZ0JBQWMsS0FBSyxRQUFRLENBQUMsTUFBTSxDQUFDLENBQUM7QUFDcEMsZ0JBQWMsS0FBSyxPQUFPLENBQUMsTUFBTSxDQUFDLENBQUM7QUFDbkMsaUJBQWUsWUFBWSxNQUFNLFVBQVUsQ0FBQyxHQUFHLE1BQU0sS0FBSyxDQUFDO0FBQzNELGlCQUFlLFlBQVksTUFBTSxRQUFRLENBQUMsR0FBRyxNQUFNLEtBQUssRUFBRSxRQUFRLENBQUM7QUFDbkUsaUJBQWUsT0FBTyxLQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsUUFBUSxjQUFjLElBQUksR0FBRyxHQUFHLENBQUM7QUFDMUUsaUJBQWUsT0FBTyxLQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsUUFBUSxjQUFjLElBQUksR0FBRyxHQUFHLENBQUM7QUFDMUUsaUJBQWUsT0FBTyxLQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsUUFBUSxjQUFjLElBQUksR0FBRyxHQUFHLENBQUM7QUFDMUUsaUJBQWUsT0FBTyxLQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsUUFBUTtBQUMvQyxRQUFJLE1BQU0sU0FBVSxRQUFPLG9CQUFvQixHQUFHO0FBQ2xELFdBQU8sSUFBSTtBQUFBLEVBQ2IsQ0FBQztBQUNELGlCQUFlLE9BQU8sS0FBSyxPQUFPLENBQUMsR0FBRyxHQUFHLFFBQVE7QUFDL0MsUUFBSSxNQUFNLFNBQVUsUUFBTyxrQkFBa0IsR0FBRztBQUNoRCxXQUFPLElBQUk7QUFBQSxFQUNiLENBQUM7QUFFRCxnQkFBYyxLQUFLLFVBQVUsQ0FBQyxNQUFNLENBQUMsQ0FBQztBQUN0QyxpQkFBZSxVQUFVLEtBQUssVUFBVSxDQUFDLEdBQUcsTUFBTSxJQUFJLENBQUM7QUFDdkQsaUJBQWUsVUFBVSxLQUFLLFVBQVUsQ0FBQyxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQ3ZELGlCQUFlLFVBQVUsS0FBSyxVQUFVLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQztBQUN2RCxpQkFBZSxVQUFVLEtBQUssVUFBVSxDQUFDLEdBQUcsTUFBTSxJQUFJLENBQUM7QUFFdkQsaUJBQWUsVUFBVSxLQUFLLFVBQVUsQ0FBQyxHQUFHLE1BQU0sSUFBSSxDQUFDO0FBQ3ZELGlCQUFlLFdBQVcsS0FBSyxXQUFXLENBQUMsR0FBRyxNQUFNLENBQUMsR0FBRyxHQUFHLEdBQUcsQ0FBQyxDQUFDO0FBQ2hFLGlCQUFlLFNBQVMsS0FBSyxTQUFTLENBQUMsR0FBRyxNQUFNO0FBQzlDLFFBQUksQ0FBQyxFQUFFLE9BQVEsUUFBTztBQUN0QixRQUFJLENBQUMsRUFBRSxPQUFRLFFBQU87QUFFdEIsVUFBTSxTQUFTLElBQUksV0FBVyxFQUFFLFNBQVMsRUFBRSxNQUFNO0FBQ2pELFdBQU8sSUFBSSxHQUFHLENBQUM7QUFDZixXQUFPLElBQUksR0FBRyxFQUFFLE1BQU07QUFDdEIsV0FBTztBQUFBLEVBQ1QsQ0FBQztBQUVELFFBQU0sTUFBTTtBQUNaLGlCQUFlLEtBQUssS0FBSyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsWUFBWSxDQUFDLENBQUM7QUFDeEQsaUJBQWUsS0FBSyxLQUFLLEtBQUssQ0FBQyxHQUFHLE1BQU0sRUFBRSxpQkFBaUIsQ0FBQyxDQUFDO0FBQzdELGlCQUFlLEtBQUssTUFBTSxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsWUFBWSxFQUFFLFdBQVcsRUFBRSxVQUFVLEVBQUUsS0FBSztBQUV2RixRQUFNLE1BQU07QUFDWixpQkFBZSxLQUFLLE1BQU0sS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLFFBQVEsTUFBTSxFQUFFLFFBQVEsQ0FBQztBQUNwRSxpQkFBZSxLQUFLLEtBQUssS0FBSyxDQUFDLEdBQUcsTUFBTSxTQUFTLGlCQUFpQixFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQyxHQUFHLEdBQUc7QUFDakcsaUJBQWUsS0FBSyxLQUFLLEtBQUssQ0FBQyxHQUFHLE1BQU0sRUFBRSxrQkFBa0IsQ0FBQyxDQUFDO0FBQzlELGlCQUFlLEtBQUssS0FBSyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsZ0JBQWdCLENBQUMsQ0FBQztBQUM1RCxpQkFBZSxLQUFLLEtBQUssS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLGdCQUFnQixDQUFDLENBQUM7QUFFNUQsV0FBUyxhQUFhLE9BQU8sTUFBTSxLQUFLLElBQUk7QUFDMUMsUUFBSSxnQkFBZ0IsT0FBTyxLQUFLLElBQUksS0FBSyxFQUFHLFFBQU87QUFDbkQsZUFBVyxLQUFLLEtBQU0sS0FBSSxRQUFRLE9BQU8sR0FBRyxLQUFLLEVBQUUsRUFBRyxRQUFPO0FBQzdELFdBQU87QUFBQSxFQUNUO0FBRUEsV0FBUyxZQUFZLEdBQUcsR0FBRztBQUN6QixRQUFJLGFBQWEsSUFBSyxRQUFPLEVBQUUsSUFBSSxDQUFDLE1BQU07QUFDMUMsV0FBTyxPQUFPLEdBQUcsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxNQUFNLFNBQVk7QUFBQSxFQUM3QztBQUVBLFdBQVMsZUFBZSxPQUFPLE1BQU0sS0FBSyxJQUFJO0FBQzVDLFdBQU8sYUFBYSxPQUFPLE1BQU0sS0FBSyxFQUFFO0FBQUEsRUFDMUM7QUFFQSxpQkFBZSxLQUFLLE1BQU0sV0FBVyxjQUFjO0FBQ25ELGlCQUFlLEtBQUssTUFBTSxhQUFhLFdBQVc7QUFFbEQsYUFBVyxLQUFLLENBQUMsUUFBUSxRQUFRLFFBQVEsVUFBVSxPQUFPLFFBQVEsR0FBRztBQUNuRSxtQkFBZSxHQUFHLE1BQU0sR0FBRyxDQUFDLEdBQUcsTUFBTSxNQUFNLENBQUM7QUFBQSxFQUM5QztBQUVBLGlCQUFlLFNBQVMsTUFBTSxTQUFTLENBQUMsR0FBRyxNQUFNO0FBQy9DLFFBQUksTUFBTSxFQUFHLFFBQU87QUFFcEIsUUFBSSxJQUFJLEVBQUU7QUFDVixRQUFJLE1BQU0sRUFBRSxPQUFRLFFBQU87QUFDM0IsV0FBTyxJQUFLLEtBQUksRUFBRSxDQUFDLE1BQU0sRUFBRSxDQUFDLEVBQUcsUUFBTztBQUN0QyxXQUFPO0FBQUEsRUFDVCxDQUFDO0FBRUQsaUJBQWUsV0FBVyxNQUFNLFdBQVcsQ0FBQyxHQUFHLEdBQUcsS0FBSyxPQUFPO0FBQzVELFFBQUksTUFBTSxFQUFHLFFBQU87QUFFcEIsUUFBSSxRQUFRLENBQUMsS0FBSyxRQUFRLENBQUMsR0FBRztBQUM1QixZQUFNLFNBQVMsRUFBRTtBQUNqQixVQUFJLFdBQVcsRUFBRSxPQUFRLFFBQU87QUFDaEMsZUFBUyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDL0IsWUFBSSxDQUFDLFFBQVEsRUFBRSxDQUFDLEdBQUcsRUFBRSxDQUFDLEdBQUcsS0FBSyxFQUFFLEVBQUcsUUFBTztBQUFBLE1BQzVDO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFFQSxRQUFJLGFBQWEsT0FBTyxhQUFhLEtBQUs7QUFDeEMsVUFBSSxFQUFFLFNBQVMsRUFBRSxLQUFNLFFBQU87QUFDOUIsaUJBQVcsU0FBUyxFQUFHLEtBQUksQ0FBQyxFQUFFLElBQUksS0FBSyxFQUFHLFFBQU87QUFDakQsYUFBTztBQUFBLElBQ1Q7QUFFQSxVQUFNLE1BQU0sYUFBYSxNQUFNLElBQUk7QUFDbkMsVUFBTSxNQUFNLGFBQWEsTUFBTSxJQUFJO0FBQ25DLFFBQUksQ0FBQyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBQzFCLFFBQUksSUFBSSxXQUFXLEtBQUssS0FBTSxRQUFPO0FBQ3JDLGFBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxRQUFRLElBQUssS0FBSSxDQUFDLElBQUksSUFBSSxJQUFJLENBQUMsQ0FBQyxFQUFHLFFBQU87QUFDbEUsV0FBTztBQUFBLEVBQ1QsQ0FBQztBQUVELGlCQUFlLGFBQWEsTUFBTSxhQUFhLENBQUMsR0FBRyxHQUFHLEtBQUssT0FBTztBQUNoRSxRQUFJLE1BQU0sRUFBRyxRQUFPO0FBRXBCLFFBQUksYUFBYSxPQUFPLGFBQWEsS0FBSztBQUN4QyxVQUFJLEVBQUUsU0FBUyxFQUFFLEtBQU0sUUFBTztBQUM5QixpQkFBVyxDQUFDLEtBQUssS0FBSyxLQUFLO0FBQ3pCLFlBQUksRUFBRSxFQUFFLElBQUksR0FBRyxLQUFLLFFBQVEsT0FBTyxFQUFFLElBQUksR0FBRyxHQUFHLEtBQUssRUFBRSxHQUFJLFFBQU87QUFDbkUsYUFBTztBQUFBLElBQ1Q7QUFFQSxRQUFJLGFBQWEsT0FBTyxhQUFhLEtBQUs7QUFDeEMsWUFBTSxNQUFNLGFBQWEsTUFBTSxJQUFJO0FBQ25DLFlBQU0sTUFBTSxhQUFhLE1BQU0sSUFBSTtBQUNuQyxZQUFNLFVBQVUsUUFBUSxHQUFHO0FBQzNCLFVBQUksSUFBSSxTQUFTLFFBQVEsT0FBUSxRQUFPO0FBQ3hDLGlCQUFXLENBQUMsS0FBSyxLQUFLLEtBQUssS0FBSztBQUM5QixZQUFJLEVBQUUsT0FBTyxPQUFPLFFBQVEsT0FBTyxJQUFJLEdBQUcsR0FBRyxLQUFLLEVBQUUsR0FBSSxRQUFPO0FBQUEsTUFDakU7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUVBLFVBQU0sUUFBUSxRQUFRLENBQUM7QUFDdkIsVUFBTSxRQUFRLFFBQVEsQ0FBQztBQUN2QixRQUFJLE1BQU0sV0FBVyxNQUFNLE9BQVEsUUFBTztBQUUxQyxhQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sUUFBUSxLQUFLO0FBQ3JDLFlBQU0sTUFBTSxNQUFNLENBQUM7QUFDbkIsVUFBSSxFQUFFLE9BQU8sS0FBSyxRQUFRLEVBQUUsR0FBRyxHQUFHLEVBQUUsR0FBRyxHQUFHLEtBQUssRUFBRSxHQUFJLFFBQU87QUFBQSxJQUM5RDtBQUNBLFdBQU87QUFBQSxFQUNULENBQUM7QUFFRCxpQkFBZSxRQUFRLE1BQU0sUUFBUSxDQUFDLEdBQUcsTUFBTSxFQUFFLFFBQVEsTUFBTSxFQUFFLFFBQVEsQ0FBQztBQUMxRSxpQkFBZSxhQUFhLE1BQU0sVUFBVSxDQUFDLEdBQUcsTUFBTSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBRXRFLGlCQUFlLFFBQVEsS0FBSyxRQUFRLENBQUMsR0FBRyxNQUFNLElBQUksWUFBWSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQ3hGLGlCQUFlLFFBQVEsS0FBSyxRQUFRLENBQUMsR0FBRyxNQUFNLElBQUksWUFBWSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQ3hGLGlCQUFlLFFBQVEsS0FBSyxRQUFRLENBQUMsR0FBRyxNQUFNLElBQUksWUFBWSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQ3hGLGlCQUFlLFFBQVEsS0FBSyxRQUFRLENBQUMsR0FBRyxHQUFHLFFBQVE7QUFDakQsUUFBSSxFQUFFLFFBQVEsTUFBTSxTQUFVLFFBQU8sb0JBQW9CLEdBQUc7QUFDNUQsV0FBTyxJQUFJLFlBQVksRUFBRSxRQUFRLElBQUksRUFBRSxRQUFRLENBQUM7QUFBQSxFQUNsRCxDQUFDO0FBQ0QsaUJBQWUsUUFBUSxLQUFLLFFBQVEsQ0FBQyxHQUFHLEdBQUcsUUFBUTtBQUNqRCxRQUFJLEVBQUUsUUFBUSxNQUFNLFNBQVUsUUFBTyxrQkFBa0IsR0FBRztBQUMxRCxXQUFPLElBQUksWUFBWSxFQUFFLFFBQVEsSUFBSSxFQUFFLFFBQVEsQ0FBQztBQUFBLEVBQ2xELENBQUM7QUFFRCxhQUFXLENBQUMsTUFBTSxLQUFLLEtBQUs7QUFBQSxJQUMxQixDQUFDLFFBQVEsTUFBTTtBQUFBLElBQ2YsQ0FBQyxPQUFPLEtBQUs7QUFBQSxJQUNiLENBQUMsUUFBUSxNQUFNO0FBQUEsSUFDZixDQUFDLFVBQVUsUUFBUTtBQUFBLElBQ25CLENBQUMsVUFBVSxRQUFRO0FBQUEsSUFDbkIsQ0FBQyw2QkFBNkIsMkJBQTJCO0FBQUEsSUFDekQsQ0FBQyw0QkFBNEIsMEJBQTBCO0FBQUEsSUFDdkQsQ0FBQyxPQUFPLE1BQU07QUFBQSxJQUNkLENBQUMsT0FBTyxRQUFRO0FBQUEsSUFDaEIsQ0FBQyxVQUFVLEtBQUs7QUFBQSxJQUNoQixDQUFDLFVBQVUsTUFBTTtBQUFBLElBQ2pCLENBQUMsUUFBUSxLQUFLO0FBQUEsSUFDZCxDQUFDLFFBQVEsUUFBUTtBQUFBLEVBQ25CLEdBQUc7QUFDRCxtQkFBZSxNQUFNLEtBQUssT0FBTyxDQUFDLEdBQUcsTUFBTSxJQUFJLENBQUM7QUFDaEQsbUJBQWUsTUFBTSxNQUFNLE9BQU8sQ0FBQyxHQUFHLE1BQU0sS0FBSyxDQUFDO0FBQ2xELG1CQUFlLE1BQU0sS0FBSyxPQUFPLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQztBQUNoRCxtQkFBZSxNQUFNLE1BQU0sT0FBTyxDQUFDLEdBQUcsTUFBTSxLQUFLLENBQUM7QUFBQSxFQUNwRDtBQUNGO0FBRUEsU0FBUyxRQUFRLEdBQUcsR0FBRyxLQUFLLElBQUk7QUFDOUIsTUFBSSxNQUFNLEVBQUcsUUFBTztBQUNwQixVQUFRLE9BQU8sR0FBRztBQUFBLElBQ2hCLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFDSCxhQUFPO0FBQUEsSUFDVCxLQUFLO0FBRUgsVUFBSSxPQUFPLE1BQU0sU0FBVSxRQUFPLEtBQUs7QUFDdkMsYUFBTztBQUFBLElBQ1QsS0FBSztBQUVILFVBQUksT0FBTyxNQUFNLFNBQVUsUUFBTyxLQUFLO0FBQ3ZDLGFBQU87QUFBQSxJQUNULEtBQUs7QUFDSCxVQUFJLE9BQU8sTUFBTSxTQUFVLFFBQU87QUFDbEMsWUFBTSxXQUFXLEdBQUcsVUFBVSxDQUFDO0FBQy9CLFlBQU0sWUFBWSxHQUFHLFVBQVUsQ0FBQztBQUNoQyxVQUFJLGFBQWEsVUFBVyxRQUFPO0FBRW5DLFlBQU0sV0FBVyxHQUFHLFNBQVMsbUJBQW1CLE1BQU0sVUFBVSxTQUFTO0FBQ3pFLFVBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsYUFBTyxTQUFTLFFBQVEsR0FBRyxHQUFHLEtBQUssRUFBRTtBQUFBLEVBQ3pDO0FBQ0EsUUFBTSxnQkFBZ0IsMkJBQTJCLGlDQUFpQyxPQUFPLENBQUMsSUFBSSxHQUFHO0FBQ25HOzs7QUN6TkEsSUFBTSxvQkFBbUIsb0JBQUksSUFBSSxHQUFFLElBQUksS0FBSyxLQUFLLEVBQUUsSUFBSSxLQUFLLEtBQUssRUFBRSxJQUFJLEtBQUssS0FBSyxFQUFFLElBQUksS0FBSyxLQUFLO0FBVTFGLElBQU0sY0FBTixjQUEwQixLQUFLO0FBQUEsRUFDcEMsWUFBWSxNQUFNLGNBQWM7QUFDOUIsVUFBTSxJQUFJO0FBQ1YsU0FBSyxjQUFjLGVBQWUsa0JBQWtCO0FBQUEsRUFDdEQ7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxFQVFBLE1BQU0sS0FBSyxLQUFLO0FBQ2QsUUFBSTtBQUNGLGFBQVEsSUFBSSxnQkFBZ0IsSUFBSSxNQUFNLE1BQU0sS0FBSyxHQUFHO0FBQUEsSUFDdEQsU0FBUyxPQUFPO0FBQ2QsWUFBTSxlQUFlLE9BQU8sR0FBRztBQUFBLElBQ2pDO0FBQUEsRUFDRjtBQUFBLEVBRUEsa0JBQWtCLEtBQUssS0FBSyxVQUFVLG9CQUFvQixPQUFPO0FBQy9ELFFBQUksYUFBYSxLQUFLLFFBQVMsUUFBTztBQUV0QyxVQUFNLGlCQUNKLElBQUksT0FBTyxRQUFRLElBQUksT0FBTyxRQUFRLEtBQUssTUFBTSxJQUFJLEtBQUssQ0FBQyxHQUFHLEdBQUcsSUFBSSxLQUFLLFlBQzFFO0FBRUYsUUFBSSxTQUFTLFNBQVMsUUFBUTtBQUM1QixVQUFJLGtCQUFrQixTQUFTLGtCQUFrQixNQUFPLFFBQU8sU0FBUztBQUN4RSxZQUFNLEtBQUssWUFBWSxzQkFBc0IsZ0NBQWdDLGFBQWEsS0FBSyxHQUFHO0FBQUEsSUFDcEc7QUFFQSxRQUFJLFNBQVMsU0FBUyxNQUFPLFFBQU8sU0FBUztBQUU3QyxVQUFNLGFBQWEsS0FBSyxZQUFZLElBQUksU0FBUyxJQUFJO0FBQ3JELFFBQUksWUFBWTtBQUNkLFVBQUksRUFBRSxrQkFBa0IsWUFBWSxrQkFBa0IsUUFBUTtBQUM1RCxjQUFNLEtBQUs7QUFBQSxVQUNUO0FBQUEsVUFDQSxzQkFBc0IsU0FBUyxJQUFJLGdCQUFnQixhQUFhO0FBQUEsVUFDaEU7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFVBQUksV0FBVyxRQUFRO0FBQ3JCLFlBQUk7QUFDSixZQUFJLElBQUksT0FBTyxPQUFPLElBQUksT0FBTyxLQUFNLFdBQVUsSUFBSSxLQUFLLENBQUM7QUFBQSxpQkFDbEQsSUFBSSxLQUFLLENBQUMsRUFBRSxPQUFPLFFBQVMsV0FBVSxJQUFJLEtBQUssQ0FBQyxFQUFFO0FBRTNELFlBQUksT0FBTyxZQUFZLFVBQVU7QUFDL0IsZ0JBQU0sWUFBWSxXQUFXLE9BQU8sT0FBTztBQUMzQyxjQUFJLFVBQVcsUUFBTztBQUV0QixjQUFJLGtCQUFtQixRQUFPLEtBQUs7QUFDbkMsZ0JBQU0sS0FBSyxZQUFZLGVBQWUsZ0JBQWdCLE9BQU8sSUFBSSxHQUFHO0FBQUEsUUFDdEU7QUFBQSxNQUNGO0FBQ0EsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUdBLFVBQU0sS0FBSyxZQUFZLHFCQUFxQixzQkFBc0IsS0FBSyxXQUFXLFFBQVEsQ0FBQyxLQUFLLEdBQUc7QUFBQSxFQUNyRztBQUFBLEVBRUEsV0FBVyxNQUFNO0FBQ2YsUUFBSSxDQUFDLEtBQUssbUJBQW9CLFFBQU8sS0FBSztBQUMxQyxXQUFPLEtBQUssVUFBVSxLQUFLLFVBQVUsZ0JBQWdCLEVBQUU7QUFBQSxFQUN6RDtBQUFBLEVBRUEsZUFBZSxPQUFPO0FBQ3BCLFdBQU8sTUFBTSxJQUFJLENBQUMsTUFBTSxLQUFLLFdBQVcsQ0FBQyxDQUFDLEVBQUUsS0FBSyxJQUFJO0FBQUEsRUFDdkQ7QUFDRjs7O0FDL0VBLElBQU0sUUFBUTtBQUFBLEVBQ1osS0FBSztBQUFBLEVBQ0wsUUFBUTtBQUFBLEVBQ1IsUUFBUTtBQUFBLEVBQ1IsU0FBUztBQUFBLEVBQ1QsTUFBTTtBQUFBLEVBQ04sWUFBWTtBQUFBLEVBQ1osTUFBTTtBQUFBLEVBQ04sT0FBTztBQUFBLEVBQ1AsVUFBVTtBQUFBLEVBQ1YsUUFBUTtBQUFBLEVBQ1IsUUFBUTtBQUFBLEVBQ1IsSUFBSTtBQUFBLEVBQ0osSUFBSTtBQUFBLEVBQ0osSUFBSTtBQUFBLEVBQ0osSUFBSTtBQUFBLEVBQ0osSUFBSTtBQUFBLEVBQ0osSUFBSTtBQUFBLEVBQ0osS0FBSztBQUFBLEVBQ0wsSUFBSTtBQUFBLEVBQ0osS0FBSztBQUFBLEVBQ0wsSUFBSTtBQUFBLEVBQ0osUUFBUTtBQUFBLEVBQ1IsUUFBUTtBQUFBLEVBQ1IsVUFBVTtBQUFBLEVBQ1YsVUFBVTtBQUFBLEVBQ1YsUUFBUTtBQUFBLEVBQ1IsUUFBUTtBQUFBLEVBQ1IsS0FBSztBQUFBLEVBQ0wsT0FBTztBQUFBLEVBQ1AsT0FBTztBQUFBLEVBQ1AsVUFBVTtBQUFBLEVBQ1YsT0FBTztBQUNUO0FBRUEsSUFBTSxlQUFlO0FBQUEsRUFDbkIsQ0FBQyxNQUFNLEVBQUUsR0FBRyxVQUFJLElBQUk7QUFBQSxFQUNwQixDQUFDLE1BQU0sSUFBSSxHQUFHLFVBQUksR0FBRztBQUFBLEVBQ3JCLENBQUMsTUFBTSxLQUFLLEdBQUcsVUFBSSxHQUFHO0FBQUEsRUFDdEIsQ0FBQyxNQUFNLFFBQVEsR0FBRyxVQUFJLEdBQUc7QUFBQSxFQUN6QixDQUFDLE1BQU0sTUFBTSxHQUFHLFVBQUksR0FBRztBQUFBLEVBQ3ZCLENBQUMsTUFBTSxNQUFNLEdBQUcsVUFBSSxHQUFHO0FBQUEsRUFDdkIsQ0FBQyxNQUFNLEVBQUUsR0FBRyxVQUFJLElBQUk7QUFBQSxFQUNwQixDQUFDLE1BQU0sRUFBRSxHQUFHLFVBQUksR0FBRztBQUFBLEVBQ25CLENBQUMsTUFBTSxFQUFFLEdBQUcsVUFBSSxJQUFJO0FBQUEsRUFDcEIsQ0FBQyxNQUFNLEVBQUUsR0FBRyxVQUFJLEdBQUc7QUFBQSxFQUNuQixDQUFDLE1BQU0sRUFBRSxHQUFHLFVBQUksSUFBSTtBQUFBLEVBQ3BCLENBQUMsTUFBTSxFQUFFLEdBQUcsVUFBSSxJQUFJO0FBQ3RCO0FBRUEsSUFBTSxrQkFBa0IsQ0FBQztBQUN6QixXQUFXLE9BQU8sTUFBTyxpQkFBZ0IsTUFBTSxHQUFHLENBQUMsSUFBSTtBQUV2RCxJQUFNLFlBQVksSUFBSSxXQUFXLEdBQUc7QUFDcEMsV0FBVyxNQUFNLHlCQUEwQixXQUFVLEdBQUcsV0FBVyxDQUFDLENBQUMsSUFBSTtBQUV6RSxJQUFNLGdCQUFnQjtBQUFBLEVBQ3BCLHNCQUFzQixDQUFDLE1BQU0sS0FBSyxDQUFDO0FBQUEsRUFDbkMsd0JBQXdCLENBQUMsTUFBTSw2QkFBNkIsQ0FBQztBQUFBLEVBQzdELDJCQUEyQixDQUFDLE1BQU0sZ0NBQWdDLENBQUM7QUFBQSxFQUNuRSxvQkFBb0IsQ0FBQyxNQUFNLHlCQUF5QixDQUFDO0FBQUEsRUFDckQsc0JBQXNCLE1BQU07QUFBQSxFQUM1QiwyQkFBMkIsQ0FBQyxNQUFNLGdDQUFnQyxDQUFDO0FBQUEsRUFDbkUseUJBQXlCLENBQUMsTUFBTSw4QkFBOEIsQ0FBQztBQUNqRTtBQUVBLElBQU0saUJBQWlCO0FBQUEsRUFDckIsTUFBTTtBQUFBLEVBQ04sS0FBSztBQUFBLEVBQ0wsS0FBSztBQUFBLEVBQ0wsS0FBSztBQUFBLEVBQ0wsS0FBSztBQUFBLEVBQ0wsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUFBLEVBQ0gsR0FBRztBQUNMO0FBRU8sSUFBTSxVQUFOLE1BQU0sU0FBUTtBQUFBLEVBQ25CO0FBQUEsRUFDQTtBQUFBLEVBQ0EsWUFBWSxPQUFPLEtBQUssT0FBTyxLQUFLLElBQUksTUFBTTtBQUM1QyxTQUFLLFFBQVEsRUFBQyxPQUFPLEdBQUcsT0FBTyxVQUFVLEdBQUcsU0FBUTtBQUNwRCxTQUFLLFNBQVM7QUFDZCxTQUFLLEtBQUssR0FBRztBQUNiLFNBQUssT0FBTztBQUNaLFNBQUssTUFBTTtBQUNYLFNBQUssUUFBUTtBQUNiLFNBQUssTUFBTTtBQUFBLEVBQ2I7QUFBQSxFQUVBLE1BQU0sSUFBSSxNQUFNO0FBQ2QsV0FBTyxJQUFJLFNBQVEsS0FBSyxRQUFRLEtBQUssS0FBSyxLQUFLLE9BQU8sS0FBSyxLQUFLLElBQUksSUFBSTtBQUFBLEVBQzFFO0FBQUEsRUFFQSxJQUFJLE9BQU87QUFDVCxXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxJQUFJLFFBQVE7QUFDVixXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFQSxrQkFBa0I7QUFDaEIsVUFBTSxNQUFNLEtBQUssTUFBTSxhQUFhO0FBR3BDLFlBQVEsSUFBSSxJQUFJO0FBQUEsTUFDZCxLQUFLO0FBQUEsTUFBUyxLQUFLO0FBQUEsTUFBTSxLQUFLO0FBQUEsTUFBYSxLQUFLO0FBQzlDLGVBQU87QUFBQSxNQUNULEtBQUs7QUFDSCxlQUFPLElBQUksS0FBSztBQUFBLE1BQ2xCLEtBQUs7QUFBQSxNQUFNLEtBQUs7QUFDZCxZQUFJLElBQUksWUFBWSxVQUFVLE1BQU8sUUFBTztBQUM1QyxlQUFPLElBQUksS0FBSztBQUFBLE1BQ2xCLEtBQUs7QUFBQSxNQUFNLEtBQUs7QUFBQSxNQUFNLEtBQUs7QUFBQSxNQUFNLEtBQUs7QUFBQSxNQUFLLEtBQUs7QUFBQSxNQUFLLEtBQUs7QUFBQSxNQUMxRCxLQUFLO0FBQUEsTUFBSyxLQUFLO0FBQUEsTUFBSyxLQUFLO0FBQUEsTUFBSyxLQUFLO0FBQUEsTUFBTSxLQUFLO0FBQUEsTUFBSyxLQUFLO0FBQ3RELFlBQUksSUFBSSxZQUFZLFVBQVUsTUFBTyxRQUFPO0FBQzVDLGVBQU8sSUFBSSxLQUFLLEtBQUssQ0FBQyxNQUFNLEVBQUUsVUFBVTtBQUFBLE1BQzFDLEtBQUs7QUFBQSxNQUFRLEtBQUs7QUFDaEIsWUFBSSxJQUFJLFlBQVksVUFBVSxNQUFPLFFBQU87QUFDNUMsZ0JBQVEsSUFBSSxvQkFBb0IsSUFBSSxLQUFLLENBQUMsR0FBRyxLQUFLLENBQUMsTUFBTSxFQUFFLFVBQVU7QUFBQSxNQUN2RSxLQUFLO0FBQ0gsZUFBTyxJQUFJLEtBQUssU0FBUyxjQUFjLElBQUksS0FBSyxLQUFLO0FBQUEsTUFDdkQsS0FBSztBQUFBLE1BQUssS0FBSztBQUNiLGVBQU8sSUFBSSxLQUFLLENBQUMsRUFBRTtBQUFBLE1BQ3JCLEtBQUs7QUFBQSxNQUFNLEtBQUs7QUFBQSxNQUNoQixLQUFLO0FBQUEsTUFBTSxLQUFLO0FBQ1osZUFBTyxJQUFJLEtBQUssS0FBSyxDQUFDLE1BQU0sRUFBRSxVQUFVO0FBQUEsTUFDNUMsS0FBSztBQUFBLE1BQU0sS0FBSztBQUNkLGVBQU8sSUFBSSxLQUFLLEtBQUssQ0FBQyxNQUFNLEVBQUUsVUFBVTtBQUFBLE1BQzFDLEtBQUs7QUFDSCxlQUFPLElBQUksS0FBSyxLQUFLLENBQUMsTUFBTSxFQUFFLENBQUMsRUFBRSxjQUFjLEVBQUUsQ0FBQyxFQUFFLFVBQVU7QUFBQSxNQUNoRTtBQUNFLGVBQU87QUFBQSxJQUNYO0FBQUEsRUFDRjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLEVBUUEsSUFBSSxhQUFhO0FBQ2YsV0FBUSxLQUFLLE1BQU0sVUFBVSxLQUFLLGdCQUFnQjtBQUFBLEVBQ3BEO0FBQUEsRUFFQSxNQUFNLEtBQUssS0FBSyxLQUFLO0FBQ25CLFVBQU0sT0FBTyxLQUFLO0FBQ2xCLFFBQUksS0FBSyxVQUFXLFFBQU8sSUFBSSxNQUFNLEtBQUssV0FBVyxHQUFHO0FBQUEsYUFDL0MsS0FBSyxNQUFPLFFBQU8sS0FBSyxNQUFNLFVBQVUsS0FBSyxLQUFLLE9BQU8sR0FBRztBQUNyRSxXQUFPLEtBQUssTUFBTSxLQUFLLEtBQUssR0FBRztBQUFBLEVBQ2pDO0FBQUEsRUFFQSxTQUFTLElBQUksS0FBSyxLQUFLO0FBQ3JCLFVBQU0sT0FBTyxLQUFLO0FBQ2xCLFFBQUksS0FBSyxVQUFXLE1BQUssV0FBVyxLQUFLO0FBQUEsYUFDaEMsS0FBSyxNQUFPLE1BQUssV0FBVyxLQUFLO0FBQUEsUUFDckMsTUFBSyxXQUFXLEtBQUs7QUFDMUIsV0FBTyxLQUFLLFNBQVMsSUFBSSxLQUFLLEdBQUc7QUFBQSxFQUNuQztBQUFBLEVBRUEsbUJBQW1CLElBQUksS0FBSyxLQUFLO0FBQy9CLFlBQVEsTUFBTSxLQUFLLE1BQU0sV0FBVyxTQUFTLElBQUksS0FBSyxHQUFHO0FBQUEsRUFDM0Q7QUFBQSxFQUVBLGVBQWUsSUFBSSxLQUFLLEtBQUs7QUFDM0IsWUFBUSxNQUFNLEtBQUssTUFBTSxPQUFPLFNBQVMsSUFBSSxLQUFLLEdBQUc7QUFBQSxFQUN2RDtBQUFBLEVBRUEsUUFBUSxLQUFLLE9BQU87QUFDbEIsV0FBUyxLQUFLLE1BQU0sR0FBRyxJQUFJLE9BQVE7QUFBQSxFQUNyQztBQUFBLEVBRUEsSUFBSSxRQUFRO0FBQ1YsV0FBTyxFQUFDLE9BQU8sS0FBSyxPQUFPLEtBQUssS0FBSyxJQUFHO0FBQUEsRUFDMUM7QUFBQSxFQUVBLGlCQUFpQjtBQUNmLFVBQU0sT0FBTyxNQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUMsS0FBSyxJQUFJO0FBQzlELFdBQU8sQ0FBQyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksQ0FBQyxNQUFPLGFBQWEsV0FBVSxFQUFFLGVBQWUsSUFBSSxDQUFFLENBQUM7QUFBQSxFQUN0RjtBQUNGO0FBRUEsSUFBTSxRQUFOLE1BQVk7QUFBQSxFQUNWO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVBLE1BQU0sT0FBTztBQUNYLFNBQUssTUFBTTtBQUNYLFNBQUssUUFBUTtBQUNiLFNBQUssU0FBUyxNQUFNO0FBQ3BCLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxNQUFNLEtBQUssTUFBTSxPQUFPO0FBQ3RCLFNBQUssV0FBVztBQUNoQixTQUFLLFlBQVk7QUFDakIsU0FBSyxhQUFhO0FBQ2xCLFdBQU87QUFBQSxFQUNUO0FBQUE7QUFBQSxFQUdBLFlBQVk7QUFDVixXQUFPLE1BQU07QUFDWCxZQUFNLEVBQUMsS0FBSyxPQUFPLE9BQU0sSUFBSTtBQUM3QixVQUFJLE9BQU8sT0FBUSxRQUFPLEtBQUssTUFBTSxLQUFLLE1BQU0sR0FBRztBQUVuRCxZQUFNLEtBQUssTUFBTSxHQUFHO0FBQ3BCLGNBQVEsSUFBSTtBQUFBO0FBQUEsUUFFVixLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQ0gsZUFBSztBQUNMO0FBQUE7QUFBQSxRQUdGLEtBQUs7QUFDSCxjQUFJLE1BQU0sTUFBTSxDQUFDLE1BQU0sSUFBSztBQUM1QixpQkFBTyxLQUFLLE9BQU8sS0FBSyxPQUFPLEtBQUssR0FBRyxNQUFNLEVBQUU7QUFBQSxRQUNqRCxLQUFLO0FBQ0gsY0FBSSxNQUFNLE1BQU0sQ0FBQyxNQUFNLElBQUs7QUFDNUIsaUJBQU8sS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsTUFBTSxHQUFHO0FBQUEsUUFDbEQsS0FBSztBQUNILGNBQUksTUFBTSxNQUFNLENBQUMsTUFBTSxJQUFLO0FBQzVCLGlCQUFPLEtBQUssT0FBTyxLQUFLLE9BQU8sS0FBSyxHQUFHLE1BQU0sRUFBRTtBQUFBLFFBQ2pELEtBQUs7QUFDSCxpQkFBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sSUFBSTtBQUFBLFFBQzFDLEtBQUs7QUFDSCxpQkFBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sS0FBSztBQUFBLFFBQzNDLEtBQUs7QUFDSCxpQkFBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sUUFBUTtBQUFBLFFBQzlDLEtBQUs7QUFDSCxjQUFJLE1BQU0sTUFBTSxDQUFDLE1BQU0sS0FBSztBQUMxQixtQkFBTyxLQUFLLE1BQU0sVUFBVSxLQUFLLE1BQU0sS0FBSyxHQUFHLE1BQU0sS0FBTSxNQUFLO0FBQ2hFO0FBQUEsVUFDRjtBQUNBLGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGNBQUksTUFBTSxNQUFNLENBQUMsTUFBTSxJQUFLLFFBQU8sS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsTUFBTSxFQUFFO0FBQzNFLGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxFQUFFO0FBQUEsUUFDeEMsS0FBSztBQUNILGNBQUksTUFBTSxNQUFNLENBQUMsTUFBTSxJQUFLLFFBQU8sS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsTUFBTSxFQUFFO0FBQzNFLGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxFQUFFO0FBQUEsUUFDeEMsS0FBSztBQUNILGNBQUksTUFBTSxNQUFNLENBQUMsTUFBTSxJQUFLLFFBQU8sS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLEdBQUcsTUFBTSxFQUFFO0FBQzNFLGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxHQUFHO0FBQUEsUUFDekMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxRQUFRO0FBQUEsUUFDOUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxRQUFRO0FBQUEsUUFDOUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxNQUFNO0FBQUEsUUFDNUMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxHQUFHO0FBQUEsUUFDekMsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxLQUFLO0FBQUEsUUFDM0MsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxLQUFLO0FBQUEsUUFDM0MsS0FBSztBQUNILGlCQUFPLEtBQUssTUFBTSxLQUFLLE9BQU8sTUFBTSxRQUFRO0FBQUEsUUFDOUMsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUNILGlCQUFPLEtBQUssV0FBVyxFQUFFO0FBQUE7QUFBQSxRQUUzQixLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTCxLQUFLO0FBQUEsUUFDTCxLQUFLLEtBQUs7QUFFUixnQkFBTSxPQUFPLE1BQU0sTUFBTSxDQUFDO0FBQzFCLGNBQUksU0FBUyxPQUFPLFNBQVMsSUFBSyxRQUFPLEVBQUUsS0FBSyxPQUFPLEtBQUssV0FBVyxNQUFNLEVBQUU7QUFDL0UsaUJBQU8sS0FBSyxlQUFlO0FBQUEsUUFDN0I7QUFBQSxRQUNBLFNBQVM7QUFDUCxnQkFBTSxPQUFPLEdBQUcsV0FBVyxDQUFDO0FBQzVCLGNBQUksUUFBUSxNQUFNLFFBQVEsR0FBSSxRQUFPLEtBQUssV0FBVztBQUNyRCxjQUFJLEtBQUssc0JBQXNCLElBQUksRUFBRyxRQUFPLEtBQUssZUFBZTtBQUFBLFFBQ25FO0FBQUEsTUFDRjtBQUVBLFlBQU0sV0FBVyx3QkFBd0IseUJBQXlCLEVBQUUsSUFBSTtBQUFBLFFBQ3RFO0FBQUEsUUFDQSxPQUFPO0FBQUEsUUFDUCxLQUFLLE1BQU07QUFBQSxRQUNYO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFBQTtBQUFBLEVBR0Esc0JBQXNCLEdBQUc7QUFDdkIsUUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFLLFFBQU87QUFDOUIsV0FBTyxLQUFLLE1BQU8sS0FBSyxNQUFNLEtBQUssTUFBTyxLQUFLLE1BQU0sTUFBTTtBQUFBLEVBQzdEO0FBQUEsRUFFQSxlQUFlLE9BQU8sS0FBSztBQUN6QixVQUFNLFFBQVEsT0FBTyxLQUFLLE1BQU0sVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUNyRCxRQUFJLE9BQU8sU0FBUyxLQUFLLEVBQUcsUUFBTyxLQUFLLE1BQU0sT0FBTyxNQUFNLFFBQVEsS0FBSztBQUN4RSxVQUFNLFdBQVcsa0JBQWtCLG1CQUFtQixLQUFLLElBQUk7QUFBQSxNQUM3RCxLQUFLO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE9BQU8sS0FBSztBQUFBLElBQ2QsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVBLGVBQWUsT0FBTyxLQUFLLE9BQU8sVUFBVTtBQUMxQyxVQUFNLFNBQVMsS0FBSyxNQUFNLFVBQVUsT0FBTyxHQUFHO0FBQzlDLFFBQUksYUFBYSxPQUFPLGFBQWEsS0FBSztBQUN4QyxXQUFLO0FBQ0wsVUFBSTtBQUNGLGVBQU8sS0FBSyxNQUFNLE9BQU8sTUFBTSxRQUFRLElBQUksWUFBWSxNQUFNLENBQUM7QUFBQSxNQUNoRSxTQUFTLE1BQU07QUFBQSxNQUFDO0FBQUEsSUFDbEIsT0FBTztBQUNMLFVBQUk7QUFDRixlQUFPLEtBQUssTUFBTSxPQUFPLE1BQU0sUUFBUSxPQUFPLE1BQU0sQ0FBQztBQUFBLE1BQ3ZELFNBQVMsTUFBTTtBQUFBLE1BQUM7QUFBQSxJQUNsQjtBQUVBLFVBQU07QUFBQSxNQUNKLFFBQVEsd0JBQXdCO0FBQUEsTUFDaEMsUUFBUSx3QkFBd0IsTUFBTSxLQUFLLG9CQUFvQixNQUFNO0FBQUEsTUFDckUsRUFBQyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUssS0FBSyxPQUFPLEtBQUssTUFBSztBQUFBLElBQ3REO0FBQUEsRUFDRjtBQUFBLEVBRUEsWUFBWSxPQUFPLFFBQVEsS0FBSyxNQUFNO0FBQ3BDLFdBQU8sTUFBTSxXQUFXLE9BQU8sTUFBTSxXQUFXLEdBQUcsTUFBTSxFQUFFLE9BQU8sTUFBTSxPQUFPLElBQUs7QUFDcEYsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLGNBQWMsT0FBTyxRQUFRLEtBQUs7QUFDaEMsUUFBSSxLQUFLLE1BQU0sVUFBVSxNQUFNLEdBQUc7QUFDbEMsUUFBSSxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQzVCLFdBQUssRUFBRSxNQUFNLFVBQVUsTUFBTSxHQUFHO0FBQ2hDLFVBQUksT0FBTyxPQUFPLE9BQU8sSUFBSztBQUM5QixZQUFNLFFBQVE7QUFDZCxZQUFNLEtBQUssWUFBWSxPQUFPLFFBQVEsR0FBRztBQUN6QyxVQUFJLFVBQVU7QUFDWixjQUFNLFdBQVcsb0JBQW9CLG9CQUFvQjtBQUFBLFVBQ3ZEO0FBQUEsVUFDQSxPQUFPO0FBQUEsVUFDUCxLQUFLLEtBQUssSUFBSSxNQUFNLEdBQUcsTUFBTSxNQUFNO0FBQUEsVUFDbkM7QUFBQSxRQUNGLENBQUM7QUFBQSxJQUNMO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLGFBQWE7QUFDWCxVQUFNLEVBQUMsT0FBTyxRQUFRLEtBQUssTUFBSyxJQUFJO0FBQ3BDLFFBQUksTUFBTTtBQUNWLFFBQUksTUFBTSxHQUFHLE1BQU0sUUFBUSxNQUFNLE1BQU0sQ0FBQyxNQUFNLE9BQU8sTUFBTSxNQUFNLENBQUMsTUFBTSxNQUFNO0FBQzVFLGFBQU87QUFDUCxhQUFPLE1BQU0sVUFBVSxVQUFVLE1BQU0sR0FBRyxFQUFFLFdBQVcsQ0FBQyxDQUFDLEVBQUc7QUFDNUQsYUFBTyxLQUFLLGVBQWUsT0FBUSxLQUFLLE1BQU0sS0FBTSxNQUFNLE1BQU0sR0FBRyxDQUFDO0FBQUEsSUFDdEU7QUFFQSxVQUFNLEtBQUssWUFBWSxPQUFPLFFBQVEsR0FBRztBQUN6QyxRQUFJLE1BQU0sSUFBSSxRQUFRO0FBQ3BCLFVBQUksV0FBVztBQUNmLFVBQUksV0FBVyxNQUFNLEdBQUcsTUFBTSxNQUFNLEtBQUssWUFBWSxPQUFPLFFBQVEsTUFBTSxDQUFDLElBQUksTUFBTTtBQUNyRixVQUFJLGFBQWEsTUFBTSxFQUFHLEVBQUMsV0FBVyxVQUFVLE1BQU07QUFFdEQsaUJBQVcsS0FBSyxjQUFjLE9BQU8sUUFBUSxHQUFHO0FBQ2hELFVBQUksYUFBYSxJQUFLLEVBQUMsV0FBVyxVQUFVLE1BQU07QUFDbEQsVUFBSSxTQUFVLFFBQU8sS0FBSyxlQUFlLE9BQVEsS0FBSyxNQUFNLEdBQUk7QUFBQSxJQUNsRTtBQUNBLFdBQU8sS0FBSyxlQUFlLE9BQVEsS0FBSyxNQUFNLEtBQU0sT0FBTyxNQUFNLEdBQUcsQ0FBQztBQUFBLEVBQ3ZFO0FBQUEsRUFFQSxXQUFXLEtBQUssUUFBUTtBQUN0QixVQUFNLEVBQUMsT0FBTyxHQUFHLEtBQUssRUFBQyxJQUFJO0FBQzNCLFFBQUksRUFBRSxJQUFJLENBQUMsTUFBTSxPQUFPLEVBQUUsSUFBSSxDQUFDLE1BQU0sSUFBSyxRQUFPLEtBQUssdUJBQXVCLEtBQUssTUFBTTtBQUN4RixXQUFPLEtBQUssdUJBQXVCLEtBQUssTUFBTTtBQUFBLEVBQ2hEO0FBQUEsRUFFQSxtQkFBbUIsVUFBVSxVQUFVLFFBQVEsS0FBSztBQUNsRCxZQUFRLFFBQVE7QUFBQSxNQUNkLEtBQUs7QUFBQSxNQUNMLEtBQUssS0FBSztBQUNSLGNBQU0sWUFBWSxLQUFLLGVBQWUsVUFBVSxVQUFVLElBQUk7QUFDOUQsY0FBTSxRQUFRLElBQUksV0FBVyxVQUFVLE1BQU07QUFDN0MsaUJBQVMsSUFBSSxHQUFHLElBQUksVUFBVSxRQUFRLElBQUssT0FBTSxDQUFDLElBQUksVUFBVSxXQUFXLENBQUMsSUFBSTtBQUNoRixlQUFPLEtBQUssTUFBTSxNQUFNLEdBQUcsTUFBTSxPQUFPLEtBQUs7QUFBQSxNQUMvQztBQUFBLE1BQ0EsS0FBSztBQUFBLE1BQ0wsS0FBSyxLQUFLO0FBQ1IsZUFBTyxLQUFLLE1BQU0sTUFBTSxHQUFHLE1BQU0sUUFBUSxRQUFRO0FBQUEsTUFDbkQ7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFFBQVEsS0FBSyxlQUFlLFVBQVUsVUFBVSxLQUFLO0FBQzNELGVBQU8sS0FBSyxNQUFNLEtBQUssTUFBTSxRQUFRLEtBQUs7QUFBQSxNQUM1QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSx1QkFBdUIsV0FBVyxRQUFRO0FBQ3hDLFVBQU0sRUFBQyxPQUFPLFFBQVEsS0FBSyxNQUFLLElBQUk7QUFFcEMsUUFBSTtBQUNKLFFBQUksTUFBTSxLQUFLLE1BQU07QUFDckIsV0FBTyxNQUFNLFdBQVcsS0FBSyxNQUFNLEdBQUcsSUFBSTtBQUN4QyxjQUFRLElBQUk7QUFBQSxRQUNWLEtBQUs7QUFDSCxnQkFBTSxXQUFXLFFBQVE7QUFDekIsZ0JBQU0sV0FBVyxNQUFNLE1BQU0sVUFBVSxHQUFHO0FBQzFDLGVBQUssTUFBTSxFQUFFO0FBQ2IsaUJBQU8sS0FBSyxtQkFBbUIsVUFBVSxVQUFVLFFBQVEsS0FBSztBQUFBLFFBQ2xFLEtBQUs7QUFBQSxRQUNMLEtBQUs7QUFDSCxnQkFBTSxXQUFXLHFCQUFxQixpREFBaUQ7QUFBQSxZQUNyRjtBQUFBLFlBQ0EsT0FBTztBQUFBLFlBQ1AsS0FBSyxNQUFNO0FBQUEsWUFDWDtBQUFBLFVBQ0YsQ0FBQztBQUFBLFFBQ0gsS0FBSztBQUNIO0FBQUEsTUFDSjtBQUNBO0FBQUEsSUFDRjtBQUNBLFVBQU0sV0FBVyx1QkFBdUIsdUJBQXVCO0FBQUEsTUFDN0QsS0FBSztBQUFBLE1BQ0w7QUFBQSxNQUNBLEtBQUssTUFBTTtBQUFBLE1BQ1g7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFQSx1QkFBdUIsV0FBVyxRQUFRO0FBQ3hDLFVBQU0sRUFBQyxPQUFPLFFBQVEsS0FBSyxNQUFLLElBQUk7QUFFcEMsUUFBSTtBQUNKLFFBQUksTUFBTSxLQUFLLE1BQU07QUFDckIsV0FBTyxNQUFNLFdBQVcsS0FBSyxNQUFNLEdBQUcsSUFBSTtBQUN4QyxjQUFRLElBQUk7QUFBQSxRQUNWLEtBQUs7QUFDSCxjQUFJLE1BQU0sTUFBTSxDQUFDLE1BQU0sYUFBYSxNQUFNLE1BQU0sQ0FBQyxNQUFNLFdBQVc7QUFDaEUsa0JBQU0sV0FBVyxRQUFRO0FBQ3pCLGtCQUFNLFdBQVcsTUFBTSxNQUFNLFVBQVUsR0FBRztBQUMxQyxpQkFBSyxNQUFNLE1BQU07QUFDakIsbUJBQU8sS0FBSyxtQkFBbUIsVUFBVSxVQUFVLFFBQVEsS0FBSztBQUFBLFVBQ2xFO0FBQ0E7QUFBQSxRQUNGLEtBQUs7QUFDSDtBQUFBLE1BQ0o7QUFDQTtBQUFBLElBQ0Y7QUFDQSxVQUFNLFdBQVcscUNBQXFDLHFDQUFxQztBQUFBLE1BQ3pGLEtBQUs7QUFBQSxNQUNMO0FBQUEsTUFDQSxLQUFLLE1BQU07QUFBQSxNQUNYO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRUEsV0FBVyxNQUFNLFFBQVEsS0FBSyxHQUFHLE9BQU8sT0FBTztBQUM3QyxVQUFNLFFBQVEsU0FBUztBQUN2QixXQUFPLFdBQVcsTUFBTSxjQUFjLElBQUksRUFBRSxLQUFLLEdBQUc7QUFBQSxNQUNsRCxPQUFPLEtBQUs7QUFBQSxNQUNaLEtBQUs7QUFBQSxNQUNMO0FBQUEsTUFDQSxLQUFLLEtBQUssSUFBSSxRQUFRLE9BQU8sU0FBUyxHQUFHO0FBQUEsSUFDM0MsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVBLGVBQWUsUUFBUSxLQUFLLFNBQVM7QUFDbkMsUUFBSSxDQUFDLElBQUksU0FBUyxJQUFJLEVBQUcsUUFBTztBQUVoQyxVQUFNLE1BQU0sSUFBSTtBQUNoQixRQUFJLFNBQVM7QUFDYixRQUFJLElBQUk7QUFDUixXQUFPLElBQUksS0FBSztBQUNkLFVBQUksSUFBSSxDQUFDLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSztBQUNuQyxrQkFBVSxJQUFJLEdBQUc7QUFDakI7QUFBQSxNQUNGO0FBRUEsWUFBTSxPQUFPLElBQUksSUFBSSxDQUFDO0FBQ3RCLFVBQUksZUFBZSxJQUFJLEdBQUc7QUFDeEIsa0JBQVUsZUFBZSxJQUFJO0FBQzdCLGFBQUs7QUFBQSxNQUNQLFdBQVcsU0FBUyxPQUFPLFNBQVMsS0FBSztBQUN2QyxZQUFJLFFBQVMsT0FBTSxLQUFLLFdBQVcsd0JBQXdCLFFBQVEsS0FBSyxHQUFHLEdBQUcsSUFBSTtBQUVsRixjQUFNLFNBQVMsU0FBUyxNQUFNLElBQUk7QUFDbEMsY0FBTSxNQUFNLElBQUksVUFBVSxJQUFJLEdBQUcsSUFBSSxJQUFJLE1BQU07QUFDL0MsY0FBTSxJQUFJLE9BQU8sU0FBUyxLQUFLLEVBQUU7QUFDakMsWUFBSSxJQUFJLFdBQVcsVUFBVSxDQUFDLGlCQUFpQixLQUFLLEdBQUcsS0FBSyxJQUFJO0FBQzlELGdCQUFNLEtBQUssV0FBVywwQkFBMEIsUUFBUSxLQUFLLEdBQUcsSUFBSSxRQUFRLE9BQU8sR0FBRztBQUN4RixZQUFJLEtBQUssU0FBVSxLQUFLO0FBQ3RCLGdCQUFNLEtBQUssV0FBVyw2QkFBNkIsUUFBUSxLQUFLLEdBQUcsSUFBSSxRQUFRLE9BQU8sR0FBRztBQUMzRixrQkFBVSxPQUFPLGNBQWMsQ0FBQztBQUNoQyxhQUFLLElBQUk7QUFBQSxNQUNYLFdBQVcsU0FBUyxPQUFPLFNBQVMsS0FBSztBQUN2QyxjQUFNLElBQUksSUFBSSxVQUFVLElBQUksR0FBRyxJQUFJLENBQUM7QUFDcEMsWUFBSSxDQUFDLG1CQUFtQixLQUFLLENBQUM7QUFDNUIsZ0JBQU0sS0FBSyxXQUFXLHNCQUFzQixRQUFRLEtBQUssR0FBRyxHQUFHLE9BQU8sQ0FBQztBQUN6RSxrQkFBVSxPQUFPLGFBQWEsT0FBTyxTQUFTLEdBQUcsRUFBRSxDQUFDO0FBQ3BELGFBQUs7QUFBQSxNQUNQLFdBQVcsUUFBUSxPQUFPLFFBQVEsS0FBSztBQUNyQyxjQUFNLElBQUksSUFBSSxVQUFVLElBQUksR0FBRyxJQUFJLENBQUM7QUFDcEMsWUFBSSxDQUFDLGFBQWEsS0FBSyxDQUFDLEVBQUcsT0FBTSxLQUFLLFdBQVcsd0JBQXdCLFFBQVEsS0FBSyxHQUFHLENBQUM7QUFDMUYsY0FBTSxRQUFRLE9BQU8sU0FBUyxHQUFHLENBQUM7QUFDbEMsWUFBSSxRQUFRLElBQU0sT0FBTSxLQUFLLFdBQVcsNkJBQTZCLFFBQVEsS0FBSyxHQUFHLEdBQUcsQ0FBQztBQUN6RixrQkFBVSxPQUFPLGFBQWEsS0FBSztBQUNuQyxhQUFLO0FBQUEsTUFDUCxPQUFPO0FBQ0wsY0FBTSxLQUFLLFdBQVcsMkJBQTJCLFFBQVEsS0FBSyxHQUFHLEdBQUcsSUFBSTtBQUFBLE1BQzFFO0FBQUEsSUFDRjtBQUVBLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxpQkFBaUI7QUFDZixVQUFNLEVBQUMsS0FBSyxPQUFPLE9BQU0sSUFBSTtBQUM3QixRQUFJLElBQUk7QUFDUixXQUFPLElBQUksVUFBVSxLQUFLLHNCQUFzQixNQUFNLENBQUMsRUFBRSxXQUFXLENBQUMsQ0FBQyxFQUFHO0FBQ3pFLFVBQU0sUUFBUSxNQUFNLFVBQVUsS0FBTSxLQUFLLE1BQU0sQ0FBRTtBQUNqRCxZQUFRLE9BQU87QUFBQSxNQUNiLEtBQUs7QUFDSCxlQUFPLEtBQUssTUFBTSxLQUFLLE1BQU0sU0FBUyxJQUFJO0FBQUEsTUFDNUMsS0FBSztBQUNILGVBQU8sS0FBSyxNQUFNLEtBQUssTUFBTSxTQUFTLEtBQUs7QUFBQSxNQUM3QyxLQUFLO0FBQ0gsZUFBTyxLQUFLLE1BQU0sS0FBSyxNQUFNLE1BQU0sSUFBSTtBQUFBLE1BQ3pDLEtBQUs7QUFDSCxlQUFPLEtBQUssTUFBTSxLQUFLLE1BQU0sRUFBRTtBQUFBLE1BQ2pDO0FBQ0UsZUFBTyxLQUFLLE1BQU0sS0FBSyxNQUFNLFlBQVksS0FBSztBQUFBLElBQ2xEO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxjQUFjLElBQUksTUFBTTtBQUN2QixJQUFNLFNBQU4sTUFBYTtBQUFBLEVBQ2xCLFFBQVE7QUFBQSxFQUNSLFFBQVE7QUFBQSxFQUNSLG9CQUFvQjtBQUFBLEVBQ3BCLG9CQUFvQjtBQUFBLEVBRXBCLE9BQU87QUFBQSxFQUNQLE1BQU07QUFBQSxFQUVOLFlBQVksUUFBUSxVQUFVO0FBQzVCLFNBQUssU0FBUztBQUNkLFNBQUssV0FBVztBQUFBLEVBQ2xCO0FBQUEsRUFFQSxlQUFlLFVBQVUsTUFBTSxLQUFLLEtBQUs7QUFDdkMsVUFBTSxXQUFXLGtCQUFrQixZQUFZLFFBQVEsS0FBSyxLQUFLLE9BQU8sUUFBUSxDQUFDLEtBQUs7QUFBQSxNQUNwRjtBQUFBLE1BQ0EsT0FBTztBQUFBLE1BQ1AsS0FBSztBQUFBLE1BQ0wsT0FBTyxLQUFLO0FBQUEsSUFDZCxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRUEsTUFBTSxPQUFPLEtBQUssSUFBSSxNQUFNLE1BQU0sT0FBTztBQUN2QyxVQUFNLE9BQU8sSUFBSSxRQUFRLEtBQUssT0FBTyxLQUFLLE9BQU8sS0FBSyxJQUFJLElBQUk7QUFDOUQsUUFBSSxDQUFDLEtBQUssb0JBQXFCLE1BQUssZUFBZSxlQUFlLEdBQUc7QUFDckUsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLFdBQVcsSUFBSSxNQUFNLE9BQU87QUFDMUIsV0FBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sS0FBSyxJQUFJLENBQUMsTUFBTSxLQUFLLENBQUM7QUFBQSxFQUM1RDtBQUFBLEVBRUEsYUFBYSxZQUFZLFlBQVksV0FBVztBQUM5QyxXQUFPLEtBQUssTUFBTSxXQUFXLE9BQU8sVUFBVSxLQUFLLFVBQUksU0FBUztBQUFBLE1BQzlEO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFQSxXQUFXLEtBQUssSUFBSSxLQUFLO0FBQ3ZCLFdBQU8sS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRztBQUFBLEVBQ3pDO0FBQUEsRUFFQSxZQUFZLElBQUksTUFBTSxPQUFPLEtBQUssTUFBTSxLQUFLLE9BQU87QUFDbEQsV0FBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLEtBQUssSUFBSSxDQUFDLE1BQU0sS0FBSyxHQUFHLEdBQUc7QUFBQSxFQUMzRDtBQUFBLEVBRUEsY0FBYyxjQUFjLEtBQUssS0FBSztBQUNwQyxVQUFNLElBQUksS0FBSyxNQUFNLFVBQVU7QUFDL0IsU0FBSyxNQUFNLEVBQUU7QUFDYixTQUFLLE9BQU8sRUFBRTtBQUNkLFdBQU87QUFBQSxFQUNUO0FBQUE7QUFBQTtBQUFBLEVBSUEsSUFBSSxRQUFRO0FBQ1YsV0FBTyxLQUFLLE1BQU07QUFBQSxFQUNwQjtBQUFBLEVBRUEsUUFBUSxjQUFjO0FBQ3BCLFFBQUksS0FBSyxTQUFTLGFBQWMsUUFBTyxLQUFLLGNBQWM7QUFDMUQsVUFBTTtBQUFBLE1BQ0o7QUFBQSxNQUNBLFlBQVksZ0JBQWdCLFlBQVksQ0FBQyxTQUFTLGdCQUFnQixLQUFLLElBQUksQ0FBQztBQUFBLE1BQzVFLEVBQUMsS0FBSyxLQUFLLEtBQUssT0FBTyxLQUFLLEtBQUssS0FBSyxLQUFLLE1BQU0sS0FBSyxPQUFPLEtBQUssTUFBSztBQUFBLElBQ3pFO0FBQUEsRUFDRjtBQUFBLEVBRUEsTUFBTSxNQUFNO0FBQ1YsV0FBTyxLQUFLLFNBQVM7QUFBQSxFQUN2QjtBQUFBO0FBQUEsRUFHQSxNQUFNLE9BQU87QUFDWCxRQUFJLE9BQU8sVUFBVSxVQUFVO0FBQzdCLFlBQU0sV0FBVyw2QkFBNkIsNkJBQTZCO0FBQUEsSUFDN0U7QUFDQSxTQUFLLFFBQVEsS0FBSyxNQUFNLE1BQU0sS0FBSztBQUNuQyxTQUFLLGNBQWM7QUFDbkIsU0FBSyxvQkFBb0IsS0FBSyxPQUFPO0FBQ3JDLFNBQUssb0JBQW9CLEtBQUssT0FBTztBQUVyQyxVQUFNLFNBQVMsS0FBSyxnQkFBZ0I7QUFDcEMsUUFBSSxLQUFLLE1BQU0sTUFBTSxHQUFHLEVBQUcsUUFBTztBQUVsQyxVQUFNO0FBQUEsTUFDSjtBQUFBLE1BQ0EsMEJBQTBCLEtBQUssTUFBTSxLQUFLLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFBQSxNQUN4RDtBQUFBLFFBQ0UsS0FBSyxLQUFLO0FBQUEsUUFDVixPQUFPLEtBQUs7QUFBQSxRQUNaLEtBQUssS0FBSyxNQUFNO0FBQUEsUUFDaEIsT0FBTyxLQUFLO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxhQUFhLE9BQU8sS0FBSyxJQUFJLE1BQU07QUFDakMsVUFBTSxhQUFhLEtBQUssQ0FBQztBQUN6QixVQUFNLFdBQVcsT0FBTyxVQUFJLFFBQVEsS0FBSyxDQUFDLElBQUk7QUFDOUMsVUFBTSxTQUFTLE9BQU8sVUFBSSxRQUFRLEtBQUssQ0FBQyxJQUFJLEtBQUssQ0FBQztBQUNsRCxVQUFNLE9BQU8sS0FBSyxTQUFTLFVBQVUsWUFBWSxDQUFDLENBQUMsVUFBVSxPQUFPLE1BQU07QUFDMUUsVUFBTSxNQUFNLEtBQUssTUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJO0FBQzNDLFFBQUksQ0FBQyxLQUFNLFFBQU87QUFDbEIsVUFBTSxRQUFRLEtBQUssUUFBUSxFQUFDLEtBQUssTUFBTSxRQUFRLFVBQVUsWUFBWSxRQUFRLEtBQUksQ0FBQztBQUNsRixRQUFJLE1BQU0sUUFBUyxRQUFPLElBQUksUUFBUSxhQUFhLE1BQU0sT0FBTztBQUNoRSxXQUFPLElBQUksUUFBUSxTQUFTLEtBQUssRUFBRSxRQUFRLFNBQVMsUUFBUSxNQUFNLFVBQVUsTUFBTSxLQUFLLENBQUM7QUFBQSxFQUMxRjtBQUFBO0FBQUEsRUFHQSxrQkFBa0I7QUFDaEIsUUFBSSxDQUFDLEtBQUssb0JBQXFCLE1BQUssZUFBZSxVQUFVO0FBQzdELFVBQU0sT0FBTyxLQUFLLGVBQWU7QUFDakMsUUFBSSxDQUFDLEtBQUssTUFBTSxNQUFNLFFBQVEsRUFBRyxRQUFPLEVBQUUsS0FBSyxxQkFBcUI7QUFFcEUsU0FBSyxjQUFjO0FBQ25CLFVBQU0sYUFBYSxLQUFLLGdCQUFnQjtBQUN4QyxTQUFLLFFBQVEsTUFBTSxLQUFLO0FBQ3hCLFVBQU0sWUFBWSxLQUFLLGdCQUFnQjtBQUN2QyxTQUFLO0FBQ0wsV0FBTyxLQUFLLGFBQWEsTUFBTSxZQUFZLFNBQVM7QUFBQSxFQUN0RDtBQUFBO0FBQUEsRUFHQSxpQkFBaUI7QUFDZixRQUFJLE9BQU8sS0FBSyxnQkFBZ0I7QUFDaEMsV0FBTyxLQUFLLE1BQU0sTUFBTSxFQUFFLEdBQUc7QUFDM0IsV0FBSyxjQUFjO0FBQ25CLGFBQU8sS0FBSyxXQUFXLFVBQUksSUFBSSxHQUFHLE1BQU0sS0FBSyxnQkFBZ0IsQ0FBQztBQUFBLElBQ2hFO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQTtBQUFBLEVBR0Esa0JBQWtCO0FBQ2hCLFFBQUksT0FBTyxLQUFLLGNBQWM7QUFDOUIsV0FBTyxLQUFLLE1BQU0sTUFBTSxHQUFHLEdBQUc7QUFDNUIsV0FBSyxjQUFjO0FBQ25CLGFBQU8sS0FBSyxXQUFXLFVBQUksSUFBSSxHQUFHLE1BQU0sS0FBSyxjQUFjLENBQUM7QUFBQSxJQUM5RDtBQUNBLFdBQU87QUFBQSxFQUNUO0FBQUE7QUFBQSxFQUdBLGdCQUFnQjtBQUNkLFFBQUksT0FBTyxLQUFLLGdCQUFnQjtBQUNoQyxXQUFPLEtBQUssTUFBTSxNQUFNLEVBQUUsS0FBSyxLQUFLLE1BQU0sTUFBTSxFQUFFLEdBQUc7QUFDbkQsWUFBTSxLQUFLLGFBQWEsS0FBSyxJQUFJO0FBQ2pDLFdBQUssY0FBYztBQUNuQixhQUFPLEtBQUssV0FBVyxJQUFJLE1BQU0sS0FBSyxnQkFBZ0IsQ0FBQztBQUFBLElBQ3pEO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQTtBQUFBLEVBR0Esa0JBQWtCO0FBQ2hCLFFBQUksT0FBTyxLQUFLLGNBQWM7QUFDOUIsV0FDRSxLQUFLLE1BQU0sTUFBTSxFQUFFLEtBQ25CLEtBQUssTUFBTSxNQUFNLEVBQUUsS0FDbkIsS0FBSyxNQUFNLE1BQU0sRUFBRSxLQUNuQixLQUFLLE1BQU0sTUFBTSxFQUFFLEtBQ25CLEtBQUssTUFBTSxNQUFNLEVBQUUsR0FDbkI7QUFDQSxZQUFNLEtBQUssYUFBYSxLQUFLLElBQUk7QUFDakMsV0FBSyxjQUFjO0FBQ25CLGFBQU8sS0FBSyxXQUFXLElBQUksTUFBTSxLQUFLLGNBQWMsQ0FBQztBQUFBLElBQ3ZEO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFBQTtBQUFBLEVBR0EsZ0JBQWdCO0FBQ2QsUUFBSSxPQUFPLEtBQUssb0JBQW9CO0FBQ3BDLFdBQU8sS0FBSyxNQUFNLE1BQU0sSUFBSSxLQUFLLEtBQUssTUFBTSxNQUFNLEtBQUssR0FBRztBQUN4RCxZQUFNLEtBQUssYUFBYSxLQUFLLElBQUk7QUFDakMsV0FBSyxjQUFjO0FBQ25CLGFBQU8sS0FBSyxXQUFXLElBQUksTUFBTSxLQUFLLG9CQUFvQixDQUFDO0FBQUEsSUFDN0Q7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUFBO0FBQUEsRUFHQSxzQkFBc0I7QUFDcEIsUUFBSSxPQUFPLEtBQUssV0FBVztBQUMzQixXQUFPLEtBQUssTUFBTSxNQUFNLFFBQVEsS0FBSyxLQUFLLE1BQU0sTUFBTSxNQUFNLEtBQUssS0FBSyxNQUFNLE1BQU0sTUFBTSxHQUFHO0FBQ3pGLFlBQU0sS0FBSyxhQUFhLEtBQUssSUFBSTtBQUNqQyxXQUFLLGNBQWM7QUFDbkIsYUFBTyxLQUFLLFdBQVcsSUFBSSxNQUFNLEtBQUssV0FBVyxDQUFDO0FBQUEsSUFDcEQ7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUFBO0FBQUEsRUFHQSxhQUFhO0FBQ1gsUUFBSSxLQUFLLFNBQVMsTUFBTSxLQUFLO0FBQzNCLGFBQU8sS0FBSyxXQUFXLEtBQUssY0FBYyxHQUFHLFVBQUksVUFBVSxLQUFLLFdBQVcsQ0FBQztBQUFBLElBQzlFO0FBQ0EsUUFBSSxLQUFLLFNBQVMsTUFBTSxPQUFPO0FBQzdCLGFBQU8sS0FBSyxXQUFXLEtBQUssY0FBYyxHQUFHLFVBQUksWUFBWSxLQUFLLFdBQVcsQ0FBQztBQUFBLElBQ2hGO0FBQ0EsV0FBTyxLQUFLLGFBQWE7QUFBQSxFQUMzQjtBQUFBO0FBQUEsRUFHQSxlQUFlO0FBQ2IsUUFBSSxPQUFPLEtBQUssYUFBYTtBQUM3QixVQUFNLFFBQVEsS0FBSztBQUNuQixXQUFPLE1BQU07QUFDWCxVQUFJLEtBQUssTUFBTSxNQUFNLEdBQUcsR0FBRztBQUN6QixjQUFNLE1BQU0sS0FBSyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxLQUFLLG9CQUFxQixNQUFLLGVBQWUsWUFBWSxHQUFHO0FBRWxFLGNBQU0sS0FDSixLQUFLLE1BQU0sTUFBTSxRQUFRLEtBQUssS0FBSyxTQUFTLHVCQUF1QixLQUFLLGNBQWMsSUFDbEYsVUFBSSxzQkFDSixVQUFJO0FBRVYsY0FBTSxnQkFBZ0IsS0FBSztBQUMzQixjQUFNLFFBQVEsS0FBSztBQUNuQixjQUFNLE1BQU0sS0FBSyxNQUFNO0FBQ3ZCLGFBQUssUUFBUSxNQUFNLFVBQVU7QUFDN0IsWUFBSSxPQUFPLFVBQUksZUFBZSxLQUFLLE1BQU0sTUFBTSxNQUFNLEtBQUssS0FBSyxjQUFjLEdBQUc7QUFDOUUsZ0JBQU0sT0FBTyxLQUFLLGtCQUFrQjtBQUNwQyxnQkFBTSxXQUFXLEtBQUssTUFBTTtBQUM1QixlQUFLLFFBQVEsTUFBTSxNQUFNO0FBQ3pCLGlCQUFPLEtBQUssYUFBYSxLQUFLLE9BQU8sVUFBVSxVQUFJLE9BQU8sQ0FBQyxlQUFlLE1BQU0sSUFBSSxDQUFDO0FBQUEsUUFDdkYsT0FBTztBQUNMLGlCQUFPLEtBQUssWUFBWSxJQUFJLE1BQU0sZUFBZSxLQUFLLEtBQUs7QUFBQSxRQUM3RDtBQUNBO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxNQUFNLE1BQU0sUUFBUSxHQUFHO0FBQzlCLGNBQU0sVUFBVSxLQUFLLGNBQWM7QUFDbkMsWUFBSSxDQUFDLEtBQUssb0JBQXFCLE1BQUssZUFBZSxZQUFZLE9BQU87QUFFdEUsY0FBTSxLQUNKLEtBQUssTUFBTSxNQUFNLFFBQVEsS0FBSyxLQUFLLFNBQVMsdUJBQXVCLEtBQUssY0FBYyxJQUNsRixVQUFJLHdCQUNKLFVBQUk7QUFFVixjQUFNLFFBQVEsS0FBSyxnQkFBZ0I7QUFDbkMsY0FBTSxXQUFXLEtBQUssTUFBTTtBQUM1QixhQUFLLFFBQVEsTUFBTSxRQUFRO0FBQzNCLGVBQU8sS0FBSyxZQUFZLElBQUksTUFBTSxPQUFPLFFBQVE7QUFDakQ7QUFBQSxNQUNGO0FBQ0E7QUFBQSxJQUNGO0FBQ0EsU0FBSyxvQkFBb0I7QUFDekIsV0FBTztBQUFBLEVBQ1Q7QUFBQTtBQUFBLEVBR0EsZUFBZTtBQUNiLFlBQVEsS0FBSyxNQUFNO0FBQUEsTUFDakIsS0FBSyxNQUFNO0FBQUEsTUFDWCxLQUFLLE1BQU07QUFBQSxNQUNYLEtBQUssTUFBTTtBQUFBLE1BQ1gsS0FBSyxNQUFNO0FBQUEsTUFDWCxLQUFLLE1BQU07QUFDVCxlQUFPLEtBQUssZ0JBQWdCO0FBQUEsTUFDOUIsS0FBSyxNQUFNO0FBQ1QsZUFBTyxLQUFLLHdCQUF3QjtBQUFBLE1BQ3RDLEtBQUssTUFBTTtBQUNULGVBQU8sS0FBSyw4QkFBOEI7QUFBQSxNQUM1QyxLQUFLLE1BQU07QUFDVCxlQUFPLEtBQUssVUFBVTtBQUFBLE1BQ3hCLEtBQUssTUFBTTtBQUNULGVBQU8sS0FBSyxTQUFTO0FBQUEsSUFDekI7QUFFQSxVQUFNLFdBQVcsb0JBQW9CLHFCQUFxQixnQkFBZ0IsS0FBSyxJQUFJLENBQUMsSUFBSTtBQUFBLE1BQ3RGLEtBQUssS0FBSztBQUFBLE1BQ1YsT0FBTyxLQUFLO0FBQUEsTUFDWixLQUFLLEtBQUssTUFBTTtBQUFBLE1BQ2hCLE9BQU8sS0FBSztBQUFBLElBQ2QsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVBLGtCQUFrQjtBQUNoQixXQUFPLEtBQUssY0FBYyxLQUFLLE1BQU0sS0FBSyxLQUFLLEtBQUssTUFBTSxLQUFLLFVBQUksT0FBTyxLQUFLLEtBQUssQ0FBQztBQUFBLEVBQ3ZGO0FBQUEsRUFFQSwwQkFBMEI7QUFDeEIsVUFBTSxRQUFRLEtBQUs7QUFDbkIsVUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixVQUFNLFFBQVEsS0FBSyxRQUFRLE1BQU0sVUFBVTtBQUMzQyxRQUFJLFNBQVMsSUFBSSxLQUFLLEdBQUc7QUFDdkIsWUFBTSxXQUFXLHVCQUF1Qix3QkFBd0IsS0FBSyxJQUFJO0FBQUEsUUFDdkUsS0FBSztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQSxPQUFPLEtBQUs7QUFBQSxNQUNkLENBQUM7QUFBQSxJQUNIO0FBRUEsUUFBSSxDQUFDLEtBQUssTUFBTSxNQUFNLE1BQU0sRUFBRyxRQUFPLEtBQUssTUFBTSxPQUFPLEtBQUssVUFBSSxJQUFJLEtBQUs7QUFDMUUsU0FBSyxjQUFjO0FBQ25CLFVBQU0sT0FBTyxLQUFLLGtCQUFrQjtBQUNwQyxVQUFNLFdBQVcsS0FBSyxNQUFNO0FBQzVCLFNBQUssUUFBUSxNQUFNLE1BQU07QUFDekIsV0FBTyxLQUFLLGFBQWEsT0FBTyxVQUFVLFVBQUksTUFBTSxDQUFDLE9BQU8sSUFBSSxDQUFDO0FBQUEsRUFDbkU7QUFBQSxFQUVBLGdDQUFnQztBQUM5QixTQUFLLFFBQVEsTUFBTSxNQUFNO0FBQ3pCLFVBQU0sT0FBTyxLQUFLLGdCQUFnQjtBQUNsQyxTQUFLLFFBQVEsTUFBTSxNQUFNO0FBQ3pCLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxZQUFZO0FBQ1YsVUFBTSxRQUFRLEtBQUssUUFBUSxNQUFNLFFBQVE7QUFDekMsVUFBTSxXQUFXLENBQUM7QUFDbEIsUUFBSSxvQkFBb0IsS0FBSyxPQUFPO0FBRXBDLFFBQUksQ0FBQyxLQUFLLE1BQU0sTUFBTSxRQUFRLEdBQUc7QUFDL0IsZUFBUyxLQUFLLEtBQUssZ0JBQWdCLENBQUM7QUFDcEMsVUFBSSxDQUFDLG9CQUFxQixNQUFLLGVBQWUsbUJBQW1CLFNBQVMsR0FBRyxFQUFFLEVBQUUsR0FBRztBQUNwRixhQUFPLEtBQUssTUFBTSxNQUFNLEtBQUssR0FBRztBQUM5QixhQUFLLGNBQWM7QUFDbkIsWUFBSSxLQUFLLE1BQU0sTUFBTSxRQUFRLEVBQUc7QUFDaEMsaUJBQVMsS0FBSyxLQUFLLGdCQUFnQixDQUFDO0FBQ3BDLFlBQUksQ0FBQyxvQkFBcUIsTUFBSyxlQUFlLG1CQUFtQixTQUFTLEdBQUcsRUFBRSxFQUFFLEdBQUc7QUFBQSxNQUN0RjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFdBQVcsS0FBSyxNQUFNO0FBQzVCLFNBQUssUUFBUSxNQUFNLFFBQVE7QUFDM0IsV0FBTyxLQUFLLE1BQU0sT0FBTyxVQUFVLFVBQUksTUFBTSxRQUFRO0FBQUEsRUFDdkQ7QUFBQSxFQUVBLFdBQVc7QUFDVCxVQUFNLFFBQVEsS0FBSyxRQUFRLE1BQU0sTUFBTTtBQUN2QyxVQUFNLFFBQVEsQ0FBQztBQUNmLFFBQUksbUJBQW1CLEtBQUssT0FBTztBQUVuQyxRQUFJLENBQUMsS0FBSyxNQUFNLE1BQU0sTUFBTSxHQUFHO0FBQzdCLFlBQU0sS0FBSyxLQUFLLGNBQWMsQ0FBQztBQUMvQixVQUFJLENBQUMsbUJBQW9CLE1BQUssZUFBZSxpQkFBaUIsTUFBTSxHQUFHLEVBQUUsRUFBRSxDQUFDLEVBQUUsR0FBRztBQUNqRixhQUFPLEtBQUssTUFBTSxNQUFNLEtBQUssR0FBRztBQUM5QixhQUFLLGNBQWM7QUFDbkIsWUFBSSxLQUFLLE1BQU0sTUFBTSxNQUFNLEVBQUc7QUFDOUIsY0FBTSxLQUFLLEtBQUssY0FBYyxDQUFDO0FBQy9CLFlBQUksQ0FBQyxtQkFBb0IsTUFBSyxlQUFlLGlCQUFpQixNQUFNLEdBQUcsRUFBRSxFQUFFLENBQUMsRUFBRSxHQUFHO0FBQUEsTUFDbkY7QUFBQSxJQUNGO0FBRUEsVUFBTSxXQUFXLEtBQUssTUFBTTtBQUM1QixTQUFLLFFBQVEsTUFBTSxNQUFNO0FBQ3pCLFdBQU8sS0FBSyxNQUFNLE9BQU8sVUFBVSxVQUFJLEtBQUssS0FBSztBQUFBLEVBQ25EO0FBQUEsRUFFQSxnQkFBZ0I7QUFDZCxXQUFPLENBQUMsS0FBSyxnQkFBZ0IsSUFBSSxLQUFLLFFBQVEsTUFBTSxLQUFLLEdBQUcsS0FBSyxnQkFBZ0IsRUFBRTtBQUFBLEVBQ3JGO0FBQUEsRUFFQSxvQkFBb0I7QUFDbEIsVUFBTSxPQUFPLENBQUM7QUFDZCxRQUFJLGdCQUFnQixLQUFLLE9BQU87QUFFaEMsUUFBSSxDQUFDLEtBQUssTUFBTSxNQUFNLE1BQU0sR0FBRztBQUM3QixXQUFLLEtBQUssS0FBSyxnQkFBZ0IsQ0FBQztBQUNoQyxVQUFJLENBQUMsZ0JBQWlCLE1BQUssZUFBZSxvQkFBb0IsS0FBSyxHQUFHLEVBQUUsRUFBRSxHQUFHO0FBQzdFLGFBQU8sS0FBSyxNQUFNLE1BQU0sS0FBSyxHQUFHO0FBQzlCLGFBQUssY0FBYztBQUNuQixZQUFJLEtBQUssTUFBTSxNQUFNLE1BQU0sRUFBRztBQUM5QixhQUFLLEtBQUssS0FBSyxnQkFBZ0IsQ0FBQztBQUNoQyxZQUFJLENBQUMsZ0JBQWlCLE1BQUssZUFBZSxvQkFBb0IsS0FBSyxHQUFHLEVBQUUsRUFBRSxHQUFHO0FBQUEsTUFDL0U7QUFBQSxJQUNGO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFDRjs7O0FDMzZCQSxJQUFNLGlCQUFpQixVQUFVO0FBQUEsRUFDL0IsYUFBYTtBQUFBLEVBQ2IsVUFBVTtBQUFBLEVBQ1YsaUJBQWlCO0FBQUEsRUFDakIsZUFBZTtBQUFBLEVBQ2Ysa0JBQWtCO0FBQ3BCLENBQUM7QUFFRCxJQUFNLGFBQWEsSUFBSSxJQUFJLFFBQVEsY0FBYyxDQUFDO0FBQ2xELFNBQVMsYUFBYSxXQUFXQyxRQUFPLGdCQUFnQjtBQUN0RCxRQUFNLE9BQU8sWUFBWSxRQUFRLFNBQVMsSUFBSTtBQUM5QyxNQUFJLENBQUMsTUFBTSxPQUFRLFFBQU9BO0FBRTFCLFFBQU0sU0FBUyxFQUFDLEdBQUdBLE1BQUk7QUFDdkIsYUFBVyxPQUFPLE1BQU07QUFDdEIsUUFBSSxDQUFDLFdBQVcsSUFBSSxHQUFHLEVBQUcsT0FBTSxJQUFJLFVBQVUsMEJBQTBCLEdBQUcsRUFBRTtBQUM3RSxVQUFNLFFBQVEsVUFBVSxHQUFHO0FBQzNCLFFBQUksT0FBTyxVQUFVLFNBQVU7QUFDL0IsV0FBTyxHQUFHLElBQUk7QUFBQSxFQUNoQjtBQUNBLFNBQU8sVUFBVSxNQUFNO0FBQ3pCO0FBRUEsSUFBTSxrQkFBa0IsVUFBVTtBQUFBLEVBQ2hDLHlCQUF5QjtBQUFBLEVBQ3pCLDhCQUE4QjtBQUFBLEVBQzlCLHFCQUFxQjtBQUFBLEVBQ3JCLFFBQVE7QUFDVixDQUFDO0FBRUQsU0FBUyxLQUFLLEdBQUcsR0FBRyxLQUFLO0FBQ3ZCLFFBQU0sUUFBUSxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUc7QUFDakMsTUFBSSxPQUFPLFVBQVUsVUFBVyxPQUFNLElBQUksVUFBVSxtQkFBbUIsR0FBRyxFQUFFO0FBQzVFLFNBQU87QUFDVDtBQUVPLFNBQVMsY0FBYyxNQUFNQSxRQUFPLGlCQUFpQjtBQUMxRCxNQUFJLENBQUMsS0FBTSxRQUFPQTtBQUNsQixTQUFPLFVBQVU7QUFBQSxJQUNmLHlCQUF5QixLQUFLLE1BQU1BLE9BQU0seUJBQXlCO0FBQUEsSUFDbkUsOEJBQThCLEtBQUssTUFBTUEsT0FBTSw4QkFBOEI7QUFBQSxJQUM3RSxxQkFBcUIsS0FBSyxNQUFNQSxPQUFNLHFCQUFxQjtBQUFBLElBQzNELFFBQVEsYUFBYSxLQUFLLFFBQVFBLE1BQUssTUFBTTtBQUFBLEVBQy9DLENBQUM7QUFDSDs7O0FDcENBLElBQU0saUJBQWlCLGVBQWUsRUFBQyxxQkFBcUIsTUFBSyxDQUFDO0FBQ2xFLGtCQUFrQixjQUFjO0FBQ2hDLGtCQUFrQixjQUFjO0FBQ2hDLGVBQWUsY0FBYztBQUU3QixJQUFNLGNBQU4sTUFBTSxhQUFZO0FBQUEsRUFDaEI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFFQSxZQUFZLE1BQU0sV0FBVztBQUMzQixTQUFLLE9BQU8sY0FBYyxNQUFNLFdBQVcsSUFBSTtBQUMvQyxTQUFLLGFBQ0gscUJBQXFCLGVBQWMsVUFBVSxZQUFZLGdCQUN6RCxNQUFNLEtBQUssSUFBSTtBQUVqQixVQUFNLFlBQVksRUFBQyxVQUFVLEtBQUssV0FBVyxNQUFNLEtBQUssS0FBSTtBQUM1RCxTQUFLLGVBQWUsSUFBSSxZQUFZLFNBQVM7QUFDN0MsU0FBSyxtQkFBbUIsSUFBSSxZQUFZLFdBQVcsSUFBSTtBQUN2RCxTQUFLLGFBQWEsSUFBSSxVQUFVLFNBQVM7QUFDekMsU0FBSyxVQUFVLElBQUksT0FBTyxLQUFLLEtBQUssUUFBUSxLQUFLLFNBQVM7QUFDMUQsV0FBTyxPQUFPLElBQUk7QUFBQSxFQUNwQjtBQUFBLEVBRUEsTUFBTSxNQUFNO0FBQ1YsV0FBTyxJQUFJLGFBQVksTUFBTSxJQUFJO0FBQUEsRUFDbkM7QUFBQSxFQUVBLGlCQUFpQixXQUFXLFNBQVMsTUFBTTtBQUN6QyxTQUFLLFVBQVUseUJBQXlCLFdBQVcsU0FBUyxJQUFJO0FBQ2hFLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxpQkFBaUIsUUFBUSxTQUFTLE1BQU07QUFDdEMsU0FBSyxVQUFVLHlCQUF5QixRQUFRLFNBQVMsSUFBSTtBQUM3RCxXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsYUFBYSxVQUFVLGFBQWE7QUFDbEMsU0FBSyxVQUFVLGFBQWEsVUFBVSxXQUFXO0FBQ2pELFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxpQkFBaUIsTUFBTSxNQUFNLE1BQU07QUFDakMsU0FBSyxVQUFVLGlCQUFpQixNQUFNLE1BQU0sSUFBSTtBQUNoRCxXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRUEsaUJBQWlCLE1BQU0sTUFBTSxPQUFPO0FBQ2xDLFNBQUssVUFBVSxpQkFBaUIsTUFBTSxNQUFNLEtBQUs7QUFDakQsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVBLFlBQVksTUFBTTtBQUNoQixXQUFPLEtBQUssVUFBVSxVQUFVLElBQUksSUFBSTtBQUFBLEVBQzFDO0FBQUEsRUFFQSxpQkFBaUI7QUFDZixXQUFPLEtBQUssVUFBVSxlQUFlO0FBQUEsRUFDdkM7QUFBQSxFQUVBLE1BQU0sWUFBWTtBQUNoQixRQUFJO0FBQ0YsYUFBTyxLQUFLLFVBQVUsS0FBSyxRQUFRLE1BQU0sVUFBVSxDQUFDO0FBQUEsSUFDdEQsU0FBUyxPQUFPO0FBQ2QsYUFBTyxFQUFDLE9BQU8sT0FBTyxNQUFLO0FBQUEsSUFDN0I7QUFBQSxFQUNGO0FBQUEsRUFFQSxVQUFVLEtBQUs7QUFDYixRQUFJO0FBQ0YsWUFBTSxXQUFXLEtBQUssYUFBYSxNQUFNLEtBQUssSUFBSSxZQUFZLEtBQUssU0FBUyxDQUFDO0FBQzdFLGFBQU8sRUFBQyxPQUFPLE1BQU0sTUFBTSxLQUFLLG9CQUFvQixRQUFRLEVBQUM7QUFBQSxJQUMvRCxTQUFTLE9BQU87QUFDZCxhQUFPLEVBQUMsT0FBTyxPQUFPLE1BQUs7QUFBQSxJQUM3QjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLG9CQUFvQixVQUFVO0FBQzVCLFFBQUksU0FBUyxTQUFTLFlBQWEsUUFBTztBQUMxQyxRQUFJLFNBQVMsU0FBUyxnQkFBaUIsUUFBTztBQUM5QyxXQUFPLFNBQVM7QUFBQSxFQUNsQjtBQUFBLEVBRUEsTUFBTSxZQUFZO0FBQ2hCLFVBQU0sTUFBTSxLQUFLLFFBQVEsTUFBTSxVQUFVO0FBQ3pDLFVBQU0saUJBQWlCLEtBQUssYUFBYSxLQUFLLE1BQU0sR0FBRztBQUN2RCxtQkFBZSxRQUFRLEtBQUssVUFBVSxLQUFLLE1BQU0sR0FBRztBQUNwRCxtQkFBZSxNQUFNO0FBQ3JCLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFQSxTQUFTLFlBQVksU0FBUztBQUM1QixXQUFPLEtBQUssYUFBYSxLQUFLLFFBQVEsTUFBTSxVQUFVLEdBQUcsT0FBTztBQUFBLEVBQ2xFO0FBQUEsRUFFQSxhQUFhLEtBQUssS0FBSztBQUNyQixRQUFJLElBQUksYUFBYTtBQUNuQixhQUFPLElBQUksU0FBUyxLQUFLLFlBQVksS0FBSyxJQUFJLFlBQVksS0FBSyxXQUFXLEdBQUcsQ0FBQztBQUFBLElBQ2hGLE9BQU87QUFDTCxXQUFLLGlCQUFpQixNQUFNLEtBQU0sTUFBTSxJQUFJLFlBQVksS0FBSyxXQUFXLEdBQUcsQ0FBRTtBQUM3RSxhQUFPLElBQUksU0FBUyxLQUFLLFlBQVksS0FBSyxHQUFHO0FBQUEsSUFDL0M7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxJQUFNLFlBQU4sY0FBd0IsS0FBSztBQUFBLEVBQzNCLFlBQVksTUFBTTtBQUNoQixVQUFNLElBQUk7QUFDVixTQUFLLGNBQWM7QUFBQSxFQUNyQjtBQUFBLEVBRUEsaUJBQWlCLE1BQU07QUFDckIsUUFBSSxnQkFBZ0IsSUFBSyxRQUFPLEtBQUssUUFBUSxFQUFFLEtBQUssRUFBRTtBQUN0RCxlQUFXLE9BQU8sS0FBTSxRQUFPLENBQUMsS0FBSyxLQUFLLEdBQUcsQ0FBQztBQUFBLEVBQ2hEO0FBQUEsRUFFQSxpQkFBaUIsT0FBTyxhQUFhO0FBQ25DLFdBQU8sYUFBYSxlQUFlLFFBQVEsY0FBYyxLQUFLLGNBQWMsS0FBSztBQUFBLEVBQ25GO0FBQUEsRUFFQSxjQUFjLE9BQU87QUFDbkIsVUFBTSxjQUFjLEtBQUssVUFBVSxLQUFLO0FBQ3hDLFlBQVEsWUFBWSxNQUFNO0FBQUEsTUFDeEIsS0FBSyxRQUFRO0FBQ1gsY0FBTSxRQUFRLGlCQUFpQixRQUFRLE1BQU0sQ0FBQyxJQUFJLE1BQU0sT0FBTyxFQUFFLEtBQUssRUFBRTtBQUN4RSxZQUFJLFVBQVUsT0FBVyxRQUFPO0FBQ2hDLGVBQU8sS0FBSyxTQUFTLFlBQVksS0FBSyxjQUFjLEtBQUssQ0FBQztBQUFBLE1BQzVEO0FBQUEsTUFDQSxLQUFLLE9BQU87QUFDVixjQUFNLFFBQVEsS0FBSyxpQkFBaUIsS0FBSztBQUN6QyxZQUFJLENBQUMsTUFBTyxRQUFPO0FBQ25CLGVBQU8sS0FBSyxTQUFTO0FBQUEsVUFDbkIsWUFBWSxRQUFRLGFBQWEsS0FBSyxjQUFjLE1BQU0sQ0FBQyxDQUFDLElBQUksWUFBWTtBQUFBLFVBQzVFLFlBQVksVUFBVSxhQUFhLEtBQUssY0FBYyxNQUFNLENBQUMsQ0FBQyxJQUFJLFlBQVk7QUFBQSxRQUNoRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBO0FBQ0UsZUFBTztBQUFBLElBQ1g7QUFBQSxFQUNGO0FBQUEsRUFFQSxRQUFRLEtBQUssS0FBSztBQUNoQixRQUFJO0FBQ0YsWUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLEdBQUc7QUFDN0IsVUFBSSxlQUFlLFFBQVMsUUFBTyxJQUFJLE1BQU0sQ0FBQyxRQUFRLEdBQUc7QUFDekQsYUFBTztBQUFBLElBQ1QsU0FBUyxLQUFLO0FBQ1osYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBQUEsRUFFQSxJQUFJLEtBQUssS0FBSztBQUNaLFdBQU8sSUFBSSxTQUFTLE1BQU0sS0FBSyxHQUFHO0FBQUEsRUFDcEM7QUFDRjtBQUVBLElBQU0sb0JBQW9CLElBQUksWUFBWTtBQUFBLEVBQ3hDLHlCQUF5QjtBQUMzQixDQUFDOzs7QUNySE0sU0FBUyxRQUFRLE1BQWdCLE9BQU8sSUFBYTtBQUMxRCxNQUFJLFNBQVMsUUFBUyxRQUFPO0FBQzdCLE1BQUksU0FBUyxVQUFVLFNBQVMsU0FBVSxRQUFPLEdBQUcsSUFBSSxLQUFLLEtBQUssUUFBUSxRQUFRLEVBQUUsQ0FBQztBQUNyRixTQUFPLEdBQUcsSUFBSSxJQUFJLElBQUk7QUFDeEI7OztBQzdDQSxJQUFNLFdBQVc7QUFHakIsSUFBTSxhQUFhLENBQUMsU0FBaUIsS0FBSyxRQUFRLFdBQVcsRUFBRTtBQUd4RCxTQUFTLGNBQWMsTUFBdUI7QUFDbkQsU0FBTyxTQUFTLEtBQUssSUFBSTtBQUMzQjtBQWNBLElBQU0sUUFBUSxvQkFBSSxJQUFvQjtBQUV0QyxTQUFTLFFBQVEsU0FBeUI7QUFDeEMsTUFBSSxLQUFLLE1BQU0sSUFBSSxPQUFPO0FBQzFCLE1BQUksR0FBSSxRQUFPO0FBQ2YsUUFBTSxXQUFXLFdBQVcsT0FBTyxFQUFFLE1BQU0sR0FBRztBQUM5QyxNQUFJLFNBQVM7QUFDYixXQUFTLFFBQVEsQ0FBQyxTQUFTLE1BQU07QUFDL0IsVUFBTSxPQUFPLE1BQU0sU0FBUyxTQUFTO0FBQ3JDLFFBQUksWUFBWSxNQUFNO0FBRXBCLGdCQUFVLE9BQU8sT0FBTztBQUN4QjtBQUFBLElBQ0Y7QUFDQSxlQUFXLE1BQU0sU0FBUztBQUN4QixVQUFJLE9BQU8sSUFBSyxXQUFVO0FBQUEsZUFDakIsT0FBTyxJQUFLLFdBQVU7QUFBQSxVQUMxQixXQUFVLEdBQUcsUUFBUSxxQkFBcUIsTUFBTTtBQUFBLElBQ3ZEO0FBQ0EsUUFBSSxDQUFDLEtBQU0sV0FBVTtBQUFBLEVBQ3ZCLENBQUM7QUFDRCxPQUFLLElBQUksT0FBTyxJQUFJLE1BQU0sR0FBRztBQUM3QixRQUFNLElBQUksU0FBUyxFQUFFO0FBQ3JCLFNBQU87QUFDVDtBQUdPLFNBQVMsbUJBQW1CLFNBQWlCLE1BQXVCO0FBQ3pFLE1BQUksQ0FBQyxjQUFjLE9BQU8sRUFBRyxRQUFPLFdBQVcsT0FBTyxNQUFNLFdBQVcsSUFBSTtBQUMzRSxTQUFPLFFBQVEsT0FBTyxFQUFFLEtBQUssV0FBVyxJQUFJLENBQUM7QUFDL0M7OztBQy9CQSxJQUFNLGNBQWMsb0JBQUksSUFBSSxDQUFDLFNBQVMsUUFBUSxXQUFXLFVBQVUsT0FBTyxhQUFhLENBQUM7QUFDeEYsSUFBTSxnQkFBZ0Isb0JBQUksSUFBSSxDQUFDLE9BQU8sZUFBZSxTQUFTLFNBQVMsQ0FBQztBQUdqRSxJQUFNLHVCQUF1QjtBQUc3QixJQUFNLHNCQUFzQjtBQU01QixJQUFNLGtCQUFrQixDQUFDLE9BQWUsV0FDN0MsUUFBUSxXQUFXLEdBQUcsS0FBSztBQU03QixJQUFNLGFBQ0o7QUFFRixJQUFNLFlBQVk7QUFFbEIsSUFBTSxhQUFhLENBQUMsTUFBYyxZQUE4QjtBQUM5RCxRQUFNLE1BQWdCLENBQUM7QUFDdkIsYUFBVyxLQUFLLEtBQUssU0FBUyxPQUFPLEdBQUc7QUFDdEMsVUFBTSxLQUFLLEVBQUUsQ0FBQyxLQUFLLEVBQUUsQ0FBQyxLQUFLLEVBQUUsQ0FBQztBQUM5QixRQUFJLE1BQU0sQ0FBQyxJQUFJLFNBQVMsRUFBRSxFQUFHLEtBQUksS0FBSyxFQUFFO0FBQUEsRUFDMUM7QUFDQSxTQUFPO0FBQ1Q7QUFPTyxTQUFTLGFBQWEsT0FBNEI7QUFDdkQsTUFBSSxDQUFDLE1BQU0sT0FBTyxVQUFVLENBQUMsTUFBTSxRQUFRLE1BQU0sVUFBVSxPQUFXLFFBQU8sQ0FBQztBQUM5RSxRQUFNLE9BQU8sT0FBTyxLQUFLLE1BQU0sSUFBSTtBQUNuQyxRQUFNLFNBQVMsSUFBSSxJQUFJLE1BQU0sTUFBTSxRQUFRLENBQUMsU0FBUyxXQUFXLEtBQUssTUFBTSxVQUFVLENBQUMsQ0FBQztBQUN2RixTQUFPLEtBQUssT0FBTyxDQUFDLE9BQU8sT0FBTyxJQUFJLEVBQUUsQ0FBQztBQUMzQztBQU1PLFNBQVMsZ0JBQWdCLE9BQTBCO0FBQ3hELE1BQUksTUFBTSxRQUFRLE1BQU8sUUFBTyxNQUFNLE9BQU87QUFDN0MsU0FBTyxhQUFhLEtBQUssRUFBRSxTQUFTLHNCQUFzQjtBQUM1RDtBQU1PLFNBQVMsY0FBYyxPQUE2QixNQUFzQjtBQUMvRSxRQUFNLFVBQVUsTUFBTSxPQUFPLENBQUMsU0FBUyxXQUFXLEtBQUssTUFBTSxTQUFTLEVBQUUsU0FBUyxJQUFJLENBQUM7QUFDdEYsUUFBTSxPQUFPLFFBQVEsS0FBSyxDQUFDLFNBQVMsS0FBSyxPQUFPO0FBQ2hELE1BQUksTUFBTSxRQUFTLFFBQU8sS0FBSztBQUMvQixRQUFNLFFBQVEsUUFBUSxDQUFDLEtBQUssTUFBTSxDQUFDO0FBQ25DLFNBQU8sK0JBQStCLE9BQU8sUUFBUSxTQUFTO0FBQ2hFO0FBR08sU0FBUyxZQUFZLE9BQXVDO0FBQ2pFLFFBQU0sTUFBZ0IsQ0FBQztBQUN2QixhQUFXLFFBQVEsTUFBTyxLQUFJLENBQUMsSUFBSSxTQUFTLEtBQUssS0FBSyxFQUFHLEtBQUksS0FBSyxLQUFLLEtBQUs7QUFDNUUsU0FBTztBQUNUO0FBNEdPLFNBQVMsb0JBQW9CLEtBSWxDO0FBQ0EsUUFBTSxRQUFxQixDQUFDO0FBQzVCLFFBQU0sU0FBcUMsQ0FBQztBQUM1QyxRQUFNLFdBQXFCLENBQUM7QUFDNUIsTUFBSSxRQUFRLENBQUMsT0FBTyxNQUFNO0FBQ3hCLFVBQU0sUUFBUSxVQUFVLENBQUM7QUFDekIsUUFBSSxPQUFPLFVBQVUsWUFBWSxVQUFVLFFBQVEsTUFBTSxRQUFRLEtBQUssR0FBRztBQUN2RSxlQUFTLEtBQUssR0FBRyxLQUFLLDZEQUE2RDtBQUNuRjtBQUFBLElBQ0Y7QUFDQSxVQUFNLElBQUk7QUFDVixVQUFNLFVBQVUsT0FBTyxLQUFLLENBQUMsRUFBRSxLQUFLLENBQUMsTUFBTSxDQUFDLFlBQVksSUFBSSxDQUFDLENBQUM7QUFDOUQsUUFBSSxTQUFTO0FBQ1gsZUFBUyxLQUFLLEdBQUcsS0FBSywwQkFBMEIsT0FBTyxHQUFHO0FBQzFEO0FBQUEsSUFDRjtBQUNBLFFBQUksT0FBTyxFQUFFLFVBQVUsWUFBWSxDQUFDLEVBQUUsTUFBTSxLQUFLLEdBQUc7QUFDbEQsZUFBUyxLQUFLLEdBQUcsS0FBSyxvQkFBb0I7QUFDMUM7QUFBQSxJQUNGO0FBQ0EsUUFBSSxPQUFPLEVBQUUsU0FBUyxZQUFZLENBQUMsRUFBRSxLQUFLLEtBQUssR0FBRztBQUNoRCxlQUFTLEtBQUssR0FBRyxLQUFLLE1BQU0sRUFBRSxLQUFLLHVEQUF1RDtBQUMxRjtBQUFBLElBQ0Y7QUFDQSxlQUFXLFNBQVMsQ0FBQyxXQUFXLFVBQVUsYUFBYSxHQUFZO0FBQ2pFLFVBQUksRUFBRSxLQUFLLE1BQU0sVUFBYSxPQUFPLEVBQUUsS0FBSyxNQUFNLFVBQVU7QUFDMUQsaUJBQVMsS0FBSyxHQUFHLEtBQUssTUFBTSxFQUFFLEtBQUssYUFBYSxLQUFLLHdCQUF3QjtBQUM3RTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQ0EsUUFBSSxFQUFFLFFBQVEsUUFBVztBQUN2QixZQUFNLE1BQU0sRUFBRTtBQUNkLFVBQ0UsT0FBTyxRQUFRLFlBQ2YsUUFBUSxRQUNSLE1BQU0sUUFBUSxHQUFHLEtBQ2pCLE9BQU8sUUFBUSxHQUFHLEVBQUUsS0FBSyxDQUFDLENBQUMsR0FBRyxDQUFDLE1BQU0sQ0FBQyxLQUFLLE9BQU8sTUFBTSxRQUFRLEdBQ2hFO0FBQ0EsaUJBQVM7QUFBQSxVQUNQLEdBQUcsS0FBSyxNQUFNLEVBQUUsS0FBSztBQUFBLFFBQ3ZCO0FBQ0E7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFVBQU0sT0FBa0IsRUFBRSxPQUFPLEVBQUUsT0FBTyxNQUFNLEVBQUUsS0FBSztBQUN2RCxlQUFXLFNBQVMsQ0FBQyxXQUFXLFVBQVUsYUFBYSxHQUFZO0FBQ2pFLFVBQUksT0FBTyxFQUFFLEtBQUssTUFBTSxTQUFVLE1BQUssS0FBSyxJQUFJLEVBQUUsS0FBSztBQUFBLElBQ3pEO0FBQ0EsUUFBSSxFQUFFLFFBQVEsT0FBVyxNQUFLLE1BQU0sRUFBRSxHQUFJLEVBQUUsSUFBK0I7QUFDM0UsVUFBTSxLQUFLLElBQUk7QUFDZixRQUFJLENBQUMsT0FBTyxLQUFLLEtBQUssR0FBRztBQUN2QixhQUFPLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDbkIsYUFBYSxLQUFLLGVBQWUsUUFBUSxLQUFLLElBQUk7QUFBQSxRQUNsRCxXQUFXLEtBQUs7QUFBQSxNQUNsQjtBQUFBLElBQ0YsV0FBVyxLQUFLLGVBQWUsT0FBTyxLQUFLLEtBQUssRUFBRSxZQUFZLFdBQVcsT0FBTyxHQUFHO0FBQ2pGLGFBQU8sS0FBSyxLQUFLLEVBQUUsY0FBYyxLQUFLO0FBQUEsSUFDeEM7QUFBQSxFQUNGLENBQUM7QUFDRCxTQUFPLEVBQUUsT0FBTyxRQUFRLFNBQVM7QUFDbkM7QUFHTyxTQUFTLGdCQUFnQixLQUF5RDtBQUN2RixNQUFJLE9BQU8sUUFBUSxZQUFZLFFBQVEsUUFBUSxNQUFNLFFBQVEsR0FBRyxHQUFHO0FBQ2pFLFdBQU8sRUFBRSxTQUFTLG9FQUFvRTtBQUFBLEVBQ3hGO0FBQ0EsUUFBTSxJQUFJO0FBQ1YsUUFBTSxVQUFVLE9BQU8sS0FBSyxDQUFDLEVBQUUsS0FBSyxDQUFDLE1BQU0sQ0FBQyxjQUFjLElBQUksQ0FBQyxDQUFDO0FBQ2hFLE1BQUksUUFBUyxRQUFPLEVBQUUsU0FBUyxrQ0FBa0MsT0FBTyxJQUFJO0FBQzVFLE1BQUksT0FBTyxFQUFFLFFBQVEsWUFBWSxDQUFDLE9BQU8sVUFBVSxFQUFFLEdBQUcsS0FBSyxFQUFFLE1BQU0sR0FBRztBQUN0RSxXQUFPLEVBQUUsU0FBUyxvREFBb0Q7QUFBQSxFQUN4RTtBQUNBLE1BQUksT0FBTyxFQUFFLGdCQUFnQixZQUFZLENBQUMsRUFBRSxhQUFhO0FBQ3ZELFdBQU8sRUFBRSxTQUFTLDBDQUEwQztBQUFBLEVBQzlEO0FBQ0EsYUFBVyxTQUFTLENBQUMsU0FBUyxTQUFTLEdBQVk7QUFDakQsUUFBSSxFQUFFLEtBQUssTUFBTSxXQUFjLE9BQU8sRUFBRSxLQUFLLE1BQU0sWUFBWSxDQUFDLEVBQUUsS0FBSyxJQUFJO0FBQ3pFLGFBQU8sRUFBRSxTQUFTLFdBQVcsS0FBSywrQkFBK0I7QUFBQSxJQUNuRTtBQUFBLEVBQ0Y7QUFDQSxTQUFPLEVBQUUsUUFBUSxFQUFFLEdBQUksRUFBNEIsRUFBRTtBQUN2RDtBQUVBLElBQU0sZUFBZSxvQkFBSSxJQUFJLENBQUMsV0FBVyxPQUFPLFdBQVcsY0FBYyxVQUFVLE1BQU0sQ0FBQztBQUMxRixJQUFNLGVBQWUsb0JBQUksSUFBSSxDQUFDLFFBQVEsV0FBVyxRQUFRLFFBQVEsQ0FBQztBQUVsRSxJQUFNLGNBQWMsQ0FBQyxNQUNuQixPQUFPLE1BQU0sWUFDYixNQUFNLFFBQ04sQ0FBQyxNQUFNLFFBQVEsQ0FBQyxLQUNoQixPQUFPLFFBQVEsQ0FBQyxFQUFFLE1BQU0sQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLENBQUMsQ0FBQyxLQUFLLE9BQU8sTUFBTSxRQUFRO0FBRzNELFNBQVMsb0JBQW9CLEtBQXdEO0FBQzFGLFFBQU0sUUFBUTtBQUNkLE1BQUksT0FBTyxRQUFRLFlBQVksUUFBUSxRQUFRLE1BQU0sUUFBUSxHQUFHLEVBQUcsUUFBTyxFQUFFLFNBQVMsTUFBTTtBQUMzRixRQUFNLElBQUk7QUFDVixRQUFNLFVBQVUsT0FBTyxLQUFLLENBQUMsRUFBRSxLQUFLLENBQUMsTUFBTSxDQUFDLGFBQWEsSUFBSSxDQUFDLENBQUM7QUFDL0QsTUFBSSxRQUFTLFFBQU8sRUFBRSxTQUFTLGlDQUFpQyxPQUFPLElBQUk7QUFDM0UsYUFBVyxTQUFTLENBQUMsV0FBVyxPQUFPLFNBQVMsR0FBWTtBQUMxRCxRQUFJLE9BQU8sRUFBRSxLQUFLLE1BQU0sWUFBWSxDQUFFLEVBQUUsS0FBSyxFQUFhLEtBQUssR0FBRztBQUNoRSxhQUFPLEVBQUUsU0FBUyxVQUFVLEtBQUssK0JBQStCO0FBQUEsSUFDbEU7QUFBQSxFQUNGO0FBQ0EsYUFBVyxTQUFTLENBQUMsVUFBVSxNQUFNLEdBQVk7QUFDL0MsUUFBSSxFQUFFLEtBQUssTUFBTSxXQUFjLE9BQU8sRUFBRSxLQUFLLE1BQU0sWUFBWSxDQUFFLEVBQUUsS0FBSyxFQUFhLEtBQUssSUFBSTtBQUM1RixhQUFPLEVBQUUsU0FBUyxVQUFVLEtBQUssK0JBQStCO0FBQUEsSUFDbEU7QUFBQSxFQUNGO0FBQ0EsTUFBSSxFQUFFLGVBQWUsVUFBYSxDQUFDLFlBQVksRUFBRSxVQUFVLEdBQUc7QUFDNUQsV0FBTyxFQUFFLFNBQVMsMkRBQTJEO0FBQUEsRUFDL0U7QUFDQSxRQUFNLFFBQW9CO0FBQUEsSUFDeEIsU0FBUyxFQUFFO0FBQUEsSUFDWCxLQUFLLEVBQUU7QUFBQSxJQUNQLFNBQVMsRUFBRTtBQUFBLEVBQ2I7QUFDQSxNQUFJLEVBQUUsZUFBZTtBQUNuQixVQUFNLGFBQWEsRUFBRSxHQUFJLEVBQUUsV0FBc0M7QUFDbkUsTUFBSSxFQUFFLFdBQVcsT0FBVyxPQUFNLFNBQVMsRUFBRTtBQUM3QyxNQUFJLEVBQUUsU0FBUyxPQUFXLE9BQU0sT0FBTyxFQUFFO0FBQ3pDLFNBQU8sRUFBRSxNQUFNO0FBQ2pCO0FBR08sU0FBUyxxQkFBcUIsS0FBMEQ7QUFDN0YsTUFBSSxDQUFDLE1BQU0sUUFBUSxHQUFHLEdBQUc7QUFDdkIsV0FBTyxFQUFFLFNBQVMsOERBQThEO0FBQUEsRUFDbEY7QUFDQSxRQUFNLFFBQXNCLENBQUM7QUFDN0IsYUFBVyxDQUFDLEdBQUcsS0FBSyxLQUFLLElBQUksUUFBUSxHQUFHO0FBQ3RDLFFBQUksT0FBTyxVQUFVLFlBQVksVUFBVSxRQUFRLE1BQU0sUUFBUSxLQUFLLEdBQUc7QUFDdkUsYUFBTyxFQUFFLFNBQVMsU0FBUyxDQUFDLHdEQUF3RDtBQUFBLElBQ3RGO0FBQ0EsVUFBTSxJQUFJO0FBQ1YsVUFBTSxVQUFVLE9BQU8sS0FBSyxDQUFDLEVBQUUsS0FBSyxDQUFDLE1BQU0sQ0FBQyxhQUFhLElBQUksQ0FBQyxDQUFDO0FBQy9ELFFBQUksUUFBUyxRQUFPLEVBQUUsU0FBUyxTQUFTLENBQUMsMkJBQTJCLE9BQU8sSUFBSTtBQUMvRSxlQUFXLFNBQVMsQ0FBQyxRQUFRLFNBQVMsR0FBWTtBQUNoRCxVQUFJLE9BQU8sRUFBRSxLQUFLLE1BQU0sWUFBWSxDQUFFLEVBQUUsS0FBSyxFQUFhLEtBQUssR0FBRztBQUNoRSxlQUFPLEVBQUUsU0FBUyxTQUFTLENBQUMsS0FBSyxLQUFLLDhDQUE4QztBQUFBLE1BQ3RGO0FBQUEsSUFDRjtBQUNBLFFBQUksRUFBRSxTQUFTLFdBQWMsT0FBTyxFQUFFLFNBQVMsWUFBWSxDQUFDLEVBQUUsS0FBSyxLQUFLLElBQUk7QUFDMUUsYUFBTyxFQUFFLFNBQVMsU0FBUyxDQUFDLG9EQUFvRDtBQUFBLElBQ2xGO0FBQ0EsUUFBSSxFQUFFLFdBQVcsVUFBYSxPQUFPLEVBQUUsV0FBVyxXQUFXO0FBQzNELGFBQU8sRUFBRSxTQUFTLFNBQVMsQ0FBQyxpQ0FBaUM7QUFBQSxJQUMvRDtBQUNBLFVBQU0sSUFBZ0IsRUFBRSxNQUFNLEVBQUUsTUFBZ0IsU0FBUyxFQUFFLFFBQWtCO0FBQzdFLFFBQUksRUFBRSxTQUFTLE9BQVcsR0FBRSxPQUFPLEVBQUU7QUFDckMsUUFBSSxFQUFFLFdBQVcsS0FBTSxHQUFFLFNBQVM7QUFDbEMsVUFBTSxLQUFLLENBQUM7QUFBQSxFQUNkO0FBQ0EsU0FBTyxFQUFFLE1BQU07QUFDakI7QUFNTyxTQUFTLGNBQWMsTUFBc0I7QUFDbEQsU0FBTyxLQUNKLFlBQVksRUFDWixRQUFRLHFCQUFxQixHQUFHLEVBQ2hDLEtBQUs7QUFDVjtBQUdPLFNBQVMsVUFBVSxNQUF3QjtBQUNoRCxTQUFPLEtBQUssTUFBTSxPQUFPO0FBQzNCO0FBR08sU0FBUyxtQkFBbUIsTUFBYyxTQUEwQjtBQUN6RSxRQUFNLFNBQVMsY0FBYyxRQUFRLFFBQVEsYUFBYSxFQUFFLENBQUM7QUFDN0QsYUFBVyxRQUFRLFVBQVUsSUFBSSxHQUFHO0FBQ2xDLFVBQU0sSUFBSSwwQ0FBMEMsS0FBSyxJQUFJO0FBQzdELFFBQUksS0FBSyxjQUFjLEVBQUUsQ0FBQyxDQUFDLE1BQU0sT0FBUSxRQUFPO0FBQUEsRUFDbEQ7QUFDQSxTQUFPO0FBQ1Q7QUFHTyxJQUFNLGtCQUE4RTtBQUFBLEVBQ3pGLFdBQVc7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLGFBQWE7QUFBQSxFQUNmO0FBQUEsRUFDQSxlQUFlO0FBQUEsSUFDYixXQUFXO0FBQUEsSUFDWCxhQUFhO0FBQUEsRUFDZjtBQUFBLEVBQ0EsT0FBTyxFQUFFLFdBQVcsc0JBQXNCLGFBQWEsMkJBQTJCO0FBQUEsRUFDbEYsT0FBTyxFQUFFLFdBQVcsK0JBQStCLGFBQWEsc0JBQXNCO0FBQUEsRUFDdEYsWUFBWTtBQUFBLElBQ1YsV0FBVztBQUFBLElBQ1gsYUFBYTtBQUFBLEVBQ2Y7QUFBQSxFQUNBLE1BQU07QUFBQSxJQUNKLFdBQVc7QUFBQSxJQUNYLGFBQWE7QUFBQSxFQUNmO0FBQUEsRUFDQSxNQUFNO0FBQUEsSUFDSixXQUFXO0FBQUEsSUFDWCxhQUFhO0FBQUEsRUFDZjtBQUFBLEVBQ0EsTUFBTTtBQUFBLElBQ0osV0FBVztBQUFBLElBQ1gsYUFBYTtBQUFBLEVBQ2Y7QUFBQSxFQUNBLFFBQVE7QUFBQSxJQUNOLFdBQVc7QUFBQSxJQUNYLGFBQ0U7QUFBQSxFQUNKO0FBQ0Y7QUFHTyxTQUFTLFFBQVEsT0FBd0I7QUFDOUMsTUFBSSxVQUFVLFVBQWEsVUFBVSxLQUFNLFFBQU87QUFDbEQsTUFBSSxPQUFPLFVBQVUsU0FBVSxRQUFPO0FBQ3RDLE1BQUksT0FBTyxVQUFVLFlBQVksT0FBTyxVQUFVLFlBQVksT0FBTyxVQUFVLFdBQVc7QUFDeEYsV0FBTyxPQUFPLEtBQUs7QUFBQSxFQUNyQjtBQUNBLFNBQU8sS0FBSyxVQUFVLFFBQVEsS0FBSyxDQUFDO0FBQ3RDO0FBR0EsU0FBUyxRQUFRLE1BQWUsT0FBd0I7QUFDdEQsTUFBSSxDQUFDLE1BQU8sUUFBTztBQUNuQixNQUFJLFFBQWlCO0FBQ3JCLGFBQVcsUUFBUSxNQUFNLE1BQU0sR0FBRyxHQUFHO0FBQ25DLFFBQUksaUJBQWlCLElBQUssU0FBUSxNQUFNLElBQUksSUFBSTtBQUFBLGFBQ3ZDLE9BQU8sVUFBVSxZQUFZLFVBQVUsTUFBTTtBQUNwRCxjQUFTLE1BQWtDLElBQUk7QUFBQSxJQUNqRCxNQUFPLFFBQU87QUFBQSxFQUNoQjtBQUNBLFNBQU87QUFDVDtBQUdBLFNBQVMsY0FBYyxHQUFZLEdBQW9CO0FBQ3JELFFBQU0sU0FBUyxDQUFDLE1BQWUsTUFBTSxVQUFhLE1BQU07QUFDeEQsTUFBSSxPQUFPLENBQUMsS0FBSyxPQUFPLENBQUMsRUFBRyxRQUFPLE9BQU8sQ0FBQyxJQUFLLE9BQU8sQ0FBQyxJQUFJLElBQUksSUFBSztBQUNyRSxRQUFNLFVBQVUsQ0FBQyxNQUFlLE9BQU8sTUFBTSxZQUFZLE9BQU8sTUFBTTtBQUN0RSxNQUFJLFFBQVEsQ0FBQyxLQUFLLFFBQVEsQ0FBQyxHQUFHO0FBQzVCLFVBQU1DLEtBQUksT0FBTyxDQUFDO0FBQ2xCLFVBQU1DLEtBQUksT0FBTyxDQUFDO0FBQ2xCLFdBQU9ELEtBQUlDLEtBQUksS0FBS0QsS0FBSUMsS0FBSSxJQUFJO0FBQUEsRUFDbEM7QUFDQSxRQUFNLElBQUksUUFBUSxDQUFDO0FBQ25CLFFBQU0sSUFBSSxRQUFRLENBQUM7QUFDbkIsU0FBTyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksSUFBSTtBQUNsQztBQUdPLFNBQVMsV0FBVyxNQUEwQixPQUEwQjtBQUM3RSxTQUFPLEtBQ0osSUFBSSxDQUFDLE1BQU0sT0FBTyxFQUFFLE1BQU0sR0FBRyxLQUFLLFFBQVEsTUFBTSxLQUFLLEVBQUUsRUFBRSxFQUN6RCxLQUFLLENBQUMsR0FBRyxNQUFNLGNBQWMsRUFBRSxLQUFLLEVBQUUsR0FBRyxLQUFLLEVBQUUsSUFBSSxFQUFFLENBQUMsRUFDdkQsSUFBSSxDQUFDLE1BQU0sRUFBRSxJQUFJO0FBQ3RCO0FBRUEsSUFBTSxXQUEwRDtBQUFBLEVBQzlELFdBQVcsQ0FBQyxNQUFjLGNBQWMsQ0FBQztBQUFBLEVBQ3pDLGVBQWUsQ0FBQyxHQUFXLE1BQWMsY0FBYyxDQUFDLEVBQUUsU0FBUyxjQUFjLENBQUMsQ0FBQztBQUFBLEVBQ25GLE9BQU8sQ0FBQyxNQUFjLEtBQUssTUFBTSxDQUFDO0FBQUEsRUFDbEMsT0FBTyxDQUFDLE1BQWMsVUFBVSxDQUFDO0FBQUEsRUFDakMsWUFBWSxDQUFDLEdBQVcsTUFBYyxtQkFBbUIsR0FBRyxDQUFDO0FBQUEsRUFDN0QsTUFBTSxDQUFDLE1BQWMsRUFBRSxLQUFLO0FBQUEsRUFDNUIsTUFBTSxDQUFDLE1BQWlCLGNBQXNCLEtBQUssSUFBSSxPQUFPLEVBQUUsS0FBSyxTQUFTO0FBQUEsRUFDOUUsTUFBTSxDQUFDLE1BQWMsY0FBYyxDQUFDLEVBQUUsUUFBUSxNQUFNLEdBQUc7QUFBQSxFQUN2RCxRQUFRLENBQUMsTUFBaUIsVUFBa0IsV0FBVyxNQUFNLEtBQUs7QUFDcEU7QUFFQSxJQUFJO0FBR0osU0FBUyxrQkFBK0I7QUFDdEMsTUFBSSxLQUFNLFFBQU87QUFDakIsUUFBTSxNQUFNLElBQUksWUFBWTtBQUFBLElBQzFCLHlCQUF5QjtBQUFBLElBQ3pCLDhCQUE4QjtBQUFBLElBQzlCLFFBQVEsRUFBRSxhQUFhLElBQUs7QUFBQSxFQUM5QixDQUFDO0FBQ0QsYUFBVyxDQUFDLE1BQU0sQ0FBQyxLQUFLLE9BQU8sUUFBUSxlQUFlLEdBQUc7QUFDdkQsUUFBSSxpQkFBaUIsRUFBRSxXQUFXLFNBQVMsSUFBSSxHQUFHLEVBQUUsYUFBYSxFQUFFLFlBQVksQ0FBQztBQUFBLEVBQ2xGO0FBQ0EsU0FBTztBQUNQLFNBQU87QUFDVDtBQVNPLFNBQVMsVUFBVSxRQUF5QztBQUNqRSxNQUFJLENBQUMsVUFBVSxPQUFPLFdBQVcsU0FBVSxRQUFPO0FBQ2xELE1BQUksT0FBTyxPQUFPO0FBQ2xCLE1BQUksQ0FBQyxRQUFRLE1BQU0sUUFBUSxPQUFPLElBQUksS0FBSyxPQUFPLEtBQUssUUFBUTtBQUM3RCxRQUFJLE9BQU8sS0FBSyxNQUFNLENBQUMsTUFBTSxPQUFPLE1BQU0sUUFBUSxFQUFHLFFBQU87QUFBQSxhQUNuRCxPQUFPLEtBQUssTUFBTSxDQUFDLE1BQU0sT0FBTyxNQUFNLFNBQVMsRUFBRyxRQUFPO0FBQUEsRUFDcEU7QUFDQSxVQUFRLE1BQU07QUFBQSxJQUNaLEtBQUs7QUFDSCxhQUFPO0FBQUEsSUFDVCxLQUFLO0FBQ0gsYUFBTztBQUFBLElBQ1QsS0FBSztBQUNILGFBQU87QUFBQSxJQUNULEtBQUs7QUFDSCxhQUFPO0FBQUEsSUFDVCxLQUFLO0FBQ0gsYUFBTztBQUFBLElBQ1QsS0FBSyxTQUFTO0FBQ1osWUFBTSxPQUFPLFVBQVUsT0FBTyxLQUFLO0FBRW5DLGFBQU8sT0FBTyxTQUFTLFdBQVcsUUFBUSxJQUFJLE1BQU07QUFBQSxJQUN0RDtBQUFBLElBQ0EsS0FBSyxVQUFVO0FBQ2IsWUFBTSxRQUFRLE9BQU87QUFDckIsVUFBSSxDQUFDLFNBQVMsQ0FBQyxPQUFPLEtBQUssS0FBSyxFQUFFLE9BQVEsUUFBTztBQUNqRCxZQUFNLE1BQStCLENBQUM7QUFDdEMsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsS0FBSyxFQUFHLEtBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUNoRSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBQ0E7QUFDRSxhQUFPO0FBQUEsRUFDWDtBQUNGO0FBR0EsSUFBTSxXQUFXLENBQUMsTUFBZ0IsT0FBTyxNQUFNLFdBQVcsSUFBSTtBQUd2RCxTQUFTLFdBQVcsUUFBZ0IsVUFBMkI7QUFDcEUsTUFBSSxXQUFXLFNBQVMsYUFBYSxTQUFTLFdBQVcsU0FBVSxRQUFPO0FBQzFFLE1BQUksYUFBYSxZQUFZLFdBQVcsTUFBTyxRQUFPO0FBQ3RELE1BQUksV0FBVyxPQUFRLFFBQU87QUFDOUIsUUFBTSxPQUFPLENBQUMsTUFBZSxFQUFFLFdBQVcsR0FBRyxJQUFJLFFBQVEsRUFBRSxRQUFRLFFBQVEsRUFBRTtBQUM3RSxNQUFJLEtBQUssUUFBUSxNQUFNLFVBQVUsS0FBSyxNQUFNLE1BQU0sT0FBUSxRQUFPO0FBQ2pFLE1BQUksS0FBSyxRQUFRLE1BQU0sU0FBUyxLQUFLLE1BQU0sTUFBTSxNQUFPLFFBQU87QUFDL0QsU0FBTztBQUNUO0FBTU8sU0FBUyxNQUFNLE9BQWdCLFFBQThCO0FBQ2xFLE1BQUksVUFBVSxVQUFhLFVBQVUsS0FBTSxRQUFPO0FBQ2xELE1BQUksT0FBTyxVQUFVLFVBQVU7QUFDN0IsV0FBTyxRQUFRLFNBQVMsYUFBYSxPQUFPLGNBQWMsS0FBSyxJQUFJLE9BQU8sS0FBSyxJQUFJO0FBQUEsRUFDckY7QUFDQSxNQUFJLE1BQU0sUUFBUSxLQUFLLEdBQUc7QUFDeEIsV0FBTyxNQUFNLE9BQU8sQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUFFLElBQUksQ0FBQyxNQUFNLE1BQU0sR0FBRyxRQUFRLEtBQUssQ0FBQztBQUFBLEVBQ2hGO0FBQ0EsTUFBSSxPQUFPLFVBQVUsVUFBVTtBQUM3QixVQUFNLE1BQStCLENBQUM7QUFDdEMsZUFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxLQUFnQyxHQUFHO0FBQ3JFLFVBQUksTUFBTSxPQUFXO0FBQ3JCLFVBQUksQ0FBQyxJQUFJLE1BQU0sR0FBRyxRQUFRLGFBQWEsQ0FBQyxDQUFDO0FBQUEsSUFDM0M7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUNBLFNBQU87QUFDVDtBQUdPLFNBQVMsUUFBUSxPQUF5QjtBQUMvQyxNQUFJLE9BQU8sVUFBVSxTQUFVLFFBQU8sT0FBTyxLQUFLO0FBQ2xELE1BQUksVUFBVSxRQUFRLE9BQU8sVUFBVSxTQUFVLFFBQU87QUFDeEQsTUFBSSxNQUFNLFFBQVEsS0FBSyxFQUFHLFFBQU8sTUFBTSxJQUFJLE9BQU87QUFDbEQsTUFBSSxpQkFBaUIsS0FBSztBQUN4QixVQUFNQyxPQUErQixDQUFDO0FBQ3RDLGVBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxNQUFPLENBQUFBLEtBQUksT0FBTyxDQUFDLENBQUMsSUFBSSxRQUFRLENBQUM7QUFDdEQsV0FBT0E7QUFBQSxFQUNUO0FBQ0EsTUFBSSxpQkFBaUIsV0FBWSxRQUFPLE1BQU0sS0FBSyxLQUFLO0FBQ3hELFFBQU0sTUFBK0IsQ0FBQztBQUN0QyxhQUFXLENBQUMsR0FBRyxDQUFDLEtBQUssT0FBTyxRQUFRLEtBQWdDLEVBQUcsS0FBSSxDQUFDLElBQUksUUFBUSxDQUFDO0FBQ3pGLFNBQU87QUFDVDtBQUdBLElBQU0sWUFBWSxDQUFDLFVBQW1CO0FBQ3BDLFFBQU0sT0FBUSxPQUFpQixXQUFXLE9BQU8sS0FBSztBQUN0RCxTQUFPLEtBQUssS0FBSztBQUNuQjtBQU1PLElBQU0sY0FBYztBQUFBLEVBQ3pCO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFDRjtBQWdCTyxTQUFTLGFBQThCO0FBQzVDLFNBQU87QUFBQSxJQUNMLE9BQU8sb0JBQUksSUFBSTtBQUFBLElBQ2YsTUFBTSxvQkFBSSxJQUFJO0FBQUEsSUFDZCxRQUFRLG9CQUFJLElBQUk7QUFBQSxJQUNoQixPQUFPLG9CQUFJLElBQUk7QUFBQSxJQUNmLFFBQVEsb0JBQUksSUFBSTtBQUFBLEVBQ2xCO0FBQ0Y7QUFFQSxJQUFNLFNBQVMsQ0FBQyxNQUNkLE9BQU8sTUFBTSxZQUFZLE1BQU0sUUFBUSxPQUFRLEVBQXVCLE9BQU87QUFHeEUsU0FBUyxhQUFhLE1BQWUsT0FBOEI7QUFDeEUsUUFBTSxTQUFTLENBQUMsTUFDZCxPQUFPLENBQUMsS0FBSyxFQUFFLE9BQU8sUUFBUyxZQUFrQyxTQUFTLEVBQUUsSUFBYyxJQUNyRixFQUFFLE9BQ0g7QUFDTixRQUFNLFFBQVEsQ0FBQyxNQUFpQixTQUE2QjtBQUMzRCxVQUFNLE1BQU0sSUFBSSxJQUFJO0FBQ3BCLFVBQU0sTUFBTSxTQUFTLFNBQVMsTUFBTSxPQUFPLFNBQVMsV0FBVyxNQUFNLFNBQVM7QUFDOUUsUUFBSSxJQUFLLEtBQUksSUFBSSxRQUFRLEdBQUc7QUFDNUIsUUFBSSxTQUFTLFdBQVcsU0FBUyxPQUFXLE9BQU0sTUFBTSxJQUFJLElBQUk7QUFDaEUsUUFBSSxTQUFTLFNBQVUsT0FBTSxPQUFPLElBQUksUUFBUSxHQUFHO0FBQUEsRUFDckQ7QUFDQSxRQUFNLE9BQU8sQ0FBQyxNQUFxQjtBQUNqQyxRQUFJLE1BQU0sUUFBUSxDQUFDLEdBQUc7QUFDcEIsaUJBQVcsS0FBSyxFQUFHLE1BQUssQ0FBQztBQUN6QjtBQUFBLElBQ0Y7QUFDQSxRQUFJLENBQUMsT0FBTyxDQUFDLEVBQUc7QUFDaEIsUUFBSSxFQUFFLE9BQU8sTUFBTTtBQUNqQixZQUFNLE9BQU8sT0FBTyxDQUFDO0FBQ3JCLFVBQUksS0FBTSxPQUFNLE1BQU0sTUFBUztBQUMvQjtBQUFBLElBQ0Y7QUFDQSxRQUFJLEVBQUUsT0FBTyxPQUFPLEVBQUUsT0FBTyxNQUFNO0FBQ2pDLFlBQU0sQ0FBQyxRQUFRLEtBQUssSUFBSSxFQUFFO0FBQzFCLFlBQU0sT0FBTyxPQUFPLE1BQU07QUFDMUIsVUFBSSxNQUFNO0FBQ1IsY0FBTSxNQUFNLFNBQVMsV0FBVyxTQUFTLFdBQVcsU0FBWSxLQUFLO0FBQ3JFO0FBQUEsTUFDRjtBQUNBLFdBQUssTUFBTTtBQUNYO0FBQUEsSUFDRjtBQUNBLFFBQUksRUFBRSxPQUFPLFFBQVEsRUFBRSxPQUFPLE9BQU87QUFDbkMsWUFBTSxDQUFDLFFBQVEsS0FBSyxJQUFJLEVBQUU7QUFDMUIsWUFBTSxPQUFPLE9BQU8sTUFBTTtBQUMxQixVQUFJLFFBQVEsT0FBTyxLQUFLLEtBQUssTUFBTSxPQUFPLFdBQVcsT0FBTyxNQUFNLFNBQVMsVUFBVTtBQUNuRixjQUFNLE1BQU0sTUFBTSxJQUFJO0FBQ3RCO0FBQUEsTUFDRjtBQUNBLFdBQUssTUFBTTtBQUNYLFdBQUssS0FBSztBQUNWO0FBQUEsSUFDRjtBQUNBLFFBQUksRUFBRSxPQUFPLFFBQVM7QUFDdEIsU0FBSyxFQUFFLElBQWU7QUFBQSxFQUN4QjtBQUNBLE9BQUssSUFBSTtBQUNYO0FBa0JPLFNBQVMsbUJBQW1CLE1BQXdCO0FBQ3pELFFBQU0sV0FBVyxDQUFDLE1BQWUsT0FBTyxDQUFDLEtBQUssRUFBRSxPQUFPLFFBQVEsRUFBRSxTQUFTO0FBQzFFLFFBQU0sVUFBVSxDQUFDLE1BQWUsT0FBTyxDQUFDLEtBQUssRUFBRSxPQUFPLFdBQVcsT0FBTyxFQUFFLFNBQVM7QUFDbkYsUUFBTSxPQUFPLENBQUMsTUFBd0I7QUFDcEMsUUFBSSxNQUFNLFFBQVEsQ0FBQyxFQUFHLFFBQU8sRUFBRSxLQUFLLElBQUk7QUFDeEMsUUFBSSxDQUFDLE9BQU8sQ0FBQyxFQUFHLFFBQU87QUFDdkIsUUFBSSxFQUFFLE9BQU8sUUFBUSxFQUFFLE9BQU8sT0FBTztBQUNuQyxZQUFNLENBQUMsUUFBUSxLQUFLLElBQUksRUFBRTtBQUMxQixVQUFJLFNBQVMsTUFBTSxLQUFLLENBQUMsUUFBUSxLQUFLLEVBQUcsUUFBTztBQUFBLElBQ2xEO0FBQ0EsUUFBSSxFQUFFLE9BQU8sTUFBTTtBQUNqQixZQUFNLENBQUMsTUFBTSxLQUFLLElBQUksRUFBRTtBQUN4QixVQUFJLFNBQVMsS0FBSyxLQUFLLENBQUMsUUFBUSxJQUFJLEVBQUcsUUFBTztBQUFBLElBQ2hEO0FBQ0EsUUFBSSxFQUFFLE9BQU8sV0FBVyxFQUFFLE9BQU8sS0FBTSxRQUFPO0FBQzlDLFdBQU8sS0FBSyxFQUFFLElBQWU7QUFBQSxFQUMvQjtBQUNBLFNBQU8sS0FBSyxJQUFJO0FBQ2xCO0FBTU8sU0FBUyxpQkFBaUIsTUFBdUI7QUFDdEQsU0FBTyxlQUFlLEtBQUssSUFBSTtBQUNqQztBQU9PLFNBQVMsY0FBYyxNQUErRDtBQUMzRixRQUFNLFFBQWdELENBQUM7QUFDdkQsTUFBSSxVQUFVO0FBQ2QsTUFBSSxJQUFJO0FBQ1IsU0FBTyxJQUFJLEtBQUssUUFBUTtBQUN0QixRQUFJLEtBQUssV0FBVyxPQUFPLENBQUMsR0FBRztBQUM3QixpQkFBVztBQUNYLFdBQUs7QUFDTDtBQUFBLElBQ0Y7QUFDQSxRQUFJLENBQUMsS0FBSyxXQUFXLE1BQU0sQ0FBQyxHQUFHO0FBQzdCLGlCQUFXLEtBQUssR0FBRztBQUNuQjtBQUFBLElBQ0Y7QUFDQSxRQUFJLElBQUksSUFBSTtBQUNaLFFBQUksUUFBUTtBQUNaLFFBQUk7QUFDSixXQUFPLElBQUksS0FBSyxRQUFRLEtBQUs7QUFDM0IsWUFBTSxJQUFJLEtBQUssQ0FBQztBQUNoQixVQUFJLE9BQU87QUFDVCxZQUFJLE1BQU0sS0FBTTtBQUFBLGlCQUNQLEtBQUssV0FBVyxPQUFPLENBQUMsR0FBRztBQUNsQyxlQUFLLE1BQU0sU0FBUztBQUNwQixrQkFBUTtBQUFBLFFBQ1Y7QUFDQTtBQUFBLE1BQ0Y7QUFDQSxVQUFJLE1BQU0sT0FBTyxNQUFNLEtBQUs7QUFDMUIsZ0JBQVEsS0FBSyxXQUFXLEVBQUUsT0FBTyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsT0FBTyxDQUFDLElBQUk7QUFDeEQsYUFBSyxNQUFNLFNBQVM7QUFBQSxNQUN0QixXQUFXLE1BQU0sSUFBSztBQUFBLGVBQ2IsTUFBTSxLQUFLO0FBQ2xCLFlBQUksVUFBVSxFQUFHO0FBQ2pCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQSxRQUFJLEtBQUssS0FBSyxPQUFRLFFBQU8sd0JBQXdCLENBQUM7QUFDdEQsVUFBTSxhQUFhLEtBQUssTUFBTSxJQUFJLEdBQUcsQ0FBQyxFQUFFLEtBQUs7QUFDN0MsUUFBSSxDQUFDLFdBQVksUUFBTyx3QkFBd0IsQ0FBQztBQUNqRCxRQUFJLFFBQVMsT0FBTSxLQUFLLE9BQU87QUFDL0IsY0FBVTtBQUNWLFVBQU0sS0FBSyxFQUFFLFdBQVcsQ0FBQztBQUN6QixRQUFJLElBQUk7QUFBQSxFQUNWO0FBQ0EsTUFBSSxRQUFTLE9BQU0sS0FBSyxPQUFPO0FBQy9CLFNBQU87QUFDVDtBQUdBLFNBQVMsUUFBUSxNQUF1QjtBQUN0QyxTQUFPLENBQUMsdUJBQXVCLEtBQUssSUFBSTtBQUMxQztBQUdBLFNBQVMsY0FBYyxRQUF5QztBQUM5RCxRQUFNLE1BQU0sT0FBTztBQUNuQixTQUFPLElBQUksT0FBTyxXQUFXLE9BQU8sSUFBSSxTQUFTLFdBQVcsSUFBSSxPQUFPO0FBQ3pFO0FBcUdPLFNBQVMscUJBQXFCLE9BQWlEO0FBQ3BGLFFBQU0sTUFBa0MsQ0FBQztBQUN6QyxRQUFNLE9BQU8sQ0FBQyxNQUFvQjtBQUNoQyxlQUFXLFFBQVEsQ0FBQyxFQUFFLFNBQVMsRUFBRSxNQUFNLEdBQUc7QUFDeEMsaUJBQVcsS0FBTSxNQUFNLGFBQWEsQ0FBQyxHQUFzQjtBQUN6RCxZQUFJLEdBQUcsVUFBVSxPQUFPLEVBQUUsV0FBVyxZQUFZLEVBQUUsRUFBRSxRQUFRLEtBQU0sS0FBSSxFQUFFLElBQUksSUFBSSxFQUFFO0FBQUEsTUFDckY7QUFBQSxJQUNGO0FBQ0EsZUFBVyxTQUFTLEVBQUUsVUFBVSxDQUFDLEVBQUcsS0FBSSxTQUFTLE9BQU8sVUFBVSxTQUFVLE1BQUssS0FBSztBQUFBLEVBQ3hGO0FBQ0EsT0FBSyxLQUFLO0FBQ1YsU0FBTztBQUNUO0FBRUEsSUFBTSxhQUFhLENBQUMsU0FBaUIsS0FBSyxRQUFRLFFBQVEsRUFBRTtBQU9yRCxTQUFTLGFBQWEsUUFLM0I7QUFDQSxRQUFNLEVBQUUsT0FBTyxNQUFNLElBQUk7QUFDekIsUUFBTSxXQUEyQixDQUFDO0FBQ2xDLFFBQU0sZUFBZ0IsTUFBTSxTQUFTLGFBQWEsQ0FBQyxHQUFzQjtBQUFBLElBQ3ZFLENBQUMsTUFBTSxPQUFPLEdBQUcsU0FBUztBQUFBLEVBQzVCO0FBQ0EsUUFBTSxZQUFZLEVBQUUsR0FBSSxPQUFPLGFBQWEsQ0FBQyxFQUFHO0FBQ2hELFFBQU0sZUFBMkM7QUFBQSxJQUMvQyxHQUFJLE9BQU8sWUFBWSxjQUFjLENBQUM7QUFBQSxFQUN4QztBQUNBLGFBQVcsQ0FBQyxNQUFNLE1BQU0sS0FBSyxPQUFPLFFBQVEsWUFBWSxFQUFHLFdBQVUsSUFBSSxNQUFNO0FBQy9FLFFBQU0sZ0JBQTRDLENBQUM7QUFDbkQsYUFBVyxLQUFLLGFBQWE7QUFDM0IsVUFBTSxTQUFTLEVBQUUsVUFBVSxVQUFVLEVBQUUsSUFBSTtBQUMzQyxRQUFJLFFBQVE7QUFDVixvQkFBYyxFQUFFLElBQUksSUFBSTtBQUN4QixnQkFBVSxFQUFFLElBQUksTUFBTTtBQUFBLElBQ3hCO0FBQUEsRUFDRjtBQUNBLFFBQU0sUUFBUTtBQUFBLElBQ1osR0FBSyxNQUFNLFFBQVEsU0FBUyxDQUFDO0FBQUEsSUFDN0IsR0FBSyxNQUFNLFNBQVMsU0FBUyxDQUFDO0FBQUEsRUFDaEMsRUFDRyxJQUFJLENBQUMsTUFBTSxHQUFHLElBQUksRUFDbEIsT0FBTyxDQUFDLE1BQW1CLE9BQU8sTUFBTSxZQUFZLENBQUMsY0FBYyxDQUFDLENBQUMsRUFDckUsSUFBSSxVQUFVO0FBQ2pCLFFBQU0sT0FBUSxNQUFNLFFBQVEsQ0FBQztBQUM3QixRQUFNLGNBQXNELENBQUM7QUFDN0QsYUFBVyxDQUFDLElBQUksR0FBRyxLQUFLLE9BQU8sUUFBUSxJQUFJLEVBQUcsYUFBWSxFQUFFLElBQUksS0FBSztBQUNyRSxRQUFNLGFBQXFDLENBQUM7QUFHNUMsUUFBTSxNQUFNLGdCQUFnQixFQUFFLE1BQU07QUFDcEMsUUFBTSxTQUFTLENBQUMsVUFDZCxPQUFPLEtBQUssS0FBSyxFQUFFLFNBQVMsUUFBUTtBQUN0QyxRQUFNLGVBQXdDLENBQUM7QUFDL0MsYUFBVyxLQUFLLFlBQWEsY0FBYSxFQUFFLElBQUksSUFBSSxVQUFVLGNBQWMsRUFBRSxJQUFJLENBQUM7QUFDbkYsUUFBTSxjQUF1QyxDQUFDO0FBQzlDLGFBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsWUFBWSxFQUFHLGFBQVksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUMvRSxRQUFNLGFBQXNDLENBQUM7QUFDN0MsYUFBVyxDQUFDLElBQUksTUFBTSxLQUFLLE9BQU8sUUFBUSxXQUFXLEdBQUc7QUFDdEQsZUFBVyxFQUFFLElBQUk7QUFBQSxNQUNmLFFBQVE7QUFBQSxNQUNSLE9BQU8sVUFBVSxVQUFVLEVBQUUsTUFBTSxTQUFTLENBQUM7QUFBQSxNQUM3QyxRQUFRO0FBQUEsSUFDVjtBQUFBLEVBQ0Y7QUFDQSxRQUFNQyxZQUFXLENBQUMsTUFBYyxNQUEyQixhQUFxQjtBQUM5RSxRQUFJLFFBQVEsT0FBTyxTQUFTLFNBQVUsS0FBSSxpQkFBaUIsRUFBRSxNQUFNLFFBQVEsS0FBYyxDQUFDO0FBQUEsUUFDckYsS0FBSSxpQkFBaUIsTUFBTyxRQUErQixRQUFRO0FBQUEsRUFDMUU7QUFDQSxFQUFBQSxVQUFTLFFBQVEsUUFBVyxrQkFBa0I7QUFDOUMsRUFBQUEsVUFBUyxVQUFVLE9BQU8sV0FBVyxHQUFHLGtCQUFrQjtBQUUxRCxFQUFBQSxVQUFTLFdBQVcsT0FBTyxZQUFZLEtBQUssRUFBRSxHQUFHLE1BQU0sR0FBRyxrQkFBa0I7QUFDNUUsRUFBQUEsVUFBUyxTQUFTLFFBQVcscUJBQXFCO0FBQ2xELEVBQUFBLFVBQVMsU0FBUyxPQUFPLFVBQVUsS0FBSyxFQUFFLEdBQUcsTUFBTSxHQUFHLGtCQUFrQjtBQUN4RSxFQUFBQSxVQUFTLFlBQVksUUFBVyx3QkFBd0I7QUFDeEQsRUFBQUEsVUFBUyxTQUFTLEVBQUUsT0FBTyxPQUFPLFdBQVcsT0FBTyxLQUFLLFVBQVUsUUFBUSxTQUFTLEdBQUcsRUFBRTtBQUN6RixFQUFBQSxVQUFTLGFBQWEsUUFBVyxrQkFBa0I7QUFFbkQsRUFBQUEsVUFBUyxVQUFVLFFBQVcscUJBQXFCO0FBRW5ELFFBQU0sUUFBUSxXQUFXO0FBQ3pCLFFBQU0sYUFBYSxXQUFXO0FBQzlCLE1BQUksV0FBVztBQUNmLFFBQU0sVUFBVSxDQUNkLE9BQ0EsS0FDQSxVQUNBLFVBQXlFLENBQUMsTUFDOUM7QUFDNUIsUUFBSTtBQUNKLFFBQUk7QUFDRixnQkFBVSxRQUFRLE9BQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN6QyxTQUFTLE9BQU87QUFDZCxlQUFTLEtBQUssRUFBRSxPQUFPLFNBQVMsVUFBVSxLQUFLLEVBQUUsQ0FBQztBQUNsRCxpQkFBVztBQUNYLGFBQU87QUFBQSxJQUNUO0FBQ0EsVUFBTSxVQUFVLE9BQU8sTUFBTTtBQUM3QixRQUFJLENBQUMsUUFBUSxPQUFPO0FBQ2xCLGVBQVMsS0FBSyxFQUFFLE9BQU8sU0FBUyxVQUFVLFFBQVEsS0FBSyxFQUFFLENBQUM7QUFBQSxJQUM1RCxXQUFXLFlBQVksUUFBUSxRQUFRLENBQUMsV0FBVyxRQUFRLE1BQU0sUUFBUSxHQUFHO0FBQzFFLGVBQVMsS0FBSyxFQUFFLE9BQU8sU0FBUyxjQUFjLFFBQVEsSUFBSSxTQUFTLFFBQVEsR0FBRyxDQUFDO0FBQUEsSUFDakYsV0FBVyxRQUFRLFFBQVEsUUFBUSxRQUFRLENBQUMsUUFBUSxRQUFRLElBQUksR0FBRztBQUNqRSxlQUFTLEtBQUs7QUFBQSxRQUNaO0FBQUEsUUFDQSxTQUFTLGNBQWMsUUFBUSxJQUFJO0FBQUEsTUFDckMsQ0FBQztBQUFBLElBQ0g7QUFDQSxpQkFBYSxPQUFPLEtBQUssUUFBUSxRQUFRLEtBQUs7QUFHOUMsUUFBSSxDQUFDLFFBQVEsUUFBUSxtQkFBbUIsT0FBTyxHQUFHLEdBQUc7QUFDbkQsZUFBUyxLQUFLO0FBQUEsUUFDWjtBQUFBLFFBQ0EsU0FDRTtBQUFBLE1BQ0osQ0FBQztBQUFBLElBQ0g7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUNBLFFBQU0sV0FBVyxDQUFDLE9BQWUsU0FBK0M7QUFDOUUsVUFBTSxRQUFRLGNBQWMsSUFBSTtBQUNoQyxRQUFJLE9BQU8sVUFBVSxVQUFVO0FBQzdCLGVBQVMsS0FBSyxFQUFFLE9BQU8sU0FBUyxNQUFNLENBQUM7QUFDdkMsYUFBTztBQUFBLElBQ1Q7QUFDQSxVQUFNLE1BQXdCLENBQUM7QUFDL0IsZUFBVyxRQUFRLE9BQU87QUFDeEIsVUFBSSxPQUFPLFNBQVMsU0FBVSxLQUFJLEtBQUssSUFBSTtBQUFBLFdBQ3RDO0FBQ0gsY0FBTSxTQUFTLFFBQVEsT0FBTyxLQUFLLFlBQVksUUFBVztBQUFBLFVBQ3hELE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxRQUNSLENBQUM7QUFDRCxZQUFJLE9BQVEsS0FBSSxLQUFLLE1BQU07QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUdBLFdBQVMsZUFBOEI7QUFDckMsVUFBTSxNQUFxQixFQUFFLE9BQU8sQ0FBQyxHQUFHLFFBQVEsQ0FBQyxHQUFHLE9BQU8sV0FBVyxNQUFNO0FBQzVFLGVBQVcsQ0FBQyxJQUFJLEdBQUcsS0FBSyxPQUFPLFFBQVEsSUFBSSxHQUFHO0FBQzVDLFlBQU0sT0FBTztBQUtiLFlBQU0sT0FBdUMsRUFBRSxJQUFJLFFBQVEsQ0FBQyxHQUFHLFVBQVUsQ0FBQyxFQUFFO0FBQzVFLFVBQUksT0FBTyxLQUFLLFlBQVksWUFBWSxpQkFBaUIsS0FBSyxPQUFPLEdBQUc7QUFDdEUsYUFBSyxVQUFVLFNBQVMsUUFBUSxFQUFFLFlBQVksS0FBSyxPQUFPO0FBQUEsTUFDNUQ7QUFDQSxZQUFNLFFBQVEsS0FBSyxRQUFRLGNBQWMsQ0FBQztBQUMxQyxpQkFBVyxDQUFDLE9BQU8sSUFBSSxLQUFLLE9BQU8sUUFBUSxLQUFLLEdBQUc7QUFDakQsY0FBTSxjQUFjLE1BQU07QUFDMUIsWUFBSSxPQUFPLGdCQUFnQixZQUFZLGlCQUFpQixXQUFXLEdBQUc7QUFDcEUsZ0JBQU0sSUFBSSxTQUFTLFFBQVEsRUFBRSxzQkFBc0IsS0FBSyxnQkFBZ0IsV0FBVztBQUNuRixjQUFJLEVBQUcsTUFBSyxPQUFPLEtBQUssQ0FBQyxPQUFPLENBQUMsQ0FBQztBQUFBLFFBQ3BDO0FBQUEsTUFDRjtBQUNBLGlCQUFXLENBQUMsT0FBTyxHQUFHLEtBQUssT0FBTyxRQUFRLEtBQUssWUFBWSxDQUFDLENBQUMsR0FBRztBQUM5RCxjQUFNLFFBQVEsUUFBUSxFQUFFLGFBQWEsS0FBSztBQUMxQyxjQUFNLE9BQU8sTUFBTSxLQUFLO0FBQ3hCLFlBQUksS0FBSyxRQUFRLGNBQWMsQ0FBQyxNQUFNO0FBQ3BDLG1CQUFTLEtBQUssRUFBRSxPQUFPLFNBQVMsSUFBSSxLQUFLLGdDQUFnQyxFQUFFLEdBQUcsQ0FBQztBQUMvRTtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFdBQVcsT0FBTyxTQUFTLFVBQVUsSUFBSSxDQUFDLElBQUk7QUFDcEQsY0FBTSxTQUFTLFFBQVEsT0FBTyxLQUFLLFVBQVUsRUFBRSxNQUFNLFdBQVcsQ0FBQztBQUNqRSxZQUFJLE9BQVEsTUFBSyxTQUFTLEtBQUssQ0FBQyxPQUFPLE1BQU0sQ0FBQztBQUFBLE1BQ2hEO0FBQ0EsVUFBSSxLQUFLLFdBQVcsS0FBSyxPQUFPLFVBQVUsS0FBSyxTQUFTLE9BQVEsS0FBSSxNQUFNLEtBQUssSUFBSTtBQUFBLElBQ3JGO0FBQ0EsVUFBTSxRQUFRLE1BQU07QUFDcEIsUUFBSSxPQUFPO0FBQ1QsWUFBTSxVQUFVLElBQUksTUFBTTtBQUMxQixjQUFRLGlCQUFpQixRQUFRLEtBQUs7QUFDdEMsY0FBUSxpQkFBaUIsU0FBUyxLQUFLO0FBQ3ZDLFlBQU0sT0FBTyxFQUFFLEtBQUssU0FBUyxNQUFNLFdBQVc7QUFDOUMsWUFBTSxVQUFVLFFBQVEsaUJBQWlCLE1BQU0sU0FBUyxhQUFhLEVBQUUsTUFBTSxXQUFXLENBQUM7QUFDekYsWUFBTSxNQUFNLFFBQVEsYUFBYSxNQUFNLEtBQUssVUFBVSxJQUFJO0FBQzFELFlBQU0sU0FBUyxNQUFNLFNBQVMsUUFBUSxnQkFBZ0IsTUFBTSxRQUFRLFFBQVEsSUFBSSxJQUFJO0FBQ3BGLFlBQU0sYUFBMkMsQ0FBQztBQUNsRCxpQkFBVyxDQUFDLE1BQU0sR0FBRyxLQUFLLE9BQU8sUUFBUSxNQUFNLGNBQWMsQ0FBQyxDQUFDLEdBQUc7QUFDaEUsY0FBTSxTQUFTLFFBQVEsb0JBQW9CLElBQUksSUFBSSxLQUFLLFFBQVcsSUFBSTtBQUN2RSxZQUFJLFFBQVE7QUFDVixxQkFBVyxLQUFLLENBQUMsTUFBTSxNQUFNLENBQUM7QUFDOUIsZ0JBQU0sVUFBVSxPQUFPLE1BQU07QUFDN0IsY0FBSSxRQUFRLFNBQVMsUUFBUSxLQUFNLFlBQVcsSUFBSSxJQUFJLFFBQVE7QUFBQSxRQUNoRTtBQUFBLE1BQ0Y7QUFDQSxVQUFJLE9BQU87QUFDVCxpQkFBUyxLQUFLO0FBQUEsVUFDWixPQUFPO0FBQUEsVUFDUCxTQUFTLElBQUksTUFBTSxHQUFHO0FBQUEsUUFDeEIsQ0FBQztBQUFBLE1BQ0g7QUFDQSxVQUFJLEVBQUUsTUFBTSxVQUFVLENBQUMsR0FBRyxLQUFLLENBQUMsTUFBTSxFQUFFLFlBQVksTUFBTSxPQUFPLEdBQUc7QUFDbEUsaUJBQVMsS0FBSztBQUFBLFVBQ1osT0FBTztBQUFBLFVBQ1AsU0FBUyxJQUFJLE1BQU0sT0FBTyxzQkFBc0IsTUFBTSxHQUFHLHVDQUF1QyxNQUFNLFVBQVUsQ0FBQyxHQUFHLElBQUksQ0FBQyxNQUFNLEVBQUUsT0FBTyxFQUFFLEtBQUssSUFBSSxLQUFLLE1BQU07QUFBQSxRQUNoSyxDQUFDO0FBQUEsTUFDSDtBQUNBLFVBQUksTUFBTSxTQUFTLFVBQWEsWUFBWSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsTUFBTSxJQUFJLEtBQUssT0FBTztBQUN2RixpQkFBUyxLQUFLO0FBQUEsVUFDWixPQUFPO0FBQUEsVUFDUCxTQUFTLElBQUksTUFBTSxJQUFJO0FBQUEsUUFDekIsQ0FBQztBQUFBLE1BQ0g7QUFDQSxVQUFJLFdBQVcsS0FBSztBQUNsQixZQUFJLFFBQVE7QUFBQSxVQUNWO0FBQUEsVUFDQTtBQUFBLFVBQ0EsU0FBUyxNQUFNO0FBQUEsVUFDZjtBQUFBLFVBQ0EsR0FBSSxTQUFTLEVBQUUsT0FBTyxJQUFJLENBQUM7QUFBQSxVQUMzQixHQUFJLE1BQU0sT0FBTyxFQUFFLE1BQU0sTUFBTSxLQUFLLElBQUksQ0FBQztBQUFBLFFBQzNDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQSxVQUFNLGVBQWdCLE1BQU0sU0FBUyxTQUFTLENBQUMsR0FDNUMsSUFBSSxDQUFDLE1BQU0sR0FBRyxJQUFJLEVBQ2xCLE9BQU8sQ0FBQyxNQUFtQixPQUFPLE1BQU0sUUFBUTtBQUNuRCxVQUFNLFVBQVUsb0JBQUksSUFBWTtBQUNoQyxLQUFDLE1BQU0sU0FBUyxDQUFDLEdBQUcsUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUNwQyxZQUFNLE9BQU8sUUFBUSxTQUFTLENBQUMsVUFBVSxFQUFFLE1BQU0sVUFBVSxFQUFFLE1BQU0sV0FBVyxDQUFDO0FBQy9FLFlBQU0sVUFBVSxRQUFRLFNBQVMsQ0FBQyxhQUFhLEVBQUUsU0FBUyxVQUFVLEVBQUUsTUFBTSxXQUFXLENBQUM7QUFDeEYsWUFBTSxPQUFPLEVBQUUsT0FDWCxRQUFRLFNBQVMsQ0FBQyxVQUFVLEVBQUUsTUFBTSxRQUFRLEVBQUUsTUFBTSxXQUFXLENBQUMsSUFDaEU7QUFDSixZQUFNLFVBQVUsT0FBTyxjQUFjLElBQUksSUFBSTtBQUM3QyxVQUFJLENBQUMsRUFBRSxRQUFRO0FBQ2IsWUFBSSxZQUFZLFFBQVc7QUFDekIsY0FBSSxDQUFDLFlBQVksS0FBSyxDQUFDLE1BQU0sbUJBQW1CLEdBQUcsT0FBTyxDQUFDLEdBQUc7QUFDNUQscUJBQVMsS0FBSztBQUFBLGNBQ1osT0FBTyxTQUFTLENBQUM7QUFBQSxjQUNqQixTQUFTLElBQUksT0FBTyxzQ0FBc0MsTUFBTSxHQUFHLGVBQWUsWUFBWSxLQUFLLElBQUksS0FBSyxNQUFNO0FBQUEsWUFDcEgsQ0FBQztBQUFBLFVBQ0g7QUFDQSxrQkFBUSxJQUFJLFdBQVcsT0FBTyxDQUFDO0FBQUEsUUFDakMsV0FBVyxDQUFDLFlBQVksS0FBSyxhQUFhLEdBQUc7QUFDM0MsbUJBQVMsS0FBSztBQUFBLFlBQ1osT0FBTyxTQUFTLENBQUM7QUFBQSxZQUNqQixTQUFTLG9GQUFvRixNQUFNLEdBQUcsYUFBYSxZQUFZLEtBQUssSUFBSSxLQUFLLE1BQU07QUFBQSxVQUNySixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFFBQVEsU0FBUztBQUNuQixZQUFJLE9BQU8sS0FBSyxFQUFFLE1BQU0sU0FBUyxHQUFJLE9BQU8sRUFBRSxLQUFLLElBQUksQ0FBQyxHQUFJLFFBQVEsQ0FBQyxDQUFDLEVBQUUsT0FBTyxDQUFDO0FBQUEsTUFDbEY7QUFBQSxJQUNGLENBQUM7QUFDRCxRQUFJLE1BQU0sT0FBTztBQUNmLFVBQUksT0FBTztBQUNULGlCQUFTLEtBQUs7QUFBQSxVQUNaLE9BQU87QUFBQSxVQUNQLFNBQVMsSUFBSSxNQUFNLEdBQUc7QUFBQSxRQUN4QixDQUFDO0FBQUEsTUFDSDtBQUNBLGlCQUFXLEtBQUssYUFBYTtBQUMzQixZQUFJLGNBQWMsQ0FBQyxLQUFLLFFBQVEsSUFBSSxXQUFXLENBQUMsQ0FBQyxFQUFHO0FBQ3BELGlCQUFTLEtBQUs7QUFBQSxVQUNaLE9BQU87QUFBQSxVQUNQLFNBQVMsNkJBQTZCLENBQUMsZ0RBQWdELENBQUM7QUFBQSxRQUMxRixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUVBLFFBQU0sUUFBd0IsQ0FBQztBQUMvQixHQUFDLE1BQU0sU0FBUyxDQUFDLEdBQUcsUUFBUSxDQUFDLE1BQU0sTUFBTTtBQUN2QyxVQUFNLE9BQU8sUUFBUSxVQUFVLENBQUMsVUFBVSxLQUFLLE1BQU0sTUFBTTtBQUMzRCxVQUFNLE1BQW9DLENBQUM7QUFDM0MsZUFBVyxDQUFDLE1BQU0sR0FBRyxLQUFLLE9BQU8sUUFBUSxLQUFLLE9BQU8sQ0FBQyxDQUFDLEdBQUc7QUFDeEQsWUFBTSxTQUFTLFVBQVUsSUFBSTtBQUM3QixZQUFNLFdBQVcsU0FBUyxTQUFTLFVBQVUsTUFBTSxDQUFDLElBQUk7QUFDeEQsWUFBTSxTQUFTLFFBQVEsVUFBVSxDQUFDLFNBQVMsSUFBSSxJQUFJLEtBQUssUUFBUTtBQUNoRSxVQUFJLE9BQVEsS0FBSSxLQUFLLENBQUMsTUFBTSxNQUFNLENBQUM7QUFBQSxJQUNyQztBQUNBLFVBQU0sU0FBUyxLQUFLLFNBQVMsUUFBUSxVQUFVLENBQUMsWUFBWSxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3JGLGVBQVcsUUFBUSxNQUFNLE9BQU87QUFDOUIsVUFBSSxDQUFDLE1BQU0sU0FBUyxXQUFXLElBQUksQ0FBQyxHQUFHO0FBQ3JDLGlCQUFTLEtBQUs7QUFBQSxVQUNaLE9BQU8sVUFBVSxDQUFDO0FBQUEsVUFDbEIsU0FBUyxTQUFTLEtBQUssVUFBVSxJQUFJLENBQUMsK0NBQStDLE1BQU0sR0FBRyxlQUFlLE1BQU0sS0FBSyxJQUFJLEtBQUssTUFBTTtBQUFBLFFBQ3pJLENBQUM7QUFDRCxjQUFNLE1BQU0sT0FBTyxJQUFJO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQ0EsUUFBSSxNQUFNO0FBQ1IsWUFBTSxLQUFLO0FBQUEsUUFDVCxPQUFPLEtBQUs7QUFBQSxRQUNaO0FBQUEsUUFDQTtBQUFBLFFBQ0EsR0FBSSxTQUFTLEVBQUUsT0FBTyxJQUFJLENBQUM7QUFBQSxRQUMzQixHQUFJLEtBQUssVUFBVSxFQUFFLFNBQVMsS0FBSyxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ2xELENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRixDQUFDO0FBQ0QsUUFBTSxRQUFRLGFBQWE7QUFDM0IsYUFBVyxRQUFRLFdBQVcsT0FBTztBQUNuQyxRQUFJLENBQUMsTUFBTSxTQUFTLFdBQVcsSUFBSSxDQUFDLEdBQUc7QUFDckMsZUFBUyxLQUFLO0FBQUEsUUFDWixPQUFPO0FBQUEsUUFDUCxTQUFTLFNBQVMsS0FBSyxVQUFVLElBQUksQ0FBQywrQ0FBK0MsTUFBTSxHQUFHLGVBQWUsTUFBTSxLQUFLLElBQUksS0FBSyxNQUFNO0FBQUEsTUFDekksQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0EsTUFBSSxTQUFVLFFBQU8sRUFBRSxVQUFVLFdBQVc7QUFFNUMsUUFBTSxTQUFTLE1BQU0sU0FDakI7QUFBQSxJQUNFLEtBQUssTUFBTSxPQUFPO0FBQUEsSUFDbEIsYUFBYSxNQUFNLE9BQU87QUFBQSxJQUMxQixPQUFPLGdCQUFnQixLQUFLO0FBQUEsSUFDNUIsU0FBUyxnQkFBZ0IsTUFBTSxLQUFLLE1BQU0sTUFBTTtBQUFBLEVBQ2xELElBQ0E7QUFDSixRQUFNLGFBQWEsUUFBUSxDQUFDLElBQUksYUFBYSxLQUFLO0FBQ2xELFFBQU0sUUFBUSxXQUFXLFNBQ3JCO0FBQUEsSUFDRSxPQUFPLGdCQUFnQixLQUFLO0FBQUEsSUFDNUIsT0FBTztBQUFBLElBQ1AsU0FBUyxPQUFPO0FBQUEsTUFDZCxXQUFXLElBQUksQ0FBQyxPQUFPLENBQUMsSUFBSSxjQUFjLE1BQU0sU0FBUyxDQUFDLEdBQUcsRUFBRSxDQUFDLENBQUM7QUFBQSxJQUNuRTtBQUFBLElBQ0EsU0FBUyxnQkFBZ0IsTUFBTSxLQUFLLE1BQU0sTUFBTTtBQUFBLEVBQ2xELElBQ0E7QUFHSixRQUFNLFFBQVEsb0JBQUksSUFBYTtBQUMvQixRQUFNLGNBQWMsTUFBTSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sT0FBTyxJQUFJLEdBQUc7QUFDL0QsUUFBTSxVQUFVLElBQUksSUFBWSxZQUFZLElBQUksQ0FBQyxNQUFNLEVBQUUsSUFBSSxDQUFDO0FBQzlELGFBQVcsUUFBUSxNQUFNLEtBQU0sS0FBSSxTQUFTLElBQUssU0FBUSxJQUFJLElBQUk7QUFDakUsTUFBSSxNQUFNLE1BQU0sSUFBSSxRQUFRLEVBQUcsWUFBVyxRQUFRLE9BQU8sS0FBSyxZQUFZLEVBQUcsU0FBUSxJQUFJLElBQUk7QUFDN0YsTUFBSSxNQUFNLE1BQU0sSUFBSSxRQUFRLEtBQUssQ0FBQyxPQUFPLEtBQUssWUFBWSxFQUFFLE9BQVEsT0FBTSxPQUFPLElBQUksR0FBRztBQUN4RixNQUFJLE9BQVEsU0FBUSxJQUFJLE9BQU8sT0FBTztBQUN0QyxNQUFJLE1BQU8sU0FBUSxJQUFJLE1BQU0sT0FBTztBQUNwQyxNQUFJLGVBQWUsTUFBTSxPQUFPLElBQUksR0FBRyxFQUFHLE9BQU0sSUFBSSxRQUFRLE9BQU8sR0FBRyxDQUFDO0FBQUEsTUFDbEUsWUFBVyxRQUFRLFFBQVMsT0FBTSxJQUFJLFFBQVEsT0FBTyxJQUFJLENBQUM7QUFDL0QsYUFBVyxNQUFNLE9BQU8sS0FBSyxJQUFJLEVBQUcsT0FBTSxJQUFJLFFBQVEsUUFBUSxFQUFFLENBQUM7QUFDakUsTUFBSSxNQUFNLE1BQU0sSUFBSSxPQUFPLEVBQUcsWUFBVyxRQUFRLE1BQU8sT0FBTSxJQUFJLFFBQVEsUUFBUSxJQUFJLENBQUM7QUFDdkYsTUFBSSxNQUFNLE1BQU0sSUFBSSxVQUFVLEVBQUcsT0FBTSxJQUFJLFFBQVEsT0FBTyxHQUFHLENBQUM7QUFDOUQsTUFBSSxNQUFNLE1BQU0sSUFBSSxRQUFRLEdBQUc7QUFDN0IsUUFBSSxNQUFNLE9BQU8sSUFBSSxHQUFHLEVBQUcsT0FBTSxJQUFJLFFBQVEsVUFBVSxHQUFHLENBQUM7QUFBQSxRQUN0RCxZQUFXLFFBQVEsTUFBTSxPQUFRLE9BQU0sSUFBSSxRQUFRLFVBQVUsSUFBSSxDQUFDO0FBQUEsRUFDekU7QUFFQSxTQUFPO0FBQUEsSUFDTCxPQUFPO0FBQUEsTUFDTCxPQUFPLE1BQU07QUFBQSxNQUNiO0FBQUEsTUFDQTtBQUFBLE1BQ0EsR0FBSSxTQUFTLEVBQUUsT0FBTyxJQUFJLENBQUM7QUFBQSxNQUMzQixHQUFJLFFBQVEsRUFBRSxNQUFNLElBQUksQ0FBQztBQUFBLE1BQ3pCLE9BQU8sQ0FBQyxHQUFHLEtBQUs7QUFBQSxNQUNoQixTQUFTLFlBQVksSUFBSSxDQUFDLE1BQU0sRUFBRSxJQUFJO0FBQUEsTUFDdEMsUUFBUSxPQUFPLEtBQUssWUFBWTtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxNQUFNLE9BQU8sS0FBSyxJQUFJO0FBQUEsTUFDdEIsT0FBTyxNQUFNO0FBQUEsTUFDYixTQUFTO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixTQUFTO0FBQUEsUUFDVCxRQUFRO0FBQUEsUUFDUixPQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsV0FBVyxPQUFPLGFBQWEsQ0FBQztBQUFBLE1BQ2hDO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsRUFDRjtBQUNGO0FBMkJPLFNBQVMsYUFBYSxPQUFzQixNQUEwQztBQUMzRixRQUFNLE9BQWdDLENBQUM7QUFDdkMsYUFBVyxDQUFDLE1BQU0sS0FBSyxLQUFLLE9BQU8sUUFBUSxLQUFLLElBQUksR0FBRztBQUNyRCxRQUFJLFVBQVUsT0FBVyxNQUFLLElBQUksSUFBSSxNQUFNLE9BQU8sTUFBTSxRQUFRLEtBQUssSUFBSSxDQUFDO0FBQUEsRUFDN0U7QUFDQSxRQUFNLE9BQU8sQ0FBQyxPQUFpQixZQUF3QztBQUNyRSxVQUFNLE1BQStCLENBQUM7QUFDdEMsZUFBVyxRQUFRLE9BQU87QUFDeEIsWUFBTSxRQUFRLEtBQUssS0FBSyxJQUFJO0FBQzVCLFVBQUksVUFBVSxPQUFXLEtBQUksSUFBSSxJQUFJLE1BQU0sT0FBTyxRQUFRLElBQUksQ0FBQztBQUFBLElBQ2pFO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7QUFDQSxRQUFNLFFBQWlDLENBQUM7QUFDeEMsYUFBVyxNQUFNLE1BQU0sTUFBTTtBQUMzQixVQUFNLE9BQU8sS0FBSyxNQUFNLEVBQUUsS0FBSyxFQUFFLFFBQVEsUUFBUSxPQUFPLENBQUMsR0FBRyxRQUFRLEdBQUc7QUFDdkUsVUFBTSxFQUFFLElBQUk7QUFBQSxNQUNWLFFBQVEsS0FBSztBQUFBLE1BQ2IsT0FBTyxNQUFNLEtBQUssU0FBUyxDQUFDLEdBQUcsTUFBTSxRQUFRLE1BQU0sRUFBRSxDQUFDO0FBQUEsTUFDdEQsUUFBUSxLQUFLLFVBQVU7QUFBQSxJQUN6QjtBQUFBLEVBQ0Y7QUFDQSxTQUFPO0FBQUEsSUFDTDtBQUFBLElBQ0EsUUFBUSxLQUFLLE1BQU0sUUFBUSxNQUFNLFFBQVEsTUFBTTtBQUFBLElBQy9DLFNBQVMsS0FBSyxNQUFNLFNBQVMsTUFBTSxRQUFRLE9BQU87QUFBQSxJQUNsRCxPQUFPLEVBQUUsR0FBRyxLQUFLLE1BQU07QUFBQSxJQUN2QjtBQUFBLElBQ0EsVUFBVSxLQUFLLFNBQVMsSUFBSSxDQUFDLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFBQSxJQUMzQyxPQUFPO0FBQUEsTUFDTCxPQUFPLE9BQU8sS0FBSyxNQUFNLEtBQUs7QUFBQSxNQUM5QixXQUFXLE9BQU8sS0FBSyxNQUFNLEtBQUssTUFBTSxTQUFTLENBQUM7QUFBQSxNQUNsRCxLQUFLLEtBQUssTUFBTTtBQUFBLE1BQ2hCLFFBQVEsS0FBSyxNQUFNLFVBQVU7QUFBQSxJQUMvQjtBQUFBLElBQ0EsV0FBVyxNQUFNLE1BQU0sU0FBUztBQUFBLElBQ2hDLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFBQSxFQUMxQjtBQUNGO0FBU08sU0FBUyxjQUFjLE9BQXNCLE1BQStCO0FBQ2pGLFFBQU0sTUFBTSxhQUFhLE9BQU8sSUFBSTtBQUNwQyxRQUFNLFNBQW1CLENBQUM7QUFDMUIsUUFBTSxjQUFjLE1BQU0sUUFBUSxXQUFXLE1BQU0sT0FBTztBQUMxRCxRQUFNLFVBQVUsY0FBYyxPQUFPLEtBQUssS0FBSyxXQUFXLEtBQUssQ0FBQyxLQUFLLElBQUk7QUFDekUsYUFBVyxRQUFRLE1BQU0sT0FBTztBQUM5QixRQUFJLFFBQVE7QUFDWixRQUFJO0FBQ0YsWUFBTSxRQUFRLEtBQUssS0FBSyxHQUFHO0FBQzNCLFVBQUksT0FBTyxVQUFVLFVBQVcsU0FBUTtBQUFBLFVBQ25DLFFBQU8sS0FBSyxHQUFHLEtBQUssS0FBSyx3QkFBd0IsT0FBTyxRQUFRLEtBQUssQ0FBQyxDQUFDLGNBQWM7QUFBQSxJQUM1RixTQUFTLE9BQU87QUFDZCxhQUFPLEtBQUssR0FBRyxLQUFLLEtBQUssS0FBSyxVQUFVLEtBQUssQ0FBQyxFQUFFO0FBQUEsSUFDbEQ7QUFDQSxRQUFJLENBQUMsTUFBTztBQUNaLFVBQU0sU0FBa0MsQ0FBQztBQUN6QyxRQUFJQztBQUNKLFFBQUk7QUFDRixpQkFBVyxDQUFDLE1BQU0sT0FBTyxLQUFLLEtBQUssSUFBSyxRQUFPLElBQUksSUFBSSxRQUFRLFFBQVEsR0FBRyxDQUFDO0FBQzNFLFVBQUksS0FBSyxPQUFRLENBQUFBLFVBQVMsT0FBTyxRQUFRLEtBQUssT0FBTyxHQUFHLENBQUMsQ0FBQztBQUFBLElBQzVELFNBQVMsT0FBTztBQUNkLGFBQU8sS0FBSyxHQUFHLEtBQUssS0FBSyxLQUFLLFVBQVUsS0FBSyxDQUFDLEVBQUU7QUFDaEQ7QUFBQSxJQUNGO0FBQ0EsUUFBSSxlQUFlLFlBQVksS0FBSyxFQUFFLGVBQWUsUUFBUyxRQUFPLFdBQVcsSUFBSTtBQUNwRixXQUFPO0FBQUEsTUFDTCxVQUFVO0FBQUEsUUFDUixPQUFPLEtBQUs7QUFBQSxRQUNaLEdBQUlBLFlBQVcsU0FBWSxFQUFFLE9BQU8sRUFBRSxRQUFBQSxRQUFPLEVBQUUsSUFBSSxDQUFDO0FBQUEsUUFDcEQsR0FBSSxPQUFPLEtBQUssTUFBTSxFQUFFLFNBQVMsRUFBRSxPQUFPLElBQUksQ0FBQztBQUFBLE1BQ2pEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDQSxNQUFJLENBQUMsTUFBTSxNQUFPLFFBQU8sTUFBTSxRQUFRLGFBQWEsT0FBTyxNQUFNLE9BQU8sSUFBSSxDQUFDO0FBQzdFLFFBQU0sVUFBVyxJQUFJLFFBQW9DO0FBQ3pELFFBQU0sT0FDSixNQUFNLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxVQUFVLFdBQVcsRUFBRSxPQUFPLEtBQUssTUFBTSxNQUFNLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTztBQUNoRyxRQUFNLFNBQVM7QUFBQSxJQUNiLE1BQU0sV0FDSiw4QkFBOEIsWUFBWSxNQUFNLEtBQStCLEVBQUUsS0FBSyxJQUFJLENBQUM7QUFBQSxJQUM3RixHQUFHO0FBQUEsRUFDTCxFQUFFLEtBQUssSUFBSTtBQUNYLE1BQUksQ0FBQyxNQUFNLE9BQVEsUUFBTyxFQUFFLFNBQVMsT0FBTztBQUM1QyxRQUFNLE9BQU8sVUFBVTtBQUN2QixNQUFJLFFBQVEsTUFBTSxPQUFPLEtBQUs7QUFDNUIsV0FBTztBQUFBLE1BQ0wsVUFBVTtBQUFBLFFBQ1IsT0FBTyxNQUFNLE9BQU87QUFBQSxRQUNwQixPQUFPLEVBQUUsUUFBUSxRQUFRLE1BQU0sT0FBTyxJQUFJO0FBQUEsUUFDMUMsUUFBUSxFQUFFLENBQUMsTUFBTSxPQUFPLE9BQU8sR0FBRyxFQUFFO0FBQUEsTUFDdEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNBLFNBQU87QUFBQSxJQUNMLFVBQVU7QUFBQSxNQUNSLE9BQU8sTUFBTSxPQUFPO0FBQUEsTUFDcEIsT0FBTyxFQUFFLFFBQVEsT0FBTyxPQUFPLEdBQUcsUUFBUSxNQUFNLE9BQU8sSUFBSTtBQUFBLE1BQzNELFFBQVEsRUFBRSxDQUFDLE1BQU0sT0FBTyxPQUFPLEdBQUcsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjtBQUNGO0FBR0EsSUFBTSxVQUFVLG9CQUFJLElBQUksQ0FBQyxZQUFZLFVBQVUsQ0FBQztBQUVoRCxJQUFNLFVBQVUsb0JBQUksSUFBSSxDQUFDLFFBQVEsTUFBTSxDQUFDO0FBT3hDLFNBQVMsYUFBYSxPQUFzQixNQUFpQixTQUErQjtBQUMxRixRQUFNLFFBQVEsTUFBTTtBQUNwQixNQUFJLENBQUMsTUFBTyxRQUFPLENBQUM7QUFDcEIsUUFBTSxTQUFTLENBQUMsT0FBZSxLQUFLLE1BQU0sRUFBRSxHQUFHLFVBQVU7QUFDekQsTUFBSSxNQUFNLEtBQUssS0FBSyxDQUFDLE9BQU8sUUFBUSxJQUFJLE9BQU8sRUFBRSxDQUFDLENBQUMsRUFBRyxRQUFPLENBQUM7QUFDOUQsUUFBTSxPQUFPLE1BQU0sTUFBTSxLQUFLLENBQUMsT0FBTyxRQUFRLElBQUksT0FBTyxFQUFFLENBQUMsQ0FBQztBQUM3RCxNQUFJLENBQUMsS0FBTSxRQUFPLENBQUM7QUFDbkIsUUFBTSxTQUFTLE1BQU0sUUFBUSxJQUFJO0FBQ2pDLFFBQU0sT0FBTyxVQUFVO0FBQ3ZCLE1BQUksTUFBTSxVQUFVLFFBQVEsTUFBTSxPQUFPLEtBQUs7QUFDNUMsV0FBTztBQUFBLE1BQ0wsVUFBVTtBQUFBLFFBQ1IsT0FBTyxNQUFNLE9BQU87QUFBQSxRQUNwQixPQUFPLEVBQUUsUUFBUSxNQUFNLFFBQVEsTUFBTSxPQUFPLElBQUk7QUFBQSxRQUNoRCxRQUFRLEVBQUUsQ0FBQyxNQUFNLE9BQU8sR0FBRyxFQUFFO0FBQUEsTUFDL0I7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNBLFNBQU87QUFBQSxJQUNMLFVBQVU7QUFBQSxNQUNSLE9BQU8sTUFBTTtBQUFBLE1BQ2IsT0FBTztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQSxPQUFPLE9BQU87QUFBQSxRQUNkLEdBQUksTUFBTSxTQUFTLEVBQUUsUUFBUSxNQUFNLE9BQU8sSUFBSSxJQUFJLENBQUM7QUFBQSxNQUNyRDtBQUFBLE1BQ0EsUUFBUSxFQUFFLENBQUMsTUFBTSxPQUFPLEdBQUcsS0FBSztBQUFBLElBQ2xDO0FBQUEsRUFDRjtBQUNGOzs7QUM5NkNBLElBQU0sZUFBZSxvQkFBSSxJQUFJLENBQUMsZUFBZSxTQUFTLFVBQVUsV0FBVyxDQUFDO0FBR3JFLFNBQVMsZUFBZSxPQUFvQztBQUNqRSxNQUFJLE9BQU8sVUFBVSxTQUFVLFFBQU8sRUFBRSxhQUFhLE1BQU07QUFDM0QsUUFBTSxNQUFrQixFQUFFLGFBQWEsTUFBTSxZQUFZO0FBQ3pELE1BQUksTUFBTSxVQUFVLE9BQVcsS0FBSSxRQUFRLE1BQU07QUFDakQsTUFBSSxNQUFNLFdBQVcsT0FBVyxLQUFJLFNBQVMsTUFBTTtBQUNuRCxNQUFJLE1BQU0sY0FBYyxPQUFXLEtBQUksWUFBWSxNQUFNO0FBQ3pELFNBQU87QUFDVDtBQUdPLFNBQVMsYUFBYSxPQUFvQztBQUMvRCxNQUFJLE9BQU8sVUFBVSxTQUFVLFFBQU8sTUFBTSxLQUFLLElBQUksU0FBWTtBQUNqRSxNQUFJLE9BQU8sVUFBVSxZQUFZLFVBQVUsUUFBUSxNQUFNLFFBQVEsS0FBSyxHQUFHO0FBQ3ZFLFdBQU87QUFBQSxFQUNUO0FBQ0EsUUFBTSxJQUFJO0FBQ1YsTUFBSSxPQUFPLEVBQUUsZ0JBQWdCLFlBQVksQ0FBQyxFQUFFLFlBQVksS0FBSyxHQUFHO0FBQzlELFdBQU87QUFBQSxFQUNUO0FBQ0EsYUFBVyxDQUFDLEtBQUssS0FBSyxLQUFLLE9BQU8sUUFBUSxDQUFDLEdBQUc7QUFDNUMsUUFBSSxDQUFDLGFBQWEsSUFBSSxHQUFHLEVBQUcsUUFBTyx5QkFBeUIsR0FBRztBQUMvRCxRQUFJLE9BQU8sVUFBVSxTQUFVLFFBQU8sVUFBVSxHQUFHO0FBQUEsRUFDckQ7QUFDQSxTQUFPO0FBQ1Q7QUFHTyxTQUFTLGVBQWUsT0FBdUM7QUFDcEUsTUFBSSxPQUFPLFVBQVUsWUFBWSxNQUFPLFFBQU8sRUFBRSxTQUFTLE1BQU07QUFDaEUsTUFBSSxPQUFPLFVBQVUsWUFBWSxVQUFVLFFBQVEsTUFBTSxRQUFRLEtBQUssRUFBRyxRQUFPO0FBQ2hGLFFBQU0sSUFBSTtBQUNWLE1BQUksT0FBTyxFQUFFLFlBQVksWUFBWSxDQUFDLEVBQUUsUUFBUyxRQUFPO0FBQ3hELGFBQVcsT0FBTyxPQUFPLEtBQUssQ0FBQyxFQUFHLEtBQUksUUFBUSxhQUFhLFFBQVEsYUFBYyxRQUFPO0FBQ3hGLE1BQUksRUFBRSxlQUFlLE9BQVcsUUFBTyxFQUFFLFNBQVMsRUFBRSxRQUFRO0FBQzVELE1BQUksT0FBTyxFQUFFLGVBQWUsWUFBWSxFQUFFLGVBQWUsUUFBUSxNQUFNLFFBQVEsRUFBRSxVQUFVLEdBQUc7QUFDNUYsV0FBTztBQUFBLEVBQ1Q7QUFDQSxTQUFPLEVBQUUsU0FBUyxFQUFFLFNBQVMsWUFBWSxFQUFFLFdBQXNDO0FBQ25GO0FBS0EsSUFBTSxpQkFBaUIsRUFBRSxPQUFPLFFBQVEsV0FBVyxPQUFPO0FBTW5ELFNBQVMsbUJBQ2QsTUFDQSxLQUMwQztBQUMxQyxRQUFNLFdBQXFCLENBQUM7QUFDNUIsTUFBSSxPQUFPLFFBQVEsWUFBWSxRQUFRLFFBQVEsTUFBTSxRQUFRLEdBQUcsR0FBRztBQUNqRSxXQUFPLEVBQUUsT0FBTyxDQUFDLEdBQUcsVUFBVSxDQUFDLElBQUksSUFBSSw4Q0FBOEMsRUFBRTtBQUFBLEVBQ3pGO0FBQ0EsUUFBTSxRQUFRLEVBQUUsR0FBSSxJQUFnQztBQUNwRCxhQUFXLENBQUMsTUFBTSxHQUFHLEtBQUssT0FBTyxRQUFRLGNBQWMsR0FFcEQ7QUFDRCxVQUFNLE9BQVEsSUFBZ0MsSUFBSTtBQUNsRCxRQUFJLFNBQVMsT0FBVztBQUN4QixRQUFJLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUN4QixlQUFTLEtBQUssSUFBSSxJQUFJLElBQUksSUFBSSxvQkFBb0I7QUFDbEQsYUFBTyxNQUFNLElBQUk7QUFDakI7QUFBQSxJQUNGO0FBQ0EsVUFBTSxPQUFrQixDQUFDO0FBQ3pCLFNBQUssUUFBUSxDQUFDLE9BQU8sTUFBTTtBQUN6QixZQUFNLEtBQ0osT0FBTyxVQUFVLFlBQ2pCLFVBQVUsUUFDVixDQUFDLE1BQU0sUUFBUSxLQUFLLEtBQ3BCLE9BQVEsTUFBa0MsR0FBRyxNQUFNO0FBQ3JELFVBQUksR0FBSSxNQUFLLEtBQUssS0FBSztBQUFBLFdBQ2xCO0FBQ0gsaUJBQVM7QUFBQSxVQUNQLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSSxDQUFDLHFDQUFxQyxHQUFHLEtBQUssS0FBSyxVQUFVLEtBQUssQ0FBQztBQUFBLFFBQ3hGO0FBQUEsTUFDRjtBQUFBLElBQ0YsQ0FBQztBQUNELElBQUMsTUFBa0MsSUFBSSxJQUFJO0FBQUEsRUFDN0M7QUFDQSxTQUFPLEVBQUUsT0FBTyxTQUFTO0FBQzNCO0FBTU8sU0FBUyxlQUFlLEtBQWtFO0FBQy9GLFFBQU0sV0FBMkIsQ0FBQztBQUNsQyxNQUFJLE9BQU8sUUFBUSxZQUFZLFFBQVEsUUFBUSxNQUFNLFFBQVEsR0FBRyxHQUFHO0FBQ2pFLFdBQU8sRUFBRSxVQUFVLENBQUMsRUFBRSxNQUFNLENBQUMsR0FBRyxTQUFTLDhCQUE4QixDQUFDLEVBQUU7QUFBQSxFQUM1RTtBQUNBLFFBQU0sT0FBTyxDQUFDLE9BQWdDLFNBQWlDO0FBQzdFLFVBQU0sTUFBTSxPQUFPLE1BQU0sUUFBUSxXQUFXLE1BQU0sTUFBTTtBQUN4RCxVQUFNLE9BQU8sQ0FBQyxHQUFHLE1BQU0sR0FBRztBQUMxQixVQUFNLE1BQU0sRUFBRSxHQUFHLE1BQU07QUFDdkIsUUFBSSxNQUFNLFFBQVEsTUFBTSxNQUFNLEdBQUc7QUFFL0IsWUFBTUMsY0FBYSxvQkFBb0IsTUFBTSxNQUFNO0FBQ25ELGlCQUFXLFdBQVdBLFlBQVcsU0FBVSxVQUFTLEtBQUssRUFBRSxNQUFNLE1BQU0sUUFBUSxDQUFDO0FBQ2hGLFVBQUksUUFBUUEsWUFBVztBQUN2QixVQUFJLFNBQVNBLFlBQVc7QUFBQSxJQUMxQixXQUFXLE1BQU0sV0FBVyxRQUFXO0FBQ3JDLFlBQU0sU0FBcUMsQ0FBQztBQUM1QyxVQUNFLE9BQU8sTUFBTSxXQUFXLFlBQ3hCLE1BQU0sV0FBVyxRQUNqQixNQUFNLFFBQVEsTUFBTSxNQUFNLEdBQzFCO0FBQ0EsaUJBQVMsS0FBSyxFQUFFLE1BQU0sTUFBTSxTQUFTLDZCQUE2QixDQUFDO0FBQUEsTUFDckUsT0FBTztBQUNMLG1CQUFXLENBQUMsTUFBTSxLQUFLLEtBQUssT0FBTyxRQUFRLE1BQU0sTUFBTSxHQUFHO0FBQ3hELGdCQUFNLFVBQVUsYUFBYSxLQUFLO0FBQ2xDLGNBQUksUUFBUyxVQUFTLEtBQUssRUFBRSxNQUFNLE1BQU0sU0FBUyxVQUFVLElBQUksS0FBSyxPQUFPLEdBQUcsQ0FBQztBQUFBLGNBQzNFLFFBQU8sSUFBSSxJQUFJLGVBQWUsS0FBd0I7QUFBQSxRQUM3RDtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVM7QUFBQSxJQUNmO0FBQ0EsUUFBSSxNQUFNLFdBQVcsUUFBVztBQUM5QixZQUFNLFNBQXNCLENBQUM7QUFDN0IsVUFBSSxDQUFDLE1BQU0sUUFBUSxNQUFNLE1BQU0sR0FBRztBQUNoQyxpQkFBUyxLQUFLLEVBQUUsTUFBTSxNQUFNLFNBQVMsNEJBQTRCLENBQUM7QUFBQSxNQUNwRSxPQUFPO0FBQ0wsY0FBTSxPQUFPLFFBQVEsQ0FBQyxPQUFPLE1BQU07QUFDakMsZ0JBQU0sUUFBUSxlQUFlLEtBQUs7QUFDbEMsY0FBSSxNQUFPLFFBQU8sS0FBSyxLQUFLO0FBQUEsZUFDdkI7QUFDSCxxQkFBUyxLQUFLO0FBQUEsY0FDWixNQUFNO0FBQUEsY0FDTixTQUFTLFNBQVMsQ0FBQztBQUFBLFlBQ3JCLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRixDQUFDO0FBQUEsTUFDSDtBQUNBLFVBQUksU0FBUztBQUFBLElBQ2Y7QUFDQSxlQUFXLFFBQVEsQ0FBQyxVQUFVLFdBQVcsT0FBTyxHQUFZO0FBQzFELFVBQUksTUFBTSxJQUFJLE1BQU0sT0FBVztBQUMvQixVQUFJLFNBQVMsV0FBVyxDQUFDLE1BQU0sUUFBUSxNQUFNLE1BQU0sR0FBRztBQUNwRCxpQkFBUyxLQUFLO0FBQUEsVUFDWixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQ0QsZUFBTyxJQUFJO0FBQ1g7QUFBQSxNQUNGO0FBQ0EsWUFBTSxFQUFFLE9BQU8sVUFBVSxNQUFNLElBQUksbUJBQW1CLE1BQU0sTUFBTSxJQUFJLENBQUM7QUFDdkUsaUJBQVcsV0FBVyxNQUFPLFVBQVMsS0FBSyxFQUFFLE1BQU0sTUFBTSxRQUFRLENBQUM7QUFDbEUsVUFBSSxJQUFJLElBQUk7QUFBQSxJQUNkO0FBQ0Esd0JBQW9CLEtBQUssTUFBTSxRQUFRO0FBQ3ZDLFFBQUksTUFBTSxRQUFRLE1BQU0sTUFBTSxHQUFHO0FBQy9CLFlBQU0sU0FBeUIsQ0FBQztBQUNoQyxZQUFNLE9BQU8sUUFBUSxDQUFDLE9BQU8sTUFBTTtBQUNqQyxZQUFJLE9BQU8sVUFBVSxZQUFZLFVBQVUsUUFBUSxDQUFDLE1BQU0sUUFBUSxLQUFLLEdBQUc7QUFDeEUsaUJBQU8sS0FBSyxLQUFLLE9BQWtDLElBQUksQ0FBQztBQUFBLFFBQzFELE9BQU87QUFDTCxtQkFBUyxLQUFLO0FBQUEsWUFDWixNQUFNO0FBQUEsWUFDTixTQUFTLFVBQVUsQ0FBQyw2QkFBNkIsS0FBSyxVQUFVLEtBQUssQ0FBQztBQUFBLFVBQ3hFLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRixDQUFDO0FBQ0QsVUFBSSxTQUFTO0FBQUEsSUFDZixXQUFXLE1BQU0sV0FBVyxRQUFXO0FBQ3JDLGVBQVMsS0FBSyxFQUFFLE1BQU0sTUFBTSxTQUFTLDZDQUE2QyxDQUFDO0FBQ25GLGFBQU8sSUFBSTtBQUFBLElBQ2I7QUFDQSxRQUFJLE1BQU0sZ0JBQWdCLFFBQVc7QUFDbkMsVUFBSSxDQUFDLE1BQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNyQyxpQkFBUyxLQUFLLEVBQUUsTUFBTSxNQUFNLFNBQVMsaUNBQWlDLENBQUM7QUFDdkUsZUFBTyxJQUFJO0FBQUEsTUFDYixPQUFPO0FBQ0wsY0FBTSxjQUEwQyxDQUFDO0FBQ2pELGNBQU0sWUFBWSxRQUFRLENBQUMsR0FBRyxNQUFNO0FBQ2xDLGNBQUksTUFBTSxRQUFRLENBQUMsS0FBSyxFQUFFLFdBQVcsS0FBSyxFQUFFLE1BQU0sQ0FBQyxNQUFNLE9BQU8sTUFBTSxRQUFRLEdBQUc7QUFDL0Usd0JBQVksS0FBSyxDQUE2QjtBQUFBLFVBQ2hELE9BQU87QUFDTCxxQkFBUyxLQUFLO0FBQUEsY0FDWixNQUFNO0FBQUEsY0FDTixTQUFTLGVBQWUsQ0FBQywrQ0FBK0MsS0FBSyxVQUFVLENBQUMsQ0FBQztBQUFBLFlBQzNGLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRixDQUFDO0FBQ0QsWUFBSSxjQUFjO0FBQUEsTUFDcEI7QUFBQSxJQUNGO0FBQ0Esd0JBQW9CLEdBQUc7QUFDdkIsV0FBTztBQUFBLEVBQ1Q7QUFDQSxTQUFPLEVBQUUsT0FBTyxLQUFLLEtBQWdDLENBQUMsQ0FBQyxHQUFHLFNBQVM7QUFDckU7QUFPQSxTQUFTLG9CQUFvQixRQUFzQjtBQUNqRCxhQUFXLFNBQVMsT0FBTyxVQUFVLENBQUMsR0FBRztBQUN2QyxRQUFJLENBQUMsYUFBYSxLQUFLLEVBQUUsT0FBUTtBQUNqQyxVQUFNLFFBQVEsZ0JBQWdCLEtBQUs7QUFDbkMsVUFBTSxjQUFjLE9BQU8sZUFBZSxDQUFDO0FBQzNDLFFBQUksWUFBWSxLQUFLLENBQUMsQ0FBQyxNQUFNLENBQUMsTUFBTSxTQUFTLE1BQU0sT0FBTyxNQUFNLEtBQUssRUFBRztBQUN4RSxXQUFPLGNBQWMsQ0FBQyxHQUFHLGFBQWEsQ0FBQyxNQUFNLEtBQUssT0FBTyxNQUFNLEdBQUcsQ0FBQztBQUFBLEVBQ3JFO0FBQ0Y7QUFPQSxTQUFTLG9CQUFvQixLQUFtQixNQUFnQixVQUEwQjtBQUN4RixNQUFJLElBQUksY0FBYyxRQUFXO0FBQy9CLFFBQUksS0FBSyxTQUFTLEdBQUc7QUFDbkIsZUFBUyxLQUFLLEVBQUUsTUFBTSxNQUFNLFNBQVMseUNBQXlDLENBQUM7QUFDL0UsYUFBTyxJQUFJO0FBQUEsSUFDYixXQUNFLE9BQU8sSUFBSSxjQUFjLFlBQ3pCLElBQUksY0FBYyxRQUNsQixNQUFNLFFBQVEsSUFBSSxTQUFTLEdBQzNCO0FBQ0EsZUFBUyxLQUFLLEVBQUUsTUFBTSxNQUFNLFNBQVMsZ0NBQWdDLENBQUM7QUFDdEUsYUFBTyxJQUFJO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFDQSxNQUFJLElBQUksV0FBVyxRQUFXO0FBQzVCLFVBQU0sRUFBRSxRQUFRLFFBQVEsSUFBSSxnQkFBZ0IsSUFBSSxNQUFNO0FBQ3RELFFBQUksQ0FBQyxJQUFJLE9BQU87QUFDZCxlQUFTLEtBQUssRUFBRSxNQUFNLE1BQU0sU0FBUyxzREFBc0QsQ0FBQztBQUM1RixhQUFPLElBQUk7QUFBQSxJQUNiLFdBQVcsV0FBVyxDQUFDLFFBQVE7QUFDN0IsZUFBUyxLQUFLLEVBQUUsTUFBTSxNQUFNLFNBQVMsV0FBVyx3QkFBd0IsQ0FBQztBQUN6RSxhQUFPLElBQUk7QUFBQSxJQUNiLE1BQU8sS0FBSSxTQUFTO0FBQUEsRUFDdEI7QUFDQSxhQUFXLFNBQVMsQ0FBQyxTQUFTLE9BQU8sR0FBWTtBQUMvQyxRQUFJLElBQUksS0FBSyxNQUFNLE9BQVc7QUFDOUIsUUFBSSxDQUFDLElBQUksT0FBTztBQUNkLGVBQVMsS0FBSztBQUFBLFFBQ1osTUFBTTtBQUFBLFFBQ04sU0FBUyxJQUFJLEtBQUs7QUFBQSxNQUNwQixDQUFDO0FBQ0QsYUFBTyxJQUFJLEtBQUs7QUFDaEI7QUFBQSxJQUNGO0FBQ0EsVUFBTUEsY0FDSixVQUFVLFVBQVUsb0JBQW9CLElBQUksS0FBSyxJQUFJLHFCQUFxQixJQUFJLEtBQUs7QUFDckYsUUFBSUEsWUFBVyxTQUFTO0FBQ3RCLGVBQVMsS0FBSyxFQUFFLE1BQU0sTUFBTSxTQUFTQSxZQUFXLFFBQVEsQ0FBQztBQUN6RCxhQUFPLElBQUksS0FBSztBQUFBLElBQ2xCLE1BQU8sQ0FBQyxJQUFnQyxLQUFLLElBQUlBLFlBQVc7QUFBQSxFQUM5RDtBQUNBLE1BQUksQ0FBQyxJQUFJLE1BQU87QUFDaEIsTUFBSSxXQUFXLENBQUM7QUFDaEIsUUFBTSxTQUFTLElBQUk7QUFDbkIsUUFBTSxTQUFTLGFBQWEsR0FBRyxFQUFFLFNBQVM7QUFDMUMsTUFBSSxRQUFRO0FBQ1YsV0FBTyxnQkFBZ0IsR0FBRyxDQUFDLE1BQU07QUFBQSxNQUMvQixhQUFhO0FBQUEsSUFDZjtBQUFBLEVBQ0Y7QUFDQSxNQUFJLElBQUksUUFBUTtBQUNkLFdBQU8sZ0JBQWdCLEdBQUcsQ0FBQyxNQUFNO0FBQUEsTUFDL0IsYUFBYTtBQUFBLElBQ2Y7QUFDQSxXQUFPLElBQUksT0FBTyxXQUFXLE1BQU07QUFBQSxNQUNqQyxhQUFhLFNBQ1Qsc0JBQXNCLElBQUksT0FBTyxHQUFHLHlDQUNwQyxlQUFlLElBQUksT0FBTyxHQUFHO0FBQUEsSUFDbkM7QUFBQSxFQUNGO0FBQ0EsYUFBVyxVQUFVLENBQUMsSUFBSSxPQUFPLElBQUksRUFBRSxHQUFHO0FBQ3hDLFFBQUksT0FBTyxXQUFXLFlBQVksV0FBVyxRQUFRLE1BQU0sUUFBUSxNQUFNLEVBQUc7QUFDNUUsZUFBVyxDQUFDLE1BQU0sS0FBSyxLQUFLLE9BQU8sUUFBUSxNQUFNLEdBQUc7QUFDbEQsVUFBSSxPQUFPLFVBQVUsWUFBWSxPQUFPO0FBQ3RDLGVBQU8sS0FBSyxNQUFNLEVBQUUsYUFBYSxhQUFhLElBQUksU0FBUztBQUFBLE1BQzdEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDQSxRQUFNLFVBQVUsSUFBSSxTQUFTO0FBQzdCLFFBQU0sUUFBUSxTQUFTLFVBQVUsQ0FBQyxNQUFNLEVBQUUsU0FBUyxPQUFPLEtBQUs7QUFDL0QsTUFBSSxXQUFXLFNBQVMsR0FBRztBQUN6QixVQUFNLE9BQU8sUUFBUSxLQUFLO0FBQzFCLFFBQUksVUFBVTtBQUFBLE1BQ1osR0FBRyxJQUFJO0FBQUEsTUFDUCxXQUFXLFFBQVE7QUFBQSxRQUFJLENBQUMsR0FBRyxNQUN6QixNQUFNLFFBQ0Y7QUFBQSxVQUNFLEdBQUc7QUFBQSxVQUNILFFBQVE7QUFBQSxZQUNOLEdBQUksS0FBSyxVQUFVLENBQUM7QUFBQSxZQUNwQixNQUFNO0FBQUEsWUFDTixNQUFNLFlBQVksSUFBSSxTQUFTLENBQUMsQ0FBQztBQUFBLFVBQ25DO0FBQUEsUUFDRixJQUNBO0FBQUEsTUFDTjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0Y7IiwKICAibmFtZXMiOiBbIlR5cGVFcnJvciIsICJldmFsdWF0ZSIsICJjaGVjayIsICJpZGVudGl0eSIsICJvcCIsICJyZXR1cm5UeXBlIiwgImR5blR5cGUiLCAidHlwZU5hbWUiLCAiY2hlY2siLCAibGlzdFR5cGUiLCAiZXZhbHVhdGUiLCAiYmFzZSIsICJ4IiwgInkiLCAib3V0IiwgInJlZ2lzdGVyIiwgInJlYXNvbiIsICJub3JtYWxpemVkIl0KfQo=
