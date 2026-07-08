import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

import { onRequestPost as checkVote } from "../functions/api/check-vote.js";
import { onRequestGet as getProposals } from "../functions/api/proposals.js";
import { onRequestGet as getResults } from "../functions/api/results.js";
import { onRequestPost as submitVote } from "../functions/api/vote.js";

const env = {
  PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable",
  SUPABASE_SECRET_KEY: "secret",
  VOTE_HASH_SALT: "test-salt",
};

const turnstileEnv = {
  ...env,
  TURNSTILE_SECRET_KEY: "turnstile-secret",
  TURNSTILE_REQUIRED: "true",
  TURNSTILE_VERIFY_URL: "https://turnstile.test/siteverify",
};

let originalFetch;

beforeEach(() => {
  originalFetch = globalThis.fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("Cloudflare API functions", () => {
  it("returns proposals with images and public storage URLs", async () => {
    globalThis.fetch = async (url) => {
      if (url.includes("/rest/v1/campaign_settings")) {
        return json([{ is_voting_enabled: true, voting_opens_at: null, voting_closes_at: null, updated_at: "now" }]);
      }
      if (url.includes("/rest/v1/public_total_votes")) {
        return json([{ total_votes: 12, updated_at: "now" }]);
      }
      if (url.includes("/rest/v1/proposals")) {
        return json([
          {
            id: "campo-baeza-maoda",
            name: "Ecos del Sol",
            team: "Campo Baeza + MAODA",
            official_status: "ganador",
            official_rank: 1,
            short_description: "Caja de luz",
            detail: "Detalle",
            image_path: "imagenes/01-campo-baeza-maoda/01.jpg",
            source_url: "https://source.example",
            is_active: true,
            updated_at: "now",
          },
        ]);
      }
      if (url.includes("/rest/v1/proposal_images")) {
        return json([
          {
            proposal_id: "campo-baeza-maoda",
            storage_bucket: "proposal-renders",
            storage_path: "imagenes/01-campo-baeza-maoda/01.jpg",
            alt: "Render",
            source_url: "https://source.example",
            image_type: "render_exterior",
            credit: "Credit",
            sort_order: 1,
            is_cover: true,
          },
        ]);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    };

    const response = await getProposals({ request: request("https://nuestromuna.com/api/proposals"), env });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.totalVotes, 12);
    assert.equal(body.proposals.length, 1);
    assert.equal(body.proposals[0].images.length, 1);
    assert.equal(
      body.proposals[0].coverImage.url,
      "https://example.supabase.co/storage/v1/object/public/proposal-renders/imagenes/01-campo-baeza-maoda/01.jpg",
    );
  });

  it("returns locked preview results before vote", async () => {
    mockResultsFetch();

    const response = await getResults({ request: request("https://nuestromuna.com/api/results"), env });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.unlocked, false);
    assert.equal(body.top3.length, 2);
    assert.equal(body.top3[0].proposalId, undefined);
    assert.equal(body.top3[0].selectionCount, 3);
  });

  it("rejects invalid vote payload before calling Supabase", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return json([]);
    };

    const response = await submitVote({
      request: request("https://nuestromuna.com/api/vote", {
        method: "POST",
        body: {
          name: "Ana",
          email: "ana@example.com",
          proposalIds: ["campo-baeza-maoda", "campo-baeza-maoda"],
          consent: true,
        },
      }),
      env,
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "duplicate_selection");
    assert.equal(calls, 0);
  });

  it("submits a vote through RPC and returns unlocked results", async () => {
    const calls = [];
    globalThis.fetch = async (url, init = {}) => {
      calls.push({ url, init });

      if (isTurnstileRequest(url)) {
        const payload = new URLSearchParams(init.body);
        assert.equal(payload.get("secret"), "turnstile-secret");
        assert.equal(payload.get("response"), "valid-turnstile-token");
        assert.equal(payload.get("remoteip"), "203.0.113.10");
        return json({ success: true, hostname: "nuestromuna.com" });
      }

      if (url.includes("/rest/v1/rpc/submit_vote")) {
        const payload = JSON.parse(init.body);
        assert.equal(payload.p_email, "ana@example.com");
        assert.equal(payload.p_proposal_1_id, "campo-baeza-maoda");
        assert.equal(payload.p_proposal_2_id, "sanaa-a0-cpa-jhs");
        assert.ok(payload.p_ip_hash);
        assert.ok(payload.p_user_agent_hash);
        assert.equal(payload.p_metadata.turnstileVerified, true);
        return json([{ first_name_public: "Ana", total_votes: 1 }]);
      }

      return mockResultsResponse(url);
    };

    const response = await submitVote({
      request: request("https://nuestromuna.com/api/vote", {
        method: "POST",
        headers: {
          "cf-connecting-ip": "203.0.113.10",
          "user-agent": "node-test",
        },
        body: {
          name: "Ana Maria",
          email: "ANA@example.com",
          proposalIds: ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"],
          consent: true,
          turnstileToken: "valid-turnstile-token",
        },
      }),
      env: turnstileEnv,
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.firstNamePublic, "Ana");
    assert.equal(body.unlocked, true);
    assert.deepEqual(body.selectedProposalIds, ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"]);
    assert.equal(body.selectedPositions.length, 2);
    assert.equal(calls.some((call) => isTurnstileRequest(call.url)), true);
    assert.equal(calls.some((call) => call.url.includes("/rest/v1/rpc/submit_vote")), true);
  });

  it("requires Turnstile when enabled", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return json({ success: true });
    };

    const response = await submitVote({
      request: request("https://nuestromuna.com/api/vote", {
        method: "POST",
        body: {
          name: "Ana",
          email: "ana@example.com",
          proposalIds: ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"],
          consent: true,
        },
      }),
      env: turnstileEnv,
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "turnstile_required");
    assert.equal(calls, 0);
  });

  it("rejects a vote when Turnstile validation fails", async () => {
    const calls = [];
    globalThis.fetch = async (url, init = {}) => {
      calls.push({ url, init });

      if (isTurnstileRequest(url)) {
        return json({ success: false, "error-codes": ["invalid-input-response"] });
      }

      throw new Error(`Unexpected fetch: ${url}`);
    };

    const response = await submitVote({
      request: request("https://nuestromuna.com/api/vote", {
        method: "POST",
        body: {
          name: "Ana",
          email: "ana@example.com",
          proposalIds: ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"],
          consent: true,
          turnstileToken: "invalid-turnstile-token",
        },
      }),
      env: turnstileEnv,
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "turnstile_failed");
    assert.deepEqual(body.error.details.errorCodes, ["invalid-input-response"]);
    assert.equal(calls.length, 1);
    assert.equal(isTurnstileRequest(calls[0].url), true);
  });

  it("maps duplicate email errors to 409", async () => {
    globalThis.fetch = async (url) => {
      if (isTurnstileRequest(url)) {
        return json({ success: true, hostname: "nuestromuna.com" });
      }
      if (url.includes("/rest/v1/rpc/submit_vote")) {
        return json({ code: "23505", message: "Este correo ya fue usado para votar" }, { status: 409 });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    };

    const response = await submitVote({
      request: request("https://nuestromuna.com/api/vote", {
        method: "POST",
        body: {
          name: "Ana",
          email: "ana@example.com",
          proposalIds: ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"],
          consent: true,
          turnstileToken: "valid-turnstile-token",
        },
      }),
      env: turnstileEnv,
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, "email_already_used");
  });

  it("unlocks results when check-vote finds an email", async () => {
    globalThis.fetch = async (url) => {
      if (url.includes("/rest/v1/rpc/get_vote_by_email")) {
        return json([{ has_voted: true, proposal_1_id: "campo-baeza-maoda", proposal_2_id: "sanaa-a0-cpa-jhs" }]);
      }
      return mockResultsResponse(url);
    };

    const response = await checkVote({
      request: request("https://nuestromuna.com/api/check-vote", {
        method: "POST",
        body: { email: "ana@example.com" },
      }),
      env,
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.hasVoted, true);
    assert.equal(body.unlocked, true);
    assert.equal(body.results.length, 2);
    assert.deepEqual(body.selectedProposalIds, ["campo-baeza-maoda", "sanaa-a0-cpa-jhs"]);
    assert.equal(body.selectedPositions.length, 2);
  });
});

function mockResultsFetch() {
  globalThis.fetch = async (url) => mockResultsResponse(url);
}

function mockResultsResponse(url) {
  if (url.includes("/rest/v1/campaign_settings")) {
    return json([{ is_voting_enabled: true, voting_opens_at: null, voting_closes_at: null, updated_at: "now" }]);
  }
  if (url.includes("/rest/v1/public_total_votes")) {
    return json([{ total_votes: 4, updated_at: "now" }]);
  }
  if (url.includes("/rest/v1/public_proposal_results")) {
    return json([
      {
        proposal_id: "campo-baeza-maoda",
        proposal_name: "Ecos del Sol",
        team: "Campo Baeza + MAODA",
        official_status: "ganador",
        official_rank: 1,
        short_description: "Caja de luz",
        image_path: "imagenes/01-campo-baeza-maoda/01.jpg",
        selection_count: 3,
        result_position: 1,
        selection_share: "0.7500",
        updated_at: "now",
      },
      {
        proposal_id: "sanaa-a0-cpa-jhs",
        proposal_name: "SANAA",
        team: "SANAA",
        official_status: "tercero",
        official_rank: 3,
        short_description: "Capas",
        image_path: null,
        selection_count: 1,
        result_position: 2,
        selection_share: "0.2500",
        updated_at: "now",
      },
    ]);
  }
  throw new Error(`Unexpected fetch: ${url}`);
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

function json(body, init = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status || 200,
    headers: {
      "content-type": "application/json",
    },
  });
}

function isTurnstileRequest(url) {
  return String(url).includes("turnstile.test/siteverify");
}
