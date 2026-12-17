// A minimal version of Node's EventEmitter.
//   on(event, fn) / once(event, fn) / off(event, fn)   → return this (chainable)
//   emit(event, ...args)   → true if there were listeners; calls them in order with args
//   listenerCount(event)
// Rules (same as Node):
// - emitting 'error' with no listener throws the error (or a new Error if it isn't one)
// - listeners added during an emit are not called in that emit; removing one during emit doesn't skip others
// - a `once` listener can be removed with off(event, originalFn)
// - the same function registered twice is called twice
class Emitter {
  on(event, fn) { throw new Error('Not implemented'); }
  once(event, fn) { throw new Error('Not implemented'); }
  off(event, fn) { throw new Error('Not implemented'); }
  emit(event, ...args) { throw new Error('Not implemented'); }
  listenerCount(event) { return 0; }
}
