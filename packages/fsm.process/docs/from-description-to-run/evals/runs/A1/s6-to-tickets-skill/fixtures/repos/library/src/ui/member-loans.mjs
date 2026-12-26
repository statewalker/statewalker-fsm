// The Librarian's page of one Member's Loans.
export function renderMemberLoans(member, loans) {
  const rows = loans.map(
    (l) => `<tr><td>${l.title}</td><td>${new Date(l.started_at).toLocaleDateString()}</td><td>${l.returned_at ? "returned" : "open"}</td></tr>`,
  );
  return `<h1>${member.name}</h1><table>${rows.join("")}</table>`;
}
