import type { NextConfig } from "next";

import { normalizeDeploymentBasePath } from "./lib/deployment-path";

const basePath = normalizeDeploymentBasePath(
  process.env.NEXT_PUBLIC_BASE_PATH,
);

const nextConfig: NextConfig = {
  basePath,
  output: "export",
  reactStrictMode: true,
};

export default nextConfig;
