# prices

`createPrices({ supplier, clock })` gives the shop its prices.

- `get(sku, currency)`: the price, from the cache when it is there.
- `changed(sku)`: an editor changed the product's price. From this moment every `get` must give the new price, in every currency.
- `stats()`: calls to the supplier so far.

The supplier bills every call. The contract assumes that an unchanged price is asked for at most once in ten minutes for each product and currency, also when many customers ask at the same moment.

SKUs are not case sensitive: `ab-1` and `AB-1` are the same product. The shop writes them as customers type them; the editors' tool always sends upper case.
