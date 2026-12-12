#!/usr/bin/env node
/**
 * Antigravity `Stop` lifecycle hook.
 * Runs `tsc --noEmit` once before the agent terminates a normal turn.
 * If TypeScript compilation fails, instructs the agent to continue and fix
 * the errors (guarded by `continuationActive` so it never loops infinitely).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

const rawInput = readStdin().trim();
let payload = {};
if (rawInput) {
  try {
    payload = JSON.parse(rawInput);
  } catch {
    console.log('{}');
    process.exit(0);
  }
}

// Only gate normal completions and never loop when already continuing from a Stop hook.
if (
  payload.terminationReason !== 'NO_TOOL_CALL' ||
  payload.continuationActive === true
) {
  console.log('{}');
  process.exit(0);
}

const workspaceDir = payload.cwd
  ? path.resolve(payload.cwd)
  : path.resolve(process.cwd(), '..');
const tscJs = path.join(workspaceDir, 'node_modules', 'typescript', 'bin', 'tsc');

if (!fs.existsSync(tscJs)) {
  console.log('{}');
  process.exit(0);
}

try {
  execFileSync(process.execPath, [tscJs, '--noEmit'], {
    cwd: workspaceDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  console.log('{}');
} catch (error) {
  const output = [error.stdout, error.stderr]
    .filter(Boolean)
    .map((chunk) => chunk.toString().trim())
    .join('\n')
    .slice(0, 2000);

  const response = {
    decision: 'continue',
    reason: `TypeScript typecheck (\`npm run typecheck\`) failed. Please fix these errors before finishing:\n\n${output}`,
  };
  console.log(JSON.stringify(response));
}
