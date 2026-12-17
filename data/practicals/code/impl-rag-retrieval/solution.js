function chunkText(text, { size = 200, overlap = 40 } = {}) {
  if (!(size > 0) || !(overlap >= 0) || overlap >= size) throw new Error('overlap must be smaller than size');
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let start = 0; start < words.length; start += size - overlap) {
    chunks.push(words.slice(start, start + size).join(' '));
    if (start + size >= words.length) break; // this chunk reached the end
  }
  return chunks;
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

function search(queryVec, index, { k = 3, minScore = 0 } = {}) {
  return index
    .map(({ id, vec, text }) => ({ id, score: cosine(queryVec, vec), text }))
    .filter((h) => h.score >= minScore)
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, k);
}

function buildPrompt(question, hits, { maxChars = 4000 } = {}) {
  const sources = []; let used = 0;
  for (const h of hits) {
    if (used + h.text.length > maxChars) break;  // keep the context budget; best hits come first
    used += h.text.length;
    sources.push(`[${sources.length + 1}] ${h.text}`);
  }
  return [
    'Answer the question using ONLY the sources below.',
    'Cite the sources you used like [1]. If the sources do not contain the answer, say you don\'t know.',
    '',
    'Sources:',
    ...sources,
    '',
    `Question: ${question}`,
  ].join('\n');
}
