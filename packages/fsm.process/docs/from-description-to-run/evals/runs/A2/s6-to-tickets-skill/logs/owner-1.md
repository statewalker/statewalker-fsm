# Questions to the owner

## reference-unreadable

The source says "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments". It does not say what happens when the reference cannot be read (no such file or issue).

- a: stop on an end of its own (`sourceNotFound`), publishing nothing, so the user can pass a right one
- b: go on with what the conversation holds
- c: ask the user for another reference

Default: a.
