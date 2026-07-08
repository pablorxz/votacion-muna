import { fetchCampaign, fetchResults, fetchTotalVotes } from "./supabase.js";

export async function getResultsPayload(env, { unlocked = false, selectedProposalIds = [] } = {}) {
  const [campaign, total, results] = await Promise.all([fetchCampaign(env), fetchTotalVotes(env), fetchResults(env)]);

  const selectedPositions = selectedProposalIds.map((proposalId) => {
    const result = results.find((row) => row.proposalId === proposalId);
    return {
      proposalId,
      resultPosition: result?.resultPosition ?? null,
      selectionCount: result?.selectionCount ?? null,
    };
  });

  if (!unlocked && !campaign.isVotingClosed) {
    return {
      unlocked: false,
      campaign,
      totalVotes: total.totalVotes,
      updatedAt: total.updatedAt,
      top3: results.slice(0, 3).map((row) => ({
        resultPosition: row.resultPosition,
        selectionCount: row.selectionCount,
      })),
    };
  }

  return {
    unlocked: true,
    campaign,
    totalVotes: total.totalVotes,
    updatedAt: total.updatedAt,
    results,
    top3: results.slice(0, 3),
    selectedPositions,
  };
}
