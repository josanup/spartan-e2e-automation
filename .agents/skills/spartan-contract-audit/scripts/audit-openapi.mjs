#!/usr/bin/env node
/**
 * Fetches live Spartan OpenAPI 3.0 spec (`/v3/api-docs`), normalizes key
 * endpoints and schemas, and diffs them against `references/openapi-baseline.json`.
 *
 * Usage:
 *   node .agents/skills/spartan-contract-audit/scripts/audit-openapi.mjs
 *   node .agents/skills/spartan-contract-audit/scripts/audit-openapi.mjs --update-baseline
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const baselinePath = path.resolve(
  __dirname,
  '..',
  'references',
  'openapi-baseline.json',
);

const updateBaseline = process.argv.includes('--update-baseline');
const baseUrl = (
  process.env.BASE_URL ?? 'https://spartan-app-new-nonsecure.onrender.com'
).replace(/\/$/, '');
const specUrl = `${baseUrl}/v3/api-docs`;

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const TRACKED_SCHEMAS = [
  'SpartanDTO',
  'SpartanPartialUpdateDTO',
  'ResponseWrapper',
  'ExceptionWrapper',
  'ValidationExceptionWrapper',
];

function normalizeSpec(raw) {
  const endpoints = {};
  for (const [route, methods] of Object.entries(raw?.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const op = methods?.[method];
      if (!op) continue;
      const key = `${method.toUpperCase()} ${route}`;
      const params = (op.parameters ?? [])
        .map((p) => `${p.name}:${p.in}`)
        .sort();
      const responses = Object.keys(op.responses ?? {}).sort();
      endpoints[key] = {
        operationId: op.operationId ?? null,
        parameters: params,
        responses,
      };
    }
  }

  const schemas = {};
  const rawSchemas = raw?.components?.schemas ?? {};
  for (const schemaName of TRACKED_SCHEMAS) {
    const schema = rawSchemas[schemaName];
    if (!schema) continue;
    const properties = {};
    for (const propName of Object.keys(schema.properties ?? {}).sort()) {
      const prop = schema.properties[propName];
      const normalizedProp = {};
      if (prop.type) normalizedProp.type = prop.type;
      if (Array.isArray(prop.enum)) normalizedProp.enum = [...prop.enum];
      if (prop.pattern) normalizedProp.pattern = prop.pattern;
      properties[propName] = normalizedProp;
    }
    schemas[schemaName] = {
      required: [...(schema.required ?? [])].sort(),
      properties,
    };
  }

  return {
    openapi: raw?.openapi ?? null,
    title: raw?.info?.title ?? null,
    version: raw?.info?.version ?? null,
    endpoints: Object.fromEntries(
      Object.entries(endpoints).sort(([a], [b]) => a.localeCompare(b)),
    ),
    schemas,
  };
}

const res = await fetch(specUrl);
if (!res.ok) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        verdict: 'UNREACHABLE',
        specUrl,
        error: `GET ${specUrl} returned HTTP ${res.status}`,
      },
      null,
      2,
    ),
  );
  process.exit(1);
}

const liveRaw = await res.json();
const live = normalizeSpec(liveRaw);

if (updateBaseline) {
  fs.writeFileSync(baselinePath, `${JSON.stringify(live, null, 2)}\n`, 'utf8');
  console.log(
    JSON.stringify(
      { ok: true, updated: baselinePath, endpointCount: Object.keys(live.endpoints).length },
      null,
      2,
    ),
  );
  process.exit(0);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));

const baselineEndpoints = baseline.endpoints ?? {};
const liveEndpoints = live.endpoints ?? {};

const addedEndpoints = Object.keys(liveEndpoints).filter(
  (k) => !(k in baselineEndpoints),
);
const removedEndpoints = Object.keys(baselineEndpoints).filter(
  (k) => !(k in liveEndpoints),
);

const changedEndpoints = [];
for (const key of Object.keys(baselineEndpoints)) {
  if (!(key in liveEndpoints)) continue;
  const b = baselineEndpoints[key];
  const l = liveEndpoints[key];
  if (JSON.stringify(b) !== JSON.stringify(l)) {
    changedEndpoints.push({ endpoint: key, baseline: b, live: l });
  }
}

const changedSchemas = [];
for (const schemaName of TRACKED_SCHEMAS) {
  const b = baseline.schemas?.[schemaName] ?? null;
  const l = live.schemas?.[schemaName] ?? null;
  if (JSON.stringify(b) !== JSON.stringify(l)) {
    changedSchemas.push({ schema: schemaName, baseline: b, live: l });
  }
}

const hasDrift =
  addedEndpoints.length > 0 ||
  removedEndpoints.length > 0 ||
  changedEndpoints.length > 0 ||
  changedSchemas.length > 0;

const report = {
  ok: !hasDrift,
  verdict: hasDrift ? 'DRIFT_DETECTED' : 'CLEAN',
  specUrl,
  openapi: live.openapi,
  title: live.title,
  version: live.version,
  endpointCount: Object.keys(liveEndpoints).length,
  addedEndpoints,
  removedEndpoints,
  changedEndpoints,
  changedSchemas,
};

console.log(JSON.stringify(report, null, 2));
process.exit(hasDrift ? 1 : 0);
