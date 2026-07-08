#!/usr/bin/env node

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(rootDir, "proyectos-muna", "proyectos.json");

const args = parseArgs(process.argv.slice(2));
const dryRun = args.has("dry-run");
const skipBackup = args.has("skip-backup");
const keepRemoteOriginals = args.has("keep-remote-originals");
const keepLocalOriginals = args.has("keep-local-originals");
const targetKb = Number(args.get("target-kb") || 350);
const maxWidth = Number(args.get("max-width") || 1400);
const targetBytes = targetKb * 1024;
const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const backupDir = path.join(rootDir, "local-files", "backups", `supabase-images-${timestamp}`);

loadDotEnv(path.join(rootDir, ".env"));
loadDotEnv(path.join(rootDir, ".env.example"));

const supabaseUrl = readEnv("SUPABASE_URL", "PUBLIC_SUPABASE_URL");
const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || "proposal-renders";

if (!supabaseUrl) fail("Missing SUPABASE_URL or PUBLIC_SUPABASE_URL.");
if (!serviceKey && !dryRun) fail("Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY.");
if (!Number.isFinite(targetKb) || targetKb < 50) fail("--target-kb must be a number >= 50.");
if (!Number.isFinite(maxWidth) || maxWidth < 320) fail("--max-width must be a number >= 320.");

const dataset = JSON.parse(await readFile(datasetPath, "utf8"));
const desiredImages = getDesiredImages(dataset);
const activeDbImages = await fetchActiveDbImages();
const backupObjects = uniqueObjects([...desiredImages, ...activeDbImages]);
const manifest = {
  createdAt: new Date().toISOString(),
  supabaseUrl,
  storageBucket,
  targetKb,
  maxWidth,
  dryRun,
  backupDir: path.relative(rootDir, backupDir),
  sourceImageCount: desiredImages.length,
  activeDbImageCount: activeDbImages.length,
  downloads: [],
  optimized: [],
  deletedRemoteObjects: [],
  deletedLocalFiles: [],
};

console.log(`Desired dataset images: ${desiredImages.length}`);
console.log(`Active DB images: ${activeDbImages.length}`);
console.log(`Backup objects: ${backupObjects.length}`);
console.log(`Target: <= ${targetKb} KB, max width: ${maxWidth}px`);
if (dryRun) console.log("Dry run: no writes, uploads, deletes or DB updates will be made.");

if (!skipBackup && !dryRun) {
  await mkdir(backupDir, { recursive: true });
}

const backupByPath = new Map();
for (const object of backupObjects) {
  const backup = await backupObject(object);
  if (backup?.filePath) {
    backupByPath.set(object.storage_path, backup.filePath);
  }
}

const optimizedRows = [];
for (const image of desiredImages) {
  const sourceFile = backupByPath.get(image.storage_path) || path.join(rootDir, "proyectos-muna", image.local_path);
  if (!existsSync(sourceFile)) {
    fail(`Missing source image for ${image.storage_path}. Expected backup or local file.`);
  }

  const optimizedPath = toWebpPath(image.storage_path);
  const localOptimizedPath = path.join(rootDir, "proyectos-muna", optimizedPath);
  const output = await optimizeImage(sourceFile);

  if (!dryRun) {
    await mkdir(path.dirname(localOptimizedPath), { recursive: true });
    await writeFile(localOptimizedPath, output.buffer);
  }

  optimizedRows.push({
    ...image,
    original_storage_path: image.storage_path,
    original_local_path: image.local_path,
    storage_path: optimizedPath,
    local_path: optimizedPath,
    optimized_file_path: localOptimizedPath,
    output_bytes: output.bytes,
    output_width: output.width,
    output_height: output.height,
    quality: output.quality,
  });

  manifest.optimized.push({
    proposal_id: image.proposal_id,
    old_path: image.storage_path,
    new_path: optimizedPath,
    input_kb: Math.round((await stat(sourceFile)).size / 1024),
    output_kb: Math.round(output.bytes / 1024),
    width: output.width,
    height: output.height,
    quality: output.quality,
  });

  console.log(`${image.storage_path} -> ${optimizedPath} (${Math.round(output.bytes / 1024)} KB, ${output.width}x${output.height}, q${output.quality})`);
}

