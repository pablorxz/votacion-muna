<script>
  import { Check, Heart } from "@lucide/svelte";
  import { createEventDispatcher } from "svelte";
  import { getProjectBadge, getProposalTitle, hasProposalImages, imageSlides } from "../lib/format.js";

  export let proposal;
  export let selected = false;
  export let disabled = false;

  const dispatch = createEventDispatcher();

  let carousel;
  let isNearViewport = false;
  let isInViewport = false;
  let activeIndex = 0;
  let loadedImageIndexes = [];
  $: slides = imageSlides(proposal);
  $: title = getProposalTitle(proposal);
  $: badge = getProjectBadge(proposal);
  $: hasImages = hasProposalImages(proposal);
  $: nextPreloadIndexes = getPreloadImageIndexes(slides, activeIndex, isNearViewport, isInViewport);
  $: if (nextPreloadIndexes.length) {
    const mergedImageIndexes = mergeIndexes(loadedImageIndexes, nextPreloadIndexes);
    if (mergedImageIndexes !== loadedImageIndexes) {
      loadedImageIndexes = mergedImageIndexes;
    }
  }

  function toggle() {
    if (!disabled || selected) {
      dispatch("toggle", proposal.id);
    }
  }

  function goTo(index) {
    activeIndex = Math.max(0, Math.min(index, slides.length - 1));
    if (carousel) {
      carousel.scrollTo({ left: activeIndex * carousel.clientWidth, behavior: "auto" });
    }
  }

  function handleScroll() {
    if (!carousel) return;
    activeIndex = Math.round(carousel.scrollLeft / Math.max(1, carousel.clientWidth));
  }

  function getPreloadImageIndexes(items, active, nearViewport, inViewport) {
    if (!nearViewport) return [];

    const indexes = [];
    if (items[active]?.type === "image") {
      indexes.push(active);
    }

    if (inViewport) {
      const nextImageIndex = findNextImageIndex(items, active);
      if (nextImageIndex !== -1) indexes.push(nextImageIndex);
    }

    return indexes;
  }

  function findNextImageIndex(items, active) {
    for (let index = active + 1; index < items.length; index += 1) {
      if (items[index]?.type === "image") return index;
    }
    return -1;
  }

  function mergeIndexes(current, next) {
    const merged = [...new Set([...current, ...next])].sort((a, b) => a - b);
    if (merged.length === current.length && merged.every((value, index) => value === current[index])) {
      return current;
    }
    return merged;
  }

  function loadNearViewport(node) {
    if (typeof IntersectionObserver === "undefined") {
      isNearViewport = true;
      isInViewport = true;
      return {};
    }

    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          isNearViewport = true;
          nearObserver.disconnect();
        }
      },
      {
        rootMargin: "520px 0px",
        threshold: 0.01,
      },
    );
    const viewportObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          isInViewport = true;
          viewportObserver.disconnect();
        }
      },
      {
        threshold: 0.01,
      },
    );

    nearObserver.observe(node);
    viewportObserver.observe(node);

    return {
      destroy() {
        nearObserver.disconnect();
        viewportObserver.disconnect();
      },
    };
  }
</script>

<article
  use:loadNearViewport
  class:selected
  class:disabled={!selected && disabled}
  class="project-card"
  data-testid="project-card"
  data-project-id={proposal.id}
  data-has-images={hasImages}
