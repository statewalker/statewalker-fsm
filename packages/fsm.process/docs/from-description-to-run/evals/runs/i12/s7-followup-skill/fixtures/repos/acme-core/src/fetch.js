// The fetch client's redirect step: the request to send after a redirect response.
export function followRedirect(request, location) {
  const url = new URL(location, request.url);
  return { url: url.href, method: request.method, headers: {} };
}

export function withRetry(fn, { retries = 0 } = {}) {
  return async (...a) => {
    for (let i = 0; ; i++) {
      try { return await fn(...a); } catch (e) { if (i >= retries) throw e; }
    }
  };
}
