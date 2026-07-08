import { httpError } from "./http.js";

export function validateVoteBody(body) {
  const name = normalizeRequiredString(body?.name || body?.voterName, "name", "El nombre es obligatorio.");
  const email = normalizeRequiredString(body?.email, "email", "El correo electrónico es obligatorio.").toLowerCase();
  const proposalIds = body?.proposalIds || body?.proposals || body?.favorites;
  const consent = body?.consent === true;

  if (!isValidEmail(email)) {
    throw httpError(400, "invalid_email", "Ingresa un correo electrónico válido.");
  }

  if (!Array.isArray(proposalIds) || proposalIds.length !== 2) {
    throw httpError(400, "invalid_selection", "Debes elegir exactamente dos favoritos.");
  }

  const cleanedProposalIds = proposalIds.map((id) => String(id || "").trim()).filter(Boolean);
  if (cleanedProposalIds.length !== 2) {
    throw httpError(400, "invalid_selection", "Debes elegir exactamente dos favoritos.");
  }

  if (cleanedProposalIds[0] === cleanedProposalIds[1]) {
    throw httpError(400, "duplicate_selection", "Elige dos propuestas distintas.");
  }

  if (!consent) {
    throw httpError(400, "consent_required", "Debes aceptar el uso de nombre y correo para registrar el voto.");
  }

  return {
    name,
    email,
    proposalIds: cleanedProposalIds,
    consent,
    clientFingerprint: normalizeOptionalString(body?.clientFingerprint || body?.client_fingerprint),
    turnstileToken: normalizeOptionalString(
      body?.turnstileToken || body?.turnstile_token || body?.cfTurnstileResponse || body?.["cf-turnstile-response"],
    ),
  };
}

export function validateEmailBody(body) {
  const email = normalizeRequiredString(body?.email, "email", "El correo electrónico es obligatorio.").toLowerCase();
  if (!isValidEmail(email)) {
    throw httpError(400, "invalid_email", "Ingresa un correo electrónico válido.");
  }
  return { email };
}

export function getClientIp(request) {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();

  return "";
}

export async function hashSignal(value, env) {
  const normalized = String(value || "").trim();
  const salt = env.VOTE_HASH_SALT || env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!normalized || !salt) return null;

  const input = new TextEncoder().encode(`${salt}:${normalized}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeRequiredString(value, codeField, message) {
  const normalized = String(value || "").trim().replace(/\s+/g, " ");
  if (!normalized) {
    throw httpError(400, `${codeField}_required`, message);
  }
  return normalized;
}

function normalizeOptionalString(value) {
  const normalized = String(value || "").trim();
  return normalized || null;
}

function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}
