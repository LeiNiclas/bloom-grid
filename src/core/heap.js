/* Minimal binary min-heap. */
export class Heap {
  constructor(key) { this.key = key; this.items = []; }
  get size() { return this.items.length; }
  push(item) {
    const items = this.items, k = this.key(item);
    let i = items.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.key(items[parent]) <= k) break;
      items[i] = items[parent];
      i = parent;
    }
    items[i] = item;
  }
  pop() {
    const items = this.items, top = items[0], last = items.pop();
    if (items.length) {
      const k = this.key(last);
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= items.length) break;
        if (child + 1 < items.length && this.key(items[child + 1]) < this.key(items[child])) child++;
        if (this.key(items[child]) >= k) break;
        items[i] = items[child];
        i = child;
      }
      items[i] = last;
    }
    return top;
  }
}
