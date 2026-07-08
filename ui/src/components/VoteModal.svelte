<script>
  import { X } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";
  import Turnstile from "./Turnstile.svelte";
  import { getProposalTitle } from "../lib/format.js";

  export let selectedProposals = [];
  export let prefillEmail = "";
  export let loading = false;
  export let error = "";
  export let siteKey = "";

  const dispatch = createEventDispatcher();

  let name = "";
  let email = "";
  let turnstileToken = "";
  let resetKey = 0;

  $: if (prefillEmail && !email) email = prefillEmail;
  $: canSubmit = name.trim() && email.trim() && turnstileToken && !loading;

  function submit() {
    if (!canSubmit) return;
    blurActiveField();
    dispatch("submit", {
      name,
      email,
      turnstileToken,
    });
  }

  function blurActiveField() {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  export function resetTurnstile() {
    turnstileToken = "";
    resetKey += 1;
  }
</script>

<div class="modal-backdrop" role="presentation">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="vote-title" data-testid="vote-modal">
    <div class="modal-head">
      <div class="modal-title" id="vote-title">Registra tu voto</div>
      <button class="icon-button" type="button" aria-label="Cerrar" on:click={() => dispatch("close")}>
        <X size={18} />
      </button>
    </div>

    <div class="selected-grid">
      {#each selectedProposals as proposal}
        <div class="mini-card">
          <div class="mini-thumb">
            {#if proposal.coverImage?.url}
              <img src={proposal.coverImage.url} alt="" />
            {:else}
              <span>{getProposalTitle(proposal).charAt(0)}</span>
            {/if}
          </div>
          <div>
            <strong>{getProposalTitle(proposal)}</strong>
            <small>{proposal.team}</small>
          </div>
        </div>
      {/each}
    </div>

    <label class="form-label" for="name">Nombre</label>
    <input id="name" class="input" bind:value={name} placeholder="Tu nombre" autocomplete="given-name" data-testid="vote-name" />

    <label class="form-label" for="email">Correo electrónico</label>
    <input
      id="email"
      class="input"
      bind:value={email}
      placeholder="tu@correo.com"
      autocomplete="email"
      inputmode="email"
      data-testid="vote-email"
    />

    <Turnstile
      siteKey={siteKey}
      resetKey={resetKey}
      on:verified={(event) => (turnstileToken = event.detail)}
      on:expired={() => (turnstileToken = "")}
      on:error={() => (turnstileToken = "")}
    />

    {#if error}
      <p class="error-text" data-testid="vote-error">{error}</p>
    {/if}

    <div class="field-help">Tu correo nos ayuda a evitar votos repetidos. No lo vamos a publicar ni compartir.</div>

    <button class="primary-cta" type="button" disabled={!canSubmit} on:click={submit} data-testid="submit-vote">
      {loading ? "Registrando..." : "Votar"}
    </button>
  </div>
</div>

<style>
  .selected-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 16px;
  }

  .mini-card {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    background: var(--muna-soft);
    border: 1.5px solid rgba(32, 28, 24, 0.15);
    border-radius: 12px;
    padding: 6px 8px;
  }

  .mini-thumb {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
    background: #3a352f;
    color: var(--muna-yellow);
    display: grid;
    place-items: center;
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
  }

  .mini-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .mini-card div:last-child {
    min-width: 0;
    display: grid;
    gap: 1px;
  }

  .mini-card strong,
  .mini-card small {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mini-card strong {
    font-size: 11.5px;
  }

  .mini-card small {
    color: rgba(32, 28, 24, 0.58);
    font-weight: 600;
    font-size: 10px;
  }
</style>
