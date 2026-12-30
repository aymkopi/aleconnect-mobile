import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";
import {
  type BrandIconProps,
  type BrandPalette,
  getSvgAccessibilityProps,
  useBrandPalette,
} from "./palette";

const STROKE = 2.1;
const STROKE_INNER = 1.5;

export function IsoTile({ p }: { p: BrandPalette }) {
  return (
    <>
      <Ellipse cx="48" cy="79.5" rx="34" ry="10.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M12 61 L48 81.8 L84 61 L84 66.2 L48 87 L12 66.2 Z"
          fill={p.tileRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M12 61 L48 81.8 L48 87 L12 66.2 Z"
          fill={p.tileLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="48,40.2 84,61 48,81.8 12,61"
          fill={p.tileTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>
    </>
  );
}

/** 1. Unplug appliances during storms & lightning. */
export function UnplugStormSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      {/* Storm cloud */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M28 38 C22 38 19 33 21 28 C22 23 27 20 32 21 C35 15 44 13 50 18 C55 15 62 18 64 24 C69 25 71 30 68 35 C66 37 63 38 60 38 Z"
          fill={p.primarySoft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Lightning bolt */}
        <Path d="M47 31 L40 43 H46 L42 54 L55 39 H48 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
      </G>
      {/* Unplugged plug lifted safely away */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Line x1="58" y1="53" x2="64" y2="47" stroke={p.ink} strokeWidth={2.6} />
        <Line x1="63" y1="58" x2="69" y2="52" stroke={p.ink} strokeWidth={2.6} />
        <Path d="M49 59 L59 49 L68 58 L58 68 C54 71 49 69 47 66 C45 63 46 61 49 59 Z" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        <Path d="M48 66 C42 71 34 69 28 63" fill="none" stroke={p.ink} strokeWidth={2.5} />
      </G>
    </Svg>
  );
}

/** 2. Avoid overloaded outlets / power strips. */
export function OverloadOutletSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Power strip angled on tile */}
        <Polygon points="21,60 56,40 76,51.5 41,71.5" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="21,60 41,71.5 41,76.5 21,65" fill={p.paperEdge} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="41,71.5 76,51.5 76,56.5 41,76.5" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} />
        {/* 3 outlets */}
        <Circle cx="36" cy="59.5" r="4" fill={p.ink} opacity={0.16} />
        <Circle cx="48" cy="52.5" r="4" fill={p.ink} opacity={0.16} />
        <Circle cx="60" cy="45.5" r="4" fill={p.alert} stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Crowded cords */}
        <Path d="M35 58 C31 44 26 42 22 47" fill="none" stroke={p.primary} strokeWidth={2.4} />
        <Path d="M47 51 C44 37 51 30 57 34" fill="none" stroke={p.amberDeep} strokeWidth={2.4} />
        {/* Warning triangle */}
        <Path d="M61 21 L73 41 H49 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="61" y1="28" x2="61" y2="34.5" stroke={p.ink} strokeWidth={2.4} />
        <Circle cx="61" cy="38" r="1.2" fill={p.ink} />
      </G>
    </Svg>
  );
}

/** 3. Replace frayed or damaged cords. */
export function DamagedCordSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round" fill="none">
        {/* Left & right intact cord halves */}
        <Path d="M18 63 C28 54 34 45 43 49" stroke={p.ink} strokeWidth={6} />
        <Path d="M18 63 C28 54 34 45 43 49" stroke={p.primary} strokeWidth={2.6} />
        <Path d="M55 51 C63 54 68 45 78 40" stroke={p.ink} strokeWidth={6} />
        <Path d="M55 51 C63 54 68 45 78 40" stroke={p.primary} strokeWidth={2.6} />
        {/* Frayed sparks in middle */}
        <Line x1="43" y1="46" x2="49" y2="41" stroke={p.alert} strokeWidth={2.2} />
        <Line x1="49" y1="53" x2="54" y2="57" stroke={p.amber} strokeWidth={2.2} />
      </G>
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path d="M50 28 L44 39 H49 L46 48 L56 36 H50 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Circle cx="65" cy="27" r="9" fill={p.alert} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="61.5" y1="23.5" x2="68.5" y2="30.5" stroke={p.white} strokeWidth={2.3} />
        <Line x1="68.5" y1="23.5" x2="61.5" y2="30.5" stroke={p.white} strokeWidth={2.3} />
      </G>
    </Svg>
  );
}

