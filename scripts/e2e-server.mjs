#!/usr/bin/env node

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "ui", "dist");
const projectJsonPath = path.join(root, "proyectos-muna", "proyectos.json");
const imageRoot = path.join(root, "proyectos-muna");
const port = Number(process.env.PORT || 4178);

const state = await createInitialState();

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "OPTIONS") {
      sendJson(res, {});
      return;
    }

    if (url.pathname === "/__e2e/reset") {
      Object.assign(state, await createInitialState());
      sendJson(res, { ok: true });
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    if (url.pathname.startsWith("/mock-assets/")) {
      await serveAsset(res, url.pathname.replace("/mock-assets/", ""));
      return;
    }

    await serveStatic(res, url.pathname);
  } catch (error) {
    console.error(error);
    sendJson(res, { error: { code: "e2e_server_error", message: "E2E server error" } }, 500);
  }
});

server.listen(port, () => {
  console.log(`E2E server listening on http://localhost:${port}`);
});

async function handleApi(req, res, url) {
  if (url.pathname === "/api/proposals" && req.method === "GET") {
    sendJson(res, {
      campaign: state.campaign,
      totalVotes: state.totalVotes,
      updatedAt: new Date().toISOString(),
      proposals: state.proposals,
    });
    return;
  }

  if (url.pathname === "/api/results" && req.method === "GET") {
    const results = buildResults();
    sendJson(res, {
      unlocked: false,
      campaign: state.campaign,
      totalVotes: state.totalVotes,
      updatedAt: new Date().toISOString(),
      top3: results.slice(0, 3).map((result) => ({
        resultPosition: result.resultPosition,
        selectionCount: result.selectionCount,
      })),
    });
    return;
  }

  if (url.pathname === "/api/recent-votes" && req.method === "GET") {
    sendJson(res, { recentVotes: state.recentVotes.slice(0, Number(url.searchParams.get("limit") || 10)) });
    return;
  }

  if (url.pathname === "/api/vote" && req.method === "POST") {
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const proposalIds = body.proposalIds || [];

    if (!body.turnstileToken) {
      sendJson(res, { error: { code: "turnstile_required", message: "Completa la verificacion de seguridad." } }, 400);
      return;
    }

    if (!name || !email || proposalIds.length !== 2 || proposalIds[0] === proposalIds[1]) {
      sendJson(res, { error: { code: "invalid_vote", message: "Revisa los datos del voto." } }, 400);
      return;
    }

    if (state.votes.has(email)) {
      sendJson(res, { error: { code: "email_already_used", message: "Este correo ya fue usado para votar." } }, 409);
      return;
    }

    state.votes.set(email, { name, proposalIds });
    for (const proposalId of proposalIds) {
      state.counts.set(proposalId, (state.counts.get(proposalId) || 0) + 1);
    }
    state.totalVotes += 1;
    const publicName = name.replace(/\s+/g, " ").split(" ")[0];
    state.recentVotes.unshift({
      id: `vote-${Date.now()}`,
      firstNamePublic: publicName,
      createdAt: new Date().toISOString(),
      message: `${publicName} acaba de votar`,
    });

    sendJson(res, unlockedPayload(proposalIds, publicName));
    return;
  }

  if (url.pathname === "/api/check-vote" && req.method === "POST") {
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const vote = state.votes.get(email);

    if (!vote) {
      sendJson(res, {
        hasVoted: false,
        message: "No encontramos un voto con este correo. Elige tus dos favoritos para desbloquear el ranking.",
      });
      return;
    }

    sendJson(res, {
      hasVoted: true,
      ...unlockedPayload(vote.proposalIds, vote.name.replace(/\s+/g, " ").split(" ")[0]),
    });
    return;
  }

  sendJson(res, { error: { code: "not_found", message: "Not found" } }, 404);
}

async function createInitialState() {
  const data = JSON.parse(await readFile(projectJsonPath, "utf8"));
  const proposals = data.proyectos.map((project, index) => normalizeProposal(project, index));
  const counts = new Map(proposals.map((proposal, index) => [proposal.id, Math.max(0, 1600 - index * 53)]));

  return {
    campaign: {
      isVotingEnabled: true,
      votingOpensAt: null,
      votingClosesAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
      isVotingClosed: false,
      isVotingOpen: true,
    },
    proposals,
    counts,
    votes: new Map(),
    totalVotes: 3094,
    recentVotes: [
      { id: "seed-1", firstNamePublic: "Maria", createdAt: new Date().toISOString(), message: "Maria acaba de votar" },
      { id: "seed-2", firstNamePublic: "Juan", createdAt: new Date().toISOString(), message: "Juan acaba de votar" },
    ],
  };
}

