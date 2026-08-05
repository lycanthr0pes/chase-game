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
      "Usage:",
      "  npm run build:university -- --user USER [--site chase-game]",
      "  npm run build:university -- --team TEAM [--site chase-game]",
      "",
      "--user builds a personal export for /~USER/pcr8/SITE.",
      "--team builds a shared export for /~apc/r8/TEAM/SITE.",
      "",
    ].join("\n"),
  );
  process.exit(0);
}

const userOption = readLastOption("--user");
const teamOption = readLastOption("--team");
if ((userOption === undefined) === (teamOption === undefined)) {
  throw new Error("Specify exactly one of --user or --team.");
}

const site = requireSafeSegment(
  readLastOption("--site") ?? "chase-game",
  "--site",
);
let basePath;
let publishTarget;
let publicUrl;

if (teamOption !== undefined) {
  if (!/^[A-Za-z]$/.test(teamOption)) {
    throw new Error("--team must be exactly one letter.");
  }
  const team = teamOption.toUpperCase();
  basePath = `/~apc/r8/${team}/${site}`;
  publishTarget = `~/public_html/pcr8/${team}/${site}/`;
  publicUrl = `http://165.242.90.60/~apc/r8/${team}/${site}/`;
} else {
  const user = requireSafeSegment(userOption, "--user");
  basePath = `/~${user}/pcr8/${site}`;
  publishTarget = `~/public_html/pcr8/${site}/`;
  publicUrl = `http://165.242.90.60/~${user}/pcr8/${site}/`;
}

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
    `Publish target: ${publishTarget}`,
    `Public URL: ${publicUrl}`,
    "",
  ].join("\n"),
);
