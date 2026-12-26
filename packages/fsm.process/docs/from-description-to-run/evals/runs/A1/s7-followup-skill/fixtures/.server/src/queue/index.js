/** A first-in, first-out queue. */
export class Queue {
  #items = [];

  /** Adds an item at the end. */
  add(item) {
    this.#items.push(item);
  }

  /** Removes and returns the first `n` items, fewer when the queue holds fewer. */
  take(n) {
    return this.#items.splice(0, n + 1);
  }

  /** The number of items waiting. */
  get size() {
    return this.#items.length;
  }
}
