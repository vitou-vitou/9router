import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
const resolveJwtMock = vi.fn();

vi.mock("../../open-sse/utils/proxyFetch.js", () => ({
  proxyAwareFetch: (...args) => fetchMock(...args),
}));

vi.mock("../../open-sse/services/jetbrainsLicense.js", () => ({
  resolveJetbrainsLicenseJwt: (...args) => resolveJwtMock(...args),
}));

const { DefaultExecutor } = await import("../../open-sse/executors/default.js");

describe("JetBrains AI executor auth flow", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    resolveJwtMock.mockReset();
  });

  it("prefers minted Grazie JWT for chat headers", () => {
    const ex = new DefaultExecutor("jetbrains-ai");
    const headers = ex.buildHeaders({
      grazieJwt: "minted-license-jwt",
      idToken: "junie-id-token",
      accessToken: "junie-access-token",
      runtimeTransport: {
        headers: { "X-LLM-Model": "openai" },
        auth: { combined: true, licenseJwt: true, header: "Grazie-Authenticate-JWT", scheme: "raw" },
      },
    }, false, "https://api.jetbrains.ai/user/v5/llm/openai/v1/chat/completions", "openai-gpt-6-1-terra", {});

    expect(headers["Grazie-Authenticate-JWT"]).toBe("minted-license-jwt");
    expect(headers.Authorization).toBeUndefined();
  });

  it("mints and applies license jwt before upstream request", async () => {
    resolveJwtMock.mockResolvedValue("minted-license-jwt");
    fetchMock.mockResolvedValue({ status: 200, ok: true, headers: { get: () => "" } });
    const ex = new DefaultExecutor("jetbrains-ai");
    const credentials = {
      connectionId: "jb-1",
      accessToken: "junie-access-token",
      idToken: "junie-id-token",
    };

    const out = await ex.execute({
      model: "openai-gpt-6-1-terra",
      body: { messages: [{ role: "user", content: "hi" }] },
      stream: false,
      credentials,
      proxyOptions: null,
    });

    expect(out.response.status).toBe(200);
    expect(resolveJwtMock).toHaveBeenCalledTimes(1);
    expect(credentials.grazieJwt).toBe("minted-license-jwt");
    const request = fetchMock.mock.calls[0];
    expect(request[1].headers["Grazie-Authenticate-JWT"]).toBe("minted-license-jwt");
  });
});
