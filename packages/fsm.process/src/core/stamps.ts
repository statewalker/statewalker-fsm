// Stamps: the ids of history entries, unique and ordered across a run, taken from the time the
// entry was written. `20261210T081608123Z-000000`: the UTC time (compact ISO, milliseconds) and a
// counter within that millisecond. They sort as text and are safe in file names.

const COUNTER_DIGITS = 6;
const COUNTER_LIMIT = 10 ** COUNTER_DIGITS;
/** A stamp's form. */
export const STAMP = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})Z-(\d{6})$/;

const pad = (n: number, width: number) => String(n).padStart(width, "0");

function formatTime(ms: number): string {
  const d = new Date(ms);
  return (
    `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1, 2)}${pad(d.getUTCDate(), 2)}T` +
    `${pad(d.getUTCHours(), 2)}${pad(d.getUTCMinutes(), 2)}${pad(d.getUTCSeconds(), 2)}` +
    `${pad(d.getUTCMilliseconds(), 3)}Z`
  );
}

function parseStamp(stamp: string): { time: number; counter: number } {
  const m = STAMP.exec(stamp);
  if (!m) throw new Error(`not a stamp: ${JSON.stringify(stamp)}`);
  const [y, mo, d, h, mi, s, ms, counter] = m.slice(1).map(Number);
  return { time: Date.UTC(y, mo - 1, d, h, mi, s, ms), counter };
}

/** Whether `value` is a well-formed stamp. */
export const isStamp = (value: unknown): value is string =>
  typeof value === "string" && STAMP.test(value);

/** The time (milliseconds since the epoch) a stamp was taken at. */
export const stampTime = (stamp: string): number => parseStamp(stamp).time;

/**
 * Makes the stamps of one run. The time never goes backwards (the later of the clock and the last
 * stamp); a counter past its six digits moves to the next millisecond. `start` continues after a
 * stamp already written (a reloaded run).
 */
export function createStamper(
  clock: { now(): number },
  options: { start?: string } = {},
): () => string {
  let last = options.start ? parseStamp(options.start) : { time: -Infinity, counter: -1 };
  return () => {
    const now = clock.now();
    let next: { time: number; counter: number };
    if (now > last.time) next = { time: now, counter: 0 };
    else if (last.counter + 1 < COUNTER_LIMIT)
      next = { time: last.time, counter: last.counter + 1 };
    else next = { time: last.time + 1, counter: 0 };
    last = next;
    return `${formatTime(next.time)}-${pad(next.counter, COUNTER_DIGITS)}`;
  };
}
