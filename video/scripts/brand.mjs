// Renders the X profile picture, X header and logo files to out/brand/.
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ASSETS = [
  ["x-avatar", "elvarq-x-avatar.png", 1],
  ["x-banner", "elvarq-x-banner.png", 2],
  ["logo-dark", "elvarq-logo-dark.png", 1],
  ["logo-transparent", "elvarq-logo-transparent.png", 1],
  ["logo-mark", "elvarq-mark-mint.png", 1],
];

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const [id, file, scale] of ASSETS) {
  const composition = await selectComposition({ serveUrl, id });
  const output = path.resolve("out/brand", file);
  await renderStill({ serveUrl, composition, output, scale, imageFormat: "png" });
  console.log("saved", output);
}
