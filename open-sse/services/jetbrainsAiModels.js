// JetBrains AI model catalog.
// PhpStorm Air reads ListedModel { id, providerModelId } from GET .../profiles/v9
// (AirJcpGateway + AirJcpModelsServiceImpl). The Junie OpenAI list is a fallback.
// Static registry ids stay in the provider file for when this call is unauthorized.

const CATALOG_ATTEMPTS = [
  { url: "https://api.jetbrains.ai/user/v5/llm/profiles/v9", auth: "jwt" },
  { url: "https://api.jetbrains.ai/llm/profiles/v9", auth: "bearer" },
  { url: "https://ingrazzio-cloud-prod.labs.jb.gg/profiles/v9", auth: "bearer" },
  { url: "https://ingrazzio-cloud-prod.labs.jb.gg/v1/models", auth: "bearer" },
];

const stripBearer = (token) => String(token || "").replace(/^Bearer\s+/i, "").trim();

function catalogRows(body) {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.profiles)) return body.profiles;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.models)) return body.models;
  return [];
}

// id is the Grazie profile id 9router sends. providerModelId is the upstream name
// and is only used when id is absent.
export function parseJetBrainsModelCatalog(body) {
  const seen = new Set();
  const models = [];
  for (const row of catalogRows(body)) {
    const id = typeof row?.id === "string" && row.id
      ? row.id
      : (typeof row?.providerModelId === "string" ? row.providerModelId : "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const name = row?.name || row?.displayName || row?.title || id;
    models.push({ id, name });
  }
  return models;
}

export async function fetchJetBrainsAiModels(connection, fetchImpl = fetch) {
  const access = stripBearer(connection?.accessToken || connection?.apiKey);
  const jwt = stripBearer(connection?.idToken) || access;
  if (!access && !jwt) return { models: [], warning: "No JetBrains AI token" };

  let warning = "JetBrains AI model catalog unavailable";
  for (const attempt of CATALOG_ATTEMPTS) {
    const token = attempt.auth === "jwt" ? jwt : access;
    if (!token) continue;
    const headers = { Accept: "application/json" };
    if (attempt.auth === "jwt") headers["Grazie-Authenticate-JWT"] = token;
    else headers.Authorization = `Bearer ${token}`;
    try {
      const response = await fetchImpl(attempt.url, { method: "GET", headers });
      if (!response.ok) {
        warning = `JetBrains AI model catalog ${response.status}`;
        continue;
      }
      const models = parseJetBrainsModelCatalog(await response.json());
      if (models.length > 0) return { models };
      warning = "JetBrains AI model catalog was empty";
    } catch (error) {
      warning = `JetBrains AI model catalog: ${error.message}`;
    }
  }
  return { models: [], warning };
}
