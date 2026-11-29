import fs from "fs";
import path from "path";

// Deploy Environment module.
// A hosted deploy (PaaS / container / ephemeral VM) has no global npm install to
// upgrade and no persistent fs: `npm i -g 9router` is a no-op there, and the
// shutdown step of the self-update flow just kills the instance. Update = redeploy.
// Detection is data-driven: one row per platform. Adding a PaaS = one detector,
// never a code edit scattered across callers. Set CONTAINER_DEPLOY=1 to force.
const DETECTORS = [
  { id: "override", detect: () => process.env.CONTAINER_DEPLOY === "1" },
  { id: "render", detect: () => !!process.env.RENDER },
  { id: "fly", detect: () => !!process.env.FLY_APP_NAME },
  { id: "cloudrun", detect: () => !!process.env.K_SERVICE },
  // Sevalla: prefer the dedicated SVL_APP_ID env var (from master), fall back to
  // the BASE_URL *.sevalla.app heuristic if the env var is absent.
  { id: "sevalla", detect: () => !!process.env.SVL_APP_ID || (typeof process.env.BASE_URL === "string" && process.env.BASE_URL.endsWith(".sevalla.app")) },
  { id: "docker", detect: () => { try { return fs.existsSync("/.dockerenv"); } catch { return false; } } },
];

export function isHosted() {
  return DETECTORS.some((d) => d.detect());
}

// A source checkout is this project tree: cli/package.json is the published
// Router package, and the dashboard process was started from the tree root.
// `npm i -g 9router` does not replace that process. The packaged CLI runs
// with cwd set to its standalone app directory, which has no cli/package.json.
export function isSourceCheckout() {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "cli", "package.json"), "utf8");
    return JSON.parse(raw).name === "9router";
  } catch {
    return false;
  }
}

// Back-compat alias: callers migrate lazily; both names answer the same question.
export const isContainerDeploy = isHosted;
