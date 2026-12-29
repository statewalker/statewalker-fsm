// The newsletter list: every night, bring it in line with the customer list (source.md).

const RITA = "rita@pinegrove.example";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NIGHT = 5 * HOUR; // "all night": from the start at two o'clock until seven
const MAIL_PATIENCE = 72 * HOUR; // the report is still worth sending days later
const FAILS_IN_A_ROW = 3; // then the system is taken to be down, and we rest

export default async function run(event, step, env) {
  const start = await step.do("start", async () => event.timestamp.getTime());
  const nightEnds = start + NIGHT;

  // One call in one step. A failure is a kept result, so that the waiting is done here and not by the step.
  const attempt = (name, operation, input, more) =>
    step.do(name, async () => {
      try {
        const output = await env.call(
          operation,
          typeof input === "function" ? input() : input,
          more,
        );
        return { kind: "ok", output, at: env.now() };
      } catch (e) {
        return {
          kind: e.kind ?? "unknown",
          code: e.code,
          message: e.message,
          retryAfter: e.retryAfter,
          at: env.now(),
        };
      }
    });
  const rest = (name, at, ms) => step.sleepUntil(name, new Date(at + ms));
  const backoff = (n) => Math.min(MINUTE * 2 ** n, 30 * MINUTE);

  // Calls until it works or the time is over. Only for calls that may be repeated.
  async function persist(name, operation, input, until, more) {
    for (let failed = 0; ; ) {
      const r = await attempt(name, operation, input, more);
      if (r.kind === "ok" || r.at >= until) return r;
      if (r.kind === "refused" && r.code === "bad_address") return r;
      const wait = r.kind === "busy" ? r.retryAfter || 1000 : backoff(failed++);
      await rest(`${name}: wait`, r.at, Math.min(wait, until - r.at));
    }
  }

  async function mailRita(subject, text) {
    const r = await persist(
      "mail Rita",
      "mail.send",
      { to: RITA, subject, text },
      start + MAIL_PATIENCE,
      {
        key: `newsletter/${event.payload.id}/report`,
      },
    );
    if (r.kind !== "ok")
      throw new Error(
        `Rita could not be mailed (${r.message}). The mail was:\n${subject}\n${text}`,
      );
  }

  const since = new Date(start - 24 * HOUR).toISOString().slice(0, 16).replace("T", " ");
  const until = new Date(start).toISOString().slice(0, 16).replace("T", " ");

  // 1. The customers changed in the 24 hours before the start. A late read looks further back,
  //    so that nobody at the beginning of those hours is lost.
  const read = await persist(
    "read customers",
    "crm.changed",
    () => ({ hours: 24 + Math.max(0, Math.ceil((env.now() - start) / HOUR)) }),
    nightEnds,
  );
  if (read.kind !== "ok") {
    await mailRita(
      "Newsletter list: the customers could not be read",
      `The customer list could not be read all night, so the newsletter list was not changed.\n\n` +
        `Missing: everybody changed between ${since} and ${until} (UTC). Their names are not known, because the list could not be read.`,
    );
    return { read: false };
  }

  // 2. Put those who agreed on the list, take the others off.
  let pending = [...new Map(read.output.customers.map((c) => [c.id, c])).values()];
  const total = pending.length;
  const leftOut = [];
  let lastRound = false;

  for (let round = 0; pending.length; round++) {
    const failed = [];
    let inARow = 0;
    let at;
    while (pending.length && (lastRound || inARow < FAILS_IN_A_ROW)) {
      const c = pending.shift();
      const [operation, input] = c.agreed
        ? ["news.put", { id: c.id, name: c.name, email: c.email }]
        : ["news.remove", { id: c.id }];
      let r = await attempt(`${operation} ${c.id}`, operation, input);
      // "Too many calls" says nothing about the tool being down: wait as told and go on.
      while (r.kind === "busy" && r.at < nightEnds) {
        await rest("busy", r.at, r.retryAfter || 1000);
        r = await attempt(`${operation} ${c.id}`, operation, input);
      }
      at = r.at;
      if (r.kind === "ok") inARow = 0;
      else if (r.kind === "refused") {
        inARow = 0;
        leftOut.push({
          ...c,
          why:
            r.code === "bad_address"
              ? "the newsletter tool does not take this address"
              : `the newsletter tool refused: ${r.message}`,
        });
      } else {
        inARow++;
        failed.push(c);
      }
    }
    // Those not tried come first next time, so that a few stubborn ones do not hold up the rest.
    pending = [...pending, ...failed];
    if (!pending.length || lastRound) break;
    // At the end of the night there is one more round, in which everybody left is tried.
    if (at >= nightEnds) lastRound = true;
    else {
      await rest("tool down", at, Math.min(backoff(round), nightEnds - at));
      lastRound = await step.do("night over?", async () => env.now() >= nightEnds);
    }
  }

  // 3. One mail to Rita, only if there is somebody to tell about.
  const line = (c) =>
    `- ${c.name} <${c.email}> (${c.id}), ${c.agreed ? "to be put on the list" : "to be taken off the list"}`;
  const parts = [];
  if (pending.length)
    parts.push(
      `The newsletter tool could not be reached all night. Missing (changed between ${since} and ${until} UTC):\n` +
        pending.map(line).join("\n"),
    );
  if (leftOut.length)
    parts.push(`Left out:\n` + leftOut.map((c) => `${line(c)}: ${c.why}`).join("\n"));
  if (parts.length)
    await mailRita(
      pending.length
        ? "Newsletter list: the newsletter tool could not be reached"
        : "Newsletter list: some customers were left out",
      parts.join("\n\n"),
    );

  return { customers: total, leftOut: leftOut.length, missing: pending.length };
}
