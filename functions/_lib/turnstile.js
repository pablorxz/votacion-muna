import { httpError } from "./http.js";

const siteverifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isTurnstileEnabled(env = {}) {
  const required = normalizeToggle(env.TURNSTILE_REQUIRED);

  if (required === false) return false;
  if (required === true) return true;

  return Boolean(env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(env = {}, token, remoteIp = "") {
  if (!isTurnstileEnabled(env)) {
    return { enabled: false, success: true };
  }

  if (!env.TURNSTILE_SECRET_KEY) {
    throw httpError(500, "turnstile_not_configured", "Falta configurar la verificación de seguridad.");
  }

  const normalizedToken = normalizeToken(token);
  if (!normalizedToken) {
    throw httpError(400, "turnstile_required", "Completa la verificación de seguridad.");
  }

  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET_KEY);
  body.set("response", normalizedToken);

  const normalizedIp = String(remoteIp || "").trim();
  if (normalizedIp) {
    body.set("remoteip", normalizedIp);
  }

  const response = await fetch(env.TURNSTILE_VERIFY_URL || siteverifyUrl, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw httpError(502, "turnstile_unavailable", "No pudimos validar la verificación de seguridad.");
  }

  if (!response.ok) {
    throw httpError(502, "turnstile_unavailable", "No pudimos validar la verificación de seguridad.");
  }

  if (result?.success !== true) {
    throw httpError(403, "turnstile_failed", "No pudimos validar la verificación de seguridad.", {
      errorCodes: Array.isArray(result?.["error-codes"]) ? result["error-codes"] : [],
    });
  }

  return {
    enabled: true,
    success: true,
    hostname: result.hostname || null,
    challengeTs: result.challenge_ts || null,
  };
}

function normalizeToken(token) {
  const normalized = String(token || "").trim();
  if (!normalized || normalized.length > 2048) return null;
  return normalized;
}

function normalizeToggle(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return null;
}
