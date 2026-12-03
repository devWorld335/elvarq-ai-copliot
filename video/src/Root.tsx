import { Composition, Still } from "remotion";
import { Logo, LogoMarkFlat, XAvatar, XBanner } from "./BrandAssets";
import { FPS } from "./theme";
import { totalFrames } from "./kit";
import { Intro, introScenes } from "./videos/Intro";
import { Stripping, strippingScenes } from "./videos/Stripping";
import { LiveTools, liveToolsScenes } from "./videos/LiveTools";
import { Receipts, receiptsScenes } from "./videos/Receipts";
import { Elysium, elysiumScenes } from "./videos/Elysium";

const VIDEOS = [
  { id: "elvarq-intro", component: Intro, scenes: introScenes },
  { id: "elvarq-01-identity-stripping", component: Stripping, scenes: strippingScenes },
  { id: "elvarq-02-live-tools", component: LiveTools, scenes: liveToolsScenes },
  { id: "elvarq-03-receipts", component: Receipts, scenes: receiptsScenes },
  { id: "elvarq-04-elysium", component: Elysium, scenes: elysiumScenes },
];

export function Root() {
  return (
    <>
      {VIDEOS.map((v) => (
        <Composition key={v.id} id={v.id} component={v.component} durationInFrames={totalFrames(v.scenes)} fps={FPS} width={1920} height={1080} />
      ))}
      <Still id="x-avatar" component={XAvatar} width={1000} height={1000} />
      <Still id="x-banner" component={XBanner} width={1500} height={500} />
      <Still id="logo-dark" component={Logo} width={2000} height={700} />
      <Still id="logo-transparent" component={Logo} defaultProps={{ transparent: true }} width={2000} height={700} />
      <Still id="logo-mark" component={LogoMarkFlat} width={1000} height={1000} />
    </>
  );
}
