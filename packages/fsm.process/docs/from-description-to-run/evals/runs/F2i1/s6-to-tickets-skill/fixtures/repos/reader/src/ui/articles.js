export const articleList = ({ items, next }) =>
  `<ul>${items.map((a) => `<li><a href="/articles/${a.id}">${a.title}</a></li>`).join("")}</ul>` +
  (next ? `<a href="/articles?cursor=${next}">Older</a>` : "");

export const articlePage = (article) => `<h1>${article.title}</h1><div>${article.body}</div>`;
