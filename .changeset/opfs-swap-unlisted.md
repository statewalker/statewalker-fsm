---
"@statewalker/fsm-process.core": patch
---

`opfsRunStore`'s listings no longer show Chromium's swap file (`<name>.crswap`) while a file is rewritten, so a caller listing a folder and reading each entry never meets it.
