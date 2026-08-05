const INVALID_BASE_PATH_CHARACTER = /[?#\\\s]/;

/**
 * Validates the build-time path used when the static export is mounted below
 * a host root, for example `/~b000000/pcr8/chase-game`.
 */
export function normalizeDeploymentBasePath(
  value: string | undefined,
): string {
  if (value === undefined || value === "") {
    return "";
  }
  if (value !== value.trim()) {
    throw new TypeError("NEXT_PUBLIC_BASE_PATH must not contain outer spaces.");
  }
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.endsWith("/") ||
    value.includes("//") ||
    INVALID_BASE_PATH_CHARACTER.test(value)
  ) {
    throw new TypeError(
      "NEXT_PUBLIC_BASE_PATH must be an absolute URL path without a trailing slash, query, hash, whitespace, or empty segment.",
    );
  }

  const segments = value.slice(1).split("/");
  if (segments.some((segment) => segment === "." || segment === "..")) {
    throw new TypeError(
      "NEXT_PUBLIC_BASE_PATH must not contain dot path segments.",
    );
  }
  return value;
}

export const DEPLOYMENT_BASE_PATH = normalizeDeploymentBasePath(
  process.env.NEXT_PUBLIC_BASE_PATH,
);

export function joinDeploymentBasePath(
  basePath: string,
  path: `/${string}`,
): string {
  const normalizedBasePath = normalizeDeploymentBasePath(basePath);
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new TypeError("A public asset path must be root-relative.");
  }
  return `${normalizedBasePath}${path}`;
}

export function withDeploymentBasePath(path: `/${string}`): string {
  return joinDeploymentBasePath(DEPLOYMENT_BASE_PATH, path);
}
