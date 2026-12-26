Create the work folder and copy the source in. `source` and `target` are host paths, shown under "Where this state sits".

```sh
mkdir -p "<target>" && cp "<source>" source.md
```

`source.md` is in the step's folder (your outputs); copy it byte for byte: do not edit, number or summarise it. Return `event` `copied`.

If the source does not exist or cannot be read, write nothing and return `event` `missing`.
