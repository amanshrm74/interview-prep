export default {
  title: 'Git workflow & code review',
  brain: `A shared codebase is a <b>busy kitchen with one master recipe book</b>. If every cook takes the book home for weeks and rewrites chapters (long-lived branches), merging it back becomes a nightmare. Healthy teams make <b>small edits</b>, get a <b>quick second look</b> (code review), and put them back <b>several times a day</b> (trunk-based development). Unfinished dishes stay hidden behind a curtain (feature flags) instead of in a separate book.`,
  resume: `Every team you've been on used Git with pull requests. Interviewers ask "what branching strategy do you use?", "how do you do code review well?", "merge vs rebase?" and "how do you handle a hotfix?" Good answers show small batches, fast reviews, protected main and automated checks.`,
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
};
