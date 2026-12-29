const DAY = 86400000;
// about 17 hours of tries: enough for a system that is down for a while
const PATIENT = { retries: { limit: 10, delay: "1 minute", backoff: "exponential" } };
// waits between tries to pay; after the last one we only look once more
const PAY_WAITS = [
  "1 minute",
  "5 minutes",
  "30 minutes",
  "2 hours",
  "6 hours",
  "12 hours",
  "1 day",
];

/** A call that may safely be repeated (a read, or a write with a key). Never throws. */
async function call(env, step, name, operation, input, key, config = PATIENT) {
  try {
    return await step.do(name, config, async () => {
      try {
        return { ok: await env.call(operation, input, key ? { key } : undefined) };
      } catch (e) {
        if (e.kind === "refused") return { refused: e.code };
        throw e;
      }
    });
  } catch (e) {
    return { failed: e.message };
  }
}

const said = (r) =>
  r.refused ? `refused: ${r.refused}` : `no success after many tries: ${r.failed}`;
const cents = (x) => Math.round(x * 100);
const euros = (x) => `${Number(x).toFixed(2)} euros`;

export async function Check({ params, event, step, env }) {
  const askedAt = await step.do("when asked", () => new Date(event.timestamp).getTime());

  const found = await call(env, step, "look up order", "shop.order", { id: params.order });
  if (!found.ok)
    return {
      event: "failed",
      problem: `The order could not be looked up (${said(found)}). The customer has not been written to.`,
    };
  const order = found.ok;
  const known = { email: order.customerEmail, paid: order.paid };
  const no = (why) => ({ event: "notAllowed", why, ...known });

  if (!(cents(params.amount) > 0)) return no("The amount asked for is not a valid amount.");
  if (!order.deliveredOn) return no("The order has not been delivered yet.");
  const delivered = Date.parse(order.deliveredOn);
  if (Number.isNaN(delivered))
    return {
      event: "failed",
      ...known,
      problem: `The delivery date "${order.deliveredOn}" cannot be read. The customer has not been written to.`,
    };
  if (Math.floor((askedAt - delivered) / DAY) > 30)
    return no(
      `The order was delivered on ${order.deliveredOn}, more than 30 days before you asked.`,
    );
  if (cents(params.amount) > cents(order.paid))
    return no(
      `You asked for ${euros(params.amount)}, but you paid only ${euros(order.paid)} for this order.`,
    );

  const earlier = await call(env, step, "earlier refunds", "payments.refunds", {
    order: params.order,
  });
  if (!earlier.ok)
    return {
      event: "failed",
      ...known,
      problem: `We could not see whether the order was refunded before (${said(earlier)}). Nothing was paid and the customer has not been written to.`,
    };
  if (earlier.ok.refunds.length)
    return no("Money has already been paid back for this order; we refund an order only once.");

  return { event: cents(params.amount) > 10000 ? "big" : "small", ...known };
}

