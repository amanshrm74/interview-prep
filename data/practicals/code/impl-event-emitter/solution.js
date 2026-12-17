class Emitter {
  #events = new Map(); // event → [{ fn, orig }]
  on(event, fn) {
    if (typeof fn !== 'function') throw new TypeError('listener must be a function');
    if (!this.#events.has(event)) this.#events.set(event, []);
    this.#events.get(event).push({ fn, orig: fn });
    return this;
  }
  once(event, fn) {
    const wrapper = (...args) => { this.off(event, fn); fn.apply(this, args); };
    this.on(event, wrapper);
    this.#events.get(event).at(-1).orig = fn; // so off(event, fn) finds it
    return this;
  }
  off(event, fn) {
    const list = this.#events.get(event);
    if (!list) return this;
    const i = list.findLastIndex((l) => l.orig === fn || l.fn === fn);
    if (i >= 0) list.splice(i, 1);
    if (!list.length) this.#events.delete(event);
    return this;
  }
  emit(event, ...args) {
    const list = this.#events.get(event);
    if (!list?.length) {
      if (event === 'error') throw args[0] instanceof Error ? args[0] : new Error(`Unhandled error: ${args[0]}`);
      return false;
    }
    for (const l of [...list]) l.fn.apply(this, args); // snapshot: changes during emit don't affect this emit
    return true;
  }
  listenerCount(event) { return this.#events.get(event)?.length ?? 0; }
}
