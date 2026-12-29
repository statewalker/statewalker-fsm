# src/duration.mjs

`parse(text)` gives milliseconds, `format(ms)` gives text.

- Units: `w`, `d`, `h`, `m`, `s`, `ms`. A text is one or more numbers with a unit, largest unit first, each unit at most once: `1h30m`, `2d 4h`, `1.5h`. Spaces between parts are allowed, not between a number and its unit.
- Only the last part may have decimals. The result is rounded to whole milliseconds, halves up.
- One leading `-` makes the whole duration negative: `-1h30m`. `0` alone, without a unit, is allowed.
- Anything else throws a `RangeError` whose message contains the text: `""`, `5`, `1m1h`, `1h1h`, `1.5h30m`, `1 h`, `--1h`.
- `format` uses the same units without spaces, leaves out parts that are zero, never uses `w` unless the duration is a whole number of weeks, and gives `0s` for 0. `format(5400000)` is `1h30m`, `format(1209600000)` is `2w`, `format(691200000)` is `8d`, `format(-1500)` is `-1s500ms`.
- `format` throws a `RangeError` for numbers that are not whole or not finite.
- `parse(format(x)) === x` for every whole x.
