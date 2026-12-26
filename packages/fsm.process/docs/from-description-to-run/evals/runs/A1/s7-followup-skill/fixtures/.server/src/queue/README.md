# @acme/queue

A small in-memory queue.

```js
import { Queue } from "@acme/queue";
const q = new Queue();
q.add("a");
q.take(1); // the first item, removed
q.size; // 0
```

Run the tests with `npm test`; there is nothing to install.
