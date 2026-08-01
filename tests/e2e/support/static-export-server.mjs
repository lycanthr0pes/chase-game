import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const host = "127.0.0.1";
const port = Number.parseInt(process.env.CHASE_STATIC_PORT ?? "3200", 10);
const outputRoot = resolve(process.cwd(), "out");
const outputRootPrefix = `${outputRoot}${sep}`;
const indexPath = resolve(outputRoot, "index.html");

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

function resolveRequestPath(requestUrl) {
  const pathname = decodeURIComponent(
    new URL(requestUrl ?? "/", `http://${host}:${port}`).pathname,
  );
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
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
  const filePath = resolveRequestPath(request.url);
  response.setHeader("x-chase-static-export", "1");
  response.setHeader("cache-control", "no-store");

  if (filePath === null || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes.get(extname(filePath)) ?? "application/octet-stream",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(filePath).pipe(response);
});

function shutDown() {
  server.close((error) => {
    if (error !== undefined) {
      throw error;
    }
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);

server.listen(port, host, () => {
  process.stdout.write(`Static export available at http://${host}:${port}\n`);
});
