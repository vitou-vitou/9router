import { describe, expect, it } from "vitest";
import {
  parseJetBrainsAccessOptions,
  pickJetBrainsLicenseId,
  resolveJetbrainsLicenseJwt,
  clearJetbrainsLicenseCache,
} from "../../open-sse/services/jetbrainsLicense.js";

describe("JetBrains license JWT exchange", () => {
  it("reads license options and skips a disabled license", () => {
    const options = parseJetBrainsAccessOptions({
      aiAccessOptions: [
        { type: "workspace", workspaceId: "w1", workspaceName: "Team" },
        { type: "license", licenseId: "off", aiAccessEnabled: false },
        { type: "license", licenseId: "on", aiAccessEnabled: true, licensedTo: "person@example.com" },
      ],
    });
    expect(pickJetBrainsLicenseId(options)).toBe("on");
  });

  it("posts the discovered license id and returns the minted token", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, method: init.method, auth: init.headers.Authorization, body: init.body });
      if (url.endsWith("/ai-access-options") && url.includes("api.jetbrains.ai")) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      if (url.endsWith("/ai-access-options")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ aiAccessOptions: [{ type: "license", licenseId: "LIC-TEST", aiAccessEnabled: true }] }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ token: "minted.jwt.token" }) };
    };

    const token = await resolveJetbrainsLicenseJwt({
      connectionId: "conn-1",
      accessToken: "account-token",
      idToken: "id-token",
    }, fetchImpl);

    expect(token).toBe("minted.jwt.token");
    const post = calls.find((call) => call.method === "POST");
    expect(post.auth).toBe("Bearer account-token");
    expect(JSON.parse(post.body)).toEqual({ licenseId: "LIC-TEST" });
    expect(calls.some((call) => call.auth === "Bearer id-token")).toBe(false);

    clearJetbrainsLicenseCache({ connectionId: "conn-1" });
  });

  it("parses nested license objects from access-options payloads", () => {
    const options = parseJetBrainsAccessOptions({
      aiAccessOptions: [
        { workspace: { workspaceId: "w1" } },
        { type: "license", license: { licenseId: "nested-one", aiAccessEnabled: true } },
        { License: { licenseId: "nested-two", aiAccessEnabled: false } },
      ],
    });
    expect(options).toEqual([
      { licenseId: "nested-one", aiAccessEnabled: true },
      { licenseId: "nested-two", aiAccessEnabled: false },
    ]);
    expect(pickJetBrainsLicenseId(options)).toBe("nested-one");
  });
});
