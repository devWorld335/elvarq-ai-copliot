// Renders preview frames for review: node scripts/stills.mjs <id> <frame> [frame ...]
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [id, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id });
console.log(`${id}: ${composition.durationInFrames} frames`);
for (const frame of frames.map(Number)) {
  const output = path.resolve(`out/stills/${id}-${frame}.png`);
  await renderStill({ serveUrl, composition, frame, output, scale: 0.5 });
  console.log("saved", output);
}
