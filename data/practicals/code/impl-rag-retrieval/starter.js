// The retrieval half of a RAG pipeline, without any library.
// 1) chunkText(text, { size, overlap }) → array of strings
//    split on whitespace into words; each chunk has up to `size` words; consecutive chunks share `overlap` words;
//    no chunk is fully contained in the previous one; overlap must be < size (else throw)
// 2) cosine(a, b) → cosine similarity of two equal-length vectors (0 if either is all zeros)
// 3) search(queryVec, index, { k = 3, minScore = 0 }) where index = [{ id, vec, text }]
//    → top k [{ id, score, text }] by score desc (ties: id asc), dropping scores below minScore
// 4) buildPrompt(question, hits, { maxChars }) → the prompt string
//    sources numbered [1], [2]… in hit order; stop adding sources once their text would exceed maxChars in total;
//    must contain the question, tell the model to cite like [1], and to say it doesn't know if the sources don't answer.
function chunkText(text, { size = 200, overlap = 40 } = {}) { throw new Error('Not implemented'); }
function cosine(a, b) { throw new Error('Not implemented'); }
function search(queryVec, index, { k = 3, minScore = 0 } = {}) { throw new Error('Not implemented'); }
function buildPrompt(question, hits, { maxChars = 4000 } = {}) { throw new Error('Not implemented'); }
