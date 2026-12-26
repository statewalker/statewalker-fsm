The writer of the hand cases stopped before it returned (`salvage` says why). As it worked it mirrored its files into a host folder, `keepDir` (in your inputs). Copy them back into your folder, unchanged, and fix nothing:

```sh
if [ -d "<keepDir>" ]; then cp -R "<keepDir>/." . ; fi
find out -type f 2>/dev/null | sort
```

Return `written`: every file you copied back, as a list of paths (an empty list when `keepDir` is missing or empty), and `salvaged`: one line, how many files came back.

Done when every file kept in `keepDir` is at its path in your folder and `written` lists them.
