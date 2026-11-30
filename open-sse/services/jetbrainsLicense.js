// PhpStorm Air mints a Grazie license JWT before /user/v5/llm chat.
// Discovery: GET {jcp}/user-management/api/ai-access-options (Bearer account token).
// Exchange: POST {jcp}/auth/jetbrains-jwt/provide-access/license/v2 body {licenseId} → {token}.
// The Junie OAuth token is not that JWT; sending it as Grazie-Authenticate-JWT returns 401.
import { createHash } from "node:crypto";

const HOSTS = [
  "https://api.jetbrains.ai",
  "https://api.jetbrains.cloud",
  "https://ingrazzio-cloud-prod.labs.jb.gg",
];

const OPTIONS_PATHS = [
  "/user-management/api/ai-access-options",
  "/completion/api/user-management/api/ai-access-options",
  "/nes/api/user-management/api/ai-access-options",
];
const LICENSE_PATHS = [
  "/auth/jetbrains-jwt/provide-access/license/v2",
  "/completion/api/auth/jetbrains-jwt/provide-access/license/v2",
  "/nes/api/auth/jetbrains-jwt/provide-access/license/v2",
];

const cache = new Map();
const DEBUG_RUN_ID = "jb-401-pre-fix";

function debugLog(hypothesisId, location, message, data = {}) {
  fetch("http://127.0.0.1:7795/ingest/3de40bd3-fc46-4dc7-9325-f418967becc3", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "8a5e51" },
    body: JSON.stringify({
      sessionId: "8a5e51",
      runId: DEBUG_RUN_ID,
      hypothesisId,
      location,
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
}

const stripBearer = (token) => String(token || "").replace(/^Bearer\s+/i, "").trim();

function accountTokens(credentials) {
  const tokens = [stripBearer(credentials?.accessToken), stripBearer(credentials?.idToken), stripBearer(credentials?.apiKey)];
  return tokens.filter((token, index) => token && tokens.indexOf(token) === index);
}

function cacheKey(credentials, accountToken) {
  const id = credentials?.connectionId || credentials?.id || "";
  const digest = createHash("sha256").update(accountToken).digest("hex").slice(0, 16);
  return `${id}:${digest}`;
}

function jwtExpiryMs(token) {
  const part = String(token || "").split(".")[1];
  if (!part) return null;
  try {
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function decodeJwtPayload(token) {
  const part = String(token || "").split(".")[1];
  if (!part) return null;
  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function parseJetBrainsAccessOptions(body) {
  const rows = Array.isArray(body?.aiAccessOptions) ? body.aiAccessOptions : [];
  return rows.flatMap((row) => {
    if (!row) return [];
    const kind = String(row.type || row.kind || "").toLowerCase();
    const nested = row.license || row.License || row.licenseOption || null;
    const source = nested && typeof nested === "object" ? nested : row;
    const licenseId = typeof source.licenseId === "string" ? source.licenseId : "";
    if (!licenseId) return [];
    if (kind && kind !== "license") return [];
    return [{ licenseId, aiAccessEnabled: source.aiAccessEnabled !== false }];
  });
}

export function pickJetBrainsLicenseId(options) {
  const enabled = options.find((option) => option.aiAccessEnabled);
  return (enabled || options[0])?.licenseId || null;
}

export function clearJetbrainsLicenseCache(credentials) {
  const id = credentials?.connectionId || credentials?.id;
  if (!id) return;
  for (const key of cache.keys()) {
    if (key.startsWith(`${id}:`)) cache.delete(key);
  }
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function discoverLicenseId(accountToken, fetchImpl) {
  for (const host of HOSTS) {
    for (const path of OPTIONS_PATHS) {
      try {
        const response = await fetchImpl(`${host}${path}`, {
          method: "GET",
          headers: { Accept: "application/json", Authorization: `Bearer ${accountToken}` },
        });
        // #region agent log
        debugLog("H6", "jetbrainsLicense.js:discover", "access-options response", {
          host,
          path,
          status: response.status,
          ok: response.ok,
        });
        // #endregion
        if (!response.ok) continue;
        const parsed = parseJetBrainsAccessOptions(await readJson(response));
        const licenseId = pickJetBrainsLicenseId(parsed);
        // #region agent log
        debugLog("H1", "jetbrainsLicense.js:discover-parse", "access-options parsed", {
          host,
          path,
          optionsCount: parsed.length,
          picked: Boolean(licenseId),
        });
        // #endregion
        if (licenseId) return { licenseId, host };
      } catch {
        // Try the next host/path. Do not include the response body; it can carry the account email.
      }
    }
  }
  return null;
}

async function exchangeLicenseToken(accountToken, licenseId, host, fetchImpl) {
  const hosts = [host, ...HOSTS.filter((item) => item !== host)];
  for (const candidate of hosts) {
    for (const path of LICENSE_PATHS) {
      try {
        const response = await fetchImpl(`${candidate}${path}`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${accountToken}`,
          },
          body: JSON.stringify({ licenseId }),
        });
        // #region agent log
        debugLog("H3", "jetbrainsLicense.js:exchange", "license exchange response", {
          host: candidate,
          path,
          status: response.status,
          ok: response.ok,
        });
        // #endregion
        if (!response.ok) continue;
        const token = (await readJson(response))?.token;
        // #region agent log
        debugLog("H3", "jetbrainsLicense.js:exchange-token", "license exchange token parsed", {
          host: candidate,
          path,
          hasToken: typeof token === "string" && token.length > 0,
        });
        // #endregion
        if (typeof token === "string" && token) return token;
      } catch {
        // Next host/path.
      }
    }
  }
  return null;
}

// Returns a Grazie license JWT, or null when this login cannot mint one.
export async function resolveJetbrainsLicenseJwt(credentials, fetchImpl) {
  const tokens = accountTokens(credentials);
  const idPayload = decodeJwtPayload(credentials?.idToken);
  const accessPayload = decodeJwtPayload(credentials?.accessToken);
  const providerData = credentials?.providerSpecificData || {};
  const candidateLicenseId = providerData.licenseId || providerData.jbLicenseId || providerData.forcedLicenseId || null;
  // #region agent log
  debugLog("H2", "jetbrainsLicense.js:resolve-entry", "resolve jwt entry", {
    tokenCount: tokens.length,
    hasExistingGrazieJwt: Boolean(credentials?.grazieJwt),
    providerDataKeys: Object.keys(providerData).slice(0, 12),
    hasCandidateLicenseId: Boolean(candidateLicenseId),
    accessAud: Array.isArray(accessPayload?.aud) ? accessPayload.aud.slice(0, 5) : accessPayload?.aud || null,
    accessScope: accessPayload?.scope || null,
    accessClientId: accessPayload?.client_id || null,
    idTokenClaimKeys: idPayload ? Object.keys(idPayload).slice(0, 12) : [],
    accessTokenClaimKeys: accessPayload ? Object.keys(accessPayload).slice(0, 12) : [],
  });
  // #endregion
  if (!tokens.length || typeof fetchImpl !== "function") return null;

  for (const accountToken of tokens) {
    const key = cacheKey(credentials, accountToken);
    const cached = cache.get(key);
    if (cached && cached.until > Date.now()) {
      // #region agent log
      debugLog("H4", "jetbrainsLicense.js:cache-hit", "license jwt cache hit", {
        cacheKeyPrefix: key.slice(0, 8),
      });
      // #endregion
      return cached.token;
    }

    const found = await discoverLicenseId(accountToken, fetchImpl);
    if (!found) continue;
    const token = await exchangeLicenseToken(accountToken, found.licenseId, found.host, fetchImpl);
    if (!token) continue;
    const expiry = jwtExpiryMs(token);
    cache.set(key, { token, until: (expiry || Date.now() + 10 * 60 * 1000) - 60 * 1000 });
    // #region agent log
    debugLog("H4", "jetbrainsLicense.js:resolve-success", "license jwt minted", {
      tokenParts: String(token).split(".").length,
      hasExpiry: Boolean(expiry),
    });
    // #endregion
    return token;
  }
  // #region agent log
  debugLog("H5", "jetbrainsLicense.js:resolve-fail", "license jwt resolve failed", {
    tokenCount: tokens.length,
  });
  // #endregion
  return null;
}
