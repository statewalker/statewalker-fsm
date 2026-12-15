// JSON Pointer segments (RFC 6901): a key as one segment, and back.

/** A key as one JSON Pointer segment. */
export const pointer = (key: string) => key.replace(/~/g, "~0").replace(/\//g, "~1");

/** The key of one JSON Pointer segment. */
export const unpointer = (segment: string) => segment.replace(/~1/g, "/").replace(/~0/g, "~");
