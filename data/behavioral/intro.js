export default {
  title: 'Tell me about yourself',
  brain: `This is the <b>trailer, not the film</b>. In about 90 seconds: who you are now (<b>present</b>), the two or three past chapters that prove it (<b>past</b>), and why this role is the obvious next scene (<b>future</b>). Every sentence should make the interviewer want to ask about one of your stories.`,
  resume: `Raw material: Senior backend / full-stack engineer, Node.js · TypeScript · AWS · React, now adding AI integration. Chapters: Publicis Sapient (Express APIs, middleware), EPAM (Node/TS on DynamoDB for 100K+ users, GDPR pipeline, rate limiter, React dashboards), Digit88 (Pivot Smartflow hospital integrations), Algoworks (Lambda + SQS migration, AI document pipeline).`,
  limits: [
    ['Length', '60–90 seconds'],
    ['Structure', 'Present (15 s) → past highlights (45 s) → future / why this role (20 s)'],
    ['Hooks', '2–3 specific achievements with numbers they can ask about'],
  ],
  concepts: [
    { h: 'Present', html: '<p>Role, years, core stack and the kind of problems you solve: "I\'m a senior backend engineer, mostly Node.js and TypeScript on AWS, building event-driven services and, recently, AI document pipelines."</p>' },
    { h: 'Past (selected)', html: '<p>Two or three proof points, not a CV walk: the Lambda + SQS migration (10K+ messages/day), the AI document pipeline (~40% less manual review), the GDPR deletion pipeline (1M+ requests).</p>' },
    { h: 'Future', html: '<p>Why this role: connect their product/problems to what you want to do next (e.g. scaling event-driven systems, AI in production).</p>' },
  ],
  use: ['First question of almost every interview, recruiter screens, networking'],
  avoid: ['Reading your CV chronologically', 'Personal life story', 'Ending without connecting to the role'],
  failures: [
    { w: '5-minute CV recital', why: 'Trying to mention everything.', fix: 'Pick 2–3 highlights that match the job description.' },
    { w: 'Generic answer', why: 'No numbers or specifics.', fix: 'One metric per highlight.' },
  ],
  qa: [
    { q: 'Tell me about yourself. (draft)', a: '<p>"I\'m a senior backend engineer with [N] years in Node.js and TypeScript on AWS, plus React on the front end. Most recently at Algoworks I moved a critical polling workflow to Lambda and SQS with a phased cutover, now handling 10K+ messages a day, and built an AI pipeline that classifies and extracts loan documents, which cut manual review by about 40%. Before that, at EPAM, I built DynamoDB-backed APIs for 100K+ users and an idempotent GDPR deletion pipeline for over a million requests. I\'m looking for a role where I can keep building reliable event-driven systems and put AI into production, which is why [company]\'s [product/problem] caught my attention."</p>' },
  ],
  pitch: `My 90-second introduction goes present, past, future. Present: a senior Node, TypeScript and AWS engineer building event-driven services and AI document pipelines. Past: two or three proof points with numbers, such as the Lambda and SQS migration at 10K+ messages a day, the AI pipeline that cut manual review by about 40%, and the GDPR pipeline at over a million requests. Future: why this company's problems are my natural next step.`,
  related: ['star', 'whyus', 'impact'],
};
