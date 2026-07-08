const SOURCE_FINALISTS =
  "https://www.primicias.ec/entretenimiento/cultura/diseno-museo-nacional-ecuador-opciones-opinion-redes-sociales-127344/";
const SOURCE_WINNER =
  "https://www.primicias.ec/entretenimiento/cultura/nuevo-museo-nacional-ecuador-muna-quito-diseno-ganadores-concurso-127249/";
const SOURCE_OFFICIAL =
  "https://construccion.museonacional.gob.ec/resultados-etapa-1/";

const projects = [
  {
    id: "ecos-del-sol",
    name: "Ecos del Sol",
    team: "Campo Baeza + MAODA",
    status: "premiado",
    badge: "Primer lugar oficial",
    image:
      "https://imagenes.primicias.ec/files/main_image_832_468/uploads/2026/07/06/6a4bea443a79e.png",
    source: SOURCE_WINNER,
    summary:
      "Volumen sobrio concebido como contenedor del patrimonio nacional, con patios, luz y sombra como eje narrativo.",
  },
  {
    id: "mcma-mp-ea",
    name: "Sistema de barras y patios",
    team: "MCMA-MP-EA",
    status: "premiado",
    badge: "Segundo lugar oficial",
    image:
      "https://imagenes.primicias.ec/files/content_image_simple_709_395/uploads/2026/07/07/6a4d37323885d.jpeg",
    source: SOURCE_FINALISTS,
    summary:
      "Barras paralelas hacia La Carolina, patios de luz y sombra, piel de ladrillo y un Espacio Ecuador central.",
  },
  {
    id: "sanaa-a0-cpa-jhs",
    name: "Capas de tiempo y paisaje",
    team: "SANAA + A0-CPA-JHS",
    status: "premiado",
    badge: "Tercer lugar oficial",
    image:
      "https://imagenes.primicias.ec/files/content_image_simple_709_395/files/fp/uploads/2026/07/07/6a4d3b17d6ec2.r_d.548-390-6565.jpeg",
    source: SOURCE_FINALISTS,
    summary:
      "Capas superpuestas que conectan historia, cultura y paisaje mediante formas horizontales y vacios verticales.",
  },
  {
    id: "najas-isosaki",
    name: "Propuesta Najas - Isozaki",
    team: "Najas Arquitectos - Arata Isozaki",
    status: "destacado",
    badge: "Finalista destacado",
    image:
      "https://imagenes.primicias.ec/files/content_image_simple_709_395/uploads/2026/07/07/6a4d4059adf54.jpeg",
    source: SOURCE_FINALISTS,
    summary:
      "Propuesta difundida entre las alternativas que generaron conversacion publica despues del fallo.",
  },
  {
    id: "nieto-sobejano",
    name: "Propuesta NietoSobejano",
    team: "NietoSobejano RFS + Intemperie Studio + EMPTY + ARUP",
    status: "destacado",
    badge: "Finalista destacado",
    image:
      "https://imagenes.primicias.ec/files/content_image_simple_709_395/uploads/2026/07/07/6a4d411e87886.png",
    source: SOURCE_FINALISTS,
    summary:
      "Otra alternativa finalista citada en medios como parte del debate visual del nuevo museo.",
  },
  {
    id: "consorcio-norte-sur",
    name: "Consorcio Norte del Sur",
    team: "Consorcio Norte del Sur",
    status: "seleccionado",
    badge: "Seleccionado etapa 1",
    image:
      "https://imagenes.primicias.ec/files/main_image_832_468/uploads/2026/07/07/6a4d4193eafac.jpeg",
    source: SOURCE_OFFICIAL,
    summary:
      "Equipo incluido en la lista oficial de veinte seleccionados para la segunda etapa de la convocatoria.",
  },
  {
    id: "b720-lera",
    name: "B720 Arquitectura & LERA",
    team: "B720 Arquitectura & LERA",
    status: "seleccionado",
    badge: "Seleccionado etapa 1",
    image:
      "https://imagenes.primicias.ec/files/main_image_832_468/uploads/2026/07/07/6a4d4193eafac.jpeg",
    source: SOURCE_OFFICIAL,
    summary:
      "Equipo seleccionado en Etapa 1 y mencionado en cobertura periodistica sobre las propuestas.",
  },
];

const state = {
  selected: [],
  query: "",
  filter: "todos",
  vote: loadVote(),
};

const grid = document.querySelector("#project-grid");
const selectionList = document.querySelector("#selection-list");
const selectionCount = document.querySelector("#selection-count");
const submitButton = document.querySelector("#submit-vote");
const clearButton = document.querySelector("#clear-selection");
const voteNote = document.querySelector("#vote-note");
const searchInput = document.querySelector("#project-search");
const statusFilter = document.querySelector("#status-filter");
const shareSection = document.querySelector("#compartir");
const resultsGrid = document.querySelector("#results-grid");
const canvas = document.querySelector("#share-canvas");

