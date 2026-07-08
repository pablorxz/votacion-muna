<script>
  import { X } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";

  export let loading = false;
  export let notice = "";
  export let error = "";

  const dispatch = createEventDispatcher();
  let email = "";

  function submit() {
    if (!email.trim() || loading) return;
    blurActiveField();
    dispatch("submit", email);
  }

  function blurActiveField() {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }
</script>

<div class="modal-backdrop" role="presentation">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="check-title" data-testid="check-modal">
    <div class="modal-head">
      <div class="modal-title" id="check-title">¿Ya votaste?</div>
      <button class="icon-button" type="button" aria-label="Cerrar" on:click={() => dispatch("close")}>
        <X size={18} />
      </button>
    </div>

    <div class="field-help">Escribe el correo con el que votaste para ver el ranking desbloqueado.</div>

    <label class="form-label" for="check-email">Correo electrónico</label>
    <input
      id="check-email"
      class="input"
      bind:value={email}
      placeholder="tu@correo.com"
      autocomplete="email"
      inputmode="email"
      data-testid="check-email"
    />

    {#if notice}
      <div class="notice" data-testid="check-notice">{notice}</div>
    {/if}
    {#if error}
      <p class="error-text">{error}</p>
    {/if}

    <button class="secondary-cta" type="button" disabled={!email.trim() || loading} on:click={submit} data-testid="submit-check">
      {loading ? "Revisando..." : "Ver ranking"}
    </button>
  </div>
</div>
