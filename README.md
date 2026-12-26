# shipcheck

Zero-dependency Public Distribution & Release Readiness Auditor (CLI + Cloudflare Worker API).

Audits any repository for real human-grade public distribution:
- `LICENSE` file (20pt)
- `package.json` `files` allowlist (15pt) & complete metadata (`engines`, `repository`, `license`, `exports`/`bin`, 15pt)
- GitHub Actions CI workflow (15pt) & tag-triggered Release workflow (10pt)
- `Dockerfile` (10pt)
- `wrangler.toml` (5pt)
- `openapi.json` / `openapi.yaml` (10pt)

## Quick Start

```bash
node bin/shipcheck.mjs .
node bin/shipcheck.mjs . --json --min-score 80
```

## Live API

- `GET https://an-zane-shipcheck.moonlightlabs.workers.dev/health`
- `POST https://an-zane-shipcheck.moonlightlabs.workers.dev/api/audit`
