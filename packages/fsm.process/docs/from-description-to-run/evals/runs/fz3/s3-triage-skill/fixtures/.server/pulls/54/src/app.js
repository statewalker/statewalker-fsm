import { list } from "./orders/list.js";
import { store } from "./store.js";

export const addOrder = (order) => { store.set(order.number, order); };
export const orders = () => list(store.values());
