import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { createBrotliCompress, createGzip } from "node:zlib";

function readLastOption(name) {
  let value;

  for (let index = 2; index < process.argv.length; index += 1) {
    const argument = process.argv[index];
    if (argument === name) {
      const nextArgument = process.argv[index + 1];
      if (nextArgument === undefined || nextArgument.startsWith("--")) {
        throw new Error(`${name} requires a value.`);
      }
      value = nextArgument;
      index += 1;
    } else if (argument?.startsWith(`${name}=`)) {
      value = argument.slice(name.length + 1);
    }
  }

  return value;
}

const host =
  readLastOption("--host") ??
  process.env.CHASE_STATIC_HOST ??
  "127.0.0.1";
const portText =
  readLastOption("--port") ??
  process.env.CHASE_STATIC_PORT ??
  "3200";
const port = Number(portText);
const requestedBasePath =
  readLastOption("--base-path") ??
  process.env.CHASE_STATIC_BASE_PATH ??
  "";

function normalizeBasePath(value) {
  if (value === "") {
    return "";
  }
  if (
    value !== value.trim() ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.endsWith("/") ||
    value.includes("//") ||
    /[?#\\\s]/.test(value) ||
    value
      .slice(1)
      .split("/")
      .some((segment) => segment === "." || segment === "..")
  ) {
    throw new Error(`Invalid base path: ${value}`);
  }
  return value;
}

const basePath = normalizeBasePath(requestedBasePath);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error(`Invalid port: ${portText}`);
}
const outputRoot = resolve(process.cwd(), "out");
const outputRootPrefix = `${outputRoot}${sep}`;
const indexPath = resolve(outputRoot, "index.html");
const devtoolsDiscoveryPath =
  "/.well-known/appspecific/com.chrome.devtools.json";

if (!existsSync(indexPath)) {
  throw new Error(
    `Static export is missing at ${indexPath}. Run the production build first.`,
  );
}

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webmanifest", "application/manifest+json"],
  [".woff2", "font/woff2"],
]);

const compressibleExtensions = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".svg",
  ".txt",
  ".webmanifest",
]);

function encodingQuality(accepted, encoding) {
  let wildcardQuality = 0;

  for (const entry of accepted.split(",")) {
    const [rawName = "", ...parameters] = entry.trim().split(";");
    const name = rawName.trim().toLowerCase();
    const qualityParameter = parameters.find((parameter) =>
      /^\s*q\s*=/i.test(parameter),
    );
    const quality = qualityParameter
      ? Number.parseFloat(qualityParameter.split("=")[1]?.trim() ?? "")
      : 1;
    const normalizedQuality =
      Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0;

    if (name === encoding) {
      return normalizedQuality;
    }
    if (name === "*") {
      wildcardQuality = normalizedQuality;
    }
  }

  return wildcardQuality;
}

function preferredEncoding(request, extension) {
  if (!compressibleExtensions.has(extension)) {
    return null;
  }

  const accepted = request.headers["accept-encoding"] ?? "";
  const brotliQuality = encodingQuality(accepted, "br");
  const gzipQuality = encodingQuality(accepted, "gzip");

  if (brotliQuality <= 0 && gzipQuality <= 0) {
    return null;
  }
  return brotliQuality >= gzipQuality ? "br" : "gzip";
}

function resolveRequestPath(requestUrl) {
  const pathname = decodeURIComponent(
    new URL(requestUrl ?? "/", `http://${host}:${port}`).pathname,
  );
  let mountedPath;
  if (basePath === "") {
    mountedPath = pathname;
  } else if (pathname === basePath || pathname === `${basePath}/`) {
    mountedPath = "/";
  } else if (pathname.startsWith(`${basePath}/`)) {
    mountedPath = pathname.slice(basePath.length);
  } else {
    return null;
  }

  const relativePath =
    mountedPath === "/"
      ? "index.html"
      : mountedPath.replace(/^\/+/, "");
  let candidate = resolve(outputRoot, relativePath);

  if (candidate !== outputRoot && !candidate.startsWith(outputRootPrefix)) {
    return null;
  }
  if (existsSync(candidate) && statSync(candidate).isDirectory()) {
    candidate = resolve(candidate, "index.html");
  }
  return candidate;
}

const server = createServer((request, response) => {
  response.setHeader("x-chase-static-export", "1");
  response.setHeader("cache-control", "no-store");

  const pathname = new URL(
    request.url ?? "/",
    `http://${host}:${port}`,
  ).pathname;
  if (pathname === devtoolsDiscoveryPath) {
    // Branded Chrome and Edge inspect this localhost-only DevTools endpoint.
    // It is unrelated to application assets, so acknowledge discovery without
    // advertising a workspace or emitting a misleading resource 404.
    response.writeHead(204);
    response.end();
    return;
  }

  const filePath = resolveRequestPath(request.url);

  if (filePath === null || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  const extension = extname(filePath);
  const encoding = preferredEncoding(request, extension);
  const headers = {
    "content-type": contentTypes.get(extension) ?? "application/octet-stream",
  };
  if (encoding !== null) {
    headers["content-encoding"] = encoding;
    headers.vary = "accept-encoding";
  }
  response.writeHead(200, headers);
  if (request.method === "HEAD") {
    response.end();
    return;
  }

  const source = createReadStream(filePath);
  if (encoding === "br") {
    source.pipe(createBrotliCompress()).pipe(response);
  } else if (encoding === "gzip") {
    source.pipe(createGzip()).pipe(response);
  } else {
    source.pipe(response);
  }
});

let isShuttingDown = false;

function shutDown() {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  server.close((error) => {
    if (error !== undefined) {
      throw error;
    }
    process.exit(0);
  });
  server.closeAllConnections();
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);

server.listen(port, host, () => {
  process.stdout.write(
    `Static export available at http://${host}:${port}${basePath}/\n`,
  );
});
