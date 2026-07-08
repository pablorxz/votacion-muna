<script>
  import { createEventDispatcher, onMount } from "svelte";

  export let siteKey = "";
  export let resetKey = 0;

  const dispatch = createEventDispatcher();
  let host;
  let widgetId = null;
  let lastResetKey = resetKey;

  $: devMode = !siteKey || import.meta.env.DEV || siteKey === "test";
  $: if (resetKey !== lastResetKey) {
    lastResetKey = resetKey;
    reset();
  }

  onMount(() => {
    if (devMode) {
      verifyDev();
      return;
    }
    renderTurnstile();
  });

  function verifyDev() {
    dispatch("verified", "dev-turnstile-token");
  }

  function reset() {
    if (devMode) {
      queueMicrotask(verifyDev);
      return;
    }
    if (window.turnstile && widgetId !== null) {
      window.turnstile.reset(widgetId);
    }
  }

  async function renderTurnstile() {
    await loadScript();
    widgetId = window.turnstile.render(host, {
      sitekey: siteKey,
      callback: (token) => dispatch("verified", token),
      "expired-callback": () => dispatch("expired"),
      "error-callback": () => dispatch("error"),
    });
  }

  function loadScript() {
    if (window.turnstile) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const existing = document.querySelector("script[data-turnstile]");
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
</script>

{#if !devMode}
  <div class="turnstile-box" data-testid="turnstile">
    <div bind:this={host}></div>
  </div>
{/if}

<style>
  .turnstile-box {
    margin: 8px 0 14px;
    min-height: 48px;
    display: flex;
    align-items: center;
  }
</style>
