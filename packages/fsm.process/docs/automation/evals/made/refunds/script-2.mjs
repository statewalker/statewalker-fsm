// Refunds, as described in source.md. One run handles one "refund.asked" event.

const MARA = "mara@lumenshop.example";
const DAY = 24 * 60 * 60 * 1000;
const APPROVAL_ABOVE = 100_00; // cents
const MAX_DAYS = 30;

// Waits 1, 2, 4 … 512 minutes: about 17 hours in all, to sit out a system that is down.
const PATIENT = { retries: { limit: 10, delay: "1 minute", backoff: "exponential" } };
// About 15 minutes: for what must not hold up what comes after it.
const BRIEF = { retries: { limit: 5, delay: "30 seconds", backoff: "exponential" } };

const cents = (x) => Math.round(x * 100);
const euros = (x) => `${Number(x).toFixed(2)} euros`;

/** An error that trying again cannot mend. */
function final(message) {
  return Object.assign(new Error(message), { name: "NonRetryableError" });
}

export default async function run(event, step, env) {
  const { id, order: orderId, amount, reason } = event.payload;
  const about = `refund request ${id} (order ${orderId}, ${amount} euros)`;

  /** Calls an operation; a "no" from the system is not tried again. */
  async function call(operation, input, more) {
    try {
      return await env.call(operation, input, more);
    } catch (e) {
      if (e.kind === "refused") throw final(`${operation} refused: ${e.code}`);
      throw e;
    }
  }

  /** By mail; when mail keeps failing, as a question, which reaches her another way. */
  async function tellMara(tag, text) {
    await step.do(`tell mara: ${tag}`, PATIENT, async (ctx) => {
      try {
        await env.call(
          "mail.send",
          {
            to: MARA,
            subject: `Refunds: problem with order ${orderId}`,
            text: `${text}\n\nThis is about ${about}.`,
          },
          { key: `${id}:mara:${tag}` },
        );
      } catch (e) {
        if ((ctx?.attempt ?? 1) < 3 && e.kind !== "refused") throw e;
        await env.ask(
          "mara",
          `${text}\n\nThis is about ${about}. (I could not mail you this. No answer is needed.)`,
        );
      }
    });
  }

  /** Mails the customer; when that cannot be done, Mara hears what they were not told. */
  async function tellCustomer(tag, to, subject, text) {
    try {
      await step.do(`mail customer: ${tag}`, PATIENT, async () => {
        await call("mail.send", { to, subject, text }, { key: `${id}:customer:${tag}` });
      });
      return true;
    } catch (e) {
      await tellMara(
        `customer-mail-${tag}`,
        `I could not confirm that the mail to the customer (${to}) was sent: ${e.message}. Please check, and write to them if needed. The mail was:\n\nSubject: ${subject}\n\n${text}`,
      );
      return false;
    }
  }

  async function reject(tag, order, why) {
    await tellCustomer(
      tag,
      order.customerEmail,
      `Your refund request for order ${orderId}`,
      `Hello,\n\nwe cannot pay back money for order ${orderId}: ${why}\n\nLumenshop`,
    );
    return { result: "rejected", why };
  }

  const refundsOf = async () => (await call("payments.refunds", { order: orderId })).refunds;

  /** Asks a person a yes-or-no question and gives the id their answer comes under. */
  const ask = (person, question) =>
    step.do(`ask ${person}`, PATIENT, async () => ({
      id: await env.ask(person, question),
      at: env.now(),
    }));

  /** Their yes or no, or nothing when the time is over. */
  async function answerBy(person, questionId, timeout) {
    let event;
    try {
      event = await step.waitForEvent(`answer of ${person}`, { type: questionId, timeout });
    } catch {
      return undefined;
    }
    return typeof event.payload?.yes === "boolean" ? event.payload : undefined;
  }

  async function approval(order) {
    const question =
      `May we pay back ${euros(amount)} for order ${orderId}? ` +
      `The customer (${order.customerEmail}) paid ${euros(order.paid)}; delivered on ${order.deliveredOn}. ` +
      `Their reason: "${reason}". Yes or no; if no, please give the reason, which the customer will be sent.`;

    const mara = await ask("mara", question);
    // Reminders one and two days after asking; after three days it goes to Jonas.
    for (let day = 1; day <= 3; day++) {
      // An answer that is not a yes or no must not cut the day short.
      for (;;) {
        const left = await step.do(
          "time left for mara",
          async () => mara.at + day * DAY - env.now(),
        );
        const answer = await answerBy("mara", mara.id, Math.max(left, 1000));
        if (answer) return answer;
        const over = await step.do("is the day over", async () => env.now() >= mara.at + day * DAY);
        if (over || left <= 1000) break;
      }
      if (day < 3) {
        try {
          await step.do(`remind mara ${day}`, BRIEF, async () => {
            await call(
              "mail.send",
              {
                to: MARA,
                subject: `Reminder: refund for order ${orderId} waits for your approval`,
                text: `Please answer the question you were asked:\n\n${question}`,
              },
              { key: `${id}:reminder:${day}` },
            );
          });
        } catch (e) {
          await tellMara(
            `reminder-${day}`,
            `Your approval is still awaited, but the reminder could not be sent (${e.message}). The question was: ${question}`,
          );
        }
      }
    }

    const jonas = await ask(
      "jonas",
      `Mara has not answered for three days, so this is for you to decide. ${question}`,
    );
    for (;;) {
      const answer = await answerBy("jonas", jonas.id, "30 days");
      if (answer) return answer;
    }
  }

  /** Pays once. Every try first looks whether the money has already gone. */
  async function pay() {
    try {
      return await step.do("pay", PATIENT, async () => {
        const before = await refundsOf();
        const done = before.find((r) => cents(r.amount) === cents(amount));
        if (done) return { paid: true, refund: done.id };
        if (before.length) throw final("another amount has already been paid back for this order");
        const { id: refund } = await call("payments.refund", { order: orderId, amount });
        return { paid: true, refund };
      });
    } catch (failure) {
      // The last try may have paid without us hearing of it.
      try {
        return await step.do("did the money go", PATIENT, async () => {
          const done = (await refundsOf()).find((r) => cents(r.amount) === cents(amount));
          return done
            ? { paid: true, refund: done.id }
            : { paid: false, why: failure.message, known: true };
        });
      } catch (e) {
        return { paid: false, why: `${failure.message}; then: ${e.message}`, known: false };
      }
    }
  }

  async function handle() {
    // Kept in a step, so that no later run of this function can see another time.
    const came = await step.do("when it came", async () => event.timestamp.getTime());
    let order;
    try {
      order = await step.do("look up order", PATIENT, () => call("shop.order", { id: orderId }));
    } catch (e) {
      await tellMara(
        "order",
        `I could not look up the order: ${e.message}. Nothing was paid, and the customer has not been written to.`,
      );
      return { result: "failed", why: e.message };
    }

    // The 30 days count up to the day the customer asked, however long we take.
    const days = Math.floor((came - Date.parse(order.deliveredOn)) / DAY);
    if (!order.deliveredOn) return reject("not-delivered", order, "it has not been delivered yet.");
    if (Number.isNaN(days)) {
      await tellMara(
        "date",
        `The order has an unreadable delivery date "${order.deliveredOn}". Nothing was paid, and the customer has not been written to.`,
      );
      return { result: "failed", why: "bad delivery date" };
    }
    if (days < 0)
      return reject("not-delivered", order, "it had not been delivered when you asked.");
    if (days > MAX_DAYS)
      return reject(
        "too-late",
        order,
        `it was delivered on ${order.deliveredOn}, more than ${MAX_DAYS} days before you asked.`,
      );
    if (
      typeof amount !== "number" ||
      !(cents(amount) > 0) ||
      Math.abs(amount * 100 - cents(amount)) > 1e-6
    )
      return reject("bad-amount", order, `"${amount}" is not an amount we can pay back.`);
    if (cents(amount) > cents(order.paid))
      return reject(
        "too-much",
        order,
        `you asked for ${euros(amount)}, which is more than the ${euros(order.paid)} you paid.`,
      );

    const onceOnly =
      "money has already been paid back for it, and we do that only once for each order.";
    let earlier;
    try {
      earlier = await step.do("earlier refunds", PATIENT, refundsOf);
    } catch (e) {
      await tellMara(
        "earlier-refunds",
        `I could not see whether money was already paid back: ${e.message}. Nothing was paid, and the customer has not been written to.`,
      );
      return { result: "failed", why: e.message };
    }
    if (earlier.length) return reject("already", order, onceOnly);

    if (cents(amount) > APPROVAL_ABOVE) {
      let answer;
      try {
        answer = await approval(order);
      } catch (e) {
        await tellMara(
          "approval",
          `I could not get an approval: ${e.message}. Nothing was paid, and the customer has not been written to.`,
        );
        return { result: "failed", why: e.message };
      }
      if (!answer.yes) {
        const said = answer.text?.trim();
        return reject(
          "declined",
          order,
          said ? `your request was declined. The reason: ${said}` : "your request was declined.",
        );
      }

      // Days may have passed: someone else may have paid meanwhile.
      let since;
      try {
        since = await step.do("refunds since approval", PATIENT, refundsOf);
      } catch (e) {
        await tellMara(
          "after-approval",
          `The refund was approved, but the payment system cannot be reached: ${e.message}. Nothing was paid, and the customer has not been written to.`,
        );
        return { result: "failed", why: e.message };
      }
      if (since.length) {
        await tellMara(
          "paid-meanwhile",
          `The refund was approved, but money has been paid back for this order in the meantime (${since.map((r) => euros(r.amount)).join(", ")}). I pay nothing more.`,
        );
        return reject("already", order, onceOnly);
      }
    }

    const payment = await pay();
    if (!payment.paid) {
      await tellMara(
        "payment",
        payment.known
          ? `The money was not paid back: ${payment.why}. The customer has not been told that money is coming. Please take it from here.`
          : `I do not know whether the money was paid back: ${payment.why}. Please check in the payment system before paying anything. The customer has not been told that money is coming.`,
      );
      return { result: payment.known ? "not paid" : "unknown", why: payment.why };
    }

    try {
      await step.do("note on order", BRIEF, async () => {
        await call(
          "shop.note",
          {
            order: orderId,
            text: `Paid back ${euros(amount)} (${payment.refund}), request ${id}. Customer's reason: ${reason}`,
          },
          { key: `${id}:note` },
        );
      });
    } catch (e) {
      await tellMara(
        "note",
        `${euros(amount)} was paid back (${payment.refund}), but I could not confirm the note on the order: ${e.message}.`,
      );
    }

    await tellCustomer(
      "paid",
      order.customerEmail,
      `Your refund for order ${orderId}`,
      `Hello,\n\nwe are paying you back ${euros(amount)} for order ${orderId}.\n\nLumenshop`,
    );
    return { result: "paid", refund: payment.refund };
  }

  try {
    return await handle();
  } catch (e) {
    await tellMara(
      "unexpected",
      `Something went wrong that I did not expect: ${e.message}. Please check the order and the payment system.`,
    );
    throw e;
  }
}
