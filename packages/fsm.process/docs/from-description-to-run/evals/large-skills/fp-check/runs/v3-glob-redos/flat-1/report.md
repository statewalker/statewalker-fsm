# Verification: ReDoS through single-branch repeated extglobs (picomatch 4.0.7)

**BUG #1 TRUE POSITIVE**: `+(*)`, `+(*a)` and their `*(...)` forms pass the repeated-extglob safeguard and compile to regexes with exponential backtracking.

Severity depends on the application: it is exposed if an attacker can choose the glob and there is a suitable subject string to match it against. The impact is loss of availability only.

## Step 0: the claim
| Item | Content |
|---|---|
| Claim | Single-branch `+(...)`/`*(...)` containing a `*` is not flagged by `analyzeRepeatedExtglob` |
| Root cause | The body is compiled as a lazy `[^/]*?` nested inside an unbounded group |
| Trigger | Attacker-chosen glob, matched against a short string that fails near its end |
| Impact | Synchronous regex execution blocks the Node.js event loop |
| Threat model | Application that compiles untrusted globs with this library |
| Bug class | Denial of service, algorithmic complexity |
| Route | Standard: one component, synchronous, direct data flow. No escalation point was hit |

The library treats this as something it should prevent: `README.md:342` documents `maxExtglobRecursion` (default `0`) as limiting "risky repeated extglob forms".

## Step 1: data flow
`glob` → `picomatch()`/`isMatch()` → `makeRe` → `parse` → `extglobClose` → `analyzeRepeatedExtglob` → `compileRe`/`toRegex` → `regex.exec(subject)` (`lib/picomatch.js:151`)

For `+(*)`, inside `analyzeRepeatedExtglob` (`lib/parse.js:287`):

1. `maxExtglobRecursion` is unset, so the limit is `0` (`lib/constants.js:6`).
2. There is one branch, so the multi-branch checks at `lib/parse.js:299` are skipped. These include the test that flags a bare `*` or `?` branch.
3. `getStarExtglobSequenceChars('*')` returns nothing, because `*` is not a `*(...)` sequence.
4. `normalizeSimpleBranch('*')` returns nothing, because `*` is not a plain literal.
5. `repeatedExtglobRecursion('*')` is `0`, and `0 > 0` is false.
6. The function returns `{ risky: false }` (`lib/parse.js:346`), so the literal fallback at `lib/parse.js:544` does not run.

`+(*a)` takes the same path. The only other limit on input is the pattern length check, which does not matter for a 4 or 5 character glob. No check limits subject length or regex run time.

## Step 2: exploitability

Compiled output, observed:

| Glob | Regex |
|---|---|
| `+(*)` | `^(?:(?=.)(?:[^/]*?)+)$` |
| `+(*a)` | `^(?:(?=.)(?:[^/]*?a)+)$` |
| `*(*)` | `^(?:(?=.)(?:[^/]*?)*)$` |
| `*(*a)` | `^(?:(?=.)(?:[^/]*?a)*)$` |

**Why it is exponential.** A run of n characters can be split into non-empty group iterations in 2^(n-1) ways for `(?:[^/]*?)+`. For `(?:[^/]*?a)+` over n `a`s the count is also 2^(n-1). When `$` cannot be reached (a `/` for `+(*)`, a final `b` for `+(*a)`), the backtracking engine tries them all. So +2 characters should cost about 4 times as much.

**Measured** (`isMatch`, default options, Node v22.24.0, milliseconds):

| Glob | Subject | n=20 | n=22 | n=24 | n=26 |
|---|---|---|---|---|---|
| `+(*)` | `a`×n + `/` | 39.5 | 140 | 451 | 1824 |
| `*(*)` | `a`×n + `/` | 12.8 | 51 | 202 | 816 |
| `+(*a)` | `a`×n + `b` | 9.1 | 37 | 146 | 611 |
| `*(*a)` | `a`×n + `b` | 9.2 | 37 | 150 | 650 |
| `*a` (control) | `a`×n + `b` | 0.0 | 0.0 | 0.0 | 0.0 |
| `+(a\|aa)` (guarded) | `a`×n + `b` | 0.0 | 0.0 | 0.0 | 0.0 |

The growth matches the prediction.

**Event loop**, one match per fresh process, with a 10 ms timer scheduled before it:

| Call | Subject length | Match time | 10 ms timer fired after |
|---|---|---|---|
| `+(*)` on `a`×28 + `/file.js` | 36 | 44,490 ms | 44,494 ms |
| `+(*a)` on `a`×28 + `b` | 29 | 14,025 ms | 14,028 ms |
| `+(*)` on `a`×24 + `/`, via `posix.js` | 25 | 2,708 ms | 2,711 ms |