/** 4. Know where your main breaker is. */
export function MainBreakerSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Breaker box */}
        <Polygon points="30,20 62,20 62,64 30,64" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="62,20 70,25 70,69 62,64" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="30,20 38,25 70,25 62,20" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        {/* Door panel */}
        <Rect x="36" y="28" width="20" height="28" rx="3" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Main toggle switch */}
        <Rect x="42" y="34" width="8" height="16" rx="2" fill={p.meterScreen} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Rect x="43" y="35" width="6" height="7" rx="1" fill={p.primarySky} />
        {/* Small lightning mark */}
        <Path d="M47 22 L43 26 H46 L44.5 29.5 L49 25 H46.5 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={1.1} />
        {/* Check badge */}
        <Circle cx="65" cy="59" r="8.5" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
        <Path d="M61.5 59 L64 61.5 L68.8 56.5" fill="none" stroke={p.white} strokeWidth={2.2} />
      </G>
    </Svg>
  );
}

/** 5. Keep generators outdoors. */
export function GeneratorSafetySpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Portable generator body */}
        <Polygon points="24,45 50,31 72,43 46,57" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="24,45 46,57 46,72 24,60" fill={p.amberDeep} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="46,57 72,43 72,58 46,72" fill={p.paperMid} stroke={p.ink} strokeWidth={STROKE} />
        {/* Exhaust puff / fresh air swirls */}
        <Circle cx="63" cy="28" r="5" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Circle cx="72" cy="21" r="3.5" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Lightning badge on panel */}
        <Path d="M60 49 L55 56 H59 L57 62 L64 54 H60 Z" fill={p.amberLit} stroke={p.ink} strokeWidth={1.2} />
        {/* Sun/outdoor breeze */}
        <Circle cx="30" cy="26" r="7" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="30" y1="14" x2="30" y2="16.5" stroke={p.amberDeep} strokeWidth={2} />
        <Line x1="18" y1="26" x2="20.5" y2="26" stroke={p.amberDeep} strokeWidth={2} />
      </G>
    </Svg>
  );
}

/** 6. Fly kites & balloons far from power lines. */
export function KiteLineSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Kite high left */}
        <Polygon points="34,15 47,28 34,42 21,28" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        <Polygon points="34,15 47,28 34,28" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Path d="M34 42 C32 50 38 54 36 62" fill="none" stroke={p.ink} strokeWidth={2} />
        {/* Bows */}
        <Circle cx="34.5" cy="50" r="2.2" fill={p.alert} />
        <Circle cx="36.5" cy="57" r="2.2" fill={p.success} />
        {/* Power line kept far right */}
        <Polygon points="66,24 70,24 71,62 65,62" fill={p.clipMetal} stroke={p.ink} strokeWidth={STROKE} />
        <Line x1="56" y1="30" x2="80" y2="26" stroke={p.ink} strokeWidth={2.5} />
        <Circle cx="61" cy="29" r="2.2" fill={p.amberLit} stroke={p.ink} strokeWidth={1.2} />
        <Circle cx="75" cy="27" r="2.2" fill={p.amberLit} stroke={p.ink} strokeWidth={1.2} />
        {/* Safe separation dashed line */}
        <Line x1="48" y1="39" x2="58" y2="39" stroke={p.success} strokeWidth={2.2} strokeDasharray="3 3" />
      </G>
    </Svg>
  );
}

/** 7. Never tamper with your electric meter. */
export function MeterSealSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Meter body */}
        <Rect x="29" y="21" width="38" height="44" rx="10" fill={p.paperTop} stroke={p.ink} strokeWidth={STROKE} />
        <Rect x="35" y="28" width="26" height="14" rx="4" fill={p.meterScreen} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Line x1="39" y1="35" x2="52" y2="35" stroke={p.primarySky} strokeWidth={2.6} />
        <Circle cx="48" cy="52" r="7" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
        {/* Seal padlock badge */}
        <Circle cx="64" cy="58" r="10.5" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        <Path d="M60.5 57.5 V55 C60.5 53 62 51.5 64 51.5 C66 51.5 67.5 53 67.5 55 V57.5" fill="none" stroke={p.white} strokeWidth={2} />
        <Rect x="59.5" y="57.5" width="9" height="7" rx="1.8" fill={p.white} />
      </G>
    </Svg>
  );
}

/** 8. Keep a flashlight ready for outages. */
export function FlashlightKitSpot({ size = 96, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <IsoTile p={p} />
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Light cone */}
        <Polygon points="56,31 82,19 82,49 56,43" fill={p.amberLit} opacity={0.42} />
        {/* Flashlight body */}
        <Path d="M22 48 L48 34 L54 45 L28 59 C25 60 22 58 21 55 C20 52 20 49 22 48 Z" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
        {/* Flashlight head */}
        <Path d="M46 32 L55 27 L62 41 L53 46 Z" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
        {/* Power button */}
        <Circle cx="36" cy="46" r="2.6" fill={p.white} stroke={p.ink} strokeWidth={1.2} />
        {/* Spare batteries */}
        <Rect x="44" y="56" width="16" height="9" rx="2.5" fill={p.success} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Rect x="60" y="58.5" width="2.5" height="4" rx="1" fill={p.amberLit} />
      </G>
    </Svg>
  );
}
