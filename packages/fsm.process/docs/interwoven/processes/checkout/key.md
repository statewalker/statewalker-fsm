# Checkout: the key

No maker and no reader sees this file. The facts that must hold are in code: `reference.mjs` (what a case leads to), `score.mjs` (what is compared, and the invariants).

## Invariants, whatever the reference says

one order for a basket · one parcel for a basket · money goes back once · no order without money · no parcel without an order · no parcel of goods that are not held · nobody pays twice · no money kept without an order

## Decision points, loops and waits

Each line is one item a reader can find. `D` a decision, `L` a loop, `W` a wait with or without an end.

1. W: a basket is kept three days after the last change or press, then it is dropped.
2. D: "Order" pressed: is it known whose basket it is and is the address confirmed? If not, the wish waits.
3. W: the wish goes on by itself when the person registers and confirms, or signs in, also from another device.
4. D: the link is clicked: within 24 hours, later, dead (a newer one exists), or used already.
5. L: a late click or a new registration gives a new link, any number of times.
6. D: registration with an address that is confirmed already: only a mail.
7. D: the warehouse holds the goods, or something is short: a mail and no money asked.
8. L: after "short", the customer changes the basket and presses again.
9. D: a basket whose goods are held is closed: later changes do not count.
10. W: for the payment company's notice (authorised means nothing).
11. L: rejected: a new request, up to three in all; after the third the order is dropped.
12. W: no money four days after the first request: stop, free the goods, drop.
13. D: the stop is refused because the money is confirmed: it counts as paid.
14. D: confirmed is final: a rejection of the same request that is heard later is ignored.
15. D: confirmed while a newer request is open: the order goes on and the newer request is stopped.
16. D: money after giving up: hold the goods again; possible: the order goes on; else the money goes back.
17. D: a second payment for one basket goes back.
18. D: money that arrives after the customer cancelled goes back.
19. D: cancel: what happens depends on where the order is: only a wish, before the money, after the money, collected.
20. D: the courier can refuse the recall since the parcel is collected: too late.
21. D: notices of the courier twice or in the wrong order: collected after delivered says nothing any more.
22. D: undeliverable: money back at once; nothing more when the goods come in.
23. W: 14 days after delivery, in which goods may come back.
24. D: goods come back: in time (or before the delivery is known): money back; later: refused, once.
25. W/D: close the account: now, or as soon as the last open thing is over.
26. D: a new "Order" of a signed-in customer takes back the wish to close.
