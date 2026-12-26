import { createServer } from "node:http";
import { findSession } from "./session.js";

/** The HTTP server: `GET /me` answers the user of the session named by the `x-session` header. */
export function createApp({ sessions, now = Date.now }) {
  return createServer((req, res) => {
    const session = findSession(sessions, req.headers["x-session"], now());
    res.setHeader("content-type", "application/json");
    if (req.url !== "/me") {
      res.statusCode = 404;
      return res.end(JSON.stringify({ error: "not found" }));
    }
    if (!session) {
      res.statusCode = 401;
      return res.end(JSON.stringify({ error: "no session" }));
    }
    res.end(JSON.stringify({ user: session.user }));
  });
}