function normalizeProposal(project, index) {
  const images = (project.imagenes || []).map((image, imageIndex) => ({
    storageBucket: "proposal-renders",
    storagePath: image.src,
    url: `/mock-assets/${image.src}`,
    alt: image.alt || image.descripcion || project.nombre_proyecto || project.equipo,
    sourceUrl: image.fuente_url || null,
    imageType: image.tipo || "render",
    credit: image.credito || null,
    sortOrder: imageIndex + 1,
    isCover: imageIndex === 0,
  }));

  const name = project.nombre_proyecto || project.equipo;
  return {
    id: project.id,
    name,
    team: project.equipo,
    officialStatus: project.estado_concurso || "seleccionado_etapa_1",
    officialRank: project.ranking_oficial || null,
    shortDescription: project.concepto_corto || project.descripcion_frontend || "Propuesta seleccionada para la votacion ciudadana.",
    detail: project.descripcion_frontend || project.concepto_corto || "Informacion ampliada pendiente de fuente publica.",
    imagePath: images[0]?.storagePath || null,
    sourceUrl: project.fuente_url || null,
    isActive: true,
    updatedAt: new Date().toISOString(),
    coverImage: images[0] || null,
    images,
    _index: index,
  };
}

function buildResults() {
  return state.proposals
    .map((proposal) => ({
      proposalId: proposal.id,
      proposalName: proposal.name,
      team: proposal.team,
      officialStatus: proposal.officialStatus,
      officialRank: proposal.officialRank,
      shortDescription: proposal.shortDescription,
      imagePath: proposal.imagePath,
      imageUrl: proposal.coverImage?.url || null,
      selectionCount: state.counts.get(proposal.id) || 0,
      selectionShare: 0,
      updatedAt: new Date().toISOString(),
    }))
    .sort((a, b) => b.selectionCount - a.selectionCount || a.proposalId.localeCompare(b.proposalId))
    .map((result, index) => ({ ...result, resultPosition: index + 1 }));
}

function unlockedPayload(proposalIds, publicName) {
  const results = buildResults();
  return {
    ok: true,
    firstNamePublic: publicName,
    unlocked: true,
    campaign: state.campaign,
    totalVotes: state.totalVotes,
    updatedAt: new Date().toISOString(),
    results,
    top3: results.slice(0, 3),
    selectedProposalIds: proposalIds,
    selectedPositions: proposalIds.map((proposalId) => {
      const result = results.find((item) => item.proposalId === proposalId);
      return {
        proposalId,
        resultPosition: result?.resultPosition ?? null,
        selectionCount: result?.selectionCount ?? null,
      };
    }),
  };
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function serveStatic(res, pathname) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const filePath = safeJoin(distDir, requested);
  if (!filePath || !existsSync(filePath)) {
    return serveFile(res, path.join(distDir, "index.html"), "text/html; charset=utf-8");
  }
  await serveFile(res, filePath, mime(filePath));
}

async function serveAsset(res, assetPath) {
  const filePath = safeJoin(imageRoot, assetPath);
  if (!filePath || !existsSync(filePath)) {
    sendJson(res, { error: { code: "asset_not_found", message: "Asset not found" } }, 404);
    return;
  }
  await serveFile(res, filePath, mime(filePath));
}

function serveFile(res, filePath, contentType) {
  return new Promise((resolve, reject) => {
    res.writeHead(200, {
      "content-type": contentType,
      "access-control-allow-origin": "*",
    });
    const stream = createReadStream(filePath);
    stream.on("error", reject);
    stream.on("end", resolve);
    stream.pipe(res);
  });
}

function sendJson(res, body, status = 200) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
  });
  res.end(JSON.stringify(body));
}

function safeJoin(base, requestedPath) {
  const decoded = decodeURIComponent(requestedPath).replace(/^\/+/, "");
  const resolved = path.resolve(base, decoded);
  return resolved.startsWith(path.resolve(base)) ? resolved : null;
}

function mime(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) return "image/jpeg";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}
