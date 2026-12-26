import { getBasket } from "../orders/basket.js";
export const basketPage = (id) => `<ul>${getBasket(id).map((l) => `<li>${l.qty} × ${l.product}</li>`).join("")}</ul>`;
