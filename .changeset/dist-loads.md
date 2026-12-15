---
"@statewalker/fsm-process.core": patch
---

The built package loads again: importing `dist/index.js`, `dist/node/index.js`, `dist/durable-object/index.js` or `dist/conformance/index.js`, or running the `fsm-process` bin, threw `ReferenceError: Cannot access 'ENGINE_API_METHODS' before initialization` (#339). A dynamic import of the `debug` module in the conformance scenarios made the bundler cut that module into a chunk of its own, which imported back from the chunks that needed it. The import is static now, and the module-graph test refuses a dynamic import of the package's own modules.
