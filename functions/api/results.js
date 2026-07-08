import { handleEndpointError, jsonResponse, optionsResponse } from "../_lib/http.js";
import { getResultsPayload } from "../_lib/results.js";

export async function onRequestGet({ request, env }) {
  try {
    const payload = await getResultsPayload(env, { unlocked: false });
    return jsonResponse(request, payload, {}, env);
  } catch (error) {
    return handleEndpointError(request, error, env);
  }
}

export function onRequestOptions({ request, env }) {
  return optionsResponse(request, env);
}
