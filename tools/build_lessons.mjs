// Writes dist/data/lessons.json: the short lesson summaries the Worker uses to write a resume angle.
import fs from 'node:fs';
import { topics } from '../data/topics.js';
const plain = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const STORIES = { projects: 3, star: 3 };
const out = {};
for (const t of topics) for (const s of t.subtopics) {
  const c = (await import(`../data/${t.id}/${s.id}.js`)).default;
  out[`${t.id}/${s.id}`] = { id: s.id, title: plain(c.title || s.title), topic: t.title, about: `${s.tagline}. ${c.concepts.map((x) => plain(x.h)).slice(0, 8).join('; ')}`.slice(0, 500), qs: c.qa.map((x) => plain(x.q)).slice(0, 4), ...(t.id === 'behavioral' && s.id !== 'whyus' ? { story: true, stories: STORIES[s.id] || 1 } : {}) };
}
fs.writeFileSync(process.argv[2], JSON.stringify(out));
console.log(`lessons.json: ${Object.keys(out).length} lessons`);
