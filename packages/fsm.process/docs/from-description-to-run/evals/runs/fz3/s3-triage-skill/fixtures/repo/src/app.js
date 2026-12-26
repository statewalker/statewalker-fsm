import { list } from "./orders/list.js";

const store = new Map();

export const addOrder = (order) => { store.set(order.number, order); };
export const orders = () => list(store.values());
