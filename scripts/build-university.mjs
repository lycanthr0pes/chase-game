import { spawnSync } from "node:child_process";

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

function requireSafeSegment(value, optionName) {
  if (value === undefined) {
    throw new Error(`${optionName} is required.`);
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) {
    throw new Error(
      `${optionName} must contain only letters, numbers, dot, underscore, or hyphen.`,
    );
  }
  return value;
}

if (process.argv.includes("--help")) {
  process.stdout.write(
    [
      "Usage: npm run build:university -- --user USER [--site chase-game]",
      "",
      "Builds the static export for /~USER/pcr8/SITE.",
      "",
    ].join("\n"),
  );
  process.exit(0);
}

const user = requireSafeSegment(readLastOption("--user"), "--user");
const site = requireSafeSegment(
  readLastOption("--site") ?? "chase-game",
  "--site",
);
const basePath = `/~${user}/pcr8/${site}`;
const npmExecutable = process.env.npm_execpath;
const command = npmExecutable === undefined ? "npm" : process.execPath;
const args =
  npmExecutable === undefined
    ? ["run", "build"]
    : [npmExecutable, "run", "build"];

process.stdout.write(`Building for ${basePath}/\n`);
const result = spawnSync(command, args, {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  stdio: "inherit",
});

if (result.error !== undefined) {
  throw result.error;
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

process.stdout.write(
  [
    "",
    `Static export: ${process.cwd()}/out`,
    `Publish target: ~/public_html/pcr8/${site}/`,
    `Public URL: http://165.242.90.60/~${user}/pcr8/${site}/`,
    "",
  ].join("\n"),
);
