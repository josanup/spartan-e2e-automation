#!/usr/bin/env node
/**
 * Warms up the Spartan Render deployment by polling GET /api/v2/hello
 * until HTTP 200 "Hello World!" is returned or WARMUP_TIMEOUT_MS expires.
 *
 * Usage:
 *   node .agents/skills/spartan-test-runner/scripts/check-health.mjs
 */

import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const baseUrl = (
  process.env.BASE_URL ?? 'https://spartan-app-new-nonsecure.onrender.com'
).replace(/\/$/, '');
const apiBasePath = process.env.API_BASE_PATH ?? '/api/v2';
const timeoutMs = Number.parseInt(process.env.WARMUP_TIMEOUT_MS ?? '60000', 10);
const pollIntervalMs = 2500;
const targetUrl = `${baseUrl}${apiBasePath}/hello`;

const startedAt = Date.now();
const deadline = startedAt + timeoutMs;
let attempts = 0;
let lastStatus = null;
let lastBody = null;
let lastError = null;

while (Date.now() < deadline) {
  attempts += 1;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    const res = await fetch(targetUrl, { signal: controller.signal });
    clearTimeout(timer);

    lastStatus = res.status;
    lastBody = (await res.text()).trim();
    lastError = null;

    if (res.status === 200 && lastBody === 'Hello World!') {
      const output = {
        ok: true,
        url: targetUrl,
        status: res.status,
        body: lastBody,
        attempts,
        latencyMs: Date.now() - startedAt,
      };
      console.log(JSON.stringify(output, null, 2));
      process.exit(0);
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
  }

  await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
}

const failure = {
  ok: false,
  url: targetUrl,
  status: lastStatus,
  body: lastBody,
  error: lastError,
  attempts,
  latencyMs: Date.now() - startedAt,
};
console.error(JSON.stringify(failure, null, 2));
process.exit(1);
