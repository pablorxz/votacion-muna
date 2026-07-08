export function shuffle(items) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export function hasProposalImages(proposal) {
  return Boolean(proposal?.coverImage?.url || proposal?.images?.some((image) => image?.url));
}

export function orderProposalsForVoting(proposals) {
  const withImages = proposals.filter(hasProposalImages);
  const withoutImages = proposals.filter((proposal) => !hasProposalImages(proposal));
  return [...shuffle(withImages), ...shuffle(withoutImages)];
}

export function firstName(name) {
  return String(name || "").trim().replace(/\s+/g, " ").split(" ")[0] || "";
}

export function formatNumber(value) {
  return Number(value || 0).toLocaleString("es-EC");
}

export function ordinal(value) {
  return value ? `${value}.º` : "-";
}

export function getProposalTitle(proposal) {
  return proposal?.name || proposal?.team || "Propuesta";
}

export function getProjectBadge(proposal) {
  if (proposal?.officialRank === 1) return "Ganador";
  if (proposal?.officialRank === 2) return "2do lugar";
  if (proposal?.officialRank === 3) return "3er lugar";
  if (proposal?.officialStatus === "mencion_honor") return "Mención";
  if (proposal?.officialStatus === "finalista") return "Finalista";
  return "Etapa 1";
}

export function imageSlides(proposal) {
  const images = proposal?.images?.length
    ? proposal.images
    : proposal?.coverImage
      ? [proposal.coverImage]
      : [];

  return [
    ...images.map((image) => ({
      type: "image",
      src: image.url,
      alt: image.alt || getProposalTitle(proposal),
      credit: image.credit,
    })),
    {
      type: "info",
      text: proposal?.detail || proposal?.shortDescription || "Información ampliada pendiente de fuente pública.",
    },
  ];
}
