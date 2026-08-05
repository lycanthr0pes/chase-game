import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { CSSProperties, ReactNode } from "react";
import { preload } from "react-dom";

import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
} from "@/lib/visual";

import "./globals.css";
import "./typography.css";

const dotGothic16 = localFont({
  src: "../public/fonts/DotGothic16-Regular.woff2",
  display: "swap",
  preload: false,
  style: "normal",
  weight: "400",
});

export const metadata: Metadata = {
  title: "猫とネズミの おいかけっこ",
  description: "猫でネズミを追い詰めるターン制パズル",
  icons: {
    icon: [
      {
        url: withDeploymentBasePath(PIXEL_ASSET_MANIFEST.favicon.path),
        type: "image/png",
        sizes: "32x32",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.backgrounds.chase.path), {
    as: "image",
    type: "image/png",
  });
  preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.decorations.catHood.standard.path), {
    as: "image",
    type: "image/png",
  });
  preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.headings["stage-clear"].path), {
    as: "image",
    type: "image/png",
  });
  preload(withDeploymentBasePath(PIXEL_ASSET_MANIFEST.headings["game-clear"].path), {
    as: "image",
    type: "image/png",
  });

  return (
    <html lang="ja">
      <body
        className={dotGothic16.className}
        style={
          {
            "--asset-chase-background": `url("${withDeploymentBasePath(PIXEL_ASSET_MANIFEST.backgrounds.chase.path)}")`,
          } as CSSProperties
        }
      >
        {children}
      </body>
    </html>
  );
}
