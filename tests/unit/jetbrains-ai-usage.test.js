import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../open-sse/utils/proxyFetch.js", () => ({
  proxyAwareFetch: vi.fn(),
}));

import { proxyAwareFetch } from "../../open-sse/utils/proxyFetch.js";
import { getUsageForProvider } from "../../open-sse/services/usage.js";

const QUOTA_URL = "https://api.jetbrains.ai/quota/api/quota/get";
const LEGACY_QUOTA_URL = "https://api.jetbrains.ai/user/v5/quota/get";
const REFILL_URL = "https://api.jetbrains.ai/quota/api/quota/refill";

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("getUsageForProvider(jetbrains-ai)", () => {
  beforeEach(() => {
    vi.mocked(proxyAwareFetch).mockReset();
  });

  it("tracks monthly credits the way PhpStorm labels them", async () => {
    // 186000/100000 = 1.86 credits left of 3. The IDE rounds the counts to 2 / 3
    // and the float ratio to 62%. A bar from 2/3 would show 67%.
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) {
        return jsonResponse({
          current: { tariffQuota: { available: 186000, maximum: 300000 } },
        });
      }
      if (url === REFILL_URL) {
        return jsonResponse({ current: { next: 1790000000000 } });
      }
      return jsonResponse({}, 404);
    });

    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jb_token" });
    const [url, opts] = vi.mocked(proxyAwareFetch).mock.calls[0];
    expect(url).toBe(QUOTA_URL);
    expect(opts.method).toBe("GET");
    expect(opts.headers.Authorization).toBe("Bearer jb_token");
    expect(out.plan).toBe("JetBrains AI");
    expect(out.quotas.Monthly).toMatchObject({
      used: 2,
      total: 3,
      percentage: 62,
      resetAt: "2026-09-21T14:13:20.000Z",
    });
    expect(out.quotas.Monthly.percentageIsUsed).not.toBe(true);
    expect(out.quotas["Top-up"]).toBeUndefined();
  });

  it("rounds a half credit up, matching Java Math.round", async () => {
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) {
        return jsonResponse({
          current: { tariffQuota: { available: 50000, maximum: 100000 } },
        });
      }
      return jsonResponse({ current: {} });
    });
    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jb_token" });
    expect(out.quotas.Monthly).toMatchObject({ used: 1, total: 1, percentage: 50 });
  });

  it("falls through to the license quota endpoint when the bearer body has no quota", async () => {
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) return jsonResponse({ current: { unrelated: true } });
      if (url === LEGACY_QUOTA_URL) {
        return jsonResponse({
          current: { current: 114000, maximum: 300000 },
        });
      }
      return jsonResponse({ current: { next: 1790000000000 } });
    });

    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jwt_token" });
    const legacy = vi.mocked(proxyAwareFetch).mock.calls.find((call) => call[0] === LEGACY_QUOTA_URL);
    expect(legacy[1].method).toBe("POST");
    expect(legacy[1].headers["Grazie-Authenticate-JWT"]).toBe("jwt_token");
    expect(out.quotas.Monthly).toMatchObject({ used: 2, total: 3, percentage: 62 });
  });

  it("puts the refill instant on a top-up row when there is no monthly pool", async () => {
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) {
        return jsonResponse({
          current: { topUpQuota: { available: 50000, maximum: 100000 } },
        });
      }
      if (url === REFILL_URL) {
        return jsonResponse({ current: { next: 1790000000000 } });
      }
      return jsonResponse({}, 404);
    });
    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jb_token" });
    expect(out.quotas.Monthly).toBeUndefined();
    expect(out.quotas["Top-up"]).toMatchObject({
      used: 1,
      total: 1,
      percentage: 50,
      resetAt: "2026-09-21T14:13:20.000Z",
    });
  });

  it("shows a top-up row only when the IDE would append one", async () => {
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) {
        return jsonResponse({
          current: {
            tariffQuota: { available: 186000, maximum: 300000 },
            topUpQuota: { available: 50000, maximum: 100000 },
          },
        });
      }
      return jsonResponse({ current: {} });
    });
    const shown = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jb_token" });
    expect(shown.quotas["Top-up"]).toMatchObject({ used: 1, total: 1, percentage: 50 });

    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) {
        return jsonResponse({
          current: {
            tariffQuota: { available: 186000, maximum: 300000 },
            topUpQuota: { available: 0, maximum: 100000 },
          },
        });
      }
      return jsonResponse({ current: {} });
    });
    const hidden = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "jb_token" });
    expect(hidden.quotas["Top-up"]).toBeUndefined();
  });

  it("reports auth failure when both quota calls reject the token", async () => {
    vi.mocked(proxyAwareFetch).mockResolvedValue(jsonResponse({}, 401));
    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "bad" });
    expect(out.plan).toBe("JetBrains AI");
    expect(out.message).toMatch(/authentication/i);
    expect(out.quotas).toBeUndefined();
  });

  it("reports the API error when only one quota call rejects the token", async () => {
    vi.mocked(proxyAwareFetch).mockImplementation(async (url) => {
      if (url === QUOTA_URL) return jsonResponse({}, 401);
      if (url === LEGACY_QUOTA_URL) return jsonResponse({}, 500);
      return jsonResponse({}, 404);
    });
    const out = await getUsageForProvider({ provider: "jetbrains-ai", accessToken: "bad" });
    expect(out.message).toMatch(/error \(500\)/i);
    expect(out.quotas).toBeUndefined();
  });

  it("asks for a token when missing", async () => {
    const out = await getUsageForProvider({ provider: "jetbrains-ai" });
    expect(out.message).toMatch(/not available/i);
    expect(proxyAwareFetch).not.toHaveBeenCalled();
  });
});
