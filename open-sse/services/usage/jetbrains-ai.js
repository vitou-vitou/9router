/**
 * JetBrains AI monthly credits — same math as PhpStorm 2026.2.4 Air.
 *
 * Amounts in the quota JSON are 1/100000 of a credit. PhpStorm stores the
 * quotient as a 32-bit float, rounds that float to the parenthetical count,
 * and rounds (available / total) to the percent. Those two roundings disagree:
 * 1.86 of 3 is "2 / 3" and 62%.
 *
 * Workspace: GET /quota/api/quota/get with Authorization: Bearer.
 * License:   POST /user/v5/quota/get with Grazie-Authenticate-JWT.
 * Reset is a second call to the matching refill URL.
 */

import { U, fetchWithTimeout } from "./shared.js";

const CREDIT_UNIT = 100000;

function f32(value) {
  const buf = new Float32Array(1);
  buf[0] = value;
  return buf[0];
}

// Java Math.round(float) — half goes toward +infinity.
function roundToInt(value) {
  return Math.floor(f32(f32(value) + f32(0.5)));
}

function creditCount(value) {
  return Math.max(0, roundToInt(value));
}

function percentLeft(available, total) {
  if (!(total > 0)) return 0;
  let fraction = f32(f32(available) / f32(total));
  if (fraction < 0) fraction = 0;
  if (fraction > 1) fraction = f32(1);
  return roundToInt(f32(fraction * f32(100)));
}

function displayCredits(available, total) {
  return {
    available: f32(Math.max(available, 0) / CREDIT_UNIT),
    total: f32(total / CREDIT_UNIT),
  };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function creditAmount(node) {
  if (typeof node === "number" && Number.isFinite(node)) return node;
  if (typeof node === "string" && node.trim()) {
    const parsed = Number(node);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (isObject(node)) return creditAmount(node.amount);
  return null;
}

function sectionCredits(section) {
  const maximum = creditAmount(section.maximum);
  let available = creditAmount(section.available);
  if (available == null && maximum != null) {
    const spent = creditAmount(section.current);
    available = spent == null ? null : maximum - spent;
  }
  if (maximum == null || available == null) return null;
  return displayCredits(available, maximum);
}

/**
 * @param {unknown} body
 * @returns {{ monthly: {available: number, total: number}|null, topUp: {available: number, total: number}|null }|null}
 */
export function parseJetBrainsQuota(body) {
  const current = isObject(body?.current) ? body.current : null;
  if (!current) return null;

  const tariff = isObject(current.tariffQuota) ? current.tariffQuota : null;
  const topUp = isObject(current.topUpQuota) ? current.topUpQuota : null;
  let monthly = null;
  let topUpSection = null;

  if (tariff || topUp) {
    monthly = tariff ? sectionCredits(tariff) : null;
    topUpSection = topUp ? sectionCredits(topUp) : null;
  } else {
    const spent = creditAmount(current.current);
    const maximum = creditAmount(current.maximum);
    if (spent == null || maximum == null) return null;
    monthly = displayCredits(Math.min(maximum - spent, maximum), maximum);
  }

  if (!monthly && !topUpSection) return null;
  return { monthly, topUp: topUpSection };
}

function epochMillis(node) {
  if (typeof node === "number" && Number.isFinite(node)) return node;
  return null;
}

/** @param {unknown} body @returns {string|null} */
export function parseJetBrainsRefill(body) {
  const current = isObject(body?.current) ? body.current : null;
  if (!current) return null;
  const next = epochMillis(current.next);
  if (next != null) return new Date(next).toISOString();
  const last = epochMillis(current.last);
  const tariff = isObject(current.tariff) ? current.tariff : null;
  if (last == null || !tariff) return null;
  const period = epochMillis(tariff.periodMillis)
    ?? epochMillis(isObject(tariff.period) ? tariff.period.millis : null);
  if (period == null) return null;
  return new Date(last + period).toISOString();
}

function quotaRow(name, section, resetAt) {
  return {
    name,
    used: creditCount(section.available),
    total: creditCount(section.total),
    percentage: percentLeft(section.available, section.total),
    resetAt: resetAt || null,
  };
}

function rawToken(token) {
  return token.replace(/^Bearer\s+/i, "").trim();
}

async function requestJson(url, method, headers, proxyOptions) {
  const response = await fetchWithTimeout(url, {
    method,
    headers: { Accept: "application/json", ...headers },
  }, 10000, proxyOptions);
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}

/**
 * @param {string|null|undefined} accessToken
 * @param {string|null|undefined} apiKey
 * @param {object|null} proxyOptions
 */
export async function getJetBrainsAiUsage(accessToken = null, apiKey = null, proxyOptions = null) {
  const token = rawToken(typeof accessToken === "string" && accessToken.trim()
    ? accessToken
    : (typeof apiKey === "string" ? apiKey : ""));
  if (!token) {
    return { message: "JetBrains AI access token not available. Add a connection to view usage." };
  }

  const endpoints = U("jetbrains-ai");
  const bearer = { Authorization: `Bearer ${token}` };
  const jwt = { "Grazie-Authenticate-JWT": token };
  const attempts = [
    { url: endpoints.url, method: "GET", headers: bearer, refillUrl: endpoints.refillUrl, refillMethod: "GET" },
    { url: endpoints.legacyUrl, method: "POST", headers: jwt, refillUrl: endpoints.legacyRefillUrl, refillMethod: "POST" },
  ];

  let attemptsRun = 0;
  let authFailures = 0;
  let lastStatus = null;
  let lastError = null;

  for (const attempt of attempts) {
    if (!attempt.url) continue;
    attemptsRun += 1;
    try {
      const result = await requestJson(attempt.url, attempt.method, attempt.headers, proxyOptions);
      if (result.status === 401 || result.status === 403) {
        authFailures += 1;
        continue;
      }
      if (!result.ok) {
        lastStatus = result.status;
        continue;
      }
      const parsed = parseJetBrainsQuota(result.data);
      if (!parsed) continue;

      let resetAt = null;
      if (attempt.refillUrl) {
        try {
          const refill = await requestJson(attempt.refillUrl, attempt.refillMethod, attempt.headers, proxyOptions);
          if (refill.ok) resetAt = parseJetBrainsRefill(refill.data);
        } catch {
          resetAt = null;
        }
      }

      const quotas = {};
      if (parsed.monthly) quotas.Monthly = quotaRow("Monthly", parsed.monthly, resetAt);
      const showTopUp = parsed.topUp && (parsed.topUp.available > 0 || !parsed.monthly);
      if (showTopUp) quotas["Top-up"] = quotaRow("Top-up", parsed.topUp, parsed.monthly ? null : resetAt);
      return { plan: "JetBrains AI", quotas };
    } catch (error) {
      lastError = error;
    }
  }

  if (attemptsRun > 0 && authFailures === attemptsRun) {
    return { plan: "JetBrains AI", message: "JetBrains AI authentication failed. Check the connection." };
  }
  if (lastError) {
    return { plan: "JetBrains AI", message: `JetBrains AI error: ${lastError.message}` };
  }
  if (lastStatus) {
    return { plan: "JetBrains AI", message: `JetBrains AI usage API error (${lastStatus})` };
  }
  return { plan: "JetBrains AI", message: "JetBrains AI returned no quota." };
}
