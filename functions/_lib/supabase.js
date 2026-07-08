import { httpError } from "./http.js";

export function getSupabaseConfig(env, { requireSecret = false } = {}) {
  const url = normalizeUrl(env.SUPABASE_URL || env.PUBLIC_SUPABASE_URL);
  const publishableKey = env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY;
  const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw httpError(500, "missing_supabase_url", "Falta SUPABASE_URL o PUBLIC_SUPABASE_URL.");
  }

  if (!publishableKey && !secretKey) {
    throw httpError(500, "missing_supabase_key", "Falta una clave de Supabase.");
  }

  if (requireSecret && !secretKey) {
    throw httpError(500, "missing_supabase_secret", "Falta SUPABASE_SECRET_KEY o SUPABASE_SERVICE_ROLE_KEY.");
  }

  return { url, publishableKey, secretKey };
}

export async function supabaseFetch(env, path, init = {}, options = {}) {
  const { requireSecret = false, useSecret = false } = options;
  const { url, publishableKey, secretKey } = getSupabaseConfig(env, { requireSecret });
  const key = useSecret || requireSecret ? secretKey : publishableKey || secretKey;

  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("authorization", `Bearer ${key}`);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(`${url}${path}`, {
    ...init,
    headers,
  });

  const text = await response.text();
  const data = text ? parseJson(text) : null;

  if (!response.ok) {
    throw toSupabaseError(response, data);
  }

  return data;
}

export function storagePublicUrl(env, bucket, storagePath) {
  const { url } = getSupabaseConfig(env);
  return `${url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodeStoragePath(storagePath)}`;
}

export async function fetchCampaign(env) {
  const rows = await supabaseFetch(
    env,
    "/rest/v1/campaign_settings?select=is_voting_enabled,voting_opens_at,voting_closes_at,updated_at&id=eq.true&limit=1",
  );
  const row = rows?.[0] || {};

  return {
    isVotingEnabled: row.is_voting_enabled ?? true,
    votingOpensAt: row.voting_opens_at ?? null,
    votingClosesAt: row.voting_closes_at ?? null,
    updatedAt: row.updated_at ?? null,
    isVotingClosed: isVotingClosed(row),
    isVotingOpen: isVotingOpen(row),
  };
}

export async function fetchTotalVotes(env) {
  const rows = await supabaseFetch(env, "/rest/v1/public_total_votes?select=total_votes,updated_at&limit=1");
  const row = rows?.[0] || {};

  return {
    totalVotes: Number(row.total_votes ?? 0),
    updatedAt: row.updated_at ?? null,
  };
}

export async function fetchProposals(env) {
  const [proposals, images] = await Promise.all([
    supabaseFetch(
      env,
      "/rest/v1/proposals?select=id,name,team,official_status,official_rank,short_description,detail,image_path,source_url,is_active,updated_at&is_active=eq.true&order=id.asc",
    ),
    supabaseFetch(
      env,
      "/rest/v1/proposal_images?select=proposal_id,storage_bucket,storage_path,alt,source_url,image_type,credit,sort_order,is_cover,is_active&is_active=eq.true&order=proposal_id.asc,sort_order.asc",
    ),
  ]);

  const imagesByProposal = new Map();
  for (const image of images || []) {
    const normalized = normalizeImage(env, image);
    const current = imagesByProposal.get(image.proposal_id) || [];
    current.push(normalized);
    imagesByProposal.set(image.proposal_id, current);
  }

  return (proposals || []).map((proposal) => {
    const proposalImages = imagesByProposal.get(proposal.id) || [];
    const coverImage =
      proposalImages.find((image) => image.isCover) ||
      proposalImages[0] ||
      (proposal.image_path
        ? {
            storagePath: proposal.image_path,
            url: storagePublicUrl(env, "proposal-renders", proposal.image_path),
            alt: null,
            sourceUrl: proposal.source_url,
            imageType: null,
            credit: null,
            sortOrder: 1,
            isCover: true,
          }
        : null);

    return {
      id: proposal.id,
      name: proposal.name,
      team: proposal.team,
      officialStatus: proposal.official_status,
      officialRank: proposal.official_rank,
      shortDescription: proposal.short_description,
      detail: proposal.detail,
      imagePath: proposal.image_path,
      sourceUrl: proposal.source_url,
      isActive: proposal.is_active,
      updatedAt: proposal.updated_at,
      coverImage,
      images: proposalImages,
    };
  });
}