export async function Pay({ params, step, env }) {
  const { order, amount } = params;
  const failed = (problem) => ({ event: "failed", problem });
  const already = {
    event: "alreadyRefunded",
    why: "Money has already been paid back for this order; we refund an order only once.",
  };

  // Before the first try the order must have no refund: any refund of our amount seen later counts as ours.
  const before = await call(env, step, "no refund yet", "payments.refunds", { order });
  if (!before.ok)
    return failed(
      `The refund of ${euros(amount)} was approved but not paid: the payment system could not be read (${said(before)}).`,
    );
  if (before.ok.refunds.length) return already;

  let unsure = false; // a call to pay got no answer, and we have not seen its effect
  let last = "";
  for (let i = 0; i <= PAY_WAITS.length; i++) {
    let r;
    try {
      // every run of this step looks first, so a restart or a lost answer never pays twice
      r = await step.do("pay", async () => {
        const list = (await env.call("payments.refunds", { order })).refunds;
        if (list.some((x) => cents(x.amount) === cents(amount))) return { paid: true };
        if (list.length) return { other: list.map((x) => x.amount).join(", ") };
        if (i === PAY_WAITS.length) return { gaveUp: true };
        try {
          await env.call("payments.refund", { order, amount });
          return { paid: true };
        } catch (e) {
          if (e.kind === "refused") return { refused: e.code };
          return { retry: e.message, unsure: e.kind !== "busy" };
        }
      });
    } catch (e) {
      r = { retry: e.message };
    }
    if (r.paid) return { event: "paid" };
    if (r.other)
      return failed(
        `Another refund (${r.other} euros) appeared on order ${order} while we were paying ${euros(amount)}. We did not write to the customer. Please check the payment system.`,
      );
    if (r.refused)
      return failed(
        `The payment system refused to pay back ${euros(amount)} (${r.refused}). The money has not been sent and the customer has not been told that it is coming.`,
      );
    if (r.gaveUp) break;
    unsure ||= !!r.unsure;
    last = r.retry;
    if (i < PAY_WAITS.length) await step.sleep("before next try", PAY_WAITS[i]);
  }
  return failed(
    `We could not pay back ${euros(amount)} after many tries (${last || "no refund to be seen"}). ` +
      (unsure ? "A call got no answer, so check the payment system before paying by hand. " : "") +
      "The customer has not been told that money is coming.",
  );
}

export async function Confirm({ params, vars, step, env }) {
  const { id, order, amount } = params;
  const problems = [];

  const note = await call(
    env,
    step,
    "note",
    "shop.note",
    { order, text: `Refunded ${euros(amount)} (request ${id}).` },
    `${id}:note`,
  );
  if (!note.ok) problems.push(`the note on the order is missing (${said(note)})`);

  const mail = await call(
    env,
    step,
    "mail customer",
    "mail.send",
    {
      to: vars.email,
      subject: `Your refund for order ${order}`,
      text: `Hello,\n\nwe are paying ${euros(amount)} back to you for order ${order}.\n\nLumenshop`,
    },
    `${id}:confirm`,
  );
  if (!mail.ok)
    problems.push(
      `the mail to ${vars.email} about the refund ${mail.refused ? "was not sent" : "may not have been sent"} (${said(mail)})`,
    );

  if (!problems.length) return { event: "done" };
  return {
    event: "failed",
    problem: `${euros(amount)} WAS paid back (do not pay again), but ${problems.join(" and ")}.`,
  };
}

export async function SayNo({ params, vars, step, env }) {
  const why = vars.why?.trim() || "No reason was given.";
  const mail = await call(
    env,
    step,
    "mail customer",
    "mail.send",
    {
      to: vars.email,
      subject: `Your refund request for order ${params.order}`,
      text: `Hello,\n\nwe cannot pay back money for order ${params.order}. The reason:\n\n${why}\n\nLumenshop`,
    },
    `${params.id}:no`,
  );
  if (mail.ok) return { event: "told" };
  return {
    event: "failed",
    problem: `The refusal could not be mailed to ${vars.email} (${said(mail)}). Nothing was paid by this request. The reason to give: ${why}`,
  };
}

export async function TellMara({ params, vars, step, env }) {
  const text =
    `Something went wrong with refund request ${params.id} (order ${params.order}, ${euros(params.amount)}).\n\n${vars.problem}\n\n` +
    `The customer's reason: ${params.reason}${vars.email ? `\nCustomer: ${vars.email}` : ""}`;
  const mail = await call(
    env,
    step,
    "mail Mara",
    "mail.send",
    { to: "mara@lumenshop.example", subject: `Refund for order ${params.order} needs you`, text },
    `${params.id}:mara`,
  );
  if (mail.ok) return { event: "told" };
  // mail does not get through: reach her the other way
  try {
    await step.do("ask Mara", PATIENT, () =>
      env.ask("mara", `${text}\n\n(Mail to you failed. Please confirm that you have seen this.)`),
    );
    return { event: "told" };
  } catch {
    return { event: "failed" };
  }
}
