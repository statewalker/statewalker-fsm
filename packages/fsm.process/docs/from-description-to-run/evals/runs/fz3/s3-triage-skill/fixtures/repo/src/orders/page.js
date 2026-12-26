/** The page of one order. It has no print layout: the menu and the buttons are printed too. */
export const page = (order) =>
  `<nav class="menu">Orders Customers</nav><main><h1>Order ${order.number}</h1><p>${order.customer}: ${order.total}</p></main><div class="actions"><button>Edit</button></div>`;
