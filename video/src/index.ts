import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import { continueRender, delayRender, registerRoot, staticFile } from "remotion";
import { Root } from "./Root";
import { SHOTS, shotImages } from "./kit";

// Fonts and every capture load once, up front, so no frame waits on them mid-render.
const ready = delayRender("Loading fonts and captures", { timeoutInMilliseconds: 120000 });
Promise.all([
  document.fonts.load('800 100px "Geist Variable"'),
  document.fonts.load('400 100px "Geist Variable"'),
  document.fonts.load('400 100px "Geist Mono Variable"'),
  ...SHOTS.map((name) => {
    const img = new Image();
    img.src = staticFile(`shots/${name}.png`);
    shotImages.set(`shots/${name}.png`, img);
    return img.decode();
  }),
]).then(() => continueRender(ready));

registerRoot(Root);
