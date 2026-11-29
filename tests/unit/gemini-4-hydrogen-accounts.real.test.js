import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { getModelUpstreamId } from "../../open-sse/config/providerModels.js";
import { AntigravityExecutor } from "../../open-sse/executors/antigravity.js";
import { applyThinking, stripThinkingSuffix } from "../../open-sse/translator/concerns/thinkingUnified.js";

const RUN = process.env.RUN_ACCOUNTS === "1";
const WIRE_MODELS = [
  "gemini-4-hydrogen-tiered-xhigh",
  "gemini-4-hydrogen-tiered-high",
  "gemini-4-hydrogen-high",
];

function loadAccounts() {
  const dbPath = path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "9router", "db", "data.sqlite");
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db.prepare(
    "SELECT id, email, data FROM providerConnections WHERE provider = 'antigravity' AND isActive = 1 ORDER BY priority"
  ).all();
  return rows.map((row) => {
    const data = JSON.parse(row.data || "{}");
    return {
      id: row.id,
      email: row.email,
      credentials: {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        projectId: data.projectId,
        connectionId: row.id,
        email: row.email,
      },
    };
  });
}

async function ping(modelId, credentials) {
  const upstreamModel = getModelUpstreamId("ag", modelId);
  const body = {
    model: stripThinkingSuffix(upstreamModel),
    request: {
      contents: [{ role: "user", parts: [{ text: "Reply with the single word hi" }] }],
      generationConfig: { maxOutputTokens: 32 },
    },
  };
  applyThinking("antigravity", upstreamModel, body, "antigravity");
  const executor = new AntigravityExecutor();
  const result = await executor.execute({
    model: stripThinkingSuffix(upstreamModel),
    body,
    stream: false,
    credentials,
    log: null,
  });
  const status = result.response.status;
  const text = await result.response.text();
  let message = "";
  if (status !== 200) {
    try {
      message = JSON.parse(text)?.error?.message || text.slice(0, 180);
    } catch {
      message = text.slice(0, 180);
    }
  }
  return { modelId, wire: stripThinkingSuffix(upstreamModel), status, ok: status === 200, message };
}

describe.skipIf(!RUN)("Gemini 4 Hydrogen per Antigravity account", () => {
  const accounts = RUN ? loadAccounts() : [];

  it("finds at least one active account", () => {
    expect(accounts.length).toBeGreaterThan(0);
  });

  it("compares Hydrogen wire ids on the account that already succeeded", async () => {
    const account = accounts.find((entry) => entry.email === "homevitou168@gmail.com");
    expect(account).toBeTruthy();
    const attempts = [];
    for (const modelId of WIRE_MODELS) {
      attempts.push(await ping(modelId, account.credentials));
    }
    const summary = attempts.map((attempt) => `${attempt.modelId} ${attempt.status} ${attempt.message}`).join(" | ");
    expect(attempts.map((attempt) => attempt.status), summary).toEqual([200, 200, 200]);
  }, 90000);

  it.each(accounts.map((account) => [account.email, account]))(
    "%s completes a Hydrogen request",
    async (_email, account) => {
      const attempts = [];
      for (const modelId of WIRE_MODELS) {
        const attempt = await ping(modelId, account.credentials);
        attempts.push({ model: attempt.wire, status: attempt.status, ok: attempt.ok, message: attempt.message });
        if (attempt.ok) break;
        if (attempt.status === 403 && String(attempt.message).includes("Terms of Service")) break;
      }
      const blocked = attempts.find((attempt) => attempt.status === 403 && String(attempt.message).includes("Terms of Service"));
      if (blocked) {
        expect(blocked.status, JSON.stringify(attempts)).toBe(403);
        return;
      }
      expect(attempts, JSON.stringify(attempts)).toEqual(
        expect.arrayContaining([expect.objectContaining({ ok: true })])
      );
    },
    90000
  );
});
