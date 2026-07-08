<script>
  import { createEventDispatcher } from "svelte";
  import { getProposalTitle } from "../lib/format.js";

  export let selectedProposals = [];

  const dispatch = createEventDispatcher();
  $: count = selectedProposals.length;
  $: ready = count === 2;
</script>

{#if count > 0}
  <div class="bar-spacer" aria-hidden="true"></div>
  <div class="selection-bar" data-testid="selection-bar">
    <div class="chips">
      {#each selectedProposals as proposal}
        <div class="chip">
          <div class="thumb">
            {#if proposal.coverImage?.url}
              <img src={proposal.coverImage.url} alt="" />
            {:else}
              <span>{getProposalTitle(proposal).charAt(0)}</span>
            {/if}
          </div>
          <span>{getProposalTitle(proposal)}</span>
          <button type="button" aria-label={`Quitar ${getProposalTitle(proposal)}`} on:click={() => dispatch("remove", proposal.id)}>x</button>
        </div>
      {/each}
      {#if count === 1}
        <div class="empty-slot">Elige uno más</div>
      {/if}
    </div>

    <button class="submit" type="button" disabled={!ready} on:click={() => dispatch("submit")} data-testid="open-vote">
      {ready ? "Votar" : `${count}/2`}
    </button>
  </div>
{/if}

<style>
  .bar-spacer {
    height: calc(88px + env(safe-area-inset-bottom, 0px));
  }

  .selection-bar {
    position: fixed;
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    left: 50%;
    transform: translateX(-50%);
    width: min(calc(100% - 32px), 448px);
    z-index: 60;
    background: var(--muna-ink);
    border-radius: 18px;
    padding: 9px 10px;
    box-shadow: none;
    filter: drop-shadow(0 10px 18px rgba(32, 28, 24, 0.26));
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .chips {
    display: flex;
    gap: 8px;
    flex: 1;
    overflow-x: auto;
    padding-right: 6px;
    scrollbar-width: none;
  }

  .chips::-webkit-scrollbar {
    display: none;
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    background: #34302a;
    border: 1.5px solid rgba(255, 248, 238, 0.22);
    border-radius: 14px;
    padding: 5px 8px 5px 5px;
    max-width: 164px;
  }

  .thumb {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    overflow: hidden;
    flex-shrink: 0;
    background: #4a4239;
    display: grid;
    place-items: center;
  }

  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .thumb span {
    color: var(--muna-yellow);
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
  }

  .chip > span {
    color: var(--muna-paper);
    font-weight: 800;
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 78px;
  }

  .chip button {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    border: 1.5px solid var(--muna-ink);
    font-weight: 800;
    font-size: 10px;
    display: grid;
    place-items: center;
    cursor: pointer;
    padding: 0;
    line-height: 1;
  }

  .empty-slot {
    flex-shrink: 0;
    padding: 0 12px;
    height: 46px;
    border-radius: 11px;
    border: 2px dashed rgba(255, 248, 238, 0.36);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 12px;
    color: rgba(255, 248, 238, 0.58);
    white-space: nowrap;
  }

  .submit {
    flex-shrink: 0;
    border: 0;
    border-radius: 12px;
    padding: 13px 20px;
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    cursor: pointer;
    background: var(--muna-accent);
    color: #fff8ee;
  }

  .submit:disabled {
    cursor: default;
    background: rgba(255, 248, 238, 0.15);
    color: rgba(255, 248, 238, 0.42);
  }
</style>
