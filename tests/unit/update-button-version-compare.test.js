import fs from "fs";
import { describe, expect, it } from "vitest";

// Three ways to decide "is a newer than b?" for the sidebar Update now check.
// Solution 1 is the function shipped in src/app/api/version/route.js and cli/cli.js.
// Solution 3 is SemVer 2.0.0 precedence. The corpus is real version strings
// published on registry.npmjs.org (frozen in tests/fixtures).

function shippedThreeDot(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

function paddedNumericPrefix(a, b) {
  const num = (part) => {
    const match = String(part).match(/^[0-9]+/);
    return match ? Number(match[0]) : 0;
  };
  const pa = a.split(".").map(num);
  const pb = b.split(".").map(num);
  for (let i = 0; i < 3; i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function semverPrecedence(a, b) {
  const parse = (version) => {
    const withoutBuild = version.split("+")[0];
    const dash = withoutBuild.indexOf("-");
    const core = dash < 0 ? withoutBuild : withoutBuild.slice(0, dash);
    const pre = dash < 0 ? "" : withoutBuild.slice(dash + 1);
    const parts = core.split(".").map((part) => (/^[0-9]+$/.test(part) ? Number(part) : NaN));
    while (parts.length < 3) parts.push(0);
    const coreParts = parts.slice(0, 3);
    const preIds = pre
      ? pre.split(".").map((id) => (/^[0-9]+$/.test(id) ? Number(id) : id))
      : null;
    return {
      parts: coreParts,
      pre: preIds,
      ok: coreParts.every((n) => Number.isInteger(n) && n >= 0),
    };
  };
  const left = parse(a);
  const right = parse(b);
  if (!left.ok || !right.ok) return null;
  for (let i = 0; i < 3; i++) {
    if (left.parts[i] !== right.parts[i]) return left.parts[i] > right.parts[i] ? 1 : -1;
  }
  if (left.pre === null && right.pre === null) return 0;
  if (left.pre === null) return 1;
  if (right.pre === null) return -1;
  const length = Math.max(left.pre.length, right.pre.length);
  for (let i = 0; i < length; i++) {
    if (i >= left.pre.length) return -1;
    if (i >= right.pre.length) return 1;
    const x = left.pre[i];
    const y = right.pre[i];
    if (typeof x === "number" && typeof y === "number") {
      if (x !== y) return x > y ? 1 : -1;
      continue;
    }
    if (typeof x === "number") return -1;
    if (typeof y === "number") return 1;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

const corpus = JSON.parse(fs.readFileSync(new URL("../fixtures/npm-real-versions.json", import.meta.url), "utf8"));

function everyThousandth(versions, take) {
  const step = Math.max(1, Math.floor(versions.length / take));
  const sample = [];
  for (let i = 0; i < versions.length && sample.length < take; i += step) sample.push(versions[i]);
  return sample;
}

describe("Update now version compare", () => {
  it("keeps the shipped checker as a 3-segment Number compare", () => {
    const source = fs.readFileSync(new URL("../../src/app/api/version/route.js", import.meta.url), "utf8");
    expect(source).toMatch(/function compareVersions\(a, b\) \{\s*const pa = a\.split\("\."\)\.map\(Number\);\s*const pb = b\.split\("\."\)\.map\(Number\);\s*for \(let i = 0; i < 3; i\+\+\)/);
  });

  it("agrees on the live sidebar pair 0.5.123 > 0.5.116", () => {
    expect(shippedThreeDot("0.5.123", "0.5.116")).toBe(1);
    expect(paddedNumericPrefix("0.5.123", "0.5.116")).toBe(1);
    expect(semverPrecedence("0.5.123", "0.5.116")).toBe(1);
  });

  it("orders every published 9router version the same way under all three solutions", () => {
    const versions = corpus["9router"].versions;
    expect(versions.length).toBeGreaterThan(200);
    expect(versions).toContain("0.5.116");
    expect(versions).toContain("0.5.123");
    let pairs = 0;
    for (let i = 0; i < versions.length; i++) {
      for (let j = i + 1; j < versions.length; j++) {
        const oracle = semverPrecedence(versions[i], versions[j]);
        expect(oracle).not.toBeNull();
        expect(shippedThreeDot(versions[i], versions[j])).toBe(oracle);
        expect(paddedNumericPrefix(versions[i], versions[j])).toBe(oracle);
        pairs++;
      }
    }
    expect(pairs).toBeGreaterThan(20000);
  });

  it("checks a 1000-version real-world sample, where only semver handles prerelease", () => {
    const versions = Object.values(corpus).flatMap((pkg) => pkg.versions);
    expect(versions.length).toBeGreaterThan(1000);
    const sample = everyThousandth(versions, 1000);
    expect(sample).toHaveLength(1000);

    let pairs = 0;
    let shippedMiss = 0;
    let paddedMiss = 0;
    for (let i = 0; i < sample.length; i++) {
      for (let j = i + 1; j < sample.length; j++) {
        const oracle = semverPrecedence(sample[i], sample[j]);
        expect(oracle).not.toBeNull();
        pairs++;
        if (shippedThreeDot(sample[i], sample[j]) !== oracle) shippedMiss++;
        if (paddedNumericPrefix(sample[i], sample[j]) !== oracle) paddedMiss++;
      }
    }

    expect(pairs).toBe(499500);
    expect(shippedMiss).toBe(19542);
    expect(paddedMiss).toBe(18454);
    expect(shippedThreeDot("1.0.0", "1.0.0-beta1")).toBe(0);
    expect(semverPrecedence("1.0.0", "1.0.0-beta1")).toBe(1);
  });
});
