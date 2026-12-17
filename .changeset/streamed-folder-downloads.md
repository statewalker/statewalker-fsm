---
"@statewalker/fsm.process.view-shadcn": minor
---

The explorer's "Download files" writes the archive to the file the person picks as it streams in, where the browser has the File System Access API (`showSaveFilePicker`): the page no longer gathers a large instance's whole archive in memory (statewalker/statewalker-fsm#359). Elsewhere, or where the picker is refused (a cross-origin frame), it downloads a Blob as before. `saveStream(suggestedName, open)` does this for any streamed file, and `archiveFileName` names a folder's archive as the engine does.
