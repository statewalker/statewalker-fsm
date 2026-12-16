# User scripting

Rejected: running user-provided code (scripts, plugins, formulas in JavaScript) inside the importer or exporter.

Why: it would execute untrusted code on our servers; the import pipeline must stay declarative.

Requests: #12 "Plugin hooks for export".
