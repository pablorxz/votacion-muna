import { handleEndpointError, jsonResponse, optionsResponse, readJsonBody } from "../_lib/http.js";
import { getResultsPayload } from "../_lib/results.js";
import { mapSupabaseError, submitVote } from "../_lib/supabase.js";
import { verifyTurnstile } from "../_lib/turnstile.js";
import { getClientIp, hashSignal, validateVoteBody } from "../_lib/vote-validation.js";

export async function onRequestPost({ request, env }) {
  try {
    const body = await readJsonBody(request);
    const vote = validateVoteBody(body);
    const clientIp = getClientIp(request);
    const turnstile = await verifyTurnstile(env, vote.turnstileToken, clientIp);

    const [ipHash, userAgentHash, clientFingerprintHash] = await Promise.all([
      hashSignal(clientIp, env),
      hashSignal(request.headers.get("user-agent") || "", env),
      hashSignal(vote.clientFingerprint, env),
    ]);

    const submitResult = await submitVote(env, {
      p_voter_name: vote.name,
      p_email: vote.email,
      p_proposal_1_id: vote.proposalIds[0],
      p_proposal_2_id: vote.proposalIds[1],
      p_consent: vote.consent,
      p_ip_hash: ipHash,
      p_user_agent_hash: userAgentHash,
      p_client_fingerprint_hash: clientFingerprintHash,
      p_metadata: {
        source: "cloudflare_pages_function",
        turnstileVerified: turnstile.enabled,
      },
    });

    const results = await getResultsPayload(env, {
      unlocked: true,
      selectedProposalIds: vote.proposalIds,
    });

    return jsonResponse(request, {
      ok: true,
      firstNamePublic: submitResult?.first_name_public ?? null,
      totalVotes: submitResult?.total_votes ?? results.totalVotes,
      selectedProposalIds: vote.proposalIds,
      ...results,
    }, {}, env);
  } catch (error) {
    return handleEndpointError(request, mapSupabaseError(error), env);
  }
}

export function onRequestOptions({ request, env }) {
  return optionsResponse(request, env);
}
