#!/usr/bin/env node
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { auditManifest } from "../src/audit.mjs";

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log("Usage: shipcheck [dir] [--json] [--min-score <0-100>]");
  process.exit(0);
}

const jsonMode = args.includes("--json");
const minIdx = args.indexOf("--min-score");
const minScore = minIdx !== -1 ? Number(args[minIdx + 1] ?? 75) : 75;
const targetDir = args.find((a, i) => !a.startsWith("--") && i !== minIdx + 1) || ".";

function collectFiles(root, dir = root, depth = 0, out = []) {
  if (depth > 3) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(root, full, depth + 1, out);
    } else {
      out.push(relative(root, full).replace(/\\/g, "/"));
    }
  }
  return out;
}

const files = collectFiles(targetDir);
let packageJson = null;
const pkgPath = join(targetDir, "package.json");
if (existsSync(pkgPath)) {
  try {
    packageJson = JSON.parse(readFileSync(pkgPath, "utf8"));
  } catch {
    packageJson = null;
  }
}

const report = auditManifest({ files, packageJson });

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`shipcheck: ${report.score}/100 (Grade ${report.grade})`);
  for (const c of report.checks) {
    const icon = c.ok ? "[PASS]" : "[FAIL]";
    console.log(`  ${icon} (${c.weight}pt) ${c.id}: ${c.message}`);
  }
}

process.exit(report.score >= minScore ? 0 : 1);
