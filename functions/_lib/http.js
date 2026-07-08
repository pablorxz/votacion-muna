const jsonContentType = "application/json; charset=utf-8";

export function jsonResponse(request, body, init = {}, env = {}) {
  const headers = new Headers(init.headers);
  headers.set("content-type", jsonContentType);
  applyCorsHeaders(request, headers, env);

  return new Response(JSON.stringify(body), {
    ...init,
    headers,
  });
}

export function errorResponse(request, status, code, message, details = undefined, env = {}) {
  return jsonResponse(
    request,
    {
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
      },
    },
    { status },
    env,
  );
}

export function optionsResponse(request, env = {}) {
  const headers = new Headers();
  applyCorsHeaders(request, headers, env);
  headers.set("access-control-allow-methods", "GET,POST,OPTIONS");
  headers.set("access-control-allow-headers", "content-type");
  headers.set("access-control-max-age", "86400");
  return new Response(null, { status: 204, headers });
}

export async function readJsonBody(request) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw httpError(415, "unsupported_media_type", "El cuerpo debe enviarse como JSON.");
  }

  try {
    return await request.json();
  } catch {
    throw httpError(400, "invalid_json", "El JSON enviado no es válido.");
  }
}

export function methodNotAllowed(request) {
  return errorResponse(request, 405, "method_not_allowed", "Método no permitido.");
}

export function httpError(status, code, message, details = undefined) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  return error;
}

export function handleEndpointError(request, error, env = {}) {
  if (error?.status && error?.code) {
    return errorResponse(request, error.status, error.code, error.message, error.details, env);
  }

  console.error(error);
  return errorResponse(request, 500, "internal_error", "No pudimos procesar la solicitud.", undefined, env);
}

function applyCorsHeaders(request, headers, env = {}) {
  const origin = request.headers.get("origin");
  if (!origin) return;

  const allowedOrigins = getAllowedOrigins(env);
  if (allowedOrigins.includes(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
  }
}

function getAllowedOrigins(env) {
  const raw = env.ALLOWED_ORIGINS || "";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}
