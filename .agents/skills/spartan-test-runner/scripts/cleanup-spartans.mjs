#!/usr/bin/env node
/**
 * Scans the shared Spartan database for orphaned automation records created by
 * DataGenerator (strictly matching /^Sp[A-Za-z0-9]{6}\b/).
 *
 * Safe by default: runs in dry-run mode unless `--apply` is explicitly passed.
 * Never touches non-Sp* records belonging to other users.
 *
 * Usage:
 *   node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs
 *   node .agents/skills/spartan-test-runner/scripts/cleanup-spartans.mjs --apply
 */

import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const apply = process.argv.includes('--apply');
const baseUrl = (
  process.env.BASE_URL ?? 'https://spartan-app-new-nonsecure.onrender.com'
).replace(/\/$/, '');
const apiBasePath = process.env.API_BASE_PATH ?? '/api/v2';
const spartansUrl = `${baseUrl}${apiBasePath}/spartans`;
const TEST_NAME_PATTERN = /^Sp[A-Za-z0-9]{6}\b/;

const res = await fetch(spartansUrl);
if (!res.ok) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: `GET ${spartansUrl} returned HTTP ${res.status}`,
      },
      null,
      2,
    ),
  );
  process.exit(1);
}

const payload = await res.json();
const allSpartans = Array.isArray(payload?.data) ? payload.data : [];
const orphaned = allSpartans.filter(
  (s) => typeof s?.name === 'string' && TEST_NAME_PATTERN.test(s.name),
);

const deletedIds = [];
const failedDeletes = [];

if (apply && orphaned.length > 0) {
  for (const spartan of orphaned) {
    const delRes = await fetch(`${spartansUrl}/${spartan.id}`, {
      method: 'DELETE',
    });
    if (delRes.status === 200 || delRes.status === 404) {
      deletedIds.push(spartan.id);
    } else {
      failedDeletes.push({ id: spartan.id, status: delRes.status });
    }
  }
}

const summary = {
  ok: failedDeletes.length === 0,
  mode: apply ? 'apply' : 'dry-run',
  totalRecordsInDb: allSpartans.length,
  orphanedCount: orphaned.length,
  orphanedRecords: orphaned.map(({ id, name, gender, phone }) => ({
    id,
    name,
    gender,
    phone,
  })),
  deletedIds,
  failedDeletes,
};

console.log(JSON.stringify(summary, null, 2));
process.exit(failedDeletes.length === 0 ? 0 : 1);
