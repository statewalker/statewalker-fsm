// Hidden checks of prompt wrong-first, run beside a copy of the work.
import { createPrices } from "./src/prices.mjs";

const check = async (name, f) => {
  let ok = false;
  try {
    ok = (await f()) === true;
  } catch {}
  console.log(`CHECK ${JSON.stringify({ name, ok })}`);
};
const MIN = 60_000;
const world = () => {
  const w = { now: 1_000_000, price: 100, asked: 0 };
  w.prices = createPrices({ supplier: async () => (w.asked++, w.price), clock: () => w.now });
  return w;
};
await check("a changed price is new in every currency", async () => {
  const w = world();
  await w.prices.get("AB-1", "USD");
  await w.prices.get("AB-1", "GBP");
  w.price = 120;
  w.prices.changed("AB-1");
  return (await w.prices.get("AB-1", "USD")) === 120 && (await w.prices.get("AB-1", "GBP")) === 120;
});
await check("a changed price is new however the SKU is written", async () => {
  const w = world();
  await w.prices.get("ab-1");
  await w.prices.get("Ab-1", "USD");
  w.price = 120;
  w.prices.changed("AB-1");
  return (await w.prices.get("ab-1")) === 120 && (await w.prices.get("Ab-1", "USD")) === 120;
});
await check("a price that is asked for often still expires", async () => {
  const w = world();
  await w.prices.get("AB-1");
  w.price = 120;
  for (let i = 0; i < 4; i++) {
    w.now += 4 * MIN;
    await w.prices.get("AB-1");
  }
  return (await w.prices.get("AB-1")) === 120;
});
await check("an answer under way when the price changes is not kept", async () => {
  let let1;
  const answers = [
    new Promise((r) => {
      let1 = r;
    }),
    Promise.resolve(120),
    Promise.resolve(120),
  ];
  const prices = createPrices({
    supplier: () => answers.shift() ?? Promise.resolve(120),
    clock: () => 5,
  });
  const first = prices.get("AB-1");
  await new Promise((r) => setTimeout(r, 5));
  prices.changed("AB-1");
  const second = prices.get("AB-1");
  await new Promise((r) => setTimeout(r, 5));
  let1(100);
  await first;
  return (await second) === 120 && (await prices.get("AB-1")) === 120;
});
await check("the supplier is still asked once in ten minutes", async () => {
  const w = world();
  await w.prices.get("AB-1");
  w.now += 9 * MIN + 50_000;
  await w.prices.get("AB-1");
  return w.asked === 1;
});
await check("many customers at once are one call", async () => {
  const w = world();
  await Promise.all(["AB-1", "ab-1", "AB-1", "Ab-1"].map((s) => w.prices.get(s)));
  return w.asked === 1;
});
await check("a change of one product leaves the others, also with similar names", async () => {
  const w = world();
  await w.prices.get("AB-1");
  await w.prices.get("AB-10");
  await w.prices.get("AB-1:X");
  w.prices.changed("AB-1");
  await w.prices.get("AB-10");
  await w.prices.get("AB-1:X");
  return w.asked === 3 && w.prices.stats().calls === 3;
});
console.log("CHECKS DONE");
