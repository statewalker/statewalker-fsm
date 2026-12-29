# Warehouse

`createWarehouse({ clock, ttl })` (src/warehouse.mjs) keeps the stock in memory. `clock` gives the time in ms, `ttl` is how long a reservation holds when nothing else is said (default 15 minutes). Every method is synchronous. Something that is not allowed throws a `WarehouseError` with a `code`, and then **nothing has changed**.

## Rules

1. **Stock.** `stock(sku)` gives `{ sku, onHand, reserved, available }`; `available` is `onHand - reserved` and never below zero. An unknown product has zero of everything.
2. **SKUs** are not case sensitive, and spaces around them do not count. They are always given back in upper case.
3. **Quantities** are whole numbers above zero. Anything else: code `quantity`. Only the count of `adjust` may also be zero.
4. **Receiving.** `receive(sku, quantity, unitCost)` adds goods. The product's average cost becomes the average over what was there and what came, weighted by quantity. It is kept exactly and rounded only where it is shown.
5. **Reserving.** `reserve(order, lines, { ttl })`, with lines `{ sku, quantity }`, reserves all lines or none; too little: code `stock`. Several lines of one product count together. It gives the reservation: `{ order, lines, expiresAt }`, one line a product, in the order in which the products first appear.
6. **Again.** The same order with the same products and quantities (in any order of lines) gives the reservation that is there and changes nothing, not its time either. With other ones: code `conflict`. An order that was cancelled, that has expired, or that was shipped completely may be reserved anew.
7. **Expiry.** A reservation ends when `ttl` ms have passed, at that very moment. From then on its goods are free for everybody, whichever method is asked first.
8. **Extending.** `extend(order, ttl)` lets the reservation hold for `ttl` ms from now, but never makes it shorter. An order without a reservation: code `unknown`.
9. **Shipping.** `ship(order)` sends all that is reserved; `ship(order, lines)` a part of it, and the rest stays reserved. More than is reserved for a product: code `shipment`. Goods that are shipped are no longer on hand. When everything is sent the reservation is over.
10. **Cancelling.** `cancel(order)` frees what was not shipped. Cancelling an order that has no reservation does nothing.
11. **Waiting.** `wait(order, sku, quantity)` puts an order on the product's list and gives its place, beginning with 1. As soon as goods are available, for whatever reason, the list is served strictly in its order: the first one that cannot be served completely stops all behind it. Being served makes a reservation with the default ttl, counted from when it is served; if the order already has a reservation the goods are added to it, and its time stays. If the goods are available at once, it is served at once and the place is 0. Nobody may reserve goods past a list: while a product has a list, `reserve` of it gives code `stock`.
12. **Counting.** `adjust(sku, counted, reason)` sets what is on hand to what was counted. If less is there than is reserved, reservations with this product are cancelled as a whole, the newest first, until it fits. It gives their orders in the order in which they were cancelled. Counting does not change the average cost.
13. **History.** `history(sku)` gives every change of what is on hand, oldest first: `{ at, sku, change, reason, order }`; `reason` is `received`, `shipped` or the reason given to `adjust`, `order` is there only for shipments. A count that changes nothing leaves no entry. The changes always add up to `onHand`.
14. **Value.** `value()` gives the worth of all goods on hand in whole cents: each product's quantity times its average cost, rounded half up for each product, then added.
15. **Copies.** Nobody can change the warehouse by changing something it gave back, or something it was given.
16. **Saving.** `save()` gives a value that survives JSON; `createWarehouse({ clock, ttl, saved })` goes on from it exactly where the first one was, with the reservations, their times, the lists and the history.
