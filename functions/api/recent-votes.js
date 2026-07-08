import { handleEndpointError, jsonResponse, optionsResponse } from "../_lib/http.js";
import { fetchRecentVotes } from "../_lib/supabase.js";

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const recentVotes = await fetchRecentVotes(env, url.searchParams.get("limit") || 10);
    return jsonResponse(request, { recentVotes }, {}, env);
  } catch (error) {
    return handleEndpointError(request, error, env);
  }
}

export function onRequestOptions({ request, env }) {
  return optionsResponse(request, env);
}
