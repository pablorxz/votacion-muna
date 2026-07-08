<script>
  import { Lock } from "@lucide/svelte";
  import { formatNumber, getProposalTitle, ordinal } from "../lib/format.js";

  export let unlocked = false;
  export let preview = [];
  export let results = [];
  export let proposals = [];
  export let selectedIds = [];
  export let selectedPositions = [];
  export let totalVotes = 0;
  export let votingClosed = false;

  const medals = ["#FFC93C", "#E7E2D6", "#E3A15E"];

  $: top3 = unlocked ? results.slice(0, 3) : preview.slice(0, 3);
  $: visibleResults = buildVisibleResults(results.length ? results : top3, selectedIds);
  $: fallbackImages = proposals.slice(0, 3).map((proposal) => proposal.coverImage?.url || proposal.images?.[0]?.url || "");
  $: positions = selectedPositions
    .map((position) => position.resultPosition)
    .filter(Boolean)
    .sort((a, b) => a - b);
  $: favoritesMessage =
    positions.length >= 2
      ? `Tus favoritos van en ${ordinal(positions[0])} y ${ordinal(positions[1])} lugar.`
      : "Ranking desbloqueado.";

  function buildVisibleResults(source, forcedProposalIds) {
    const rows = [];
    const addRow = (row) => {
      if (!row || rows.some((item) => resultKey(item) === resultKey(row))) return;
      rows.push(row);
    };

    source.slice(0, 3).forEach(addRow);

    forcedProposalIds
      .map((proposalId) => source.find((row) => row.proposalId === proposalId))
      .filter(Boolean)
      .sort((a, b) => (a.resultPosition || 9999) - (b.resultPosition || 9999))
      .forEach(addRow);

    for (const row of source) {
      if (rows.length >= 5) break;
      addRow(row);
    }

    return rows.slice(0, 5);
  }

  function resultKey(item) {
    return item.proposalId || item.resultPosition || item.proposalName;
  }
</script>

<section class="panel" data-testid="results-panel">
  {#if unlocked || votingClosed}
    <div class="unlocked-head">
      <div>
        <div class="section-title">Ranking desbloqueado</div>
        <p>{favoritesMessage}</p>
      </div>
      <span>{formatNumber(totalVotes)} votos</span>
    </div>

    <div class="ranking-list">
      {#each visibleResults as item, index}
        <div class="ranking-row" data-testid="result-row" data-proposal-id={item.proposalId}>
          <div class="rank" style={`background:${medals[index] || "#EFE6D6"}`}>{item.resultPosition || index + 1}</div>
          <div class="result-thumb">
            {#if item.imageUrl}
              <img src={item.imageUrl} alt={item.proposalName || item.proposalId} />
            {:else}
              <span>{(item.proposalName || item.team || "?").charAt(0)}</span>
            {/if}
          </div>
          <div class="result-copy">
            <strong>{item.proposalName || item.proposalId}</strong>
            <span>{item.team}</span>
            <small>{formatNumber(item.selectionCount)} votos</small>
          </div>
          {#if selectedIds.includes(item.proposalId)}
            <div class="yours">tuyo</div>
          {/if}
        </div>
      {/each}
    </div>
  {:else}
    <div class="preview-head">
      <div class="section-title">Así va la votación</div>
      <div class="live-badge"><span></span>En vivo</div>
    </div>

    <div class="locked-grid" data-testid="locked-top3">
      {#each top3 as item, index}
        <div class="locked-card">
          {#if fallbackImages[index]}
            <img src={fallbackImages[index]} alt="" />
          {/if}
          <div class="lock-layer">
            <Lock size={22} />
          </div>
          <div class="locked-rank" style={`background:${medals[index] || "#EFE6D6"}`}>#{item.resultPosition || index + 1}</div>
          <div class="locked-count">{formatNumber(item.selectionCount)} votos</div>
        </div>
      {/each}
    </div>
    <div class="unlock-copy">Vota para desbloquear los resultados</div>
  {/if}
</section>

<style>
  .preview-head,
  .unlocked-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
  }

  .unlocked-head p {
    margin: 4px 0 0;
    color: var(--muna-secondary);
    font-weight: 600;
    font-size: 14px;
    line-height: 1.4;
  }

  .unlocked-head span {
    flex-shrink: 0;
    background: var(--muna-ink);
    color: #fff;
    border-radius: 9px;
    padding: 6px 9px;
    font-weight: 800;
    font-size: 12px;
  }

  .live-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    background: var(--muna-ink);
    color: #fff;
    padding: 5px 10px;
    border-radius: 8px;
    font-weight: 800;
    font-size: 12px;
    white-space: nowrap;
  }

  .live-badge span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--muna-success);
    animation: pulse 1.4s ease infinite;
  }

  .locked-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px;
  }

  .locked-card {
    position: relative;
    border: 2px solid var(--muna-ink);
    border-radius: 14px;
    overflow: hidden;
    aspect-ratio: 3 / 4;
    background: var(--muna-soft);
  }

  .locked-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: blur(9px) saturate(0.9);
    transform: scale(1.15);
  }

  .lock-layer {
    position: absolute;
    inset: 0;
    background: rgba(32, 28, 24, 0.28);
    color: var(--muna-yellow);
    display: grid;
    place-items: center;
  }

  .locked-rank {
    position: absolute;
    top: 6px;
    left: 6px;
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 11px;
    border: 1.5px solid var(--muna-ink);
    padding: 2px 7px;
    border-radius: 20px;
  }

  .locked-count {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: rgba(32, 28, 24, 0.72);
    color: #fff;
    font-weight: 800;
    font-size: 11px;
    text-align: center;
    padding: 5px 3px;
  }

  .unlock-copy {
    text-align: center;
    font-weight: 700;
    font-size: 12.5px;
    color: var(--muna-secondary);
    margin-top: 10px;
  }

  .ranking-list {
    display: grid;
    gap: 0;
  }

  .ranking-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1.5px dashed rgba(32, 28, 24, 0.25);
  }

  .rank {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 2px solid var(--muna-ink);
    display: grid;
    place-items: center;
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 15px;
    flex-shrink: 0;
  }

  .result-thumb {
    width: 60px;
    height: 60px;
    border-radius: 12px;
    border: 2px solid var(--muna-ink);
    overflow: hidden;
    background: var(--muna-soft);
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }

  .result-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .result-thumb span {
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    color: var(--muna-secondary);
  }

  .result-copy {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }

  .result-copy strong,
  .result-copy span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-copy strong {
    font-size: 14.5px;
  }

  .result-copy span {
    color: var(--muna-secondary);
    font-weight: 700;
    font-size: 12px;
  }

  .result-copy small {
    color: rgba(32, 28, 24, 0.58);
    font-weight: 600;
    font-size: 11.5px;
  }

  .yours {
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 10.5px;
    background: var(--muna-secondary);
    color: #fff;
    padding: 4px 8px;
    border-radius: 20px;
    flex-shrink: 0;
  }
</style>
