function createSSEParser(onEvent) {
  let buf = '', data = [], type = '', lastId = '', pendingCR = false;

  function line(l) {
    if (l === '') {                       // blank line → dispatch
      if (data.length) onEvent({ type: type || 'message', data: data.join('\n'), id: lastId });
      data = []; type = '';
      return;
    }
    if (l[0] === ':') return;             // comment / keep-alive
    const i = l.indexOf(':');
    const field = i < 0 ? l : l.slice(0, i);
    let value = i < 0 ? '' : l.slice(i + 1);
    if (value[0] === ' ') value = value.slice(1);
    if (field === 'data') data.push(value);
    else if (field === 'event') type = value;
    else if (field === 'id' && !value.includes('\0')) lastId = value;
  }

  return {
    push(chunk) {
      for (const ch of chunk) {
        if (pendingCR) { pendingCR = false; if (ch === '\n') continue; } // \r\n split across chunks
        if (ch === '\r') { line(buf); buf = ''; pendingCR = true; }
        else if (ch === '\n') { line(buf); buf = ''; }
        else buf += ch;
      }
    },
  };
}
