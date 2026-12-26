import { createServer } from "node:http";

/** The item server: `GET /items` lists the items, `?limit=<n>` the first n. */
export function createItemServer({ items }) {
  return createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname !== "/items") {
      response.writeHead(404).end();
      return;
    }
    const limit = Number(url.searchParams.get("limit"));
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(limit ? items.slice(0, limit) : items));
  });
}
