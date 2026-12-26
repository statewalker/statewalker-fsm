import { createServer } from "node:http";
import { isExpired } from "./token.js";

/** The token service: `tokens` maps a token to { user, expiresAt }; `clock` gives the current time. */
export function createTokenServer({ tokens, clock = Date.now }) {
  return createServer((request, response) => {
    if (request.url !== "/me") {
      response.writeHead(404).end();
      return;
    }
    const value = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    const token = value === undefined ? undefined : tokens.get(value);
    if (!token || isExpired(token.expiresAt, clock())) {
      response.writeHead(401).end();
      return;
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ user: token.user }));
  });
}
