// Every night: bring the newsletter list in line with the customer list (source.md).

const RITA = "rita@pinegrove.example";
const HOUR = 3_600_000;
const NIGHT = 5 * HOUR; // "all night": from two o'clock until seven
const PAUSE = "10 minutes"; // between rounds while the newsletter tool does not answer
const GIVE_UP_ROUND = 3; // this many unanswered in a row: the tool is away, rest

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export default async function run(event, step, env) {
  const night = event.payload.id;
  const start = await step.do("start", async () => event.timestamp.getTime());
  const deadline = start + NIGHT;

  let customers;
  try {
    customers = await step.do(
      "read customers",
      { retries: { limit: (NIGHT / HOUR) * 6, delay: "10 minutes", backoff: "constant" } },
      async () => {
        // A late try looks further back, so that nobody drops out of the window.
        const late = Math.floor((env.now() - start) / HOUR);
        const out = await env.call("crm.changed", { hours: 24 + late });
        return out.customers;
      },
    );
  } catch {
    await mailRita(
      step,
      env,
      `newsletter-unread-${night}`,
      "Newsletter list: the customers could not be read",
      `Dear Rita,\n\nThe customer list could not be read all night (${night}), so the newsletter list was not updated.\n\n` +
        `Missing: every customer changed in the 24 hours before ${new Date(start).toISOString()}. ` +
        `Who they are is not known, because the list could not be read. Those who agreed are not on the newsletter list or are out of date there; ` +
        `those who did not agree may still be on it.`,
    );
    return { read: false };
  }

  const leftOut = [];
  let pending = customers;
  while (pending.length > 0) {
    const queue = [...pending];
    const unanswered = [];
    let inARow = 0;
    while (queue.length > 0 && inARow < GIVE_UP_ROUND) {
      const customer = queue.shift();
      const result = await step.do(`list ${customer.id}`, () => bringInLine(env, customer));
      if (result.status === "unreached") {
        unanswered.push(customer);
        inARow++;
        continue;
      }
      inARow = 0;
      if (result.status === "refused") leftOut.push({ customer, why: result.why });
    }
    pending = [...queue, ...unanswered];
    if (pending.length === 0) break;
    if (await step.do("night over?", async () => env.now() >= deadline)) break;
    await step.sleep("rest", PAUSE);
  }

  const unreached = pending.length;
  for (const customer of pending)
    leftOut.push({ customer, why: "the newsletter tool could not be reached all night" });

  if (leftOut.length > 0) {
    const lines = leftOut.map(
      ({ customer: c, why }) =>
        `- ${c.name} <${c.email}> (${c.id}), ${c.agreed ? "to be put on the list" : "to be taken off the list"}: ${why}`,
    );
    const intro =
      unreached > 0
        ? `The newsletter tool could not be reached all night (${night}). These customers are missing or were left out:`
        : `These customers were left out of tonight's update of the newsletter list (${night}):`;
    await mailRita(
      step,
      env,
      `newsletter-left-out-${night}`,
      unreached > 0
        ? "Newsletter list: the newsletter tool could not be reached"
        : "Newsletter list: customers left out",
      `Dear Rita,\n\n${intro}\n\n${lines.join("\n")}\n`,
    );
  }
  return { customers: customers.length, leftOut: leftOut.length };
}

// Puts one customer on the list or takes them off. Both may safely be repeated.
async function bringInLine(env, { id, name, email, agreed }) {
  let unknown = 0;
  let busy = 0;
  while (true) {
    await wait(60); // keeps under 20 calls a second
    try {
      if (agreed) await env.call("news.put", { id, name, email });
      else await env.call("news.remove", { id });
      return { status: "done" };
    } catch (e) {
      if (e.kind === "refused") {
        const why =
          e.code === "bad_address"
            ? "the newsletter tool does not take this address"
            : `the newsletter tool refused (${e.code})`;
        return { status: "refused", why };
      }
      if (e.kind === "busy" && ++busy <= 5) await wait(Math.min(e.retryAfter ?? 1000, 10_000));
      else if (e.kind !== "busy" && ++unknown < 3) await wait(200);
      else return { status: "unreached" };
    }
  }
}

// One mail: the key makes every further try harmless. Tries for about three days.
async function mailRita(step, env, key, subject, text) {
  await step.do(
    "mail Rita",
    { retries: { limit: 300, delay: "15 minutes", backoff: "constant" } },
    async () => {
      try {
        await env.call("mail.send", { to: RITA, subject, text }, { key });
      } catch (e) {
        if (e.kind === "refused") e.name = "NonRetryableError";
        throw e;
      }
    },
  );
}
