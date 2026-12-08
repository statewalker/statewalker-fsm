// PROTOTYPE - throwaway. What the stubs talk over: anything with `postMessage` and a "message"
// event carrying a string (a MessagePort, a Worker, a WebSocket wrapped in two lines).

export interface Endpoint {
  postMessage(data: string): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  removeEventListener?(type: "message", listener: (event: { data: unknown }) => void): void;
}

export function onMessages(endpoint: Endpoint, handle: (message: unknown) => void): () => void {
  const listener = (event: { data: unknown }) => {
    const data = event.data;
    handle(typeof data === "string" ? JSON.parse(data) : data);
  };
  endpoint.addEventListener("message", listener);
  return () => endpoint.removeEventListener?.("message", listener);
}
