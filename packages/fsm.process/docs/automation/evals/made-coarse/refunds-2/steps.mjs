// Waits of 1, 2, 4 … 256 minutes: a system may be away for about eight hours.
const PATIENT = { retries: { limit: 9, delay: "1 minute", backoff: "exponential" } };

// One call, tried until it works. A refusal is an answer and is not tried again.
// Only for reads and for writes that know a key.
async function attempt(step, env, name, operation, input, key) {
  try {
    return await step.do(name, PATIENT, async () => {
      try {
        return { ok: true, value: await env.call(operation, input, key ? { key } : undefined) };
      } catch (error) {
        if (error.kind === "refused")
          return { ok: false, why: `${operation} refused: ${error.code}` };
        throw error;
      }
    });
  } catch (error) {
    return {
      ok: false,
      why: `${operation} did not work after many tries (${error.kind ?? error.message}); it may or may not have happened`,
    };
  }
}

export async function Check({ params, event, step, env }) {
  const { order: id, amount } = params;
  const failed = (problem) => ({
    event: "failed",
    problem: `${problem}. No money was paid back and the customer has not been written to.`,
  });

  const order = await attempt(step, env, "look up order", "shop.order", { id });
  if (!order.ok) return failed(`The order could not be looked up: ${order.why}`);
  const { customerEmail: email, paid, deliveredOn } = order.value;
  const no = (why) => ({ event: "notQualified", email, paid, why });

  if (!(amount > 0)) return no("The amount asked for is not more than zero.");
  if (!deliveredOn) return no("The order has not been delivered yet.");
  // Counted to the day the request came, not to the day we got round to it.
  const days = Math.floor((new Date(event.timestamp).getTime() - Date.parse(deliveredOn)) / 864e5);
  if (Number.isNaN(days))
    return failed(`The delivery date of the order is unreadable: "${deliveredOn}"`);
  if (days > 30)
    return no(`The order was delivered on ${deliveredOn}, more than 30 days before you asked.`);
  if (amount > paid)
    return no(
      `You asked for ${amount} euros, which is more than the ${paid} euros paid for the order.`,
    );

  const before = await attempt(step, env, "look for refunds", "payments.refunds", { order: id });
  if (!before.ok) return failed(`Earlier refunds could not be looked up: ${before.why}`);
  if (before.value.refunds.length)
    return no("This order has already had a refund, and we give only one per order.");

  return { event: amount > 100 ? "large" : "small", email, paid };
}

export async function Pay({ params, step, env }) {
  const { order, amount } = params;
  const failed = (problem) => ({ event: "failed", problem });

  // Kept before we ever pay: whatever shows up after this can be our own payment.
  const before = await attempt(step, env, "look before paying", "payments.refunds", { order });
  if (!before.ok)
    return failed(
      `The refund was approved but not paid: ${before.why}. The customer has not been written to.`,
    );
  if (before.value.refunds.length)
    return {
      event: "alreadyRefunded",
      why: "This order has already had a refund, and we give only one per order.",
    };

  const find = async () => {
    const { refunds } = await env.call("payments.refunds", { order });
    if (!refunds.length) return undefined;
    return refunds.some((r) => r.amount === amount) ? { paid: true } : { other: true };
  };

  let result;
  try {
    // Every try looks first: the call has no protection against a second one.
    result = await step.do("pay back", PATIENT, async () => {
      const found = await find();
      if (found) return found;
      try {
        await env.call("payments.refund", { order, amount });
        return { paid: true };
      } catch (error) {
        if (error.kind === "refused") return { refused: error.code };
        throw error;
      }
    });
  } catch {
    try {
      result = await step.do(
        "look after failed tries",
        PATIENT,
        async () => (await find()) ?? { notPaid: true },
      );
    } catch {
      result = { unknown: true };
    }
  }

  if (result.paid) return { event: "paid" };
  const quiet = "The customer has not been written to.";
  if (result.other)
    return failed(
      `Another refund with a different amount appeared on the order while we were paying ${amount} euros. Please check the payment system. ${quiet}`,
    );
  if (result.refused)
    return failed(
      `The payment system refused the refund of ${amount} euros (${result.refused}). Nothing was paid. ${quiet}`,
    );
  if (result.notPaid)
    return failed(
      `The refund of ${amount} euros could not be paid: the payment system kept failing and shows no refund. ${quiet}`,
    );
  return failed(
    `It is NOT KNOWN whether the refund of ${amount} euros was paid: the payment system does not answer. Look there before paying by hand. ${quiet}`,
  );
}

export async function Confirm({ params, vars, event, step, env }) {
  const { order, amount, reason } = params;
  const id = event.payload.id;
  const note = await attempt(
    step,
    env,
    "write note",
    "shop.note",
    {
      order,
      text: `Refund of ${amount} euros paid back (request ${id}). Customer's reason: ${reason}`,
    },
    `${id}:note`,
  );
  const mail = await attempt(
    step,
    env,
    "mail customer",
    "mail.send",
    {
      to: vars.email,
      subject: `Your refund for order ${order}`,
      text: `Hello,\n\nwe are paying you back ${amount} euros for order ${order}.\n\nYour Lumen Shop`,
    },
    `${id}:confirm`,
  );
  if (note.ok && mail.ok) return { event: "done" };
  const wrong = [
    !note.ok && `The note on the order is missing: ${note.why}.`,
    !mail.ok && `The mail to the customer (${vars.email}) failed: ${mail.why}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    event: "failed",
    problem: `The refund of ${amount} euros IS PAID; do not pay again. ${wrong}`,
  };
}

export async function SayNo({ params, vars, event, step, env }) {
  const why = vars.why?.trim() || "No reason was given.";
  const mail = await attempt(
    step,
    env,
    "mail customer",
    "mail.send",
    {
      to: vars.email,
      subject: `Your refund request for order ${params.order}`,
      text: `Hello,\n\nwe cannot give you a refund of ${params.amount} euros for order ${params.order}.\n\nReason: ${why}\n\nYour Lumen Shop`,
    },
    `${event.payload.id}:no`,
  );
  if (mail.ok) return { event: "told" };
  return {
    event: "failed",
    problem: `The customer (${vars.email}) was to be told that there is no refund, but the mail failed: ${mail.why}. The reason was: ${why}`,
  };
}

export async function TellMara({ params, vars, event, step, env }) {
  const text = `Request ${event.payload.id}: refund of ${params.amount} euros for order ${params.order} (customer's reason: ${params.reason}).\n\n${vars.problem}\n\nPlease take over.`;
  const mail = await attempt(
    step,
    env,
    "mail Mara",
    "mail.send",
    { to: "mara@lumenshop.example", subject: `Refund for order ${params.order} needs you`, text },
    `${event.payload.id}:mara`,
  );
  // If mail does not work, the other way to reach her; nothing waits for an answer.
  if (!mail.ok) await step.do("reach Mara another way", PATIENT, () => env.ask("mara", text));
  return { event: "told" };
}
