// The order API: reads only; status rules live in page.js.
export const getOrder = (db, id) => db.orders.find((o) => o.id === id);
export const addLedgerEntry = (db, orderId, amountCents, kind) => db.ledger.push({ orderId, amountCents, kind });