export async function fetchResults(env) {
  const rows = await supabaseFetch(
    env,
    "/rest/v1/public_proposal_results?select=proposal_id,proposal_name,team,official_status,official_rank,short_description,image_path,selection_count,result_position,selection_share,updated_at&order=result_position.asc,proposal_id.asc",
  );

  return (rows || []).map((row) => ({
    proposalId: row.proposal_id,
    proposalName: row.proposal_name,
    team: row.team,
    officialStatus: row.official_status,
    officialRank: row.official_rank,
    shortDescription: row.short_description,
    imagePath: row.image_path,
    imageUrl: row.image_path ? storagePublicUrl(env, "proposal-renders", row.image_path) : null,
    selectionCount: Number(row.selection_count ?? 0),
    resultPosition: Number(row.result_position ?? 0),
    selectionShare: Number(row.selection_share ?? 0),
    updatedAt: row.updated_at,
  }));
}

export async function fetchRecentVotes(env, limit = 10) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 25);
  const rows = await supabaseFetch(
    env,
    `/rest/v1/public_recent_votes?select=id,first_name_public,created_at&order=created_at.desc&limit=${safeLimit}`,
  );

  return (rows || []).map((row) => ({
    id: row.id,
    firstNamePublic: row.first_name_public,
    createdAt: row.created_at,
    message: `${row.first_name_public} acaba de votar`,
  }));
}

export async function submitVote(env, payload) {
  const rows = await supabaseFetch(
    env,
    "/rest/v1/rpc/submit_vote",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { requireSecret: true, useSecret: true },
  );

  return rows?.[0] || null;
}

export async function checkVoteByEmail(env, email) {
  const vote = await fetchVoteByEmail(env, email);
  return vote.hasVoted;
}

export async function fetchVoteByEmail(env, email) {
  const rows = await supabaseFetch(
    env,
    "/rest/v1/rpc/get_vote_by_email",
    {
      method: "POST",
      body: JSON.stringify({ p_email: email }),
    },
    { requireSecret: true, useSecret: true },
  );

  const row = rows?.[0] || {};
  const proposalIds = [row.proposal_1_id, row.proposal_2_id].filter(Boolean);

  return {
    hasVoted: Boolean(row.has_voted),
    proposalIds,
  };
}

export function mapSupabaseError(error) {
  if (error.supabase?.code === "23505" || error.message?.includes("Este correo ya fue usado")) {
    return httpError(409, "email_already_used", "Este correo ya fue usado para votar.");
  }

  if (error.status === 404) {
    return httpError(404, "not_found", "No se encontro el recurso solicitado.");
  }

  return error;
}

function normalizeImage(env, image) {
  return {
    storageBucket: image.storage_bucket,
    storagePath: image.storage_path,
    url: storagePublicUrl(env, image.storage_bucket, image.storage_path),
    alt: image.alt,
    sourceUrl: image.source_url,
    imageType: image.image_type,
    credit: image.credit,
    sortOrder: image.sort_order,
    isCover: image.is_cover,
  };
}

function isVotingClosed(row) {
  if (!row?.voting_closes_at) return false;
  return new Date(row.voting_closes_at).getTime() <= Date.now();
}

function isVotingOpen(row) {
  if (row?.is_voting_enabled === false) return false;

  const now = Date.now();
  if (row?.voting_opens_at && new Date(row.voting_opens_at).getTime() > now) return false;
  if (row?.voting_closes_at && new Date(row.voting_closes_at).getTime() <= now) return false;

  return true;
}

function normalizeUrl(url) {
  return (url || "").replace(/\/+$/, "");
}

function encodeStoragePath(storagePath) {
  return storagePath.split("/").map(encodeURIComponent).join("/");
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toSupabaseError(response, data) {
  const message = data?.message || data?.error_description || data?.error || response.statusText;
  const error = httpError(response.status, "supabase_error", message, data);
  error.supabase = data;
  return error;
}
