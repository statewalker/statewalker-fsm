# shelf

Keep a list of the books you own, in one JSON file (`shelf.json`, or the file `SHELF_FILE` names).

    node bin/shelf.mjs add <isbn> <year> <title>
    node bin/shelf.mjs list [--sort title|year]
    node bin/shelf.mjs search <words>
    node bin/shelf.mjs remove <isbn>

Run the tests with `npm test`. Terms are in GLOSSARY.md, decisions in docs/adr/.
