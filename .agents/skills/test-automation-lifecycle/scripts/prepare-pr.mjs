#!/usr/bin/env node
/**
 * Checks Git repository, branch, remote, working tree safety, and GitHub CLI (`gh`)
 * authentication readiness before Stage 6 (Branching, Commit & PR Creation).
 *
 * Usage:
 *   node .agents/skills/test-automation-lifecycle/scripts/prepare-pr.mjs
 */

import { execFileSync } from 'node:child_process';

function run(cmd, args) {
  try {
    const stdout = execFileSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout: stdout.trim(), stderr: '' };
  } catch (error) {
    return {
      ok: false,
      stdout: (error.stdout ?? '').toString().trim(),
      stderr: (error.stderr ?? error.message ?? '').toString().trim(),
    };
  }
}

const forbiddenPatterns = [
  /^\.env$/i,
  /^test-results\//i,
  /^playwright-report\//i,
  /^blob-report\//i,
  /^node_modules\//i,
];

const report = {
  isGitRepo: false,
  currentBranch: null,
  defaultProtectedBranch: false,
  hasOrigin: false,
  originUrl: null,
  ghInstalled: false,
  ghAuthenticated: false,
  changedFiles: [],
  untrackedFiles: [],
  unsafeFilesDetected: [],
  canCreatePr: false,
  blockers: [],
};

const gitCheck = run('git', ['rev-parse', '--is-inside-work-tree']);
if (!gitCheck.ok || gitCheck.stdout !== 'true') {
  report.blockers.push(
    'Workspace is not initialized as a Git repository. Run `git init` and attach a GitHub remote (`origin`) to create PRs automatically.',
  );
} else {
  report.isGitRepo = true;

  const branchRes = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  report.currentBranch = branchRes.ok ? branchRes.stdout : null;
  report.defaultProtectedBranch =
    report.currentBranch === 'main' || report.currentBranch === 'master';

  const remoteRes = run('git', ['remote', 'get-url', 'origin']);
  if (remoteRes.ok && remoteRes.stdout) {
    report.hasOrigin = true;
    report.originUrl = remoteRes.stdout;
  } else {
    report.blockers.push(
      'No `origin` Git remote is configured. Run `git remote add origin <repo-url>` before pushing and creating a PR.',
    );
  }

  const statusRes = run('git', ['status', '--porcelain']);
  if (statusRes.ok && statusRes.stdout) {
    for (const line of statusRes.stdout.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const code = line.slice(0, 2);
      const filePath = line.slice(3).trim();
      if (code === '??') {
        report.untrackedFiles.push(filePath);
      } else {
        report.changedFiles.push(filePath);
      }
      if (forbiddenPatterns.some((re) => re.test(filePath))) {
        report.unsafeFilesDetected.push(filePath);
      }
    }
  }

  if (report.unsafeFilesDetected.length > 0) {
    report.blockers.push(
      `Forbidden/ignored artifacts detected in Git status: ${report.unsafeFilesDetected.join(', ')}`,
    );
  }
}

const ghVer = run('gh', ['--version']);
if (ghVer.ok) {
  report.ghInstalled = true;
  const ghAuth = run('gh', ['auth', 'status']);
  if (ghAuth.ok) {
    report.ghAuthenticated = true;
  } else {
    report.blockers.push(
      'GitHub CLI (`gh`) is installed but not authenticated. Run `gh auth login` to enable automatic PR creation.',
    );
  }
} else {
  report.blockers.push(
    'GitHub CLI (`gh`) is not installed or not on PATH.',
  );
}

report.canCreatePr =
  report.isGitRepo &&
  report.hasOrigin &&
  report.ghInstalled &&
  report.ghAuthenticated &&
  report.unsafeFilesDetected.length === 0;

console.log(JSON.stringify(report, null, 2));
