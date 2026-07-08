<script>
  import { onMount, tick } from "svelte";
  import CheckVoteModal from "./components/CheckVoteModal.svelte";
  import ProjectCard from "./components/ProjectCard.svelte";
  import ResultsPanel from "./components/ResultsPanel.svelte";
  import SelectionBar from "./components/SelectionBar.svelte";
  import ShareModal from "./components/ShareModal.svelte";
  import VoteModal from "./components/VoteModal.svelte";
  import { checkVote, getProposals, getRecentVotes, getResults, submitVote } from "./lib/api.js";
  import { firstName, formatNumber, getProposalTitle, orderProposalsForVoting } from "./lib/format.js";

  const siteKey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY || "";

  let loading = true;
  let loadError = "";
  let campaign = {};
  let proposals = [];
  let proposalOrder = [];
  let totalVotes = 0;
  let previewTop3 = [];
  let results = [];
  let selectedPositions = [];
  let recentVotes = [];
  let selectedIds = [];
  let votedName = "";
  let votedEmail = "";
  let hasVoted = false;
  let showVoteModal = false;
  let showCheckModal = false;
  let showShareModal = false;
  let voteError = "";
  let checkError = "";
  let checkNotice = "";
  let submittingVote = false;
  let checkingVote = false;
  let prefillEmail = "";
  let cardsAnchor;
  let voteModalRef;
  let now = Date.now();
  let showConfetti = false;
  let refreshingLiveData = false;

  $: orderedProposals = proposalOrder.map((id) => proposals.find((proposal) => proposal.id === id)).filter(Boolean);
  $: selectedProposals = selectedIds.map((id) => proposals.find((proposal) => proposal.id === id)).filter(Boolean);
  $: selectedCount = selectedIds.length;
  $: votingClosed = Boolean(campaign?.isVotingClosed);
  $: votingOpen = campaign?.isVotingOpen !== false && !votingClosed;
  $: countdown = getCountdown(campaign?.votingClosesAt, now);
  $: topTicker = formatRecentVote(recentVotes[0], now);
  $: totalVotesText =
    Number(totalVotes) === 1 ? "1 persona ya votó" : `${formatNumber(totalVotes)} personas ya votaron`;
  $: shareFavorites = selectedIds.map((id) => proposals.find((proposal) => proposal.id === id)).filter(Boolean);

  onMount(() => {
    let stopped = false;
    let liveTimer;
    const clockTimer = setInterval(() => {
      now = Date.now();
    }, 1000);

    loadInitial().then(() => {
      if (stopped) return;
      liveTimer = setInterval(refreshLiveData, 6000);
    });

    return () => {
      stopped = true;
      clearInterval(clockTimer);
      clearInterval(liveTimer);
    };
  });

  async function loadInitial() {
    loading = true;
    loadError = "";
    try {
      const [proposalPayload, resultPayload, recentPayload] = await Promise.all([
        getProposals(),
        getResults(),
        getRecentVotes(10),
      ]);

      campaign = proposalPayload.campaign || resultPayload.campaign || {};
      proposals = proposalPayload.proposals || [];
      proposalOrder = orderProposalsForVoting(proposals).map((proposal) => proposal.id);
      totalVotes = proposalPayload.totalVotes ?? resultPayload.totalVotes ?? 0;
      previewTop3 = resultPayload.top3 || [];
      results = resultPayload.unlocked ? resultPayload.results || [] : [];
      recentVotes = recentPayload.recentVotes || [];

      const saved = readSavedVote();
      if (saved?.hasVoted) {
        hasVoted = true;
        votedName = saved.name || "";
        votedEmail = saved.email || "";
        selectedIds = saved.selectedIds || [];
        const checked = await checkVote(votedEmail).catch(() => null);
        if (checked?.hasVoted) unlockFromPayload(checked);
      }
    } catch (error) {
      loadError = error.message || "No pudimos cargar la votación.";
    } finally {
      loading = false;
    }
  }

  function toggleSelection(id) {
    if (!votingOpen || hasVoted) return;
    if (selectedIds.includes(id)) {
      selectedIds = selectedIds.filter((selectedId) => selectedId !== id);
      return;
    }
    if (selectedIds.length >= 2) return;
    selectedIds = [...selectedIds, id];
  }

  async function openVote() {
    if (selectedIds.length !== 2) return;
    voteError = "";
    showVoteModal = true;
    await tick();
  }

  async function handleVote(event) {
    submittingVote = true;
    voteError = "";
    try {
      const payload = await submitVote({
        name: event.detail.name,
        email: event.detail.email,
        proposalIds: selectedIds,
        consent: true,
        turnstileToken: event.detail.turnstileToken,
      });

      votedName = event.detail.name;
      votedEmail = event.detail.email.trim().toLowerCase();
      hasVoted = true;
      showVoteModal = false;
      unlockFromPayload(payload);
      saveVote();
      recentVotes = [
        {
          id: `local-${Date.now()}`,
          firstNamePublic: firstName(votedName),
          createdAt: new Date().toISOString(),
          message: `${firstName(votedName)} acaba de votar`,
        },
        ...recentVotes,
      ].slice(0, 10);
      showConfetti = true;
      setTimeout(() => {
        showConfetti = false;
      }, 2200);
      await scrollToPageTop();
    } catch (error) {
      voteError = error.message || "No pudimos registrar el voto.";
      voteModalRef?.resetTurnstile?.();
    } finally {
      submittingVote = false;
    }
  }

  async function handleCheck(event) {
    checkingVote = true;
    checkError = "";
    checkNotice = "";
    try {
      const email = event.detail.trim().toLowerCase();
      const payload = await checkVote(email);
      if (!payload.hasVoted) {
        checkNotice = payload.message;
        prefillEmail = email;
        return;
      }
      votedEmail = email;
      hasVoted = true;
      showCheckModal = false;
      unlockFromPayload(payload);
      saveVote();
      await scrollToPageTop();
    } catch (error) {
      checkError = error.message || "No pudimos revisar ese correo.";
    } finally {
      checkingVote = false;
    }
  }

  function unlockFromPayload(payload) {
    totalVotes = payload.totalVotes ?? totalVotes;
    results = payload.results || results;
    previewTop3 = payload.top3 || previewTop3;
    selectedPositions = payload.selectedPositions || selectedPositions;
    if (Array.isArray(payload.selectedProposalIds) && payload.selectedProposalIds.length) {
      selectedIds = payload.selectedProposalIds;
    }
  }

  async function scrollToPageTop() {
    await tick();
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    });
  }

  async function refreshLiveData() {
    if (loading || refreshingLiveData) return;

    refreshingLiveData = true;
    try {
      const resultRequest = hasVoted && votedEmail ? checkVote(votedEmail) : getResults();
      const [resultPayload, recentPayload] = await Promise.allSettled([resultRequest, getRecentVotes(10)]);

      if (resultPayload.status === "fulfilled") {
        const payload = resultPayload.value;
        campaign = payload.campaign || campaign;
        totalVotes = payload.totalVotes ?? totalVotes;

        if (payload.hasVoted || payload.unlocked || votingClosed) {
          unlockFromPayload(payload);
        } else {
          previewTop3 = payload.top3 || previewTop3;
        }
      }

      if (recentPayload.status === "fulfilled") {
        recentVotes = recentPayload.value.recentVotes || recentVotes;
      }
    } finally {
      refreshingLiveData = false;
    }
  }

  function saveVote() {
    try {
      localStorage.setItem(
        "nuestro-muna-vote",
        JSON.stringify({
          hasVoted,
          name: votedName,
          email: votedEmail,
          selectedIds,
        }),
      );
    } catch {
      // localStorage is only a convenience for returning visitors.
    }
  }

  function readSavedVote() {
    try {
      return JSON.parse(localStorage.getItem("nuestro-muna-vote") || "null");
    } catch {
      return null;
    }
  }

  async function returnToStart() {
    hasVoted = false;
    selectedIds = [];
    selectedPositions = [];
    votedName = "";
    votedEmail = "";
    showVoteModal = false;
    showCheckModal = false;
    showShareModal = false;
    voteError = "";
    checkError = "";
    checkNotice = "";

    try {
      localStorage.removeItem("nuestro-muna-vote");
    } catch {
      // If localStorage is unavailable, the in-memory reset is enough for this session.
    }

    await tick();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getCountdown(closeAt, currentTime) {
    if (!closeAt) {
      return { d: "--", h: "--", m: "--", s: "--", label: "Votación activa" };
    }
    const remaining = Math.max(0, new Date(closeAt).getTime() - currentTime);
    const d = Math.floor(remaining / 86400000);
    const h = Math.floor((remaining % 86400000) / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    const pad = (value) => String(value).padStart(2, "0");
    return { d: pad(d), h: pad(h), m: pad(m), s: pad(s), label: "La votación cierra en" };
  }

  function formatRecentVote(vote, currentTime) {
    if (!vote?.firstNamePublic) return "Aún no hay votos recientes";

    return `${vote.firstNamePublic} votó hace ${formatElapsed(vote.createdAt, currentTime)}`;
  }

  function formatElapsed(createdAt, currentTime) {
    const timestamp = createdAt ? new Date(createdAt).getTime() : NaN;
    if (!Number.isFinite(timestamp)) return "unos segundos";

    const elapsedSeconds = Math.max(1, Math.floor((currentTime - timestamp) / 1000));
    if (elapsedSeconds < 60) {
      return elapsedSeconds === 1 ? "1 segundo" : `${elapsedSeconds} segundos`;
    }

    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes < 60) {
      return elapsedMinutes === 1 ? "1 minuto" : `${elapsedMinutes} minutos`;
    }

    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) {
      return elapsedHours === 1 ? "1 hora" : `${elapsedHours} horas`;
    }

    const elapsedDays = Math.floor(elapsedHours / 24);
    return elapsedDays === 1 ? "1 día" : `${elapsedDays} días`;
  }

  function confettiPieces() {
    const colors = ["var(--muna-accent)", "var(--muna-yellow)", "var(--muna-secondary)", "var(--muna-ink)"];
    return Array.from({ length: 24 }).map((_, index) => ({
      left: `${(index * 4.2) % 100}%`,
      color: colors[index % colors.length],
      delay: `${(index % 6) * 0.08}s`,
      duration: `${1.4 + (index % 5) * 0.25}s`,
    }));
  }
