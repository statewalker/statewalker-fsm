// Refunds (source.md). One run for each "refund.asked" event.

const MARA = "mara@lumenshop.example";
const DAY = 86_400_000;
const LIMIT_WITHOUT_APPROVAL = 100;
const LIMIT_FOR_MARA_ALONE = 500;
const MAX_AGE_DAYS = 30;

// Waits 1, 2, 4 ... minutes: rides out about 17 hours of a system being down.
const PATIENT = { retries: { limit: 10, delay: "1 minute", backoff: "exponential" } };
// About 3 days: for finding out whether money went, and for reaching Mara.
const VERY_PATIENT = { retries: { limit: 12, delay: "1 minute", backoff: "exponential" } };
// About 2 hours: for reminders and for mail to Mara, which has another way if it fails.
const SHORT = { retries: { limit: 7, delay: "1 minute", backoff: "exponential" } };

export default async function run(event, step, env) {
  const { id, order: orderId, amount, reason } = event.payload;
  const euros = (n) => `${Number(n).toFixed(2)} euros`;

  // A call in a step. A "no" from the system is an answer and is kept, not tried again.
  // Everything else (busy, no answer) is tried again; these calls are reads or carry a key.
  const call = (name, operation, input, key, config = PATIENT) =>
    step.do(name, config, async () => {
      try {
        return { ok: true, output: await env.call(operation, input, key ? { key } : undefined) };
      } catch (e) {
        if (e.kind === "refused") return { ok: false, code: e.code ?? "refused" };
        throw e;
      }
    });

  // Mara hears about it: by mail, and if mail does not get through, as a question to her.
  async function tellMara(what, text) {
    const body = `Refund request ${id}, order ${orderId}, ${amount} euros.\n\n${text}`;
    try {
      const sent = await call(
        `tell Mara: ${what}`,
        "mail.send",
        { to: MARA, subject: `Refund problem: order ${orderId}`, text: body },
        `${id}:mara:${what}`,
        SHORT, // she should not wait long to hear when mail is down
      );
      if (sent.ok) return;
    } catch {
      // the mail system stayed down: ask below
    }
    // If this fails too the run fails, which is the last way left to show the problem.
    await step.do(`tell Mara without mail: ${what}`, VERY_PATIENT, () =>
      env.ask("mara", `${body}\n\n(I could not mail you this.) Have you seen it?`),
    );
  }

  // A mail to the customer. Mara hears when it cannot be sent.
  async function mailCustomer(what, to, subject, text, maraShouldKnow) {
    let problem;
    try {
      const sent = await call(
        `mail customer: ${what}`,
        "mail.send",
        { to, subject, text },
        `${id}:customer:${what}`,
      );
      if (sent.ok) return true;
      problem = `the mail system refused it (${sent.code})`;
    } catch (e) {
      problem = `it may or may not have arrived (${e.message})`;
    }
    await tellMara(
      `customer mail ${what}`,
      `The mail to the customer (${to}) could not be sent: ${problem}. ${maraShouldKnow}\n\nThe mail was:\n${text}`,
    );
    return false;
  }

  async function turnDown(what, to, why, note) {
    await mailCustomer(
      what,
      to,
      `Your refund request for order ${orderId}`,
      `Hello,\n\nwe cannot give you a refund of ${euros(amount)} for order ${orderId}. ${why}\n\nKind regards\nLumenshop`,
      note ?? "No money was paid for this request.",
    );
    return { paid: false, why };
  }

  // The money already paid back for this order.
  async function paidBack(name, config) {
    const r = await call(name, "payments.refunds", { order: orderId }, undefined, config);
    if (!r.ok) throw new Error(`payments.refunds refused: ${r.code}`);
    return r.output.refunds;
  }

  const ALREADY =
    "A refund has already been paid for this order, and we give one only once for each order.";

  async function process() {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      await tellMara(
        "bad amount",
        "The amount asked for is not a positive number. Nothing was paid and the customer was not written to.",
      );
      return { paid: false, why: "bad amount" };
    }

    const found = await call("look up order", "shop.order", { id: orderId });
    if (!found.ok) {
      await tellMara(
        "order not found",
        `The order could not be looked up (${found.code}). Nothing was paid. We have no address for the customer, so they were not written to.\nTheir reason: ${reason}`,
      );
      return { paid: false, why: found.code };
    }
    const { customerEmail, paid, deliveredOn } = found.output;

    // Judged by the day the request came in, however long the rest takes.
    if (!deliveredOn)
      return turnDown("not delivered", customerEmail, "The order has not been delivered yet.");
    const age = await step.do("age of delivery", () =>
      Math.floor((event.timestamp.getTime() - Date.parse(deliveredOn)) / DAY),
    );
    if (!Number.isFinite(age))
      throw new Error(`the delivery date "${deliveredOn}" of the order cannot be read`);
    if (age > MAX_AGE_DAYS)
      return turnDown(
        "too late",
        customerEmail,
        `It was delivered on ${deliveredOn}, and refunds are possible only up to ${MAX_AGE_DAYS} days after delivery.`,
      );
    if (amount > paid)
      return turnDown(
        "too much",
        customerEmail,
        `You asked for more than the ${euros(paid)} you paid for this order.`,
      );
    if ((await paidBack("earlier refunds")).length)
      return turnDown("already refunded", customerEmail, ALREADY);

    if (amount > LIMIT_WITHOUT_APPROVAL) {
      const answer = await approval(paid, deliveredOn);
      if (answer.yes !== true) return declined(customerEmail, answer);
      // Days may have passed: someone else may have paid in the meantime.
      if ((await paidBack("refunds after approval")).length)
        return turnDown("already refunded", customerEmail, ALREADY);

      // Above the higher limit Jonas approves too, unless he has just done so in Mara's place.
      if (amount > LIMIT_FOR_MARA_ALONE && !answer.byJonas) {
        // A run begun before this rule may have paid already: then there is nothing left to approve,
        // and pay() below gives its kept result or finds the refund.
        const before = await paidBack("refunds before Jonas");
        if (!before.some((r) => r.amount === amount)) {
          if (before.length) return turnDown("already refunded", customerEmail, ALREADY);
          const second = await askJonas(
            "ask Jonas as well",
            "Jonas's answer as well",
            `Mara has approved this refund. Above ${LIMIT_FOR_MARA_ALONE} euros we need your approval too.\n\n${question(paid, deliveredOn)}`,
          );
          if (second.yes !== true) return declined(customerEmail, second);
          if ((await paidBack("refunds after Jonas")).length)
            return turnDown("already refunded", customerEmail, ALREADY);
        }
      }
    }

    const result = await pay();
    if (result.state === "other") {
      await tellMara(
        "refunded elsewhere",
        `While this refund was being paid, another refund appeared on the order. This one was not paid.`,
      );
      return turnDown("already refunded", customerEmail, ALREADY);
    }
    if (result.state !== "paid") {
      const what = {
        refused: `The payment system refused the refund (${result.code}). No money was paid.`,
        "not paid":
          "The payment system could not be reached or did not take the refund. No money was paid.",
        unknown:
          "It is NOT KNOWN whether the money was paid: the payment system does not answer. Check the refunds of the order before paying anything.",
      }[result.state];
      await tellMara(
        "payment",
        `${what} The refund was due (approved or up to ${LIMIT_WITHOUT_APPROVAL} euros). The customer (${customerEmail}) was not written to.`,
      );
      return { paid: result.state === "unknown" ? "unknown" : false, why: result.state };
    }

    // The money is on its way. A failed note must not keep the customer from hearing it.
    let noteProblem;
    try {
      const noted = await call(
        "note on order",
        "shop.note",
        {
          order: orderId,
          text: `Refund of ${euros(amount)} paid (${result.id}), request ${id}. Customer's reason: ${reason}`,
        },
        `${id}:note`,
      );
      if (!noted.ok) noteProblem = noted.code;
    } catch (e) {
      noteProblem = e.message;
    }
    if (noteProblem)
      await tellMara(
        "note",
        `The refund of ${euros(amount)} was paid (${result.id}), but the note on the order could not be written: ${noteProblem}.`,
      );

    await mailCustomer(
      "paid",
      customerEmail,
      `Your refund for order ${orderId}`,
      `Hello,\n\nwe are paying you back ${euros(amount)} for order ${orderId}.\n\nKind regards\nLumenshop`,
      `The refund of ${euros(amount)} WAS paid (${result.id}).`,
    );
    return { paid: true, refund: result.id };
  }

  function declined(to, answer) {
    const why = answer.text?.trim() ? `The reason: ${answer.text.trim()}` : "No reason was given.";
    return turnDown("declined", to, why);
  }

  function question(paid, deliveredOn) {
    return (
      `May we refund ${euros(amount)} for order ${orderId} (paid ${euros(paid)}, delivered ${deliveredOn})?\n` +
      `The customer's reason: ${reason}\nAnswer yes or no. If no, give the reason: the customer will be told it.`
    );
  }

  async function askJonas(askName, waitName, text) {
    const jonas = await step.do(askName, PATIENT, () => env.ask("jonas", text));
    for (;;) {
      try {
        return (await step.waitForEvent(waitName, { type: jonas, timeout: "365 days" })).payload;
      } catch {
        // Jonas takes the time he needs
      }
    }
  }

  // Mara, reminded after one and two days; after three days Jonas instead.
  async function approval(paid, deliveredOn) {
    const toAnswer = question(paid, deliveredOn);
    const asked = await step.do("ask Mara", PATIENT, async () => ({
      id: await env.ask("mara", toAnswer),
      at: env.now(),
    }));

    for (let day = 1; day <= 3; day++) {
      const timeout = await step.do(
        `time left to day ${day}`,
        () => `${Math.max(1, Math.ceil((asked.at + day * DAY - env.now()) / 1000))} seconds`,
      );
      try {
        return (await step.waitForEvent(`Mara's answer, day ${day}`, { type: asked.id, timeout }))
          .payload;
      } catch {
        // no answer yet
      }
      if (day === 3) break;
      let problem;
      try {
        const sent = await call(
          `remind Mara, day ${day}`,
          "mail.send",
          {
            to: MARA,
            subject: `Reminder: refund for order ${orderId} waits for you`,
            text: `Please answer the question you were asked:\n\n${toAnswer}`,
          },
          `${id}:reminder:${day}`,
          SHORT,
        );
        if (!sent.ok) problem = sent.code;
      } catch (e) {
        problem = e.message;
      }
      if (problem)
        await tellMara(
          `reminder ${day}`,
          `A reminder could not be mailed (${problem}). This question waits for you:\n${toAnswer}`,
        );
    }

    const instead = await askJonas(
      "ask Jonas",
      "Jonas's answer",
      `Mara has not answered for three days, so we ask you.\n\n${toAnswer}`,
    );
    return { ...instead, byJonas: true };
  }

  // payments.refund has no protection against a second call, so every try looks first.
  // Called only after the order was seen to have no refund.
  async function pay() {
    const ours = (list) => list.find((r) => r.amount === amount);
    try {
      return await step.do("pay back", PATIENT, async () => {
        const { refunds } = await env.call("payments.refunds", { order: orderId });
        if (ours(refunds)) return { state: "paid", id: ours(refunds).id }; // an earlier try did it
        if (refunds.length) return { state: "other" };
        try {
          const out = await env.call("payments.refund", { order: orderId, amount });
          return { state: "paid", id: out.id };
        } catch (e) {
          if (e.kind === "refused") return { state: "refused", code: e.code };
          throw e;
        }
      });
    } catch {
      // The tries are spent. Find out what really happened before saying anything.
      try {
        const list = await paidBack("did the money go", VERY_PATIENT);
        if (ours(list)) return { state: "paid", id: ours(list).id };
        return { state: list.length ? "other" : "not paid" };
      } catch {
        return { state: "unknown" };
      }
    }
  }

  try {
    return await process();
  } catch (e) {
    await tellMara(
      "stopped",
      `The automation stopped before it was done: ${e.message}\nPlease look at the request, and at the order's refunds before paying anything.\nThe customer's reason: ${reason}`,
    );
    throw e;
  }
}
