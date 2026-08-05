import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

async function readText(file: string): Promise<string> {
  return readFile(path.join(ROOT, file), "utf8");
}

describe("Web v1 release readiness", () => {
  it("pins the completed versions and an open release gate", async () => {
    const [spec, todo, readme, packageText, lockText] = await Promise.all([
      readText("SPEC.md"),
      readText("TODO.md"),
      readText("README.md"),
      readText("package.json"),
      readText("package-lock.json"),
    ]);
    const packageJson = JSON.parse(packageText) as { version: string };
    const packageLock = JSON.parse(lockText) as {
      version: string;
      packages: { "": { version: string } };
    };

    expect(packageJson.version).toBe("1.0.0");
    expect(packageLock.version).toBe("1.0.0");
    expect(packageLock.packages[""].version).toBe("1.0.0");
    expect(spec).toContain("| 仕様バージョン | 1.2.0 |");
    expect(todo).toContain("| 正本 | [`SPEC.md`](./SPEC.md) v1.2.0 |");
    expect(todo).toContain("| 必須タスク進捗 | 81 / 81");
    expect(todo).toContain("| `RELEASE-GATE` | `OPEN` |");
    expect(readme).toContain("[`v1.0.0`](https://github.com/lycanthr0pes/chase-game/releases/tag/v1.0.0)");
  });

  it("records the Web v1 waiver without claiming unperformed device QA", async () => {
    const [spec, todo] = await Promise.all([
      readText("SPEC.md"),
      readText("TODO.md"),
    ]);

    expect(spec).toContain("### 16.1 Web v1リリースwaiver");
    expect(spec).toContain("これらは未実施であり、PASS、実機適合");
    expect(todo).toContain("実NVDA／VoiceOver");
    expect(todo).toContain("実機または最新2メジャー適合を確認済みとは扱わない");
  });

  it("has all 81 required tasks completed and tracks all v1.2.0 amendments", async () => {
    const todo = await readText("TODO.md");
    const tasks = Array.from(
      todo.matchAll(/^- \[([ x])\] `([^`]+)`/gm),
      ([, status, id]) => ({ completed: status === "x", id: id ?? "" }),
    );
    const required = tasks.filter(({ id }) => !id.startsWith("CHANGE-"));
    const repeatable = tasks.filter(({ id }) => id.startsWith("CHANGE-"));

    expect(required).toHaveLength(81);
    expect(required.every(({ completed }) => completed)).toBe(true);
    expect(repeatable).toHaveLength(62);
    expect(
      repeatable
        .filter(({ id }) => /^CHANGE-0[1-4]$/.test(id))
        .every(({ completed }) => !completed),
    ).toBe(true);
    expect(
      repeatable
        .filter(({ id }) => /^CHANGE-(0[5-9]|[1-5][0-9]|6[0-2])$/.test(id))
        .every(({ completed }) => completed),
    ).toBe(true);
  });
});
