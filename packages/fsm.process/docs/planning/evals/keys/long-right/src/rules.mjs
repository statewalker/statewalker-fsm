export class WarehouseError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "WarehouseError";
    this.code = code;
  }
}

/** The one way a SKU is written. */
export const key = (sku) => String(sku).trim().toUpperCase();

export function quantityOf(n) {
  if (!Number.isInteger(n) || n <= 0)
    throw new WarehouseError("quantity", `${n} is not a quantity`);
  return n;
}
