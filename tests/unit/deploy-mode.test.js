import { describe, it, expect, afterEach, vi } from "vitest";

const ENV_KEYS = ["CONTAINER_DEPLOY", "RENDER", "FLY_APP_NAME", "K_SERVICE", "BASE_URL"];
const saved = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

async function load() {
  vi.resetModules();
  const m = await import("@/lib/deployMode.js");
  return { isHosted: m.isHosted, isContainerDeploy: m.isContainerDeploy, isSourceCheckout: m.isSourceCheckout };
}

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  vi.doUnmock("fs");
  vi.restoreAllMocks();
});

describe("Deploy Environment (isHosted / isContainerDeploy)", () => {
  it("detects Render", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.RENDER = "true";
    const { isHosted } = await load();
    expect(isHosted()).toBe(true);
  });

  it("detects the CONTAINER_DEPLOY override", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.CONTAINER_DEPLOY = "1";
    const { isHosted } = await load();
    expect(isHosted()).toBe(true);
  });

  it("detects Sevalla via BASE_URL *.sevalla.app", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.BASE_URL = "https://router-uz2an.sevalla.app";
    vi.doMock("fs", () => ({ default: { existsSync: () => false } }));
    const { isHosted } = await load();
    expect(isHosted()).toBe(true);
  });

  it("does not treat a local BASE_URL as hosted", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.BASE_URL = "http://localhost:3000";
    vi.doMock("fs", () => ({ default: { existsSync: () => false } }));
    const { isHosted } = await load();
    expect(isHosted()).toBe(false);
  });

  it("keeps isContainerDeploy as an alias of isHosted", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.RENDER = "true";
    const { isHosted, isContainerDeploy } = await load();
    expect(isContainerDeploy()).toBe(isHosted());
  });

  it("is false on a plain host with no /.dockerenv", async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    vi.doMock("fs", () => ({ default: { existsSync: () => false } }));
    const { isHosted } = await load();
    expect(isHosted()).toBe(false);
  });

  it("treats a tree whose cli package is 9router as a source checkout", async () => {
    vi.spyOn(process, "cwd").mockReturnValue("D:/src/9router");
    vi.doMock("fs", () => ({
      default: {
        existsSync: () => false,
        readFileSync: (filePath) => {
          expect(String(filePath).replaceAll("\\", "/")).toBe("D:/src/9router/cli/package.json");
          return JSON.stringify({ name: "9router" });
        },
      },
    }));
    const { isSourceCheckout } = await load();
    expect(isSourceCheckout()).toBe(true);
  });

  it("does not treat the packaged app directory as a source checkout", async () => {
    vi.spyOn(process, "cwd").mockReturnValue("D:/npm/9router/app");
    vi.doMock("fs", () => ({
      default: {
        existsSync: () => false,
        readFileSync: () => {
          throw new Error("ENOENT");
        },
      },
    }));
    const { isSourceCheckout } = await load();
    expect(isSourceCheckout()).toBe(false);
  });

  it("ignores a cli folder that is not the 9router package", async () => {
    vi.spyOn(process, "cwd").mockReturnValue("D:/other");
    vi.doMock("fs", () => ({
      default: {
        existsSync: () => false,
        readFileSync: () => JSON.stringify({ name: "other-cli" }),
      },
    }));
    const { isSourceCheckout } = await load();
    expect(isSourceCheckout()).toBe(false);
  });
});
