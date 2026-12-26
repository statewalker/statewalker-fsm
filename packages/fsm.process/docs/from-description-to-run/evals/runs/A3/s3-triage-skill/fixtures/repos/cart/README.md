# cart

A small shopping cart library. Amounts are whole cents.

- `lineTotal({ unitPriceCents, quantity })`: a line of ten or more units gets 10% off.
- `cartTotal(lines, voucher)`: the sum of the lines, less the voucher.

Run the tests with `npm test`. The project's words are in `GLOSSARY.md`, its decisions in `docs/adr/`.
