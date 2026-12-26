import { createServer } from "node:http";

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

export function createGreetServer() {
  return createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (req.method !== "GET" || url.pathname !== "/greet") return json(res, 404, { error: "not found" });
    const name = url.searchParams.get("name");
    if (name === null) return json(res, 400, { error: "name is required" });
    return json(res, 200, { message: `Hello, ${name}!` });
  });
}
