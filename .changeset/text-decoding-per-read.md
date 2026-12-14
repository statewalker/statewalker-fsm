---
"@statewalker/fsm-process.core": patch
---

Every read of file text decodes with a decoder of its own (statewalker/statewalker-fsm#273).
Modules that shared one streaming `TextDecoder` corrupted two reads in flight: a character cut
between two chunks of one file was completed with the other file's bytes. Text decoding now has
one definition, `utf8Text` (a read's whole text) and `utf8Decode` (whole bytes) beside
`utf8Lines` in `core/extents.ts`, and a guard test fails when another module makes a decoder.
