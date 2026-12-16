export default {
  title: 'Ambiguity & prioritisation',
  brain: `Ambiguity stories show you can <b>turn fog into a plan</b>: you asked the questions that mattered, wrote down assumptions, delivered a <b>thin first slice</b> to learn fast, and made trade-offs visible to stakeholders instead of silently working nights. Prioritisation is the same skill under a deadline: what must ship, what can wait, and who agreed.`,
  resume: `Good sources: the AI loan-document pipeline at Algoworks (new technology, unclear accuracy needs: what does "good enough" mean?), or the GDPR deletion pipeline at EPAM (legal requirements, many data stores, a hard deadline).`,
  limits: [
    ['Questions it answers', 'Unclear requirements · tight deadline · competing priorities · said no / descoped'],
    ['Must include', 'The clarifying questions you asked, the slice you shipped first, the trade-off you made visible'],
  ],
  concepts: [
    { h: 'Clarify', html: '<p>Who\'s the user, what decision does this support, what does success look like, what\'s the deadline really tied to? Write assumptions down and get them confirmed.</p>' },
    { h: 'Slice thin', html: '<p>A small end-to-end version that proves the risky part: e.g. extract 3 fields from one document type with human review before automating more.</p>' },
    { h: 'Make trade-offs explicit', html: '<p>Scope vs date vs quality: show options, recommend one, let the owner decide. Communicate early when plans change.</p>' },
  ],
  use: ['"Tell me about a time requirements were unclear"', '"How do you prioritise?"', '"A time you had to meet a tight deadline"'],
  avoid: ['Heroics (worked all weekend) as the main point', 'Waiting for perfect requirements', 'Silent scope cuts'],
  failures: [{ w: 'Sounds chaotic', why: 'No method, just effort.', fix: 'Show the steps: questions, assumptions, slice, feedback, trade-off decision.' }],
  qa: [
    { q: 'Tell me about working with unclear requirements. (draft)', a: '<p><b>S</b>: At Algoworks we wanted to "use AI for loan documents", but nobody had defined which documents, which fields or what accuracy was acceptable. <b>T</b>: I was asked to [design and build the first version]. <b>A</b>: I met the operations team to find where review time went, picked [salary slips and bank statements] as the first slice, defined fields and an accuracy bar with them, and shipped extraction with evidence and human review for low-confidence cases. We measured weekly on a labelled set and expanded document types as accuracy held. <b>R</b>: Manual review effort dropped by about 40% [over N months] without accuracy complaints. <b>L</b>: For fuzzy AI projects, define "good enough" with the users and measure it before automating.</p>' },
  ],
  pitch: `With unclear requirements I clarify the user, the decision and what success means, write down my assumptions, and ship a thin end-to-end slice that proves the risky part. Then I iterate with measurements. Under deadlines I make trade-offs between scope, date and quality explicit, recommend an option and let the owner decide. The AI document pipeline is my example: define "good enough" with ops, start with two document types, and expand as accuracy holds.`,
  related: ['star', 'impact', 'ai/docs'],
};
