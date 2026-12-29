# How the bank counts a month's payout

- Every order with the status `paid` counts in the calendar month, in UTC, of `paid_at`.
- The fee is 1.4% of the amount plus 25 cents an order; since 1 March 2026 (UTC) it is 1.5% plus 25 cents. The percentage part is rounded to whole cents for each order, half a cent up.
- A refund is taken off in the month in which it was refunded, in UTC. The fee of the order is not given back.
