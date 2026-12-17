// Parse a Server-Sent Events stream (what you read when streaming LLM tokens or live updates).
//   const p = createSSEParser((event) => ...)
//   p.push(chunk)   network chunks: they can split ANYWHERE (mid-line, even between \r and \n)
// Rules (subset of the spec):
// - lines end with \n, \r\n or \r; a blank line dispatches the event being built
// - "data: x" lines are joined with "\n"; "event: name" sets type (default "message")
// - "id: 7" sets the id; it is remembered for later events until changed
// - one space after the colon is removed; a line starting with ":" is a comment (ignored)
// - a field without a colon ("data") means an empty value
// - an event with no data lines is not dispatched
// onEvent receives { type, data, id }   (id is '' if never set)
function createSSEParser(onEvent) {
  // TODO
  return {
    push(chunk) { throw new Error('Not implemented'); },
  };
}
