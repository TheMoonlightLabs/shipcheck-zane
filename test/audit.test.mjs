import test from "node:test";
import assert from "node:assert/strict";
import { auditManifest } from "../src/audit.mjs";
import { handleRequest } from "../worker/index.mjs";

test("auditManifest scores a fully production-ready repo 100/100 (Grade A)", () => {
  const report = auditManifest({
    files: [
      "LICENSE",
      "package.json",
      ".github/workflows/ci.yml",
      ".github/workflows/release.yml",
      "Dockerfile",
      "wrangler.toml",
      "openapi.json",
    ],
    packageJson: {
      name: "@themoonlightlabs/mcplint",
      version: "0.1.0",
      license: "MIT",
      files: ["bin/", "src/", "README.md", "LICENSE"],
      bin: { mcplint: "./bin/mcplint.mjs" },
      engines: { node: ">=20.0.0" },
      repository: { type: "git", url: "https://github.com/TheMoonlightLabs/mcplint.git" },
    },
  });
  assert.equal(report.score, 100);
  assert.equal(report.grade, "A");
  assert.equal(report.ok, true);
  assert.equal(report.badges.license, true);
  assert.equal(report.badges.packaging, true);
  assert.equal(report.badges.ci, true);
  assert.equal(report.badges.openapi, true);
});

test("auditManifest flags missing LICENSE, files allowlist, CI, Dockerfile, and OpenAPI", () => {
  const report = auditManifest({
    files: ["README.md", "package.json", "src/index.mjs"],
    packageJson: { name: "prototype", version: "0.0.1" },
  });
  assert.equal(report.score, 0);
  assert.equal(report.grade, "F");
  assert.equal(report.ok, false);
  assert.equal(report.badges.license, false);
  assert.equal(report.badges.packaging, false);
});

test("Worker serves GET /health, POST /api/audit, and rejects oversized body with 413", async () => {
  const healthRes = await handleRequest(new Request("https://example.com/health"));
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.service, "shipcheck");

  const auditRes = await handleRequest(
    new Request("https://example.com/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: ["LICENSE", "openapi.json"] }),
    })
  );
  assert.equal(auditRes.status, 200);
  const audit = await auditRes.json();
  assert.equal(audit.score, 30);
  assert.equal(audit.badges.license, true);
  assert.equal(audit.badges.openapi, true);

  const bigRes = await handleRequest(
    new Request("https://example.com/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "x".repeat(130 * 1024),
    })
  );
  assert.equal(bigRes.status, 413);
});
