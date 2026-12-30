import { useId } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from "react-native-svg";
import {
  type BrandIconProps,
  getSvgAccessibilityProps,
  useBrandPalette,
} from "./palette";

const STROKE = 2.1;
const STROKE_INNER = 1.5;

function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replaceAll(":", "")}`;
}

/**
 * Isometric safety cone & sparking fallen wire on a rounded tile platform.
 * Warns consumers to stay far away from live/downed power lines.
 */
export function DownedWireSpot({
  size = 96,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("dw-glow");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.5} />
          <Stop offset="0.7" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 0.35} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
      </Defs>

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

      {/* Amber spark halo */}
      <Circle cx="61" cy="54" r="19" fill={`url(#${glowId})`} />

      {/* Safety traffic cone (left) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Polygon
          points="24,62 35,55.5 46,62 35,68.5"
          fill={p.alert}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M27.5 60.5 L33.5 34.5 Q35 32 36.5 34.5 L42.5 60.5 Q35 64 27.5 60.5 Z"
          fill={p.alert}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Reflective white stripe */}
        <Path
          d="M30.1 49.5 Q35 52 39.9 49.5 L40.8 53.5 Q35 56 29.2 53.5 Z"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
      </G>

      {/* Broken live wire sweeping down to tile */}
      <G strokeLinejoin="round" strokeLinecap="round" fill="none">
        <Path
          d="M49 20 C51 34, 44 48, 56 54 C62 57, 68 54, 71 58"
          stroke={p.ink}
          strokeWidth={5.2}
        />
        <Path
          d="M49 20 C51 34, 44 48, 56 54 C62 57, 68 54, 71 58"
          stroke={p.wallRight}
          strokeWidth={2.2}
        />
      </G>

      {/* Crisp lightning bolt & sparks at wire tip */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M64 37 L57 49 L62 49 L59 59 L69 46 L63.5 46 Z"
          fill={p.amberLit}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        <Line x1="73" y1="49" x2="77" y2="46" stroke={p.amber} strokeWidth={2.2} />
        <Line x1="74" y1="56" x2="79" y2="57" stroke={p.amber} strokeWidth={2.2} />
        <Line x1="53" y1="60" x2="49" y2="63" stroke={p.amber} strokeWidth={2.2} />
      </G>
    </Svg>
  );
}

/**
 * Isometric water puddle & electric plug with amber caution badge.
 * Reminds consumers that electricity and water don't mix.
 */
export function WetHazardSpot({
  size = 96,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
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

      {/* Puddle on tile */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Ellipse
          cx="48"
          cy="61"
          rx="22"
          ry="10.5"
          fill={p.primarySoft}
          stroke={p.primary}
          strokeWidth={STROKE_INNER}
        />
        <Ellipse cx="43" cy="59.5" rx="9" ry="3.5" fill={p.paperTop} opacity={0.5} />
      </G>

      {/* Water droplet (back-left) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M32 23 C32 23, 21 38, 21 45 C21 51.2, 26 56, 32 56 C38 56, 43 51.2, 43 45 C43 38, 32 23, 32 23 Z"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M27.5 44 C27.5 40.5, 29.5 36.5, 31 34"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2}
          opacity={0.75}
        />
      </G>

      {/* Electric plug floating above puddle (right) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Line x1="59" y1="30" x2="59" y2="38" stroke={p.ink} strokeWidth={3.2} />
        <Line x1="67" y1="30" x2="67" y2="38" stroke={p.ink} strokeWidth={3.2} />
        <Path
          d="M54 38 H72 V45 C72 50, 68 53, 63 53 C58 53, 54 50, 54 45 Z"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M63 53 C63 58, 59 60, 55 59"
          fill="none"
          stroke={p.ink}
          strokeWidth={2.6}
        />
      </G>

      {/* Small red/amber prohibited slash badge */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Circle
          cx="49"
          cy="34"
          r="11.5"
          fill={p.amberLit}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M49 27.5 L49 34.5"
          stroke={p.ink}
          strokeWidth={2.6}
        />
        <Circle cx="49" cy="39.2" r="1.4" fill={p.ink} />
      </G>
    </Svg>
  );
}

/**
 * Isometric utility pole with overhead line and clear green foliage kept at a
 * safe distance. Reminds consumers to request clearing and stay clear of lines.
 */
export function LineSafetySpot({
  size = 96,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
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

      {/* Utility pole */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Polygon
          points="36,20 42,20 43.5,64 34.5,64"
          fill={p.clipMetal}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Crossarm */}
        <Polygon
          points="20,26 58,20 58,25 20,31"
          fill={p.primarySoft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Insulators */}
        <Circle cx="24" cy="24.5" r="2.8" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Circle cx="39" cy="21" r="2.8" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Circle cx="54" cy="19.5" r="2.8" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE_INNER} />
      </G>

      {/* Overhead lines sweeping left */}
      <Path
        d="M10 21 Q17 26, 24 24.5"
        fill="none"
        stroke={p.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M54 19.5 Q66 25, 79 20"
        fill="none"
        stroke={p.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* Safe-distance dashed check gap */}
      <Line
        x1="51"
        y1="38"
        x2="60"
        y2="38"
        stroke={p.success}
        strokeWidth={2.2}
        strokeDasharray="3 3"
        strokeLinecap="round"
      />

      {/* Tree trimmed safely away (right) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Polygon
          points="66,54 71,54 72,66 65,66"
          fill={p.amber}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        <Circle
          cx="68.5"
          cy="45"
          r="11"
          fill={p.success}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle
          cx="63"
          cy="48.5"
          r="6.5"
          fill={p.success}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        <Circle
          cx="74"
          cy="48.5"
          r="6"
          fill={p.success}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
      </G>

      {/* Green check shield badge */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Circle cx="52" cy="54" r="9.5" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
        <Path
          d="M48 54 L50.8 56.8 L56.2 51.2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2.4}
        />
      </G>
    </Svg>
  );
}
