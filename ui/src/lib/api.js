async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message || "No pudimos procesar la solicitud.");
    error.status = response.status;
    error.code = body?.error?.code || "request_failed";
    error.details = body?.error?.details;
    throw error;
  }

  return body;
}

export function getProposals() {
  return requestJson("/api/proposals");
}

export function getResults() {
  return requestJson("/api/results");
}

export function getRecentVotes(limit = 10) {
  return requestJson(`/api/recent-votes?limit=${encodeURIComponent(limit)}`);
}

export function submitVote(payload) {
  return requestJson("/api/vote", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function checkVote(email) {
  return requestJson("/api/check-vote", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
