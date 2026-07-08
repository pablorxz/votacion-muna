import { handleEndpointError, jsonResponse, optionsResponse, readJsonBody } from "../_lib/http.js";
import { getResultsPayload } from "../_lib/results.js";
import { fetchVoteByEmail, mapSupabaseError } from "../_lib/supabase.js";
import { validateEmailBody } from "../_lib/vote-validation.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await readJsonBody(request);
    const { email } = validateEmailBody(body);
    const vote = await fetchVoteByEmail(env, email);

    if (!vote.hasVoted) {
      return jsonResponse(request, {
        hasVoted: false,
        message: "No encontramos un voto con este correo. Elige tus dos favoritos para desbloquear el ranking.",
      }, {}, env);
    }

    return jsonResponse(request, {
      hasVoted: true,
      selectedProposalIds: vote.proposalIds,
      ...(await getResultsPayload(env, { unlocked: true, selectedProposalIds: vote.proposalIds })),
    }, {}, env);
  } catch (error) {
    return handleEndpointError(request, mapSupabaseError(error), env);
  }
}

export function onRequestOptions({ request, env }) {
  return optionsResponse(request, env);
}
