import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  createActorPositionSummary,
  LiveRegion,
  PixelHeading,
  PIXEL_HEADING_COPY,
} from "@/components/game/a11y";
import {
  PIXEL_ASSET_MANIFEST,
  type PixelHeading as PixelHeadingName,
} from "@/lib/visual";

const HEADING_CASES = [
  ["title", "猫とネズミの おいかけっこ"],
  ["stage-select", "ステージをえらぶ"],
  ["help", "あそびかた"],
  ["stage-clear", "ステージクリア"],
  ["game-clear", "ゲームクリア"],
] as const satisfies readonly (readonly [PixelHeadingName, string])[];

afterEach(cleanup);

describe("PixelHeading", () => {
  it.each(HEADING_CASES)(
    "renders the %s Figma PNG with identical hidden semantic copy",
    (heading, copy) => {
      render(<PixelHeading heading={heading} level={1} />);

      const semanticHeading = screen.getByRole("heading", {
        level: 1,
        name: copy,
      });
      const image = semanticHeading.querySelector("img");
      const asset = PIXEL_ASSET_MANIFEST.headings[heading];

      expect(PIXEL_HEADING_COPY[heading]).toBe(copy);
      expect(semanticHeading).toHaveAttribute(
        "data-figma-node-id",
        asset.figmaNodeId,
      );
      expect(semanticHeading).toHaveAttribute("data-heading", heading);
      expect(semanticHeading).toHaveAttribute("data-scale", "1");
      expect(image).toHaveAttribute("src", asset.path);
      expect(image).toHaveAttribute("width", String(asset.width));
      expect(image).toHaveAttribute("height", String(asset.height));
      expect(image).toHaveAttribute("loading", "eager");
      expect(image).toHaveAttribute("alt", "");
      expect(image).toHaveAttribute("aria-hidden", "true");
      expect(semanticHeading.querySelector("span")).toHaveTextContent(copy);
    },
  );

  it("uses h2 semantics and exact integer 2x dimensions when requested", () => {
    const asset = PIXEL_ASSET_MANIFEST.headings.title;

    render(<PixelHeading heading="title" level={2} scale={2} />);

    const heading = screen.getByRole("heading", {
      level: 2,
      name: PIXEL_HEADING_COPY.title,
    });
    const image = heading.querySelector("img");

    expect(image).toHaveAttribute("width", String(asset.width * 2));
    expect(image).toHaveAttribute("height", String(asset.height * 2));
    expect(heading).toHaveAttribute("data-scale", "2");
  });
});

describe("createActorPositionSummary", () => {
  it("converts zero-based cat and mouse positions to Japanese row-column copy", () => {
    expect(
      createActorPositionSummary({
        rows: 5,
        columns: 7,
        cat: { row: 0, col: 1 },
        mouse: { row: 4, col: 6 },
      }),
    ).toBe("5行7列の盤面。猫は1行2列。ネズミは5行7列。");
  });

  it("rejects coordinates outside the declared board", () => {
    expect(() =>
      createActorPositionSummary({
        rows: 3,
        columns: 3,
        cat: { row: 3, col: 0 },
        mouse: { row: 0, col: 2 },
      }),
    ).toThrow("Cat position must be on an integer board coordinate");
  });
});

describe("LiveRegion", () => {
  it("provides a dedicated atomic polite status region", () => {
    render(<LiveRegion message="ネズミは待機しました。猫の番です。" />);

    const region = screen.getByRole("status");

    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    expect(region).toHaveTextContent("ネズミは待機しました。猫の番です。");
  });

  it("adds deferred content after mounting an initially empty live region", () => {
    render(
      <LiveRegion
        deferInitialAnnouncement
        message="ステージ 2 を開始しました。猫を動かしてください。"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "ステージ 2 を開始しました。猫を動かしてください。",
    );
  });

  it("mutates the region again when a new event repeats the same message", async () => {
    const message = "最初からやり直しました。猫とネズミを初期位置に戻しました。";
    const { rerender } = render(
      <LiveRegion announcementKey={1} message={message} />,
    );
    const region = screen.getByRole("status");
    const mutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => mutations.push(...records));
    observer.observe(region, { childList: true, subtree: true });

    rerender(<LiveRegion announcementKey={2} message={message} />);
    await waitFor(() => {
      expect(mutations.length).toBeGreaterThanOrEqual(2);
      expect(region).toHaveTextContent(message);
    });
    observer.disconnect();

    expect(mutations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "childList" }),
      ]),
    );
  });
});
