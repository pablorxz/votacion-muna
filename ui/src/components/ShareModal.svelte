<script>
  import { Copy, Download, Share2, X } from "@lucide/svelte";
  import { createEventDispatcher, onMount } from "svelte";
  import { generateShareImage } from "../lib/share-image.js";

  export let name = "";
  export let favorites = [];
  export let selectedPositions = [];

  const dispatch = createEventDispatcher();
  let imageUrl = "";
  let imageBlob = null;
  let imageFilename = "nuestro-muna.jpg";
  let imageMimeType = "image/jpeg";
  let copyText = "Copiar enlace";
  let error = "";

  onMount(async () => {
    try {
      const generated = await generateShareImage({ name, favorites, selectedPositions });
      imageUrl = generated.dataUrl;
      imageBlob = generated.blob;
      imageFilename = generated.filename || imageFilename;
      imageMimeType = generated.mimeType || imageMimeType;
    } catch {
      error = "No pudimos generar la imagen.";
    }
  });

  async function nativeShare() {
    if (!navigator.share) return;
    if (imageBlob && navigator.canShare) {
      const file = new File([imageBlob], imageFilename, { type: imageMimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Nuestro MuNa",
          text: "Ya voté por el nuevo Museo Nacional del Ecuador que quiero.",
        }).catch(() => {});
        return;
      }
    }
    await navigator.share({
      title: "Nuestro MuNa",
      text: "Ya voté por el nuevo Museo Nacional del Ecuador que quiero.",
      url: "https://nuestromuna.com",
    }).catch(() => {});
  }

  function downloadImage() {
    if (!imageUrl) return;
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = imageFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function copyLink() {
    await navigator.clipboard?.writeText("https://nuestromuna.com").catch(() => {});
    copyText = "Enlace copiado";
    setTimeout(() => {
      copyText = "Copiar enlace";
    }, 1500);
  }
</script>

<div class="modal-backdrop" role="presentation">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="share-title" data-testid="share-modal">
    <div class="modal-head">
      <div class="modal-title" id="share-title">Comparte tu voto</div>
      <button class="icon-button" type="button" aria-label="Cerrar" on:click={() => dispatch("close")}>
        <X size={18} />
      </button>
    </div>

    <div class="story-preview" data-testid="share-preview">
      {#if imageUrl}
        <img src={imageUrl} alt="Imagen para compartir" />
      {:else if error}
        <div>{error}</div>
      {:else}
        <div>Generando imagen...</div>
      {/if}
    </div>

    <div class="share-actions">
      <button class="primary-cta native" type="button" on:click={nativeShare} disabled={!imageUrl} data-testid="native-share">
        <Share2 size={18} />
        Compartir
      </button>
      <button class="ghost-cta" type="button" on:click={downloadImage} disabled={!imageUrl} data-testid="download-share">
        <Download size={17} />
        Descargar
      </button>
      <button class="ghost-cta" type="button" on:click={copyLink} data-testid="copy-share">
        <Copy size={17} />
        {copyText}
      </button>
    </div>
  </div>
</div>

<style>
  .story-preview {
    width: min(50%, 180px);
    border: 2.5px solid var(--muna-ink);
    border-radius: 18px;
    overflow: hidden;
    margin: 0 auto 18px;
    background: var(--muna-ink);
    aspect-ratio: 9 / 16;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255, 248, 238, 0.68);
    font-weight: 700;
    text-align: center;
  }

  .story-preview img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }

  .share-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .share-actions button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .share-actions .native {
    grid-column: 1 / 3;
  }
</style>
