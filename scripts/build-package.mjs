import { execSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

console.log("Building ESM distribution (tsconfig.build.json)...");
execSync("pnpm exec tsc -p tsconfig.build.json", { stdio: "inherit" });

console.log("Building CJS distribution (tsconfig.cjs.json)...");
execSync("pnpm exec tsc -p tsconfig.cjs.json", { stdio: "inherit" });

const cjsPkgDir = join(process.cwd(), "dist", "cjs");
await mkdir(cjsPkgDir, { recursive: true });
await writeFile(
  join(cjsPkgDir, "package.json"),
  JSON.stringify({ type: "commonjs" }, null, 2) + "\n",
  "utf-8",
);

console.log("Dual ESM + CJS build complete.");
