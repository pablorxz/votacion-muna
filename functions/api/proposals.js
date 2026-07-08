import { handleEndpointError, jsonResponse, optionsResponse } from "../_lib/http.js";
import { fetchCampaign, fetchProposals, fetchTotalVotes } from "../_lib/supabase.js";

export async function onRequestGet({ request, env }) {
  try {
    const [campaign, total, proposals] = await Promise.all([fetchCampaign(env), fetchTotalVotes(env), fetchProposals(env)]);
    return jsonResponse(request, {
      campaign,
      totalVotes: total.totalVotes,
      updatedAt: total.updatedAt,
      proposals,
    }, {}, env);
  } catch (error) {
    return handleEndpointError(request, error, env);
  }
}

export function onRequestOptions({ request, env }) {
  return optionsResponse(request, env);
}
