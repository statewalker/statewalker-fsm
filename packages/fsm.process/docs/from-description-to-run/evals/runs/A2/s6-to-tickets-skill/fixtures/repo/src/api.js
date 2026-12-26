// The routes: GET /entries lists the ledger, POST /entries adds an entry.
export function createApi(store) {
  return function handle({ method, path, body }) {
    if (method === "GET" && path === "/entries") return { status: 200, body: store.all() };
    if (method === "POST" && path === "/entries") {
      try {
        return { status: 201, body: store.add(body) };
      } catch (error) {
        return { status: 400, body: { error: error.message } };
      }
    }
    return { status: 404, body: { error: "not found" } };
  };
}
