import { createOrder } from "./orders.ts";

export function postOrder(body: { customer: string; lines: { product: string; quantity: number }[] }) {
  return { status: 201, order: createOrder(body.customer, body.lines) };
}
