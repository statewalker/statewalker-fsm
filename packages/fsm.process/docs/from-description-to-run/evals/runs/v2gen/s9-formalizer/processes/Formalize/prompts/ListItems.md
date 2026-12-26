Read `source.md` whole with `Read`, and the variable `workFolder` with `read_data`.

Write `inventory.json`, an object of five arrays:
- `roles`: who acts (people, agents, outside systems);
- `entities`: the things the process is about;
- `outsideSystems`: what it reaches outside itself;
- `data`: what each step needs or produces;
- `steps`: what is done, in the source's order.

Every item is `{ "name", "from", "to", "note" }`: `from` and `to` are the first and last line of `source.md` it came from, `note` a short fact the source states about it (for a step: who does it, what it needs, what it produces). List only what the source names; use an empty array where it names none. Order `steps` by their `from` line.

Then copy the file with `cp inventory.json <workFolder>/inventory.json`.

Output `event`: `listed`.

After a send-back (`## How the previous visit ended`), change only what the reason names, then copy the file again.

Done when `inventory.json`, here and in the work folder, lists the roles, entities, outside systems, data and steps, each with its source lines.
