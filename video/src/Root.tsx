import React from "react";
import { Composition } from "remotion";
import { LaunchVideo } from "./LaunchVideo";
import { FPS, HEIGHT, TOTAL_DURATION_FRAMES, WIDTH } from "./timeline";
import {
  MobileExplainer,
  MOBILE_DURATION_FRAMES,
  MOBILE_FPS,
  MOBILE_HEIGHT,
  MOBILE_WIDTH,
} from "./MobileExplainer";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="LaunchVideo"
      component={LaunchVideo}
      durationInFrames={TOTAL_DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="MobileExplainer"
      component={MobileExplainer}
      durationInFrames={MOBILE_DURATION_FRAMES}
      fps={MOBILE_FPS}
      width={MOBILE_WIDTH}
      height={MOBILE_HEIGHT}
    />
  </>
);
