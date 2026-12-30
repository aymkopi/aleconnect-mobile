import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";
import {
  type BrandIconProps,
  getSvgAccessibilityProps,
  useBrandPalette,
} from "./palette";
import { IsoTile } from "./safety-spots-extended";

const STROKE = 2.1;
const STROKE_INNER = 1.5;

/** 9. Protect electronics with a surge protector. */
export function SurgeProtectSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Shield */}
        <Path d="M48 16 L70 25 V44 C70 57 60 66 48 72 C36 66 26 57 26 44 V25 Z" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
        <Path d="M48 22 L64 28.5 V43 C64 53 56.5 60.5 48 65.5 C39.5 60.5 32 53 32 43 V28.5 Z" fill={p.successLit} stroke={p.ink} strokeWidth={STROKE_INNER} opacity={0.85} />
        <Path d="M51 30 L42 44 H48 L45 56 L56 41 H49.5 Z" fill={p.white} stroke={p.ink} strokeWidth={STROKE_INNER} />
      </G>
    </Svg>
  );
}

/** 10. Switch off idle lights & appliances. */
export function EnergySaverSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Bulb */}
        <Path d="M48 16 C37 16 30 24 30 34 C30 41 34 45 38 49 V55 H58 V49 C62 45 66 41 66 34 C66 24 59 16 48 16 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
        {/* Base */}
        <Rect x="39" y="55" width="18" height="10" rx="3" fill={p.clipMetal} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="39" y1="60" x2="57" y2="60" stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Leaf inside bulb */}
        <Path d="M42 40 C42 30 50 25 56 26 C57 33 52 41 42 40 Z" fill={p.success} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Line x1="42" y1="40" x2="51" y2="31" stroke={p.white} strokeWidth={1.6} />
      </G>
    </Svg>
  );
}

/** 11. Clean AC filters for lower bills. */
export function CoolAirSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* AC unit */}
        <Rect x="18" y="23" width="60" height="28" rx="7" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="25" y1="43" x2="71" y2="43" stroke={p.primary} strokeWidth={3} />
        <Circle cx="68" cy="31" r="2.8" fill={p.success} />
        {/* Cool airflow waves */}
        <Path d="M30 56 C28 61 32 64 30 68" fill="none" stroke={p.primarySky} strokeWidth={2.6} />
        <Path d="M48 56 C46 61 50 64 48 68" fill="none" stroke={p.primary} strokeWidth={2.6} />
        <Path d="M66 56 C64 61 68 64 66 68" fill="none" stroke={p.primarySky} strokeWidth={2.6} />
      </G>
    </Svg>
  );
}

/** 12. Keep ladders away from overhead wires. */
export function LadderClearanceSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Overhead wire */}
        <Path d="M14 23 Q48 16 82 23" fill="none" stroke={p.ink} strokeWidth={2.6} />
        {/* Ladder angled on left */}
        <Line x1="28" y1="68" x2="40" y2="33" stroke={p.amberDeep} strokeWidth={3.8} />
        <Line x1="42" y1="68" x2="54" y2="33" stroke={p.amberDeep} strokeWidth={3.8} />
        <Line x1="31" y1="60" x2="45" y2="60" stroke={p.amber} strokeWidth={2.8} />
        <Line x1="34" y1="51" x2="48" y2="51" stroke={p.amber} strokeWidth={2.8} />
        <Line x1="37" y1="42" x2="51" y2="42" stroke={p.amber} strokeWidth={2.8} />
        {/* Safe clearance badge */}
        <Circle cx="68" cy="48" r="10" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="68" y1="43" x2="68" y2="49" stroke={p.ink} strokeWidth={2.4} />
        <Circle cx="68" cy="53" r="1.3" fill={p.ink} />
      </G>
    </Svg>
  );
}

/** 13. Charge phones on hard, flat surfaces. */
export function SafeChargeSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Phone */}
        <Rect x="34" y="18" width="28" height="47" rx="6" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        <Rect x="38" y="24" width="20" height="33" rx="3" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Battery bolt */}
        <Path d="M49 33 L44 41 H48.5 L46.5 48 L53 39 H48.5 Z" fill={p.success} stroke={p.ink} strokeWidth={1.1} />
        {/* Charging cable */}
        <Path d="M48 65 C48 71 62 72 68 65" fill="none" stroke={p.ink} strokeWidth={2.8} />
      </G>
    </Svg>
  );
}

/** 14. Keep clear of leaning utility poles. */
export function LeaningPoleSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Tilted pole */}
        <Polygon points="38,66 46,66 59,20 52,18" fill={p.clipMetal} stroke={p.ink} strokeWidth={STROKE} />
        {/* Tilted crossarm */}
        <Polygon points="35,23 73,31 72,36 34,28" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        {/* Warning badge */}
        <Circle cx="30" cy="49" r="10.5" fill={p.alert} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="30" y1="43.5" x2="30" y2="50" stroke={p.white} strokeWidth={2.5} />
        <Circle cx="30" cy="54" r="1.3" fill={p.white} />
      </G>
    </Svg>
  );
}

/** 15. Use battery lamps instead of candles. */
export function CandleSafeSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Camping lantern */}
        <Path d="M40 28 C40 20 56 20 56 28" fill="none" stroke={p.ink} strokeWidth={2.4} />
        <Polygon points="36,28 60,28 57,34 39,34" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        <Rect x="37" y="34" width="22" height="24" rx="4" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="35,58 61,58 63,65 33,65" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        {/* Warm rays */}
        <Line x1="25" y1="44" x2="29" y2="44" stroke={p.amber} strokeWidth={2.2} />
        <Line x1="67" y1="44" x2="71" y2="44" stroke={p.amber} strokeWidth={2.2} />
        <Line x1="28" y1="34" x2="31" y2="37" stroke={p.amber} strokeWidth={2.2} />
        <Line x1="68" y1="34" x2="65" y2="37" stroke={p.amber} strokeWidth={2.2} />
      </G>
    </Svg>
  );
}

/** 16. Save ALECO hotlines before an outage. */
export function HotlineReadySpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Phone handset card */}
        <Circle cx="48" cy="43" r="22" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        <Path
          d="M40 34 C42 32 45 33 46 36 L44 39 C45 43 48 46 52 47 L55 45 C58 46 59 49 57 51 C54 54 46 52 41 47 C36 42 35 37 40 34 Z"
          fill={p.white}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Check badge */}
        <Circle cx="65" cy="27" r="9" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
        <Path d="M61.5 27 L64 29.5 L68.8 24.5" fill="none" stroke={p.white} strokeWidth={2.2} />
      </G>
    </Svg>
  );
}
