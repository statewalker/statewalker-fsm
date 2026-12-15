// The run lease of the killed-host tests: the host killed in a process of its own takes it, and
// the next host waits past it. Short, so the next host does not wait long; one definition for both.

/** The ttl (ms) of the lease the killed host takes. */
export const killedLeaseTtl = 500;

/** Waits until a lease the killed host took has expired, with a margin for a late timer. */
export const pastKilledLease = () => new Promise((r) => setTimeout(r, killedLeaseTtl + 150));