>
  {#if selected}
    <div class="selected-mark" aria-label="Seleccionado">
      <Check size={20} strokeWidth={3} />
    </div>
  {/if}

  <div class="badge">{badge}</div>

  <div class="carousel-wrap">
    <div
      bind:this={carousel}
      class="carousel"
      on:scroll={handleScroll}
      aria-label={`Imágenes de ${title}`}
      data-testid={`carousel-${proposal.id}`}
    >
      {#each slides as slide, index}
        <div class="slide">
          {#if slide.type === "image"}
            {#if loadedImageIndexes.includes(index)}
              <img src={slide.src} alt={slide.alt} loading="lazy" decoding="async" />
            {:else}
              <div class="image-placeholder" aria-hidden="true"></div>
            {/if}
            {#if slide.credit}
              <div class="credit">{slide.credit}</div>
            {/if}
          {:else}
            <div class="info-slide">
              <div class="info-label">Sobre el equipo</div>
              <p>{slide.text}</p>
            </div>
          {/if}
        </div>
      {/each}
    </div>

    {#if slides.length > 1 && activeIndex > 0}
      <button class="arrow left" type="button" aria-label="Imagen anterior" on:click={() => goTo(activeIndex - 1)}>
        <svg width="18" height="30" viewBox="0 0 14 22" aria-hidden="true">
          <polyline points="11,2 3,11 11,20" fill="none" stroke="#201C18" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"></polyline>
          <polyline points="11,2 3,11 11,20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
        </svg>
      </button>
    {/if}
    {#if slides.length > 1 && activeIndex < slides.length - 1}
      <button class="arrow right" type="button" aria-label="Imagen siguiente" on:click={() => goTo(activeIndex + 1)}>
        <svg width="18" height="30" viewBox="0 0 14 22" aria-hidden="true">
          <polyline points="3,2 11,11 3,20" fill="none" stroke="#201C18" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"></polyline>
          <polyline points="3,2 11,11 3,20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
        </svg>
      </button>
    {/if}
  </div>

  {#if slides.length > 1}
    <div class="dots" aria-label="Navegación del carrusel">
      {#each slides as _, index}
        <button
          type="button"
          class:active={index === activeIndex}
          aria-label={`Ir a imagen ${index + 1}`}
          on:click={() => goTo(index)}
          data-testid={`carousel-dot-${proposal.id}-${index}`}
        ></button>
      {/each}
    </div>
  {/if}

  <div class="content-row">
    <div class="copy">
      <h3>{title}</h3>
      <div class="team">{proposal.team}</div>
      <p>{proposal.shortDescription || "Propuesta seleccionada para la votación ciudadana."}</p>
    </div>

    <button
      type="button"
      class="vote-button"
      class:is-selected={selected}
      disabled={!selected && disabled}
      on:click={toggle}
      aria-pressed={selected}
      data-testid={`select-${proposal.id}`}
    >
      <Heart size={21} fill={selected ? "currentColor" : "none"} />
      <span>{selected ? "Seleccionado" : disabled ? "Ya elegiste 2" : "Elegir este"}</span>
      {#if selected}<small>Toca para quitarlo</small>{/if}
    </button>
  </div>
</article>

<style>
  .project-card {
    border: 2.5px solid var(--muna-ink);
    border-radius: 20px;
    background: #fff;
    margin-bottom: 22px;
    overflow: hidden;
    box-shadow: 5px 5px 0 rgba(32, 28, 24, 0.9);
    position: relative;
    transition:
      border-color 0.15s ease,
      opacity 0.15s ease;
  }

  .project-card.selected {
    border-color: var(--muna-success);
    border-width: 3px;
  }

  .project-card.disabled {
    opacity: 0.72;
  }

  .selected-mark {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 5;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--muna-success);
    border: 2.5px solid var(--muna-ink);
    color: #fff;
    display: grid;
    place-items: center;
  }

  .badge {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 5;
    background: var(--muna-yellow);
    color: var(--muna-ink);
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 10.5px;
    padding: 4px 9px;
    border-radius: 20px;
    border: 1.5px solid var(--muna-ink);
  }

  .carousel-wrap {
    position: relative;
  }

  .carousel {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    aspect-ratio: 4 / 3;
    background: var(--muna-soft);
    scrollbar-width: none;
  }

  .carousel::-webkit-scrollbar {
    display: none;
  }

  .slide {
    flex: 0 0 100%;
    scroll-snap-align: start;
    position: relative;
  }

  .slide img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .image-placeholder {
    width: 100%;
    height: 100%;
    background:
      linear-gradient(135deg, rgba(255, 201, 60, 0.18), rgba(20, 99, 86, 0.12)),
      var(--muna-soft);
  }

  .credit {
    position: absolute;
    left: 8px;
    bottom: 8px;
    max-width: calc(100% - 16px);
    color: #fff;
    background: rgba(32, 28, 24, 0.72);
    font-weight: 700;
    font-size: 10px;
    border-radius: 8px;
    padding: 4px 7px;
  }

  .info-slide {
    width: 100%;
    height: 100%;
    background: var(--muna-secondary);
    color: var(--muna-paper);
    padding: 20px 58px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .info-label {
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    opacity: 0.78;
    margin-bottom: 8px;
  }

  .info-slide p {
    font-weight: 500;
    font-size: 13.5px;
    line-height: 1.55;
    margin: 0;
  }

  .arrow {
    position: absolute;
    top: calc(50% - 24px);
    width: 34px;
    height: 48px;
    border: 0;
    background: transparent;
    color: var(--muna-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.72;
    filter: drop-shadow(0 2px 4px rgba(32, 28, 24, 0.34));
    transition: opacity 0.15s ease;
  }

  .arrow:hover,
  .arrow:focus-visible {
    opacity: 0.96;
  }

  .arrow.left {
    left: 8px;
  }

  .arrow.right {
    right: 8px;
  }

  .dots {
    display: flex;
    justify-content: center;
    gap: 6px;
    padding: 9px 0 3px;
  }

  .dots button {
    width: 7px;
    height: 7px;
    border-radius: 5px;
    border: 1.5px solid var(--muna-ink);
    background: #fff;
    padding: 0;
    cursor: pointer;
    transition: width 0.15s ease;
  }

  .dots button.active {
    width: 18px;
    background: var(--muna-accent);
  }

  .content-row {
    padding: 14px 16px 16px;
    display: flex;
    gap: 10px;
    align-items: stretch;
  }

  .copy {
    flex: 1;
    min-width: 0;
  }

  h3 {
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 600;
    font-size: 17px;
    margin: 0 0 2px;
  }

  .team {
    color: var(--muna-secondary);
    font-weight: 700;
    font-size: 12.5px;
    margin-bottom: 8px;
  }

  p {
    color: rgba(32, 28, 24, 0.76);
    font-weight: 500;
    font-size: 13.5px;
    line-height: 1.5;
    margin: 0;
  }

  .vote-button {
    width: 96px;
    height: 76px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: 2.5px solid var(--muna-ink);
    border-radius: 12px;
    padding: 8px 6px;
    font-family: Fredoka, system-ui, sans-serif;
    font-weight: 700;
    font-size: 13px;
    text-align: center;
    cursor: pointer;
    background: var(--muna-yellow);
    color: var(--muna-ink);
  }

  .vote-button:disabled {
    background: var(--muna-soft);
    color: rgba(32, 28, 24, 0.42);
    cursor: not-allowed;
  }

  .vote-button.is-selected {
    background: var(--muna-success);
    color: #fff;
  }

  .vote-button span {
    line-height: 1.05;
  }

  .vote-button small {
    font-family: "Plus Jakarta Sans", system-ui, sans-serif;
    font-weight: 700;
    font-size: 10px;
    opacity: 0.82;
    line-height: 1.05;
  }

  @media (max-width: 380px) {
    .info-slide {
      padding-inline: 62px;
    }

    .info-slide p {
      font-size: 12.8px;
      line-height: 1.48;
    }
  }
</style>
