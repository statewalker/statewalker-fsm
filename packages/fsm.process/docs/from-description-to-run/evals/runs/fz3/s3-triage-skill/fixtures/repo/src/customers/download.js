/** The customer list as CSV text: "Download" in the menu of the customer page. */
export function downloadCustomers(customers) {
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  return [["name", "email"], ...customers.map((c) => [c.name, c.email])].map((r) => r.map(cell).join(",")).join("\n");
}
