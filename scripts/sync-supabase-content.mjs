#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(rootDir, "proyectos-muna", "proyectos.json");

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const skipUpload = args.has("--skip-upload");
const skipDatabase = args.has("--skip-database");

loadDotEnv(path.join(rootDir, ".env"));
loadDotEnv(path.join(rootDir, ".env.example"));

const supabaseUrl = readEnv("SUPABASE_URL", "PUBLIC_SUPABASE_URL");
const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || "proposal-renders";

if (!supabaseUrl) {
  fail("Missing SUPABASE_URL or PUBLIC_SUPABASE_URL.");
}

if (!serviceKey && !dryRun) {
  fail("Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY.");
}

const dataset = JSON.parse(await readFile(datasetPath, "utf8"));
const proposals = dataset.proyectos.map(toProposalRow);
const proposalImages = dataset.proyectos.flatMap(toProposalImageRows);

console.log(`Dataset: ${proposals.length} proposals, ${proposalImages.length} images`);
console.log(`Supabase: ${supabaseUrl}`);
console.log(`Bucket: ${storageBucket}`);

if (dryRun) {
  console.log("Dry run: no database writes or uploads will be made.");
}

if (!skipDatabase) {
  await upsertRows("proposals", "id", proposals);
  await upsertRows("proposal_images", "storage_bucket,storage_path", proposalImages);
}

if (!skipUpload) {
  for (const image of proposalImages) {
    await uploadImage(image);
  }
}

console.log("Done.");

function toProposalRow(project) {
  const firstImage = project.imagenes?.[0]?.src ?? null;
  const sourceUrl =
    project.fuentes?.[0] ??
    project.instagram?.url ??
    project.imagenes?.find((image) => image.fuente_url)?.fuente_url ??
    null;

  return {
    id: project.id,
    name: project.nombre_proyecto || project.equipo,
    team: project.equipo,
    official_status: mapOfficialStatus(project.estado_concurso),
    official_rank: Number.isInteger(project.posicion_oficial) ? project.posicion_oficial : null,
    short_description: project.concepto_corto ?? null,
    detail: project.descripcion_frontend ?? null,
    image_path: firstImage,
    source_url: sourceUrl,
    is_active: true,
  };
}

function toProposalImageRows(project) {
  return (project.imagenes ?? []).map((image, index) => ({
    proposal_id: project.id,
    storage_bucket: storageBucket,
    storage_path: image.src,
    local_path: image.src,
    alt: image.alt ?? null,
    source_url: image.fuente_url ?? null,
    image_type: image.tipo ?? null,
    credit: image.credito ?? null,
    sort_order: index + 1,
    is_cover: index === 0,
    is_active: true,
  }));
}

function mapOfficialStatus(status) {
  switch (status) {
    case "ganador":
      return "ganador";
    case "segundo_lugar":
      return "segundo";
    case "tercer_lugar":
      return "tercero";
    case "mencion_honor":
      return "mencion_honor";
    case "finalista_confirmado_por_medio":
    case "propuesta_etapa_2_confirmada_por_equipo":
      return "finalista";
    case "seleccionado_etapa_1":
      return "seleccionado_etapa_1";
    default:
      return "otro";
  }
}

async function upsertRows(table, onConflict, rows) {
  if (!rows.length) {
    return;
  }

  if (dryRun) {
    console.log(`[dry-run] Upsert ${rows.length} rows into ${table}`);
    return;
  }

  const url = new URL(`/rest/v1/${table}`, supabaseUrl);
  url.searchParams.set("on_conflict", onConflict);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      "content-type": "application/json",
      prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    const body = await response.text();
    fail(`Failed to upsert ${table}: ${response.status} ${body}`);
  }

  console.log(`Upserted ${rows.length} rows into ${table}`);
}

async function uploadImage(image) {
  const filePath = path.join(rootDir, "proyectos-muna", image.local_path);
  const body = await readFile(filePath);
  const url = new URL(
    `/storage/v1/object/${encodePath(image.storage_bucket)}/${encodeObjectPath(image.storage_path)}`,
    supabaseUrl,
  );

  if (dryRun) {
    console.log(`[dry-run] Upload ${image.local_path} -> ${image.storage_bucket}/${image.storage_path}`);
    return;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      "cache-control": "3600",
      "content-type": contentTypeForPath(image.local_path),
      "x-upsert": "true",
    },
    body,
  });

  if (!response.ok) {
    const responseBody = await response.text();
    fail(`Failed to upload ${image.local_path}: ${response.status} ${responseBody}`);
  }

  console.log(`Uploaded ${image.local_path}`);
}

function contentTypeForPath(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

function encodePath(value) {
  return encodeURIComponent(value);
}

function encodeObjectPath(value) {
  return value.split("/").map(encodeURIComponent).join("/");
}

function readEnv(...names) {
  for (const name of names) {
    if (process.env[name]) {
      return process.env[name];
    }
  }
  return "";
}

function loadDotEnv(filePath) {
  try {
    const content = requireReadFileSync(filePath);
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const index = trimmed.indexOf("=");
      if (index === -1) continue;
      const key = trimmed.slice(0, index).trim();
      const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
      if (key && value && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}

function requireReadFileSync(filePath) {
  return readFileSync(filePath, "utf8");
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