document.addEventListener("DOMContentLoaded", () => {
  if (state.vote?.top?.length === 3) {
    state.selected = [...state.vote.top];
  }
  bindEvents();
  render();
});

function bindEvents() {
  searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderProjects();
  });

  statusFilter.addEventListener("change", (event) => {
    state.filter = event.target.value;
    renderProjects();
  });

  submitButton.addEventListener("click", submitVote);
  clearButton.addEventListener("click", () => {
    state.selected = [];
    state.vote = null;
    localStorage.removeItem("muna_vote");
    render();
  });

  document
    .querySelector("#download-share")
    .addEventListener("click", downloadShareImage);
  document
    .querySelector("#native-share")
    .addEventListener("click", nativeShareImage);
  document.querySelector("#copy-caption").addEventListener("click", copyCaption);
}

function render() {
  renderSelection();
  renderProjects();
  renderResults();
  shareSection.hidden = !state.vote;
}

function renderProjects() {
  const filtered = projects.filter((project) => {
    const matchesQuery = [project.name, project.team, project.badge, project.summary]
      .join(" ")
      .toLowerCase()
      .includes(state.query);
    const matchesFilter =
      state.filter === "todos" || project.status === state.filter;
    return matchesQuery && matchesFilter;
  });

  grid.innerHTML = filtered
    .map((project) => {
      const index = state.selected.indexOf(project.id);
      const selected = index >= 0;
      const locked = state.selected.length >= 3 && !selected;
      return `
        <article class="project-card">
          <div class="project-media">
            <img src="${project.image}" alt="Imagen de referencia: ${escapeHtml(project.name)}" loading="lazy" />
            <span class="status-pill">${escapeHtml(project.badge)}</span>
          </div>
          <div class="project-body">
            <div>
              <h3>${escapeHtml(project.name)}</h3>
              <div class="project-meta">${escapeHtml(project.team)}</div>
            </div>
            <p>${escapeHtml(project.summary)}</p>
            <div class="card-actions">
              <a class="source-link" href="${project.source}" target="_blank" rel="noreferrer">Fuente</a>
              <button class="select-button ${selected ? "selected" : ""}" type="button" data-id="${project.id}" ${locked ? "disabled" : ""}>
                ${selected ? `Puesto ${index + 1}` : "Elegir"}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".select-button").forEach((button) => {
    button.addEventListener("click", () => toggleProject(button.dataset.id));
  });
}

function renderSelection() {
  selectionCount.textContent = `${state.selected.length}/3`;
  submitButton.disabled = state.selected.length !== 3;
  submitButton.textContent = state.vote ? "Actualizar voto" : "Registrar voto";

  if (!state.selected.length) {
    selectionList.innerHTML = `
      <li class="selection-empty">
        Selecciona tres proyectos desde la galeria para armar tu ranking.
      </li>
    `;
    return;
  }

  selectionList.innerHTML = state.selected
    .map((id, index) => {
      const project = getProject(id);
      return `
        <li class="selection-item">
          <span class="rank">${index + 1}</span>
          <span>
            <strong>${escapeHtml(project.name)}</strong>
            <small>${escapeHtml(project.team)}</small>
          </span>
          <span class="mini-actions">
            <button class="icon-button" title="Subir" data-action="up" data-id="${project.id}" ${index === 0 ? "disabled" : ""}>↑</button>
            <button class="icon-button" title="Bajar" data-action="down" data-id="${project.id}" ${index === state.selected.length - 1 ? "disabled" : ""}>↓</button>
            <button class="icon-button" title="Quitar" data-action="remove" data-id="${project.id}">×</button>
          </span>
        </li>
      `;
    })
    .join("");

  selectionList.querySelectorAll("button[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      updateSelection(button.dataset.id, button.dataset.action);
    });
  });
}

function renderResults() {
  const scored = projects.map((project) => ({
    ...project,
    score: scoreProject(project.id),
  }));
  const max = Math.max(...scored.map((item) => item.score), 1);

  resultsGrid.innerHTML = scored
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 6)
    .map(
      (project) => `
        <article class="result-card">
          <strong>${escapeHtml(project.name)}</strong>
          <span>${project.score} puntos en este navegador</span>
          <div class="bar" aria-hidden="true"><i style="width: ${(project.score / max) * 100}%"></i></div>
        </article>
      `,
    )
    .join("");
}

function toggleProject(id) {
  const index = state.selected.indexOf(id);
  if (index >= 0) {
    state.selected.splice(index, 1);
  } else if (state.selected.length < 3) {
    state.selected.push(id);
  }
  render();
}

function updateSelection(id, action) {
  const index = state.selected.indexOf(id);
  if (index < 0) return;

  if (action === "remove") {
    state.selected.splice(index, 1);
  }

  if (action === "up" && index > 0) {
    [state.selected[index - 1], state.selected[index]] = [
      state.selected[index],
      state.selected[index - 1],
    ];
  }

  if (action === "down" && index < state.selected.length - 1) {
    [state.selected[index + 1], state.selected[index]] = [
      state.selected[index],
      state.selected[index + 1],
    ];
  }

  render();
}

function submitVote() {
  if (state.selected.length !== 3) return;
  state.vote = {
    top: [...state.selected],
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem("muna_vote", JSON.stringify(state.vote));
  voteNote.textContent =
    "Voto guardado en este navegador. Ya puedes generar y compartir la imagen.";
  render();
  shareSection.scrollIntoView({ behavior: "smooth", block: "center" });
}

function scoreProject(id) {
  if (!state.vote?.top) return 0;
  const index = state.vote.top.indexOf(id);
  return [5, 3, 1][index] || 0;
}

function getProject(id) {
  return projects.find((project) => project.id === id);
}

function loadVote() {
  try {
    return JSON.parse(localStorage.getItem("muna_vote"));
  } catch {
    return null;
  }
}

function drawShareCanvas() {
  if (!state.vote) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const top = state.vote.top.map(getProject);

  ctx.fillStyle = "#f6f1e8";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#171513";
  ctx.fillRect(0, 0, width, 292);
  ctx.fillStyle = "#c64f2f";
  ctx.fillRect(0, 292, width, 18);
  ctx.fillStyle = "#006c67";
  ctx.fillRect(0, height - 170, width, 170);

  ctx.fillStyle = "#fffaf2";
  ctx.font = "800 46px Inter, Arial, sans-serif";
  ctx.fillText("Vota tu MuNa", 78, 96);
  ctx.font = "800 82px Inter, Arial, sans-serif";
  wrapText(ctx, "Si yo fuera jurado, este seria mi top 3", 78, 185, 880, 88);

  top.forEach((project, index) => {
    const y = 398 + index * 230;
    const colors = ["#c64f2f", "#b8872b", "#596c35"];
    ctx.fillStyle = "#fffaf2";
    roundedRect(ctx, 70, y, 940, 176, 24);
    ctx.fill();
    ctx.strokeStyle = "#ded4c5";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = colors[index];
    roundedRect(ctx, 100, y + 36, 104, 104, 18);
    ctx.fill();
    ctx.fillStyle = "#fffaf2";
    ctx.font = "800 56px Inter, Arial, sans-serif";
    ctx.fillText(String(index + 1), 136, y + 105);

    ctx.fillStyle = "#171513";
    ctx.font = "800 42px Inter, Arial, sans-serif";
    wrapText(ctx, project.name, 236, y + 72, 700, 44);
    ctx.fillStyle = "#665f57";
    ctx.font = "600 26px Inter, Arial, sans-serif";
    wrapText(ctx, project.team, 236, y + 125, 700, 30);
  });

  ctx.fillStyle = "#fffaf2";
  ctx.font = "800 36px Inter, Arial, sans-serif";
  ctx.fillText("Arma tu top 3 y comparte tu voto.", 78, height - 92);
  ctx.font = "600 25px Inter, Arial, sans-serif";
  ctx.fillText("Votacion ciudadana no oficial sobre el nuevo MuNa", 78, height - 50);
}

function downloadShareImage() {
  drawShareCanvas();
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mi-top-3-muna.png";
    link.click();
    URL.revokeObjectURL(url);
  });
}

async function nativeShareImage() {
  drawShareCanvas();
  const blob = await canvasToBlob();
  const file = new File([blob], "mi-top-3-muna.png", { type: "image/png" });
  const text = buildCaption();

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: "Mi top 3 para el MuNa",
      text,
      files: [file],
    });
    return;
  }

  await copyText(text);
  downloadShareImage();
}

async function copyCaption() {
  await copyText(buildCaption());
  voteNote.textContent = "Texto copiado. Pegalo junto a tu imagen compartida.";
}

function buildCaption() {
  const top = (state.vote?.top || state.selected).map(getProject);
  const list = top.map((project, index) => `${index + 1}. ${project.name}`).join("\n");
  return `Si yo fuera jurado del nuevo MuNa, este seria mi top 3:\n${list}\n\nVota tu MuNa y comparte el tuyo.`;
}

function canvasToBlob() {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function copyText(text) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, y);
}
