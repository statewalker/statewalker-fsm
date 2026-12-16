// Who may open a WebSocket on the apps' workerd hosts (statewalker/statewalker-root#768): both
// hosts (runs-host.ts, the default, and host.ts) serve one person, so only the host's own pages
// under its own names, and programs, may connect. A module of its own, so that neither host's
// bundle carries the other's Durable Objects.

/** The host names a local host answers to (any port): its own machine's. */
const LOCAL_NAMES = ["localhost", "127.0.0.1", "[::1]"];

/**
 * Whether `request` may open a connection: it names one of the host's names (`hosts`, the
 * deployment's, or else the local ones: a page reaching the host under another name is a DNS
 * rebinding), and comes from no page (no `Origin`: a program) or from a page of that same name.
 */
export function mayConnect(request: Request, hosts: string[] = LOCAL_NAMES): boolean {
  const url = new URL(request.url);
  if (!hosts.includes(url.hostname)) return false;
  const origin = request.headers.get("origin");
  return origin === null || origin === url.origin;
}