assertUniqueOptimizedPaths(optimizedRows);

if (!dryRun) {
  await uploadOptimizedImages(optimizedRows);
  await updateDatabase(optimizedRows);
  await updateDataset(dataset, optimizedRows);
  if (!keepRemoteOriginals) await deleteRemoteOriginals(optimizedRows, activeDbImages);
  if (!keepLocalOriginals) await deleteUnreferencedLocalImages(dataset);
  await writeFile(path.join(backupDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

const overTarget = manifest.optimized.filter((item) => item.output_kb > targetKb);
const totalBefore = manifest.optimized.reduce((sum, item) => sum + item.input_kb, 0);
const totalAfter = manifest.optimized.reduce((sum, item) => sum + item.output_kb, 0);

console.log("Done.");
console.log(`Backup: ${path.relative(rootDir, backupDir)}`);
console.log(`Optimized total: ${totalBefore} KB -> ${totalAfter} KB`);
console.log(`Images over target: ${overTarget.length}`);

function getDesiredImages(data) {
  return data.proyectos.flatMap((project) =>
    (project.imagenes || []).map((image, index) => ({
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
    })),
  );
}

async function fetchActiveDbImages() {
  const url = new URL("/rest/v1/proposal_images", supabaseUrl);
  url.searchParams.set(
    "select",
    "proposal_id,storage_bucket,storage_path,local_path,alt,source_url,image_type,credit,sort_order,is_cover,is_active",
  );
  url.searchParams.set("is_active", "eq.true");
  url.searchParams.set("order", "proposal_id.asc,sort_order.asc,storage_path.asc");
  const rows = await restJson(url, { method: "GET" });
  return rows.map((row) => ({
    proposal_id: row.proposal_id,
    storage_bucket: row.storage_bucket || storageBucket,
    storage_path: row.storage_path,
    local_path: row.local_path || row.storage_path,
    alt: row.alt,
    source_url: row.source_url,
    image_type: row.image_type,
    credit: row.credit,
    sort_order: row.sort_order,
    is_cover: row.is_cover,
    is_active: row.is_active,
  }));
}

async function backupObject(object) {
  const destination = path.join(backupDir, object.storage_path);
  const localFallback = path.join(rootDir, "proyectos-muna", object.local_path || object.storage_path);

  if (dryRun) {
    manifest.downloads.push({ path: object.storage_path, dryRun: true });
    return { filePath: localFallback };
  }

  if (skipBackup) {
    return existsSync(localFallback) ? { filePath: localFallback } : null;
  }

  try {
    const buffer = await downloadStorageObject(object.storage_bucket || storageBucket, object.storage_path);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, buffer);
    manifest.downloads.push({
      path: object.storage_path,
      bytes: buffer.length,
      sha256: sha256(buffer),
      backed_up_to: path.relative(rootDir, destination),
    });
    return { filePath: destination };
  } catch (error) {
    if (!existsSync(localFallback)) {
      throw error;
    }
    manifest.downloads.push({
      path: object.storage_path,
      warning: `Remote download failed, used local fallback: ${error.message}`,
      local_fallback: path.relative(rootDir, localFallback),
    });
    return { filePath: localFallback };
  }
}

async function optimizeImage(sourceFile) {
  const metadata = await sharp(sourceFile).metadata();
  const sourceWidth = metadata.width || maxWidth;
  const widthCandidates = [...new Set([maxWidth, 1280, 1200, 1080, 960, 840, 720, 640].filter((width) => width <= sourceWidth))]
    .sort((a, b) => b - a);
  if (!widthCandidates.length) widthCandidates.push(sourceWidth);

  const qualityCandidates = [82, 78, 74, 70, 66, 62, 58, 54, 50, 46, 42];
  let smallest = null;

  for (const width of widthCandidates) {
    for (const quality of qualityCandidates) {
      const buffer = await sharp(sourceFile)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality, effort: 6 })
        .toBuffer();
      const outputMetadata = await sharp(buffer).metadata();
      const candidate = {
        buffer,
        bytes: buffer.length,
        width: outputMetadata.width,
        height: outputMetadata.height,
        quality,
      };
      if (!smallest || candidate.bytes < smallest.bytes) smallest = candidate;
      if (candidate.bytes <= targetBytes) return candidate;
    }
  }

  return smallest;
}

