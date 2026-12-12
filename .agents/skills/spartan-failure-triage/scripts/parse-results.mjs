#!/usr/bin/env node
/**
 * Parses Playwright's JSON reporter output (`test-results/results.json`) into a
 * concise, token-efficient triage summary with ANSI codes stripped.
 *
 * Usage:
 *   node .agents/skills/spartan-failure-triage/scripts/parse-results.mjs [path/to/results.json]
 */

import fs from 'node:fs';
import path from 'node:path';

const resultsPath = path.resolve(
  process.argv[2] ?? path.join('test-results', 'results.json'),
);

if (!fs.existsSync(resultsPath)) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: `Results file not found: ${resultsPath}. Run Playwright tests first.`,
      },
      null,
      2,
    ),
  );
  process.exit(1);
}

const stripAnsi = (text) =>
  typeof text === 'string'
    ? text.replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '').trim()
    : '';

const raw = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

const totals = {
  expected: 0,
  unexpected: 0,
  flaky: 0,
  skipped: 0,
  total: 0,
  durationMs: Math.round(raw?.stats?.duration ?? 0),
};

const failures = [];
const flakyTests = [];

function walkSuites(suites, parentTitles = []) {
  for (const suite of suites ?? []) {
    const nextTitles = suite.title
      ? [...parentTitles, suite.title]
      : parentTitles;

    for (const spec of suite.specs ?? []) {
      const fullTitle = [...nextTitles, spec.title].join(' > ');
      for (const test of spec.tests ?? []) {
        totals.total += 1;
        const status = test.status; // expected | unexpected | flaky | skipped
        if (status in totals) {
          totals[status] += 1;
        }

        const results = test.results ?? [];
        const lastResult = results[results.length - 1];

        if (status === 'unexpected' || status === 'flaky') {
          const errorObj =
            lastResult?.error ??
            lastResult?.errors?.[0] ??
            results.find((r) => r.error || r.errors?.length)?.error ??
            null;

          const attachments = results
            .flatMap((r) => r.attachments ?? [])
            .filter((a) => a.path)
            .map((a) => ({
              name: a.name,
              contentType: a.contentType,
              path: a.path,
            }));

          const entry = {
            project: test.projectName,
            file: spec.file,
            line: spec.line,
            title: fullTitle,
            status,
            attempts: results.length,
            durationMs: lastResult?.duration ?? 0,
            errorMessage: stripAnsi(errorObj?.message ?? ''),
            stackSnippet: stripAnsi(errorObj?.stack ?? '')
              .split(/\r?\n/)
              .slice(0, 8)
              .join('\n'),
            attachments,
          };

          if (status === 'unexpected') {
            failures.push(entry);
          } else {
            flakyTests.push(entry);
          }
        }
      }
    }

    walkSuites(suite.suites, nextTitles);
  }
}

walkSuites(raw.suites);

const report = {
  ok: totals.unexpected === 0,
  resultsPath,
  totals,
  failures,
  flakyTests,
};

console.log(JSON.stringify(report, null, 2));
process.exit(0);
