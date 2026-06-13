import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (!existsSync(standalone)) {
  throw new Error("Next.js standalone output was not generated.");
}

const staticSource = join(root, ".next", "static");
const staticDestination = join(standalone, ".next", "static");
mkdirSync(staticDestination, { recursive: true });
cpSync(staticSource, staticDestination, { recursive: true });

const publicSource = join(root, "public");
if (existsSync(publicSource)) {
  cpSync(publicSource, join(standalone, "public"), { recursive: true });
}
