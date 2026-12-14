// Copies the realm's source files (tests excluded) into lib/realm-files.json,
// so the /deploy page can send them to Adena as one package.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..", "gno", "r", "imprest");
const out = join(here, "..", "lib", "realm-files.json");

if (!existsSync(src)) {
  if (existsSync(out)) process.exit(0); // building from web/ alone: keep the committed copy
  throw new Error(`realm source not found at ${src}`);
}
const files = readdirSync(src)
  .filter((f) => (f.endsWith(".gno") && !f.endsWith("_test.gno")) || f === "gnomod.toml")
  .sort()
  .map((name) => ({ name, body: readFileSync(join(src, name), "utf8") }));
const json = JSON.stringify(files, null, 1) + "\n";
const prev = existsSync(out) ? readFileSync(out, "utf8") : "";
if (process.argv.includes("--check")) {
  if (prev !== json) {
    console.error("lib/realm-files.json is out of date: run npm run realm");
    process.exit(1);
  }
} else if (prev !== json) {
  writeFileSync(out, json);
}
console.log(`realm files: ${files.map((f) => f.name).join(", ")}`);
