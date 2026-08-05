import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

const SCRIPT = "scripts/build-university.mjs";

function runScript(...args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

describe("build-university CLI", () => {
  it("documents personal pcr8 and shared r8 build modes", () => {
    const result = runScript("--help");

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--user USER");
    expect(result.stdout).toContain("--team TEAM");
    expect(result.stdout).toContain("/~apc/r8/TEAM/SITE");
  });

  it("requires exactly one deployment target", () => {
    const missing = runScript();
    const conflicting = runScript("--user", "b000000", "--team", "A");

    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toContain("exactly one of --user or --team");
    expect(conflicting.status).not.toBe(0);
    expect(conflicting.stderr).toContain("exactly one of --user or --team");
  });

  it("restricts a team name to the course's one-letter identifier", () => {
    const result = runScript("--team", "AB");

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("--team must be exactly one letter");
  });
});
