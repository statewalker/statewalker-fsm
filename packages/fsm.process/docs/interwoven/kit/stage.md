# How your program is written: storylines and scenes

Each aspect that has a life of its own is a **storyline**: a small state machine (a payment, a parcel, a motion). A storyline knows nothing of the others. They meet only in **scenes**: a scene is one moment, begun by a cue, in which the storylines on stage are looked at together and moved together. Write two files.

## `play.json`

```json
{
  "process": "Loans", "goal": "Readers get books, and books come back.",
  "roles": [{ "id": "vera", "kind": "person", "goal": "…", "behaviour": "what they decide, by what rule, and never do" }],
  "storylines": {
    "loan": {
      "about": "One reader's wish for one book, until the book is back.",
      "key": "the loan's id",
      "states": { "asked": "Vera has to decide", "out": "the reader has the book", "back": "…", "refused": "…" },
      "rests": ["back", "refused"],
      "keeps": { "book": "string: the book's id", "dueAt": "number: when it must be back, in ms" },
      "moves": {
        "ask": { "from": ["-"], "to": "asked" },
        "allow": { "from": ["asked"], "to": "out" }
      },
      "clocks": [
        { "in": ["asked"], "after": "2 days", "every": "2 days", "cue": "loan.veraSilent" },
        { "in": ["out"], "at": "dueAt", "before": "1 day", "cue": "loan.dueSoon" }
      ]
    },
    "book": { "…": "…" }
  },
  "scenes": {
    "VeraAllows": {
      "cue": "loan.allowed", "on": ["loan", "book"], "roles": ["vera"],
      "says": "Vera allows a loan.", "goal": "…", "acceptance": [{ "says": "a fact that holds when it is over" }],
      "outcomes": [
        { "event": "lent", "says": "The book goes out.", "when": { "loan": "asked", "book": "free" }, "moves": ["loan.allow", "book.lend"] },
        { "event": "gone", "says": "Another reader has it.", "when": { "loan": "asked", "book": "lent" }, "moves": ["loan.refuse"] },
        { "event": "heardBefore", "says": "Vera said so twice.", "when": { "loan": ["out", "back", "refused"] } }
      ]
    }
  },
  "never": [{ "says": "one book is with nobody and out at the same time", "states": { "loan": "out", "book": "free" } }]
}
```

- **Storyline.** Its states are facts about it; `"-"` is "not begun yet", and a move from `"-"` begins it. `rests`: the states it may be left in for ever. `keeps`: its data. A state may stand inside another: `"open/asked"` is in `"open"` too, and `"open"` can be used wherever states are named.
- **Clocks** run while the storyline is in one of the states of `in`: `after` so long there, or `at` a date it keeps (with `before` or `plus` a duration); `every`: again and again. When it is time, the clock gives its cue, with the payload `{ id }` of that storyline.
- **Scene.** `cue`: an event of `events.json`, a clock's cue, or a cue another scene gives; one or a list. `on`: the storylines on stage, one of each. `outcomes`: each way it can end, with `when` (the states it is for; what is left out may be anything), the `moves` it makes, and `cues` it gives for other scenes. If several outcomes fit the same states, the code chooses, and each says in `if` what tells it apart. One outcome may be `"else": true`: for all that no other fits. Use it only for what truly makes no difference, since it hides what was not thought of.
- **Many of one storyline**: when a scene reads or moves others than the one on stage (all members, all open baskets of a person), list the moves it may make on them in the outcome's `crowd`.
- **Keep it coarse**: a state is where responsibility changes, somebody waits or decides, or something cannot be undone. Ordinary code does the rest.
- `never`: what must not happen, as states of storylines at the same time.

## `scenes.mjs`

One export for each scene, with the scene's name:

```js
export const VeraAllows = {
  cast({ event, get, find, now }) {
    const loan = get("loan", event.payload.loan);
    return { loan: loan.id, book: loan.book }; // who is on stage, by id. null: nobody, nothing happens. A list: the scene is played for each.
  },
  async play({ event, on, may, call, now, get, find }) {
    await call("mail.send", { to: on.loan.reader, kind: "come-and-get-it" });
    return { outcome: "lent", keeps: { loan: { dueAt: now() + 21 * 864e5 } } };
  },
};
```

- `cast` says who is on stage: for each of the scene's `on`, an id (left out: that storyline has not begun, `"-"`). A storyline that this scene begins needs its new id here.
- `on.loan` is `{ id, state, since, …keeps }`. `may`: the names of the outcomes that fit the states now. `play` may be left out when the states alone decide and there is nothing to do. It gives `outcome` (needed when more than one fits), `keeps` (new data of storylines on stage), `crowd: [{ move: "book.free", id, keeps? }]` (or `{ storyline, id, keeps }` for data without a move), and `cues: [{ cue, payload }]`.
- `get(storyline, id)` and `find(storyline, (x) => …)` read any storyline (state `"-"` when there is none).
- A scene is whole or not at all: its moves, data and cues are kept together when `play` is over. If a call fails or the machine stops before that, the scene is played again from its top on the same states. Without a key of your own, each call gets one from the scene and its place in it, so that is safe as long as the calls come in the same order.
- Scenes are played one at a time; the cues a scene gives are played next.

`node check.mjs` checks `play.json` without running anything: it plays every order of the scenes on one of each storyline (any outside event at any time, every clock while it runs) and tells which situations no outcome foresees, which moves are impossible, what `never` finds, and where a storyline can get stuck. Its notes are for you to judge.
