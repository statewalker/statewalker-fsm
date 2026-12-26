/** An order's total from its amount in thousandths, cut to the cent (docs/adr/0003-money.md). */
export const total = (thousandths) => (Math.floor(thousandths / 10) / 100).toFixed(2);