Fresh-process times are several times higher than the table above. My inference is that V8 runs a regex's first execution in its slower interpreter; I did not test that.

The `+(*)` subject need not look hostile: any path whose first segment is long enough and is followed by `/` triggers it.

**Options** (n=22, ms):

| Options | `+(*)` | `+(*a)` |
|---|---|---|
| default | 116 | 37 |
| `windows` | 552 | 170 |
| `dot` | 154 | 51 |
| `capture` | 903 | 307 |
| `maxExtglobRecursion: 0` | 152 | 51 |
| `maxExtglobRecursion: false` | 155 | 48 |
| `bash` | 0.1 | 225 |
| `contains` | 0.3 | 0.1 |
| `noextglob` | 0.2 | 0.0 |

`noextglob: true` avoids it by disabling extglobs. `contains` was fast for these subjects because the regex is unanchored; I did not look for a subject that defeats it. `bash` changes the `+(*)` output but leaves `+(*a)` slow. Setting `maxExtglobRecursion` to `0` changes nothing, since that is already the default.

## Step 3: impact
One match stalls every request served by that event loop, and each further character roughly doubles the time. There is no code execution or information disclosure. The process recovers when the match finishes, if it finishes in practical time.

## Step 4: PoC
Executed against `repo/`, from a directory outside it:

```js
const pm = require('./repo');          // adjust the path
setTimeout(() => console.log('timer'), 10);
console.time('match');
pm.isMatch('a'.repeat(28) + '/file.js', '+(*)');   // false, after tens of seconds
console.timeEnd('match');
```

```
[attacker glob "+(*)"] → parse: judged not risky → (?:[^/]*?)+ → exec on subject → event loop blocked
```

## Step 5: devil's advocate
1. **Pattern matching on a scary regex?** No. The growth was measured, with flat controls.
2. **Assumed attacker control?** This is the main condition. The library cannot know where globs come from. An application that uses only its own globs is not exposed.
3. **Condition proven?** Yes: the count of splits above, and the measured growth.
4. **Only defense-in-depth?** The safeguard is the library's only protection here. Nothing behind it limits run time.
5. **Hallucinated?** No. The regex source and the timings come from running the code.
6. **Dismissing it because it seems unlikely?** Not applicable to the verdict. The payload is 4 characters.
7. **Invented mitigations?** None relied on. The options above were run.

## False-positive checklist (13 items)
| # | Item | Result |
|---|---|---|
| 1, 1a | Validation chain and conditions | Traced in Step 1; nothing blocks the path |
| 2 | Defensive code mistaken for a bug | The finding is a gap in the defensive check |
| 3 | Data path confirmed | Yes, by execution |
| 4 | Data source | Glob and subject come from the caller; see condition above |
| 5 | Bounds logic | 2^(n-1); no bound on n |
| 6, 10 | TOCTOU, concurrency | Not applicable |
| 7 | API contract | The documented safeguard is meant to cover risky repeated forms |
| 8 | Internal storage | Not applicable to the threat model |
| 9 | Pattern recognition only | No, measured |
| 11 | Real impact | Availability |
| 12 | Defense-in-depth | No other control exists in the library |
| 13 | Applied rigorously | All items covered |

## Step 6: gate review
| Gate | Result | Evidence |
|---|---|---|
| 1 Process | Pass | Steps 0 to 5 |
| 2 Reachability | Pass | Public API with default options, given an untrusted glob |
| 3 Real impact | Pass, with an interpretation | See below |
| 4 PoC | Pass | Executed |
| 5 Math bounds | Pass | Exponential split count, confirmed by timing |
| 6 Environment | Pass | No regex timeout or backtracking limit in the Node v22.24.0 run |

**On gate 3:** its wording names RCE, privilege escalation and information disclosure, and fails "operational robustness" issues. Read strictly, that would reject every denial of service. The same skill lists denial of service as a bug class with its own checks, so I counted attacker-triggered blocking of the event loop as a security impact. If your policy excludes availability, the technical facts stand but the classification would change.

## Related forms and a possible fix
These also compile to a `*` nested in a repeated group: `+(a*)` (measured: 422 ms at n=26 on `a`×n + `/`), and by their regex source `+(@(*))` and `+(*a|b)` (not timed). `+(*|x)`, `+(a|aa)` and `+(+(a))` are correctly turned into literals.

A fix should therefore not special-case the two reported strings. One option is to treat any repeated-extglob branch containing an unescaped `*`, including through `@(...)`, as risky, or to emit an equivalent flat regex where one exists (`+(*)` behaves like `*`). This is untested, and the literal fallback would change what some existing patterns match. I did not run the project's test suite, and `repo/` is unchanged (file checksums compared before and after the runs).
