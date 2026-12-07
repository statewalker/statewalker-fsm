---
title: CSV parser
description: "A tokenizer on the sync engine: one event per character of a CSV line."
---

A flat machine reads one CSV line with RFC 4180 quoting (`"a,b"` and doubled `""` escapes), one `dispatch` per character class (`char`, `comma`, `quote`, `end`). On the sync engine there is no promise per character and the result is ready when the loop ends. An event with no matching rule unwinds the whole machine (`dispatch` returns `false`): that is how the script detects a syntax error.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { csvLine } from "@site/lib/machines.ts";

display(liveMachine(csvLine, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/03-csv-parser.ts"
```
