import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { PIXEL_ASSET_MANIFEST } from "@/lib/visual";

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
        url: PIXEL_ASSET_MANIFEST.favicon.path,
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
  return (
    <html lang="ja">
      <body className={dotGothic16.className}>{children}</body>
    </html>
  );
}
