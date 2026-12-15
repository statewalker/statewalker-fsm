// The totals row of a report.
export const total = (values) => values.reduce((sum, v) => sum + Math.abs(v), 0);
