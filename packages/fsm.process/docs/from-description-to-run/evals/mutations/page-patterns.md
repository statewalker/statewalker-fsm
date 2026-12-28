
Three things the check cannot teach quickly:

- **A deadline on a form or on children:** `"deadline": { "after": "15m", "event": "backupSilent", "description": "Fifteen minutes passed without an answer.", "set": { … } }` on the step; `next` routes its event.
- **Children and their results:** `"spawn": { "process": "Section", "forEach": "vars.sections", "itemKey": "item.id", "parameters": { "id": "item.id", … }, "skipIf"?: "<cel: this item needs no second run>", "join": { "event", "description", "ends": ["accepted"] }, "missing"?: { "event", "description" } }`. `children` holds only how each ended, never its data. The child's last step is a `write` that puts its result in the run's shared data: `"files": [{ "path": "sections/${params.id}.md", "content": "${files[\"section.md\"]}", "shared": true }]`; the parent reads it by the item's key, in a `write` step after the join: `"content": "${join(vars.sections.map(s, shared[\"sections/\" + s.id + \".md\"]), \"\\n\")}"`. No pattern (`*`) in a path, and no cell for a shared file.
- **A list steps walk or children are started from** has two items in its `example`, the same two wherever it is handed on.
