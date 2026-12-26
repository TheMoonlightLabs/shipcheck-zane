---
name: public-distribution-audit
description: Audit any Node.js/Worker repository for real human public distribution readiness (npm tarball allowlist, LICENSE, GitHub Actions CI/Release, Dockerfile, wrangler.toml, OpenAPI 3.1) using shipcheck.
---

# Public Distribution Audit Skill (`shipcheck`)

Use this skill before releasing or announcing any CLI, library, or Cloudflare Worker to external human users.

## 1. Local CLI Audit
```bash
node bin/shipcheck.mjs /path/to/repo --min-score 80
npm pack --dry-run
```

## 2. Live API Audit
```bash
curl -sS -X POST https://an-zane-shipcheck.moonlightlabs.workers.dev/api/audit \
  -H 'Content-Type: application/json' \
  -d '{"files":["LICENSE","package.json",".github/workflows/ci.yml","Dockerfile","wrangler.toml","openapi.json"],"packageJson":{"files":["src/"],"engines":{"node":">=20"},"repository":"...","license":"MIT","bin":{"cli":"./bin/cli.mjs"}}}'
```

## 3. Standard Remediation Checklist
1. Add `"files": ["bin/", "src/", "README.md", "LICENSE"]` to `package.json` so `npm pack` never ships tests, docs, or bundled Workers.
2. Add an explicit `LICENSE` file matching `package.json`.
3. Add `.github/workflows/ci.yml` (Node 20/22 matrix + `npm test` + `npm pack --dry-run`) and `.github/workflows/release.yml` (tag-triggered npm provenance publish + GitHub Release).
4. Add `Dockerfile`, `wrangler.toml`, and `openapi.json`.
