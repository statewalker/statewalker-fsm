export const searchPage = (books) => `<ul>${books.map((b) => `<li>${b.title}</li>`).join("")}</ul>`;
