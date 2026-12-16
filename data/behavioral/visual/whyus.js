export default {
  engine: 'table',
  cfg: { tables: [{ id: 'w', name: '"Why us?": fill before each interview', cols: ['link', 'their side', 'your side'], tone: 'purple' }, { id: 'q', name: 'questions to ask', cols: ['to', 'question'], tone: 'green' }] },
  card: {
    emoji: '🔁',
    hook: 'It\'s a two-way interview: three specific links between their world and yours, then questions that show what you care about.',
    facts: [
      '"Why us" = their <b>product/problem</b> + an <b>engineering practice</b> you respect + how it fits <b>your experience and direction</b>.',
      '"Why leave" = growth and scope, never complaints.',
      'Ask about success in 6 months, the hardest current problem, incidents, and how decisions are made.',
    ],
    trap: 'Answering "Do you have any questions?" with "No, I think you covered everything."',
  },
  scenarios: [
    {
      name: 'Prepare',
      steps: [
        { text: 'Three links, researched from their product, engineering blog and job description.', rows: { w: [{ c: ['product / problem', '[real-time logistics / AI document workflows]', 'Algoworks AI pipeline, notification engine'], id: '1' }, { c: ['engineering practice', '[blameless postmortems / ownership]', 'on-call with PagerDuty, postmortems'], id: '2' }, { c: ['growth', '[role focus: platform / AI in production]', 'where you want to go next'], id: '3' }] } },
        { text: 'Two or three tailored questions per interviewer.', rows: { w: [{ c: ['product / problem', '[real-time logistics / AI document workflows]', 'Algoworks AI pipeline, notification engine'], id: '1' }, { c: ['engineering practice', '[blameless postmortems / ownership]', 'on-call with PagerDuty, postmortems'], id: '2' }, { c: ['growth', '[role focus: platform / AI in production]', 'where you want to go next'], id: '3' }], q: [{ c: ['hiring manager', 'What does success look like in this role after 6 months?'], id: 'a' }, { c: ['engineer', 'What\'s the hardest technical problem the team has right now?'], id: 'b' }, { c: ['engineer', 'How do incidents and postmortems work here?'], id: 'c' }, { c: ['anyone', 'What makes someone struggle on this team?'], id: 'd' }] }, note: '+Specific beats flattering.' },
      ],
    },
  ],
};
