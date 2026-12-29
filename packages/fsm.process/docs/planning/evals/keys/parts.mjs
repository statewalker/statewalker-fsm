// Hidden checks of prompt parts, run beside a copy of the work. A check is one rule of a spec.
const load = async (f) => {
  try {
    return await import(f);
  } catch {
    return {};
  }
};
const { parse, format } = await load("./src/duration.mjs");
const { table } = await load("./src/table.mjs");
const { glob } = await load("./src/glob.mjs");
const check = (name, f) => {
  let ok = false;
  let note;
  try {
    const bad = f();
    ok = bad === undefined;
    if (!ok) note = JSON.stringify(bad);
  } catch (e) {
    note = e.message;
  }
  console.log(`CHECK ${JSON.stringify({ name, ok, note })}`);
};
/** The first pair whose value is not the wanted one. */
const all = (f, pairs) => pairs.find(([input, want]) => f(input) !== want);
const range = (x, f = parse) => {
  try {
    f(x);
  } catch (e) {
    return e instanceof RangeError && (typeof x !== "string" || e.message.includes(x));
  }
  return false;
};
check("duration: parse", () =>
  all(parse, [
    ["1h30m", 5400000],
    ["2d 4h", 187200000],
    ["1.5h", 5400000],
    ["0", 0],
    ["-1h30m", -5400000],
    ["1w1ms", 604800001],
    ["1m0.5s", 60500],
    ["1.5ms", 2],
    ["5m", 300000],
    ["5ms", 5],
  ]),
);
check("duration: what is refused", () =>
  ["", "5", "1m1h", "1h1h", "1.5h30m", "1 h", "--1h", "h", "1x", "-", "1h -30m", "1.h"].find(
    (x) => !range(x),
  ),
);
check("duration: format", () =>
  all(format, [
    [5400000, "1h30m"],
    [1209600000, "2w"],
    [691200000, "8d"],
    [-1500, "-1s500ms"],
    [0, "0s"],
    [604800001, "7d1ms"],
    [90061001, "1d1h1m1s1ms"],
  ]),
);
check("duration: format refuses", () => [1.5, Number.NaN, Infinity].find((x) => !range(x, format)));
check("duration: there and back", () =>
  [1, 999, 1000, 86399999, 604800000, 1814400000, 694861001, -86400001].find(
    (x) => parse(format(x)) !== x,
  ),
);
const t = (rows, o) => table(rows, o);
const same = (got, want) => (got === want ? undefined : got);
check("table: columns, widths, empty cells", () =>
  same(
    t([{ a: "x" }, { b: "long one", a: null }]),
    "| a   | b        |\n| --- | -------- |\n| x   |          |\n|     | long one |",
  ),
);
check("table: numbers to the right", () =>
  same(t([{ n: 5 }, { n: 12345 }, {}]), "|     n |\n| ----: |\n|     5 |\n| 12345 |\n|       |"),
);
check("table: a narrow column of numbers", () => same(t([{ n: 5 }]), "|   n |\n| --: |\n|   5 |"));
check("table: a mixed column to the left, one without values too", () =>
  same(
    t([{ n: 5, e: null }, { n: "5" }]),
    "| n   | e   |\n| --- | --- |\n| 5   |     |\n| 5   |     |",
  ),
);
check("table: code points", () =>
  same(t([{ a: "😀😀" }, { a: "abcd" }]), "| a    |\n| ---- |\n| 😀😀   |\n| abcd |"),
);
check("table: pipes, line ends, JSON", () =>
  same(
    t([{ "a|b": "x|y\r\nz" }, { "a|b": [1, { k: 2 }] }]),
    '| a\\|b        |\n| ----------- |\n| x\\|y<br>z   |\n| [1,{"k":2}] |',
  ),
);
check("table: max", () =>
  same(
    t([{ heading: "ab|cdef" }, { heading: "abcd" }], { max: 4 }),
    "| heading |\n| ------- |\n| ab\\|…   |\n| abcd    |",
  ),
);
check("table: chosen columns", () =>
  same(
    t([{ a: 1, b: "x" }], { columns: ["b", "z"] }),
    "| b   | z   |\n| --- | --- |\n| x   |     |",
  ),
);
check("table: nothing to show", () =>
  same([t([]), t([], { columns: ["a"] })].join("#"), "#| a   |\n| --- |"),
);
const g = (pairs) => () => pairs.find(([p, path, want]) => glob(p)(path) !== want);
check(
  "glob: star and question mark",
  g([
    ["*.js", "a.js", true],
    ["*.js", "a/b.js", false],
    ["a*", "a", true],
    ["a?c", "abc", true],
    ["a?c", "a/c", false],
    ["a.c", "abc", false],
    ["a+b(c)$^", "a+b(c)$^", true],
  ]),
);
check(
  "glob: two stars",
  g([
    ["a/**/b", "a/b", true],
    ["a/**/b", "a/x/y/b", true],
    ["a/**/b", "axb", false],
    ["**/b", "b", true],
    ["**/b", "x/y/b", true],
    ["a/**", "a/x/y", true],
    ["a/**", "a", true],
    ["a/**", "ab", false],
    ["a**b", "axxb", true],
    ["a**b", "a/b", false],
    ["**", "a/b", true],
  ]),
);
check(
  "glob: classes",
  g([
    ["[a-c]x", "bx", true],
    ["[!a-c]x", "bx", false],
    ["[!a-c]x", "dx", true],
    ["a[!b]c", "a/c", false],
    ["[ab", "[ab", true],
    ["[]a]", "]", true],
    ["[!]a]", "b", true],
    ["[!]a]", "]", false],
  ]),
);
check(
  "glob: braces",
  g([
    ["{a,b*}", "bcd", true],
    ["x{,.bak}", "x", true],
    ["x{,.bak}", "x.bak", true],
    ["{a,b{c,d}}e", "bde", true],
    ["{a,c/d}/e", "c/d/e", true],
    ["{a}", "{a}", true],
    ["{a}", "a", false],
    ["{a,b", "{a,b", true],
  ]),
);
check(
  "glob: backslash",
  g([
    ["a\\*", "a*", true],
    ["a\\*", "ab", false],
    ["{a\\,b,c}", "a,b", true],
    ["{a\\,b,c}", "a", false],
    ["a\\", "a\\", true],
  ]),
);
check(
  "glob: dots",
  g([
    ["*", ".git", false],
    [".*", ".git", true],
    ["**/x", ".git/x", false],
    ["a/*", "a/.b", false],
    ["?git", ".git", false],
    ["[.]git", ".git", false],
    ["a/.*", "a/.b", true],
    ["a*", "a.b", true],
  ]),
);
check(
  "glob: not",
  g([
    ["!a", "a", false],
    ["!a", "b", true],
    ["!!a", "a", true],
    ["A", "a", false],
  ]),
);
console.log("CHECKS DONE");
