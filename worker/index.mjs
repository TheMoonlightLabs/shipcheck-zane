import { auditManifest } from "../src/audit.mjs";

const MAX_BODY_BYTES = 128 * 1024;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

export async function handleRequest(request) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (request.method === "GET" && (path === "/" || path === "/health" || path === "/api/health")) {
    return json({
      ok: true,
      service: "shipcheck",
      version: "0.1.0",
      repo: "https://github.com/TheMoonlightLabs/shipcheck-zane",
      endpoints: ["GET /health", "POST /api/audit"],
    });
  }

  if (request.method === "POST" && path === "/api/audit") {
    const cl = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(cl) && cl > MAX_BODY_BYTES) {
      return json({ ok: false, error: "Payload exceeds 128 KiB limit" }, 413);
    }
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
      return json({ ok: false, error: "Payload exceeds 128 KiB limit" }, 413);
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "Invalid JSON body" }, 400);
    }
    if (!body || typeof body !== "object" || !Array.isArray(body.files)) {
      return json({ ok: false, error: "Request body must include a 'files' array" }, 400);
    }
    const report = auditManifest({
      files: body.files,
      packageJson: body.packageJson ?? null,
    });
    return json(report, 200);
  }

  return json({ ok: false, error: "Not found" }, 404);
}

export default {
  async fetch(request) {
    return handleRequest(request);
  },
};
