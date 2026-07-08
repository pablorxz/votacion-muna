#!/usr/bin/env node

import { readFileSync } from "node:fs";

import { onRequestPost as checkVote } from "../functions/api/check-vote.js";
import { onRequestGet as getProposals } from "../functions/api/proposals.js";
import { onRequestGet as getRecentVotes } from "../functions/api/recent-votes.js";
import { onRequestGet as getResults } from "../functions/api/results.js";
import { onRequestPost as submitVote } from "../functions/api/vote.js";

const env = loadEnv();

await assertStatus("GET /api/proposals", getProposals, request("https://nuestromuna.com/api/proposals"), 200, (body) => {
  assert(Array.isArray(body.proposals), "proposals must be an array");
  assert(body.proposals.length === 20, `expected 20 proposals, got ${body.proposals.length}`);
});

await assertStatus("GET /api/results", getResults, request("https://nuestromuna.com/api/results"), 200, (body) => {
  assert(body.unlocked === false || body.unlocked === true, "results must include unlocked flag");
  assert(Array.isArray(body.top3), "results must include top3");
});

await assertStatus("GET /api/recent-votes", getRecentVotes, request("https://nuestromuna.com/api/recent-votes"), 200, (body) => {
  assert(Array.isArray(body.recentVotes), "recentVotes must be an array");
});

await assertStatus(
  "POST /api/check-vote not found",
  checkVote,
  request("https://nuestromuna.com/api/check-vote", {
    method: "POST",
    body: { email: `not-found-${Date.now()}@example.com` },
  }),
  200,
  (body) => {
    assert(body.hasVoted === false, "unknown email should not unlock results");
  },
);

await assertStatus(
  "POST /api/vote invalid duplicate selection",
  submitVote,
  request("https://nuestromuna.com/api/vote", {
    method: "POST",
    body: {
      name: "Smoke Test",
      email: `invalid-${Date.now()}@example.com`,
      proposalIds: ["campo-baeza-maoda", "campo-baeza-maoda"],
      consent: true,
    },
  }),
  400,
  (body) => {
    assert(body.error?.code === "duplicate_selection", "duplicate selection should be rejected before DB write");
  },
);

console.log("API smoke checks passed.");

async function assertStatus(label, handler, req, expectedStatus, inspect) {
  const response = await handler({ request: req, env });
  const body = await response.json();
  if (response.status !== expectedStatus) {
    console.error(label, body);
    throw new Error(`${label}: expected ${expectedStatus}, got ${response.status}`);
  }
  inspect?.(body);
  console.log(`${label}: ${response.status}`);
}

function request(url, options = {}) {
  return new Request(url, {
    method: options.method || "GET",
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
}

function loadEnv() {
  const env = {};
  for (const file of [".env", ".env.example"]) {
    try {
      for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const index = trimmed.indexOf("=");
        if (index === -1) continue;
        const key = trimmed.slice(0, index).trim();
        const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
        if (key && value && env[key] === undefined) {
          env[key] = value;
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return env;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
