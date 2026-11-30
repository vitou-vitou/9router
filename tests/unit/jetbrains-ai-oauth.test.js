import { describe, it, expect } from "vitest";
import { getProvider } from "../../src/lib/oauth/providers/index.js";

describe("jetbrains-ai oauth", () => {
  it("builds the Junie CLI authorize URL for the fixed loopback callback", () => {
    const provider = getProvider("jetbrains-ai");
    expect(provider.flowType).toBe("authorization_code_pkce");
    expect(provider.fixedPort).toBe(62345);
    expect(provider.callbackPath).toBe("/");

    const url = new URL(provider.buildAuthUrl(
      provider.config,
      "http://localhost:62345",
      "state-1",
      "challenge-1",
    ));
    expect(`${url.origin}${url.pathname}`).toBe("https://junie.jetbrains.com/cli-auth");
    expect(url.searchParams.get("client_id")).toBe("junie-cli");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:62345");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-1");
    expect(url.searchParams.get("code_challenge_method")).toBeNull();
    expect(url.searchParams.get("response_type")).toBeNull();
    expect(url.searchParams.get("state")).toBe("state-1");
    expect(url.search).toContain("scope=offline_access%20openid%20jb-authn-service");
  });
});
