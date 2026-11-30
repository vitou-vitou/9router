import { describe, expect, it } from "vitest";
import { parseJetBrainsModelCatalog, fetchJetBrainsAiModels } from "../../open-sse/services/jetbrainsAiModels.js";

describe("JetBrains AI model catalog", () => {
  it("reads profile ids from the IDE profiles response", () => {
    const models = parseJetBrainsModelCatalog({
      profiles: [
        { id: "openai-gpt-6-1-terra", providerModelId: "gpt-6.1-terra" },
        { id: "claude-fable-5-2", providerModelId: "claude-fable-5-2" },
        { id: "openai-gpt-6-1-terra", providerModelId: "dup" },
      ],
    });
    expect(models).toEqual([
      { id: "openai-gpt-6-1-terra", name: "openai-gpt-6-1-terra" },
      { id: "claude-fable-5-2", name: "claude-fable-5-2" },
    ]);
  });

  it("reads an OpenAI-style model list", () => {
    const models = parseJetBrainsModelCatalog({
      data: [{ id: "openai-gpt-6-astra", name: "GPT-6 Astra" }],
    });
    expect(models).toEqual([{ id: "openai-gpt-6-astra", name: "GPT-6 Astra" }]);
  });

  it("returns the first catalog that has models and does not send the token twice after success", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, auth: init.headers.Authorization, jwt: init.headers["Grazie-Authenticate-JWT"] });
      if (url.endsWith("/user/v5/llm/profiles/v9")) {
        return { ok: false, status: 401, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ profiles: [{ id: "claude-opus-5-5", name: "Claude Opus 5.5" }] }),
      };
    };
    const result = await fetchJetBrainsAiModels({ accessToken: "access", idToken: "jwt" }, fetchImpl);
    expect(result.models).toEqual([{ id: "claude-opus-5-5", name: "Claude Opus 5.5" }]);
    expect(calls).toHaveLength(2);
    expect(calls[0].jwt).toBe("jwt");
    expect(calls[0].auth).toBeUndefined();
    expect(calls[1].auth).toBe("Bearer access");
  });
});