async function uploadOptimizedImages(rows) {
  for (const row of rows) {
    const body = await readFile(row.optimized_file_path);
    const url = new URL(`/storage/v1/object/${encodeURIComponent(row.storage_bucket)}/${encodeObjectPath(row.storage_path)}`, supabaseUrl);
    const response = await fetch(url, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        "cache-control": "3600",
        "content-type": "image/webp",
        "x-upsert": "true",
      },
      body,
    });
    if (!response.ok) {
      fail(`Failed to upload ${row.storage_path}: ${response.status} ${await response.text()}`);
    }
  }
  console.log(`Uploaded ${rows.length} optimized images.`);
}

async function updateDatabase(rows) {
  const rowsByProposal = groupBy(rows, (row) => row.proposal_id);

  for (const [proposalId, proposalRows] of rowsByProposal) {
    const deleteUrl = new URL("/rest/v1/proposal_images", supabaseUrl);
    deleteUrl.searchParams.set("proposal_id", `eq.${proposalId}`);
    await restText(deleteUrl, {
      method: "DELETE",
      headers: { prefer: "return=minimal" },
    });

    await restText(new URL("/rest/v1/proposal_images", supabaseUrl), {
      method: "POST",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify(proposalRows.map(toDbImageRow)),
    });

    const patchUrl = new URL("/rest/v1/proposals", supabaseUrl);
    patchUrl.searchParams.set("id", `eq.${proposalId}`);
    await restText(patchUrl, {
      method: "PATCH",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        image_path: proposalRows[0]?.storage_path ?? null,
        updated_at: new Date().toISOString(),
      }),
    });
  }

  console.log(`Updated DB image rows for ${rowsByProposal.size} proposals.`);
}

function toDbImageRow(row) {
  return {
    proposal_id: row.proposal_id,
    storage_bucket: row.storage_bucket,
    storage_path: row.storage_path,
    local_path: row.local_path,
    alt: row.alt,
    source_url: row.source_url,
    image_type: row.image_type,
    credit: row.credit,
    sort_order: row.sort_order,
    is_cover: row.is_cover,
    is_active: true,
  };
}

async function updateDataset(data, rows) {
  const rowsByProposal = groupBy(rows, (row) => row.proposal_id);
  for (const project of data.proyectos) {
    const projectRows = rowsByProposal.get(project.id);
    if (!projectRows) continue;
    project.imagenes = projectRows.map((row) => ({
      src: row.storage_path,
      tipo: row.image_type ?? undefined,
      alt: row.alt ?? undefined,
      credito: row.credit ?? undefined,
      fuente_url: row.source_url ?? undefined,
    }));
  }

  await writeFile(datasetPath, `${JSON.stringify(data, null, 2)}\n`);
  console.log("Updated proyectos-muna/proyectos.json.");
}

