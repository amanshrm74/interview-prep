// One "project card" per project: each step adds the next part of the story.
import { PROJECTS } from '../projects.js';

const row = (id, label, text, extra = {}) => ({ '+rows': { s: [{ c: [label, text], id, hl: false, ...extra }] } });

export default {
  card: {
    emoji: '🏗️',
    hook: 'Each project is a building you designed: they enter (context), ask for the floor plan (architecture), point at a wall (why this decision?) and look for cracks (challenges, what you\'d change).',
    facts: [
      'Answer in 5 beats: <b>context → architecture → my decisions → hardest challenge → result + what I\'d change</b>.',
      'Say <b>"I"</b> for your part, with the <b>alternative you rejected</b> and why.',
      'Every number needs a <b>"how was it measured?"</b> answer ready.',
    ],
    trap: 'Claiming a detail you can\'t defend three questions deep. Fill the [brackets] with what really happened, or drop the line.',
  },
  scenarios: PROJECTS.map((p) => ({
    name: p.name.split(':')[0].split(' (')[0],
    engine: 'table',
    cfg: { tables: [{ id: 's', name: `${p.name} · ${p.where}`, cols: ['', 'what you say'], tone: 'purple', wrap: true }] },
    steps: [
      { text: `<b>Context</b>: ${p.oneLiner}`, ...row('r0', 'Context', p.oneLiner) },
      { text: `<b>My part</b>: ${p.role}`, ...row('r1', 'My part', p.role) },
      { text: `<b>Situation + task</b>`, ...row('r2', 'Situation · Task', `${p.star.s} ${p.star.t}`) },
      { text: `<b>Action</b>: the decisions you made`, ...row('r3', 'Action', p.star.a, { hl: true }) },
      { text: `<b>Hardest challenge</b>: ${p.challenges[0].w}`, ...row('r4', 'Hardest challenge', `<b>${p.challenges[0].w}</b>: ${p.challenges[0].why} → ${p.challenges[0].fix}`, { tone: 'amber' }) },
      { text: `<b>Result + learning</b>`, ...row('r5', 'Result · Learning', `${p.star.r}<br><b>Learning:</b> ${p.star.l}`, { tone: 'green' }) },
      { text: `<b>Expect next</b>: "${p.qa[0].q}"`, ...row('r6', 'Expect next', p.qa.slice(0, 3).map((x) => `"${x.q}"`).join('<br>')), note: '^Replace anything in [brackets] with what really happened. More counter-questions in the Interview tab.' },
    ],
  })),
};
