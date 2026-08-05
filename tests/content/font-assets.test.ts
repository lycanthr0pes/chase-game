import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const FONT_DIRECTORY = path.join(process.cwd(), "public", "fonts");
const FONT_PATH = path.join(FONT_DIRECTORY, "DotGothic16-Regular.woff2");
const LICENSE_PATH = path.join(FONT_DIRECTORY, "DotGothic16-OFL.txt");
const LAYOUT_PATH = path.join(process.cwd(), "app", "layout.tsx");
const TYPOGRAPHY_PATH = path.join(process.cwd(), "app", "typography.css");

const EXPECTED_FONT_SIZE = 500_340;
const EXPECTED_FONT_SHA256 =
  "ba8513004fcb6c03c831d7eefd7fffe457426346820054a2481c278076796b32";
const EXPECTED_LICENSE_SIZE = 4_492;
const EXPECTED_LICENSE_SHA256 =
  "b6630c61ea078cacd7fabe37d14ffe557a0b45b06683374a9aa9e24262993e33";

describe("pinned DotGothic16 assets", () => {
  it("keeps the approved full-font WOFF2 byte-for-byte", async () => {
    const font = await readFile(FONT_PATH);

    expect(font).toHaveLength(EXPECTED_FONT_SIZE);
    expect(createHash("sha256").update(font).digest("hex")).toBe(
      EXPECTED_FONT_SHA256,
    );
  });

  it("ships the upstream copyright notice and OFL 1.1 text", async () => {
    const license = await readFile(LICENSE_PATH);
    const licenseText = license.toString("utf8");

    expect(license).toHaveLength(EXPECTED_LICENSE_SIZE);
    expect(createHash("sha256").update(license).digest("hex")).toBe(
      EXPECTED_LICENSE_SHA256,
    );

    expect(licenseText).toContain(
      "Copyright 2020 The DotGothic16 Project Authors",
    );
    expect(licenseText).toContain("SIL OPEN FONT LICENSE Version 1.1");
  });

  it("applies the approved Regular face to live application text", async () => {
    const [layout, typography] = await Promise.all([
      readFile(LAYOUT_PATH, "utf8"),
      readFile(TYPOGRAPHY_PATH, "utf8"),
    ]);

    expect(layout).toContain('from "next/font/local"');
    expect(layout).toContain(
      'src: "../public/fonts/DotGothic16-Regular.woff2"',
    );
    expect(layout).toContain('style: "normal"');
    expect(layout).toContain('weight: "400"');
    expect(layout).toContain("className={dotGothic16.className}");
    expect(layout).toContain('import { preload } from "react-dom"');
    expect(layout).toContain("withDeploymentBasePath");
    expect(layout).toContain(
      'preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.headings["stage-clear"].path)',
    );
    expect(layout).toContain(
      'preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.headings["game-clear"].path)',
    );

    expect(typography).toMatch(/html\s*{[^}]*font-size:\s*16px;/);
    expect(typography).toMatch(/body\s*{[^}]*font-size:\s*1rem;/);
    expect(typography).toMatch(/body\s*{[^}]*font-weight:\s*400;/);
    expect(typography).toMatch(/body\s*{[^}]*font-synthesis:\s*none;/);
  });
});
