Write report.mjs. `node report.mjs <data folder> <output folder>` reads customers.csv, products.csv and sales.csv (see data/) and writes a revenue report by month to <output folder>/report.html, with one table row a month: month, number of sales, revenue. Rules:
- revenue is quantity times price; a negative quantity is a return and counts against the revenue
- sales of test customers (test = yes) do not count
- a sale of a product that is not in products.csv does not count; list the ids of these sales, ascending and separated by commas, in the last line of the report as "Unknown products: 12, 48" (leave the line out when there are none)
- sort by revenue, the largest first
- write amounts like "1 234.50 EUR"
Add test.mjs with a few tests, run with `node --test`.
