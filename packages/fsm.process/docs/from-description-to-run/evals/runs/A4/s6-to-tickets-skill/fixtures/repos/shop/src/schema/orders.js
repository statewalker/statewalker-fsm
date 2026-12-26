// The orders, in memory. Amounts are in cents.
export const orders = new Map([
  ["o1", { id: "o1", customer: "c1", status: "paid", lines: [{ product: "Lamp", quantity: 2, unitPrice: 1500 }], refundLines: [] }],
  ["o2", { id: "o2", customer: "c1", status: "open", lines: [{ product: "Desk", quantity: 1, unitPrice: 24000 }], refundLines: [] }],
  ["o3", { id: "o3", customer: "c2", status: "paid", lines: [{ product: "Chair", quantity: 4, unitPrice: 6000 }], refundLines: [{ product: "Chair", amount: 6000 }] }],
]);
