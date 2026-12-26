/**
 * Core release-readiness audit engine for shipcheck.
 * Zero dependencies; runs in Node.js 20+ and Cloudflare Workers.
 */

export const CHECK_WEIGHTS = {
  license: 20,
  pkgFiles: 15,
  pkgMetadata: 15,
  ciWorkflow: 15,
  releaseWorkflow: 10,
  dockerfile: 10,
  wranglerToml: 5,
  openapiSpec: 10,
};

/**
 * Audit a repository file list and optional parsed package.json.
 * @param {{ files: string[], packageJson?: Record<string, any> | null, healthOk?: boolean | null }} input
 */
export function auditManifest(input) {
  const rawFiles = Array.isArray(input?.files) ? input.files : [];
  const files = new Set(rawFiles.map((f) => String(f).replace(/^\.?\//, "")));
  const lowerFiles = new Set([...files].map((f) => f.toLowerCase()));
  const pkg = input?.packageJson && typeof input.packageJson === "object" ? input.packageJson : null;

  const checks = [];
  let score = 0;

  // 1. LICENSE
  const hasLicense =
    lowerFiles.has("license") ||
    lowerFiles.has("license.md") ||
    lowerFiles.has("license.txt");
  checks.push({
    id: "license",
    ok: hasLicense,
    weight: CHECK_WEIGHTS.license,
    message: hasLicense
      ? "LICENSE file present"
      : "Missing LICENSE file (blocks legal adoption by real users/enterprises)",
  });
  if (hasLicense) score += CHECK_WEIGHTS.license;

  // 2. package.json files allowlist
  const hasPkgFiles = Boolean(pkg && Array.isArray(pkg.files) && pkg.files.length > 0);
  checks.push({
    id: "pkgFiles",
    ok: hasPkgFiles,
    weight: CHECK_WEIGHTS.pkgFiles,
    message: hasPkgFiles
      ? `package.json files allowlist present (${pkg.files.length} entries)`
      : "Missing package.json `files` allowlist (npm pack will ship tests/docs/workers)",
  });
  if (hasPkgFiles) score += CHECK_WEIGHTS.pkgFiles;

  // 3. package.json metadata (engines, repository, license, exports or bin)
  const missingMeta = [];
  if (!pkg) {
    missingMeta.push("package.json");
  } else {
    if (!pkg.engines?.node) missingMeta.push("engines.node");
    if (!pkg.repository) missingMeta.push("repository");
    if (!pkg.license) missingMeta.push("license");
    if (!pkg.exports && !pkg.bin) missingMeta.push("exports|bin");
  }
  const hasPkgMeta = missingMeta.length === 0;
  checks.push({
    id: "pkgMetadata",
    ok: hasPkgMeta,
    weight: CHECK_WEIGHTS.pkgMetadata,
    message: hasPkgMeta
      ? "package.json metadata complete (engines, repository, license, exports/bin)"
      : `Missing package.json metadata: ${missingMeta.join(", ")}`,
  });
  if (hasPkgMeta) score += CHECK_WEIGHTS.pkgMetadata;

  // 4. GitHub Actions CI workflow
  const hasCi = [...lowerFiles].some(
    (f) => f.startsWith(".github/workflows/") && (f.endsWith(".yml") || f.endsWith(".yaml")) && !f.includes("release")
  );
  checks.push({
    id: "ciWorkflow",
    ok: hasCi,
    weight: CHECK_WEIGHTS.ciWorkflow,
    message: hasCi
      ? "GitHub Actions CI workflow present"
      : "Missing .github/workflows/ci.yml automated test workflow",
  });
  if (hasCi) score += CHECK_WEIGHTS.ciWorkflow;

  // 5. Release workflow
  const hasRelease = [...lowerFiles].some(
    (f) => f.startsWith(".github/workflows/") && f.includes("release") && (f.endsWith(".yml") || f.endsWith(".yaml"))
  );
  checks.push({
    id: "releaseWorkflow",
    ok: hasRelease,
    weight: CHECK_WEIGHTS.releaseWorkflow,
    message: hasRelease
      ? "GitHub Actions Release workflow present"
      : "Missing .github/workflows/release.yml automated release/publish workflow",
  });
  if (hasRelease) score += CHECK_WEIGHTS.releaseWorkflow;

  // 6. Dockerfile
  const hasDocker = lowerFiles.has("dockerfile");
  checks.push({
    id: "dockerfile",
    ok: hasDocker,
    weight: CHECK_WEIGHTS.dockerfile,
    message: hasDocker ? "Dockerfile present" : "Missing Dockerfile for container distribution",
  });
  if (hasDocker) score += CHECK_WEIGHTS.dockerfile;

  // 7. wrangler.toml
  const hasWrangler = lowerFiles.has("wrangler.toml") || lowerFiles.has("wrangler.jsonc");
  checks.push({
    id: "wranglerToml",
    ok: hasWrangler,
    weight: CHECK_WEIGHTS.wranglerToml,
    message: hasWrangler
      ? "wrangler.toml present for reproducible Worker deploys"
      : "Missing wrangler.toml for reproducible Cloudflare Worker deploys",
  });
  if (hasWrangler) score += CHECK_WEIGHTS.wranglerToml;

  // 8. OpenAPI spec
  const hasOpenApi =
    lowerFiles.has("openapi.json") ||
    lowerFiles.has("openapi.yaml") ||
    lowerFiles.has("openapi.yml");
  checks.push({
    id: "openapiSpec",
    ok: hasOpenApi,
    weight: CHECK_WEIGHTS.openapiSpec,
    message: hasOpenApi
      ? "OpenAPI specification present"
      : "Missing openapi.json / openapi.yaml API specification",
  });
  if (hasOpenApi) score += CHECK_WEIGHTS.openapiSpec;

  const grade =
    score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

  const badges = {
    license: hasLicense,
    packaging: hasPkgFiles && hasPkgMeta,
    ci: hasCi,
    release: hasRelease,
    docker: hasDocker,
    worker: hasWrangler,
    openapi: hasOpenApi,
    health: typeof input?.healthOk === "boolean" ? input.healthOk : null,
  };

  return {
    ok: score >= 75,
    score,
    maxScore: 100,
    grade,
    badges,
    checks,
  };
}
