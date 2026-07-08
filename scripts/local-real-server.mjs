#!/usr/bin/env node

import { createServer } from "node:http";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { onRequestPost as checkVote, onRequestOptions as checkVoteOptions } from "../functions/api/check-vote.js";
import { onRequestGet as getProposals, onRequestOptions as proposalsOptions } from "../functions/api/proposals.js";
import { onRequestGet as getRecentVotes, onRequestOptions as recentVotesOptions } from "../functions/api/recent-votes.js";
import { onRequestGet as getResults, onRequestOptions as resultsOptions } from "../functions/api/results.js";
import { onRequestPost as submitVote, onRequestOptions as voteOptions } from "../functions/api/vote.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "ui", "dist");
const port = Number(process.env.PORT || 4178);
const env = loadEnv();

const apiRoutes = new Map([
  ["GET /api/proposals", getProposals],
  ["OPTIONS /api/proposals", proposalsOptions],
  ["GET /api/results", getResults],
  ["OPTIONS /api/results", resultsOptions],
  ["GET /api/recent-votes", getRecentVotes],
  ["OPTIONS /api/recent-votes", recentVotesOptions],
  ["POST /api/vote", submitVote],
  ["OPTIONS /api/vote", voteOptions],
  ["POST /api/check-vote", checkVote],
  ["OPTIONS /api/check-vote", checkVoteOptions],
]);

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || `localhost:${port}`}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    await serveStatic(res, url.pathname);
  } catch (error) {
    console.error(error);
    sendJson(res, { error: { code: "local_server_error", message: "Local server error" } }, 500);
  }
});

server.listen(port, () => {
  console.log(`Real Supabase preview listening on http://localhost:${port}`);
});

async function handleApi(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  const handler = apiRoutes.get(route);

  if (!handler) {
    sendJson(res, { error: { code: "not_found", message: "Not found" } }, 404);
    return;
  }

  const request = await toFetchRequest(req, url);
  const response = await handler({ request, env });
  await sendWebResponse(res, response);
}

async function toFetchRequest(req, url) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }

  if (!headers.has("x-forwarded-for") && req.socket.remoteAddress) {
    headers.set("x-forwarded-for", req.socket.remoteAddress);
  }

  const init = {
    method: req.method,
    headers,
  };

  if (!["GET", "HEAD"].includes(req.method || "GET")) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    init.body = Buffer.concat(chunks);
  }

  return new Request(url.toString(), init);
}

async function sendWebResponse(res, response) {
  const headers = Object.fromEntries(response.headers.entries());
  res.writeHead(response.status, headers);

  if (response.status === 204) {
    res.end();
    return;
  }

  const body = Buffer.from(await response.arrayBuffer());
  res.end(body);
}

async function serveStatic(res, pathname) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const filePath = safeJoin(distDir, requested);

  if (!filePath || !existsSync(filePath)) {
    await serveFile(res, path.join(distDir, "index.html"), "text/html; charset=utf-8");
    return;
  }

  await serveFile(res, filePath, mime(filePath));
}

function serveFile(res, filePath, contentType) {
  return new Promise((resolve, reject) => {
    res.writeHead(200, {
      "content-type": contentType,
      "cache-control": filePath.endsWith("index.html") ? "no-store" : "public, max-age=31536000, immutable",
    });
    const stream = createReadStream(filePath);
    stream.on("error", reject);
    stream.on("end", resolve);
    stream.pipe(res);
  });
}

function sendJson(res, body, status = 200) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(body));
}

function safeJoin(base, requestedPath) {
  const decoded = decodeURIComponent(requestedPath).replace(/^\/+/, "");
  const resolved = path.resolve(base, decoded);
  return resolved.startsWith(path.resolve(base)) ? resolved : null;
}

function mime(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) return "image/jpeg";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  if (filePath.endsWith(".webp")) return "image/webp";
  if (filePath.endsWith(".ico")) return "image/x-icon";
  if (filePath.endsWith(".woff2")) return "font/woff2";
  return "application/octet-stream";
}

function loadEnv() {
  const envFromFiles = {};
  for (const file of [".env", ".env.example"]) {
    try {
      for (const line of readFileSync(path.join(root, file), "utf8").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const index = trimmed.indexOf("=");
        if (index === -1) continue;

        const key = trimmed.slice(0, index).trim();
        const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
        if (key && value && envFromFiles[key] === undefined) {
          envFromFiles[key] = value;
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  return { ...envFromFiles, ...process.env };
}
