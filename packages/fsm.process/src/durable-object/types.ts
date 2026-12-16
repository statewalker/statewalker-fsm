// The parts of a Durable Object's runtime the entry uses, as plain types: the entry imports
// nothing from Cloudflare, so the same code runs on workerd, CellD and CellB, each passing its own
// objects. Each type is the subset of the Workers runtime type of the same name.

/** A SQL cursor: its rows, read once. */
export type SqlCursorLike<T> = Iterable<T> & {
  toArray(): T[];
  one(): T;
};

/** A value a SQL statement binds or returns. */
export type SqlValue = string | number | null | ArrayBuffer | Uint8Array;

/** The object's SQLite database (`ctx.storage.sql`). */
export type SqlStorageLike = {
  exec<T = Record<string, SqlValue>>(query: string, ...bindings: unknown[]): SqlCursorLike<T>;
};

/** The object's storage (`ctx.storage`): its SQLite database and its one alarm. */
export type DurableObjectStorageLike = {
  readonly sql: SqlStorageLike;
  /** Runs `fn` in one transaction: all its writes or none. */
  transactionSync<T>(fn: () => T): T;
  getAlarm(): Promise<number | null>;
  setAlarm(scheduledTime: number | Date): Promise<void>;
  deleteAlarm(): Promise<void>;
};

/** A WebSocket the object accepted for hibernation. */
export type HibernatableWebSocketLike = {
  send(message: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
};

/** The object's state (`ctx`): its storage and its hibernating WebSockets. */
export type DurableObjectStateLike = {
  readonly storage: DurableObjectStorageLike;
  acceptWebSocket(ws: HibernatableWebSocketLike, tags?: string[]): void;
  getWebSockets(tag?: string): HibernatableWebSocketLike[];
  /** Holds the object's input until `fn` resolves (used to load before serving). */
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
};
