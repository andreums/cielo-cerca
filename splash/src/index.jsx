import React from "react";
import { AbsoluteFill, Composition, Easing, interpolate, registerRoot, spring, useCurrentFrame, useVideoConfig } from "remotion";

const INK = "#101B29", IVORY = "#F6F1E4", MINT = "#9ADCC6";
const PLANE = "M256 126c13 0 22 13 22 31v62l101 60v31l-101-30v56l31 24v24l-53-15-53 15v-24l31-24v-56l-101 30v-31l101-60v-62c0-18 9-31 22-31z";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const ease = Easing.out(Easing.cubic);

/** Un anillo de radar que se dibuja desde arriba. */
function Ring({ radius, from, opacity }) {
  const length = 2 * Math.PI * radius;
  const drawn = interpolate(useCurrentFrame(), [from, from + 14], [0, 1], { ...clamp, easing: ease });
  return <circle cx="256" cy="256" r={radius} fill="none" stroke={MINT} strokeWidth="8" opacity={opacity}
    strokeDasharray={length} strokeDashoffset={length * (1 - drawn)} strokeLinecap="round" transform="rotate(-90 256 256)" />;
}

function Splash() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fly = spring({ frame: frame - 6, fps, config: { damping: 16, mass: 0.8 } });
  const sweep = interpolate(frame, [2, 26], [0, 360], clamp);
  const sweepOn = interpolate(frame, [2, 6, 20, 28], [0, 0.35, 0.35, 0], clamp);
  const title = interpolate(frame, [15, 26], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: INK, alignItems: "center", justifyContent: "center", gap: 36, fontFamily: "system-ui, sans-serif" }}>
      <svg width="420" height="420" viewBox="0 0 512 512" style={{ overflow: "visible" }}>
        <Ring radius={164} from={0} opacity={0.55} />
        <Ring radius={232} from={4} opacity={0.25} />
        <path d="M256 256 L256 92 A164 164 0 0 1 372 140 Z" fill={MINT} opacity={sweepOn} transform={`rotate(${sweep} 256 256)`} />
        <g transform={`translate(0 ${(1 - fly) * 300})`} opacity={interpolate(frame, [6, 10], [0, 1], clamp)}>
          <path d={PLANE} fill={IVORY} />
        </g>
      </svg>
      <div style={{ color: IVORY, fontSize: 68, fontWeight: 800, letterSpacing: -1, opacity: title, transform: `translateY(${(1 - title) * 24}px)` }}>
        Cielo cerca
      </div>
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="Splash" component={Splash} durationInFrames={36} fps={24} width={720} height={720} />);
