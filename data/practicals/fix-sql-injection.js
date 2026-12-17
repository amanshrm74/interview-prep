export default {
  ticket: 'SEC-118 · P0 · Pen-test finding',
  brief: `The pen-test report shows <code>GET /users?name=x'%20OR%20'1'='1</code> returning every user, and <code>?sort=(SELECT…)</code> being executed. Rebuild the query builder so it's safe and still supports search, filter and sort.`,
  requirements: ['User values only as <code>$1…$n</code> parameters', 'Escape LIKE wildcards (<code>%</code>, <code>_</code>, <code>\\</code>) in the name search', '<code>status</code> ∈ active | invited | disabled, otherwise throw <code>Invalid status</code>', '<code>sort</code> ∈ name | email | created_at, <code>order</code> ∈ asc | desc (any case), otherwise throw', '<code>limit</code> clamped 1..100 and passed as a parameter'],
  hints: ['A tiny helper <code>param(v)</code> that pushes v and returns <code>"$" + values.length</code> keeps the numbering right.', 'Column names and ASC/DESC can\'t be parameters. Map user input through an allowlist object.', 'Escape: <code>s.replace(/[\\\\%_]/g, c =&gt; "\\\\" + c)</code>.'],
  explain: `Parameterised queries separate code from data, so the database never parses user input as SQL. Identifiers can't be parameterised, so allowlist them. Escaping LIKE wildcards stops "search for 50%" from matching everything. ORMs help, but raw-SQL escape hatches (<code>$queryRawUnsafe</code>, <code>knex.raw</code> with interpolation) bring the bug back.`,
  followups: [
    { q: 'Are stored procedures or an ORM enough on their own?', a: 'No. Both can still build SQL from strings. The rule is: never concatenate input into SQL; use bound parameters plus allowlists.' },
    { q: 'What else limits the damage of an injection?', a: 'Least-privilege DB user (no DROP, no access to other schemas), RLS for tenants, WAF rules, and secrets not reachable from the app\'s DB role.' },
    { q: 'Why add id to ORDER BY?', a: 'A deterministic order (a tie-breaker), so pagination is stable.' },
  ],
};