async function deleteRemoteOriginals(rows, activeRows) {
  const optimizedPaths = new Set(rows.map((row) => `${row.storage_bucket}/${row.storage_path}`));
  const oldObjects = uniqueObjects([
    ...rows.map((row) => ({
      storage_bucket: row.storage_bucket,
      storage_path: row.original_storage_path,
    })),
    ...activeRows,
  ]).filter((object) => !optimizedPaths.has(`${object.storage_bucket}/${object.storage_path}`));

  for (const [bucket, objects] of groupBy(oldObjects, (object) => object.storage_bucket)) {
    const prefixes = objects.map((object) => object.storage_path);
    if (!prefixes.length) continue;
    const url = new URL(`/storage/v1/object/${encodeURIComponent(bucket)}`, supabaseUrl);
    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ prefixes }),
    });
    if (!response.ok) {
      fail(`Failed to delete old objects from ${bucket}: ${response.status} ${await response.text()}`);
    }
    manifest.deletedRemoteObjects.push(...prefixes.map((prefix) => `${bucket}/${prefix}`));
  }

  console.log(`Deleted ${manifest.deletedRemoteObjects.length} old remote objects.`);
}

async function deleteUnreferencedLocalImages(data) {
  const referenced = new Set(
    data.proyectos.flatMap((project) => (project.imagenes || []).map((image) => path.resolve(rootDir, "proyectos-muna", image.src))),
  );
  const files = await listImageFiles(path.join(rootDir, "proyectos-muna", "imagenes"));
  for (const file of files) {
    if (referenced.has(path.resolve(file))) continue;
    await rm(file, { force: true });
    manifest.deletedLocalFiles.push(path.relative(rootDir, file));
  }
  console.log(`Deleted ${manifest.deletedLocalFiles.length} unreferenced local image files.`);
}

async function listImageFiles(dir) {
  const entries = await import("node:fs/promises").then((fs) => fs.readdir(dir, { withFileTypes: true }));
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listImageFiles(fullPath)));
    } else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

async function downloadStorageObject(bucket, storagePath) {
  const url = new URL(`/storage/v1/object/${encodeURIComponent(bucket)}/${encodeObjectPath(storagePath)}`, supabaseUrl);
  const response = await fetch(url, {
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to download ${bucket}/${storagePath}: ${response.status} ${await response.text()}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function restJson(url, init = {}) {
  const text = await restText(url, init);
  return text ? JSON.parse(text) : null;
}

async function restText(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  if (!response.ok) {
    fail(`${init.method || "GET"} ${url.pathname}${url.search}: ${response.status} ${text}`);
  }
  return text;
}

function assertUniqueOptimizedPaths(rows) {
  const seen = new Set();
  for (const row of rows) {
    const key = `${row.storage_bucket}/${row.storage_path}`;
    if (seen.has(key)) fail(`Duplicate optimized storage path: ${key}`);
    seen.add(key);
  }
}

function uniqueObjects(rows) {
  const objects = new Map();
  for (const row of rows) {
    if (!row.storage_path) continue;
    const bucket = row.storage_bucket || storageBucket;
    objects.set(`${bucket}/${row.storage_path}`, {
      storage_bucket: bucket,
      storage_path: row.storage_path,
      local_path: row.local_path || row.storage_path,
    });
  }
  return [...objects.values()];
}

function groupBy(rows, keyFn) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    const group = groups.get(key) || [];
    group.push(row);
    groups.set(key, group);
  }
  return groups;
}

function toWebpPath(storagePath) {
  return storagePath.replace(/\.[^/.]+$/, ".webp");
}

function encodeObjectPath(value) {
  return value.split("/").map(encodeURIComponent).join("/");
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function parseArgs(rawArgs) {
  const parsed = new Map();
  for (const arg of rawArgs) {
    if (!arg.startsWith("--")) continue;
    const [key, value] = arg.slice(2).split("=");
    parsed.set(key, value ?? true);
  }
  return parsed;
}

function readEnv(...names) {
  for (const name of names) {
    if (process.env[name]) return process.env[name];
  }
  return "";
}

function loadDotEnv(filePath) {
  try {
    const content = readFileSync(filePath, "utf8");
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
    if (error.code !== "ENOENT") throw error;
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
