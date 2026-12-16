export default {
  title: 'Why us, and your questions',
  brain: `The closing questions are a <b>two-way interview</b>. "Why us?" needs three specific links between <b>their</b> product, problems or culture and <b>your</b> experience and direction, never "great company, good growth". Your own questions show what you care about: how they build, how they measure engineers, and what success in this role looks like. Salary talk is a calm, researched range, ideally after they want you.`,
  limits: [
    ['"Why us" ingredients', '1 thing about their product/problem · 1 about engineering/culture · 1 link to your experience'],
    ['Your questions', '2–3 thoughtful ones per interviewer; tailor to role (engineer vs manager)'],
    ['Salary', 'Research the range; give a range anchored on total compensation; defer if early'],
  ],
  concepts: [
    { h: 'Why this company', html: '<p>"You\'re [scaling real-time logistics / putting AI into document workflows], which is exactly the problem space I\'ve worked in at Algoworks and want to go deeper in. I also liked [your engineering blog post on X / how you run on-call]."</p>' },
    { h: 'Why are you leaving?', html: '<p>Positive and forward-looking: growth, scope, technology, domain. Never criticise your current employer.</p>' },
    { h: 'Good questions to ask', html: '<ul><li>What does success look like in this role after 6 months?</li><li>What\'s the hardest technical problem the team faces right now?</li><li>How do you handle on-call, incidents and postmortems?</li><li>How are design decisions made and documented?</li><li>What would make someone struggle here?</li></ul>' },
  ],
  use: ['End of every round', 'Recruiter and hiring-manager calls'],
  avoid: ['"No questions"', 'Asking things answered on their homepage', 'Leading with salary or leave policy in a technical round'],
  failures: [{ w: '"Why us" sounds generic', why: 'No research.', fix: 'Read their product, blog, job description and recent news; tie 3 specifics to your story.' }],
  qa: [
    { q: 'Why do you want to join us? (template)', a: '<p>"Three reasons. First, [your product/problem], which maps directly to what I\'ve done: [event-driven pipelines, AI document extraction, real-time notifications]. Second, [engineering practice you admire: e.g. strong ownership, how you write about incidents]. Third, the role\'s focus on [X] is exactly where I want to grow next."</p>' },
    { q: 'Why are you looking to leave?', a: '<p>"I\'ve learned a lot at [current company], especially [event-driven AWS and AI pipelines]. I\'m looking for [larger scale / product ownership / deeper AI work], and this role offers that."</p>' },
  ],
  pitch: `"Why us" gets three specifics: their product problem, an engineering practice I respect, and how both connect to my experience and where I want to grow. "Why leave" is about growth, never complaints. My questions focus on what success looks like in six months, the hardest current problem, how incidents and design decisions are handled, and what makes people struggle. On salary I give a researched total-compensation range calmly, ideally once they're keen.`,
  related: ['intro', 'star'],
};
