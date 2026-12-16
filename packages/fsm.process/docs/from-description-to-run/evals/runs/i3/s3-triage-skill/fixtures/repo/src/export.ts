// CSV export of reports: the report screen's "Export" button calls exportReportCsv().
export function exportReportCsv(rows: string[][]): string {
  return rows.map((r) => r.join(",")).join("\n");
}
