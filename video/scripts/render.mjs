// Renders every composition (or the ids passed as arguments) to out/<id>.mp4.
// Usage: node scripts/render.mjs [id ...]
import { execSync } from "node:child_process";

const ALL = ["elvarq-intro", "elvarq-01-identity-stripping", "elvarq-02-live-tools", "elvarq-03-receipts", "elvarq-04-elysium"];
const ids = process.argv.length > 2 ? process.argv.slice(2) : ALL;

for (const id of ids) {
  console.log(`\n▶ ${id}`);
  execSync(`npx remotion render src/index.ts ${id} out/${id}.mp4 --codec=h264 --crf=16 --concurrency=6 --timeout=120000`, { stdio: "inherit" });
}
