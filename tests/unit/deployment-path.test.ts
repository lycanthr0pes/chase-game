import { describe, expect, it } from "vitest";

import {
  joinDeploymentBasePath,
  normalizeDeploymentBasePath,
} from "@/lib/deployment-path";

describe("deployment base path", () => {
  it("accepts the root deployment and a university public_html path", () => {
    expect(normalizeDeploymentBasePath(undefined)).toBe("");
    expect(normalizeDeploymentBasePath("")).toBe("");
    expect(
      normalizeDeploymentBasePath("/~b000000/pcr8/chase-game"),
    ).toBe("/~b000000/pcr8/chase-game");
  });

  it.each([
    "relative/path",
    "//example.com/path",
    "/trailing/",
    "/empty//segment",
    "/dot/../segment",
    "/query?value=1",
    "/hash#value",
    "/white space",
    " /outer-space",
  ])("rejects an unsafe or unsupported base path: %s", (basePath) => {
    expect(() => normalizeDeploymentBasePath(basePath)).toThrow(TypeError);
  });

  it("prefixes public assets exactly once", () => {
    expect(joinDeploymentBasePath("", "/assets/pixel/icons/help.png")).toBe(
      "/assets/pixel/icons/help.png",
    );
    expect(
      joinDeploymentBasePath(
        "/~b000000/pcr8/chase-game",
        "/assets/pixel/icons/help.png",
      ),
    ).toBe(
      "/~b000000/pcr8/chase-game/assets/pixel/icons/help.png",
    );
  });
});
