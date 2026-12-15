// Validation issues as LSP diagnostics, per library file.
import type { BuildIssue, LibraryFiles } from "@statewalker/fsm-process.core";
import { type Diagnostic, DiagnosticSeverity } from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";
import { locateIssue } from "./locate.ts";

/** The `source` of every diagnostic the server publishes. */
export const DIAGNOSTIC_SOURCE = "fsm-process";

/** An issue's severity as a diagnostic's: an unknown severity is information, never dropped. */
const severityOf = (severity: string): DiagnosticSeverity =>
  severity === "error"
    ? DiagnosticSeverity.Error
    : severity === "warning"
      ? DiagnosticSeverity.Warning
      : DiagnosticSeverity.Information;

/**
 * The diagnostics of each library file that has any: every issue of `issues`, with its rule as
 * `code` and its own severity, at the place {@link locateIssue} finds. Nothing here names a rule.
 */
export function diagnosticsOf(
  issues: BuildIssue[],
  files: LibraryFiles,
): Map<string, Diagnostic[]> {
  const out = new Map<string, Diagnostic[]>();
  const documents = new Map<string, TextDocument>();
  for (const issue of issues) {
    const where = locateIssue(issue, files);
    if (!where) continue;
    let doc = documents.get(where.file);
    if (!doc) {
      doc = TextDocument.create(where.file, "json", 0, files[where.file] ?? "");
      documents.set(where.file, doc);
    }
    const list = out.get(where.file) ?? [];
    list.push({
      range: { start: doc.positionAt(where.start), end: doc.positionAt(where.end) },
      severity: severityOf(issue.severity),
      code: issue.rule,
      source: DIAGNOSTIC_SOURCE,
      message: issue.message,
    });
    out.set(where.file, list);
  }
  return out;
}
