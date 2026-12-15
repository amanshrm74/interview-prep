export default {
  title: 'Git workflow & code review',
  brain: `A shared codebase is a <b>busy kitchen with one master recipe book</b>. If every cook takes the book home for weeks and rewrites chapters (long-lived branches), merging it back becomes a nightmare. Healthy teams make <b>small edits</b>, get a <b>quick second look</b> (code review), and put them back <b>several times a day</b> (trunk-based development). Unfinished dishes stay hidden behind a curtain (feature flags) instead of in a separate book.`,
  resume: `Every team you've been on used Git with pull requests. Interviewers ask "what branching strategy do you use?", "how do you do code review well?", "merge vs rebase?" and "how do you handle a hotfix?" Good answers show small batches, fast reviews, protected main and automated checks.`,
  scene: {
    nodes: [
      { id: 'dev', icon: 'r-user', label: 'Developer', pos: [-6.2, 0], mpos: [0, -8.4] },
      { id: 'br', text: 'short-lived branch\nfeat/refund-limit (1–2 days)', tone: 'blue', w: 2.3, pos: [-3, 0], size: 1, mpos: [0, -5.4] },
      { id: 'pr', text: 'Pull request\nsmall diff · description', tone: 'purple', w: 2, pos: [0.4, -1.8], size: 1, mpos: [-1.6, -2.4] },
      { id: 'ci', icon: 'codepipeline', label: 'Checks: lint · tests · build', pos: [0.4, 2.2], mpos: [2, -2] },
      { id: 'rev', icon: 'r-users', label: 'Reviewer', pos: [3.6, -1.8], mpos: [-1.8, 0.6] },
      { id: 'main', text: 'main (protected)\nalways releasable', tone: 'green', w: 2, pos: [5.6, 0.6], size: 1.05, mpos: [0.6, 3.4] },
    ],
    links: [['dev', 'br'], ['br', 'pr'], ['pr', 'ci'], ['pr', 'rev'], ['rev', 'main'], ['ci', 'main']],
    scenarios: [
      {
        name: 'Trunk-based flow',
        steps: [
          { text: 'Pull latest main, create a short-lived branch for one small change (behind a feature flag if user-visible but unfinished).', flows: [{ from: 'dev', to: 'br', label: 'git switch -c' }] },
          { text: 'Open a PR with a clear description: what, why, how tested, screenshots or logs. Keep it small (a few hundred lines max).', flows: [{ from: 'br', to: 'pr' }] },
          { text: 'Automated checks run (lint, type-check, tests, build, security scans) while a teammate reviews design, correctness, readability and tests.', flows: [{ from: 'pr', to: 'ci', kind: 'req' }, { from: 'pr', to: 'rev', kind: 'req' }] },
          { text: 'Approved + green → squash-merge to protected <b>main</b>, which deploys automatically. Branch deleted; lifetime ≈ a day.', flows: [{ from: 'rev', to: 'main', kind: 'res', label: 'approve' }, { from: 'ci', to: 'main', kind: 'res', label: 'green' }] },
        ],
      },
      {
        name: 'Long-lived branch',
        steps: [
          { text: 'A feature lives on a branch for 3 weeks while main moves on.', flows: [{ from: 'dev', to: 'br', kind: 'fail', label: '3 weeks' }], badges: { br: '!diverged' } },
          { text: 'The 4,000-line PR is too big to review properly ("LGTM"), merge conflicts pile up, and integration bugs appear only at the end.', flows: [{ from: 'br', to: 'pr', kind: 'fail', label: '4k lines' }], badges: { pr: '!unreviewable' } },
          { text: 'Fix: split into small PRs, merge incrementally behind a flag, integrate daily.', flows: [{ from: 'pr', to: 'main', kind: 'res', label: 'small PRs', bend: 0.6 }] },
        ],
      },
    ],
  },
  limits: [
    ['Trunk-based', 'Short-lived branches (hours–days), frequent merges to main, flags for unfinished work'],
    ['GitFlow', 'develop/release/hotfix branches — heavier; suits versioned/boxed releases'],
    ['Merge strategies', 'Merge commit (history preserved), squash (one commit per PR), rebase (linear history)'],
    ['Branch protection', 'Required reviews, required checks, no force-push, CODEOWNERS'],
    ['Conventional commits', 'feat:, fix:, chore: … enable changelogs and semantic versioning'],
  ],
  concepts: [
    { h: 'Small batches', html: '<p>Small PRs get reviewed faster and better, conflict less, and are easy to revert. Aim for one logical change per PR.</p>' },
    { h: 'Good code review', html: '<p>Reviewers check correctness, design, tests, security and readability — not formatting (automate that). Authors give context and self-review first. Turnaround within hours; be kind and specific.</p>' },
    { h: 'Merge vs rebase', html: '<p>Rebase rewrites your branch on top of main for a linear history — never rebase shared branches. Merge preserves history. Many teams squash-merge PRs for a clean main.</p>' },
    { h: 'Hotfixes', html: '<p>In trunk-based: fix on main via a fast PR and deploy (or revert the bad commit). With release branches: fix on main, cherry-pick to the release branch.</p>' },
    { h: 'Useful tools', html: '<p>git bisect to find the bad commit, git revert for safe undo, pre-commit hooks (lint-staged), CODEOWNERS for auto-reviewers.</p>' },
  ],
  use: [
    'Trunk-based development with feature flags',
    'Branch protection + required checks',
    'Small, well-described PRs',
  ],
  avoid: [
    'Week-long branches and giant PRs',
    'Force-pushing shared branches',
    'Reviews that only nitpick style',
  ],
  failures: [
    { w: 'Merge hell before release', why: 'Long-lived branches.', fix: 'Trunk-based, daily integration, flags.' },
    { w: '"LGTM" on huge PRs', why: 'Too big to review.', fix: 'Split PRs; stacked PRs.' },
    { w: 'Broken main', why: 'No required checks.', fix: 'Branch protection with CI gates.' },
    { w: 'Lost commits after rebase', why: 'Rewrote shared history.', fix: 'Rebase only private branches; reflog to recover.' },
  ],
  qa: [
    { q: 'Which branching strategy do you prefer?', a: '<p>Trunk-based development: short-lived branches merged to a protected main daily, small PRs with required CI checks and one review, unfinished features behind flags, continuous deployment from main. GitFlow only when shipping versioned releases that need long support branches.</p>' },
    { q: 'Merge vs rebase?', a: '<p>Merge keeps history as it happened with a merge commit; rebase replays commits on top of the target for a linear history but rewrites commits, so only rebase private branches. Squash-merge gives one clean commit per PR on main.</p>' },
    { q: 'What do you look for in a code review?', a: '<p>Correctness and edge cases, design and naming, tests that cover behaviour, security (input validation, authz, secrets), performance hotspots, and readability — while letting linters and formatters handle style.</p>' },
  ],
  pitch: `I prefer trunk-based development. Short-lived branches with small, well-described PRs merge into a protected main several times a week, unfinished work hides behind feature flags, and main is always releasable and deploys automatically. Required checks cover lint, type-check, tests, build and security scans, and one reviewer focuses on correctness, design, tests and security rather than style. Big changes get split into stacked PRs, and when something breaks, git revert and git bisect are the quickest tools.`,
  related: ['cicd', 'deploy', 'config', 'testing'],
  connects: [
    { s: 'cicd', dir: 'out', how: 'PR checks and main deploys', why: 'Automation behind the workflow.' },
    { s: 'config', dir: 'out', how: 'Feature flags hide unfinished work', why: 'Enables trunk-based.' },
    { s: 'security', dir: 'out', how: 'Secret scanning, dependency review on PRs', why: 'Shift left.' },
    { s: 'solid/refactoring', dir: 'in', how: 'Separate refactor and feature PRs', why: 'Reviewable changes.' },
    { icon: 'r-documents', name: 'GitHub', dir: 'both', how: 'PRs, branch protection, CODEOWNERS', why: 'Where the workflow lives.' },
  ],
  viz: [
    { nodes: [['m', null, 'main', 0, 0.8, { tone: 'green' }], ['b1', null, 'branch (1 day)', 2.6, 0, { tone: 'blue' }], ['b2', null, 'branch (1 day)', 2.6, 1.6, { tone: 'blue' }], ['m2', null, 'main', 5.2, 0.8, { tone: 'green' }]], edges: [['m', 'b1', 'req'], ['m', 'b2', 'req'], ['b1', 'm2', 'res'], ['b2', 'm2', 'res']] },
    { nodes: [['a', null, 'author: context + self-review', 0, 0.3, { tone: 'blue' }], ['r', null, 'reviewer: correctness, design,\ntests, security', 0, 1.6, { tone: 'purple' }]] },
    { nodes: [['me', null, 'merge: true history', 0, 0, { tone: 'blue' }], ['re', null, 'rebase: linear (private only)', 0, 1, { tone: 'amber' }], ['sq', null, 'squash: 1 commit / PR', 0, 2, { tone: 'green' }]] },
    { nodes: [['b', null, 'bug in prod', 0, 0.8, { tone: 'red' }], ['f', null, 'fix PR / revert', 2.6, 0.8, { tone: 'amber' }], ['d', null, 'deploy from main', 5.2, 0.8, { tone: 'green' }]], edges: [['b', 'f', 'res'], ['f', 'd', 'res']], seq: true },
    { nodes: [['g', null, 'git bisect', 0, 0.8, { tone: 'purple' }], ['c', null, 'first bad commit', 3, 0.8, { tone: 'red' }]], edges: [['g', 'c', 'req', 'binary search']] },
  ],
};