</script>

<div class="app-shell">
  <main class="phone-frame">
    {#if showConfetti}
      <div class="confetti-layer" aria-hidden="true">
        {#each confettiPieces() as piece}
          <div
            class="confetti-piece"
            style={`left:${piece.left}; background:${piece.color}; animation-delay:${piece.delay}; animation-duration:${piece.duration};`}
          ></div>
        {/each}
      </div>
    {/if}

    <section class="hero">
      <div class="topline">
        <div class="brand">#nuestro<span>MuNa</span></div>
        {#if !hasVoted}
          <button class="link-button" type="button" on:click={() => (showCheckModal = true)} data-testid="already-voted">
            ¿Ya votaste?
          </button>
        {:else}
          <button class="link-button" type="button" on:click={returnToStart} data-testid="view-start">
            Ver inicio
          </button>
        {/if}
      </div>

      <h1>
        <div class="hero-main">Votación <span class="no-mark">NO</span> <span class="official-mark">oficial</span></div>
        {#if hasVoted}
          <div class="hero-sub">Gracias por dejar tu opinión</div>
        {:else}
          <div class="hero-sub">Elige el nuevo Museo Nacional del Ecuador</div>
        {/if}
      </h1>

      {#if !votingClosed}
        <div class="live-row">
          <div class="ticker-pill" data-testid="live-ticker">{topTicker}</div>
          <div class="muted-small" data-testid="total-votes">{totalVotesText}</div>
        </div>

        <div class="countdown" data-testid="countdown">
          <div class="countdown-label">{countdown.label}</div>
          <div class="time-grid">
            <div><div class="time-value">{countdown.d}</div><div class="time-unit">días</div></div>
            <div><div class="time-value">{countdown.h}</div><div class="time-unit">horas</div></div>
            <div><div class="time-value">{countdown.m}</div><div class="time-unit">min</div></div>
            <div><div class="time-value" style="color:var(--muna-accent)">{countdown.s}</div><div class="time-unit">seg</div></div>
          </div>
        </div>
      {/if}
    </section>

    {#if loading}
      <section class="panel" data-testid="loading">Cargando votación...</section>
    {:else if loadError}
      <section class="panel error-text">{loadError}</section>
    {:else}
      <ResultsPanel
        unlocked={hasVoted || votingClosed}
        preview={previewTop3}
        results={results}
        proposals={proposals}
        selectedIds={selectedIds}
        selectedPositions={selectedPositions}
        totalVotes={totalVotes}
        votingClosed={votingClosed}
      />

      {#if hasVoted || votingClosed}
        <div style="padding:0 20px 22px;">
          <button class="primary-cta" type="button" on:click={() => (showShareModal = true)} data-testid="open-share">
            Comparte para que más gente vote
          </button>
        </div>
      {:else}
        <div style="padding:0 20px 22px;">
          <button
            class="primary-cta"
            type="button"
            on:click={() => cardsAnchor?.scrollIntoView({ behavior: "smooth", block: "start" })}
            data-testid="scroll-to-projects"
          >
            Elige tus dos favoritos
          </button>
        </div>
      {/if}

      {#if votingClosed && !hasVoted}
        <div class="panel">
          <div class="section-title">Votación cerrada</div>
          <p class="field-help">Ya no se pueden registrar votos nuevos. Estos son los resultados finales.</p>
        </div>
      {/if}

      {#if votingOpen && !hasVoted}
        <section class="projects-section" bind:this={cardsAnchor}>
          <div class="projects-heading">
            <div class="section-title">{selectedCount === 0 ? "Selecciona dos opciones" : selectedCount === 1 ? "Seleccionado 1 de 2" : "Votar"}</div>
            <div class="muted-small">{orderedProposals.length} propuestas</div>
          </div>

          {#each orderedProposals as proposal}
            <ProjectCard
              {proposal}
              selected={selectedIds.includes(proposal.id)}
              disabled={selectedIds.length >= 2}
              on:toggle={(event) => toggleSelection(event.detail)}
            />
          {/each}
        </section>
      {/if}
    {/if}

    <div class="footer-note">
      Disclaimer legal-ish: cero relación con el concurso real.<br />
      El Ministerio de Cultura ni se ha enterado de esta página (todavía).<br /> <br />
      Made with ❤️ by <a href="https://instagram.com/pablorxz" target="_blank" rel="noreferrer">@pablorxz</a>
    </div>

    {#if votingOpen && !hasVoted}
      <SelectionBar
        selectedProposals={selectedProposals}
        on:remove={(event) => toggleSelection(event.detail)}
        on:submit={openVote}
      />
    {/if}

    {#if showVoteModal}
      <VoteModal
        bind:this={voteModalRef}
        selectedProposals={selectedProposals}
        prefillEmail={prefillEmail}
        loading={submittingVote}
        error={voteError}
        {siteKey}
        on:close={() => (showVoteModal = false)}
        on:submit={handleVote}
      />
    {/if}

    {#if showCheckModal}
      <CheckVoteModal
        loading={checkingVote}
        notice={checkNotice}
        error={checkError}
        on:close={() => (showCheckModal = false)}
        on:submit={handleCheck}
      />
    {/if}

    {#if showShareModal}
      <ShareModal
        name={votedName}
        favorites={shareFavorites}
        selectedPositions={selectedPositions}
        on:close={() => (showShareModal = false)}
      />
    {/if}
  </main>
</div>
