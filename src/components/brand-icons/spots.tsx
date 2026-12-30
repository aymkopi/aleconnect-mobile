import { useId } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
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
 * Angled isometric clipboard with amber alert triangle, blue megaphone, and
 * glowing amber location pin on a soft rounded tile.
 */
export function ReportIssueSpot({
  size = 80,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("ri-glow");
  const pinId = useSvgId("ri-pin");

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
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.45} />
          <Stop offset="0.65" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 0.4} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={pinId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.amberLit} />
          <Stop offset="1" stopColor={p.amber} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="48" cy="79.5" rx="34" ry="10.5" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Isometric tile platform */}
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

      {/* Soft amber halo behind right location pin */}
      <Circle cx="68.5" cy="36.5" r="18.5" fill={`url(#${glowId})`} />

      {/* Angled isometric clipboard (back-left) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Backing board extrusion */}
        <Polygon
          points="24.5,19.8 49.5,34.2 49.5,69.5 24.5,55.1"
          fill={p.wallRight}
          transform="translate(3, -1.8)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Board front */}
        <Polygon
          points="24.5,19.8 49.5,34.2 49.5,69.5 24.5,55.1"
          fill={p.primarySoft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Crisp paper sheet */}
        <Polygon
          points="27.5,24.8 46.5,35.8 46.5,64.8 27.5,53.8"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Clipboard metal clip */}
        <Polygon
          points="32.2,20 42.2,25.8 42.2,30.5 32.2,24.7"
          fill={p.clipMetal}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Amber alert triangle inside sheet */}
        <Polygon
          points="37,31.8 43.8,47.8 30.2,40"
          fill={p.amber}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        <Line x1="37" y1="37.2" x2="37" y2="41.4" stroke={p.ink} strokeWidth={2.2} strokeLinecap="round" />
        <Circle cx="37" cy="43.8" r="1.2" fill={p.ink} />
        {/* Checklist lines below triangle */}
        <Line x1="30.6" y1="47.2" x2="43" y2="54.4" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
        <Line x1="30.6" y1="51.4" x2="39.2" y2="56.4" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
      </G>

      {/* Glowing amber location pin (right) */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M68.5 21.5 C60.8 21.5 55.2 27.2 55.2 34.4 C55.2 43.8 68.5 55.5 68.5 55.5 C68.5 55.5 81.8 43.8 81.8 34.4 C81.8 27.2 76.2 21.5 68.5 21.5 Z"
          fill={p.amberDeep}
          transform="translate(1.8, 1.2)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M68.5 21.5 C60.8 21.5 55.2 27.2 55.2 34.4 C55.2 43.8 68.5 55.5 68.5 55.5 C68.5 55.5 81.8 43.8 81.8 34.4 C81.8 27.2 76.2 21.5 68.5 21.5 Z"
          fill={`url(#${pinId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle cx="68.5" cy="34.2" r="5" fill={p.paperTop} stroke={p.ink} strokeWidth={2} />
      </G>

      {/* Foreground cobalt-blue megaphone */}
      <G transform="translate(-3, 2)" strokeLinejoin="round" strokeLinecap="round">
        {/* Handle */}
        <Path
          d="M52.5 62.5 L56 71.5 Q56.8 73.2 54.4 74 L51.6 74.8 Q49.6 75.2 49 73.2 L46.2 64.5 Z"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Cone body */}
        <Path
          d="M42.5 55.5 L61.5 46.8 L67.8 61.5 L47.5 64.8 Z"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Shaded underside strip */}
        <Path
          d="M44.8 60 L64.5 54.5 L67.8 61.5 L47.5 64.8 Z"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Bell mouth oval */}
        <Ellipse
          cx="64.8"
          cy="54.2"
          rx="4.6"
          ry="8.4"
          transform="rotate(-21 64.8 54.2)"
          fill={p.primarySoft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Ellipse
          cx="65.2"
          cy="54.2"
          rx="2.3"
          ry="5.2"
          transform="rotate(-21 65.2 54.2)"
          fill={p.primaryDeep}
        />
        {/* Rear cap */}
        <Ellipse
          cx="44.8"
          cy="60"
          rx="3.2"
          ry="4.8"
          transform="rotate(-21 44.8 60)"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>
    </Svg>
  );
}

/**
 * Calm isometric Filipino home with warm glowing windows and a floating
 * emerald-green check shield.
 */
export function NoActiveOutagesSpot({
  size = 80,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("nao-glow");
  const shieldId = useSvgId("nao-shield");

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
          <Stop offset="0" stopColor={p.successLit} stopOpacity={p.successGlowOpacity * 1.4} />
          <Stop offset="1" stopColor={p.successLit} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={shieldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.successLit} />
          <Stop offset="1" stopColor={p.success} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="45" cy="78" rx="34" ry="10.5" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Isometric rounded lawn/platform tile */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M10 60 L45 80.2 L80 60 L80 65 L45 85.2 L10 65 Z"
          fill={p.tileRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M10 60 L45 80.2 L45 85.2 L10 65 Z"
          fill={p.tileLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="45,39.8 80,60 45,80.2 10,60"
          fill={p.tileTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Subtle green garden patch */}
        <Polygon
          points="20,58.8 32,65.8 25,69.8 13,62.8"
          fill={p.mapGreenSoft}
        />
      </G>

      {/* Cozy Filipino home */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Left wall */}
        <Polygon
          points="23,45.2 46,58.5 46,72.5 23,59.2"
          fill={p.wallLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Right wall */}
        <Polygon
          points="46,58.5 67,46.4 67,60.4 46,72.5"
          fill={p.wallRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Warm wooden door */}
        <Polygon
          points="30,54.8 37,58.8 37,67.2 30,63.2"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Warm glowing capiz-style windows */}
        <Polygon
          points="51,56.8 58.2,52.6 58.2,60.4 51,64.6"
          fill={p.windowLit}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        <Line x1="54.6" y1="54.7" x2="54.6" y2="62.5" stroke={p.ink} strokeWidth={1.3} opacity={0.5} />
        <Polygon
          points="39.5,57.8 43.8,60.2 43.8,65.5 39.5,63.1"
          fill={p.windowLit}
          stroke={p.ink}
          strokeWidth={1.6}
        />
        {/* Pitched roof back-right overhang */}
        <Polygon
          points="45,27 71,42.5 46,57.8 46,35"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Pitched roof main front slope */}
        <Polygon
          points="45,27 19,42.8 46,57.8 71,42.5"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Lit corrugated roof panel */}
        <Polygon
          points="45,27 19,42.8 30,49.1 56,33.5"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Tiny friendly bush on front-left corner */}
        <Circle cx="21.5" cy="59.5" r="5" fill={p.mapGreen} stroke={p.ink} strokeWidth={STROKE_INNER} />
        <Circle cx="18" cy="61.5" r="3.4" fill={p.mapGreenSoft} stroke={p.ink} strokeWidth={STROKE_INNER} />
      </G>

      {/* Soft green calm halo */}
      <Circle cx="68.5" cy="27.5" r="18" fill={`url(#${glowId})`} />

      {/* Floating emerald check shield */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Slight 3D rim */}
        <Path
          d="M68.5 11.5 L82 17 L82 28.8 C82 37.8 76.2 43.8 68.5 47 C60.8 43.8 55 37.8 55 28.8 L55 17 Z"
          fill={p.successDeep}
          transform="translate(2, 1.5)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M68.5 11.5 L82 17 L82 28.8 C82 37.8 76.2 43.8 68.5 47 C60.8 43.8 55 37.8 55 28.8 L55 17 Z"
          fill={`url(#${shieldId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M61.8 29.2 L66.6 34 L75.8 24"
          fill="none"
          stroke={p.white}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

/**
 * Tidy angled blank isometric clipboard/ticket sleeve with subtle dotted
 * lines and a small floating amber pin.
 */
export function NoTicketsYetSpot({
  size = 80,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("nty-glow");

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
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.15} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="48" cy="79" rx="30" ry="9.5" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Soft tile base */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M16 62 L48 80.5 L80 62 L80 66.5 L48 85 L16 66.5 Z"
          fill={p.tileRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M16 62 L48 80.5 L48 85 L16 66.5 Z"
          fill={p.tileLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="48,43.5 80,62 48,80.5 16,62"
          fill={p.tileTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>

      {/* Tidy angled blank ticket sleeve */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Back slip peeking out */}
        <Polygon
          points="33,24 62,40.8 62,64.2 33,47.4"
          fill={p.primarySky}
          opacity={0.45}
          transform="translate(4, -5)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Sleeve thickness */}
        <Polygon
          points="29,28.5 59,45.8 59,69.5 29,52.2"
          fill={p.paperEdge}
          transform="translate(3, 1.5)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Main clean white card */}
        <Polygon
          points="29,28.5 59,45.8 59,69.5 29,52.2"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Header tab strip */}
        <Polygon
          points="34,25.5 48,33.6 48,39.5 34,31.4"
          fill={p.clipMetal}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Subtle dotted placeholder lines */}
        <Line
          x1="34.5"
          y1="40.5"
          x2="52.5"
          y2="50.9"
          stroke={p.paperLine}
          strokeWidth={2.4}
          strokeDasharray="2.5,4.2"
          strokeLinecap="round"
        />
        <Line
          x1="34.5"
          y1="46.2"
          x2="49"
          y2="54.6"
          stroke={p.paperLine}
          strokeWidth={2.4}
          strokeDasharray="2.5,4.2"
          strokeLinecap="round"
        />
        <Line
          x1="34.5"
          y1="51.9"
          x2="45"
          y2="58"
          stroke={p.paperLine}
          strokeWidth={2.4}
          strokeDasharray="2.5,4.2"
          strokeLinecap="round"
        />
      </G>

      {/* Subtle amber glow + small floating pin */}
      <Circle cx="68.5" cy="24.5" r="12.5" fill={`url(#${glowId})`} />
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M68.5 14 C63.5 14 59.8 17.8 59.8 22.6 C59.8 28.8 68.5 36.2 68.5 36.2 C68.5 36.2 77.2 28.8 77.2 22.6 C77.2 17.8 73.5 14 68.5 14 Z"
          fill={p.amber}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle cx="68.5" cy="22.4" r="3.4" fill={p.paperTop} stroke={p.ink} strokeWidth={1.8} />
      </G>

      {/* Subtle calm sky sparkle dots */}
      <Circle cx="22.5" cy="31" r="2.6" fill={p.primarySky} stroke={p.ink} strokeWidth={1.5} />
      <Circle cx="76" cy="40.5" r="2.1" fill={p.primarySoft} stroke={p.ink} strokeWidth={1.4} />
    </Svg>
  );
}

/**
 * Isometric confirmation ticket card with a rising emerald check disc and
 * warm amber spark ticks.
 */
export function ReportReceivedSpot({
  size = 80,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("rr-glow");
  const discId = useSvgId("rr-disc");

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
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.25} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={discId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.successLit} />
          <Stop offset="1" stopColor={p.success} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="48" cy="79" rx="33" ry="10" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Warm amber celebratory glow */}
      <Circle cx="52" cy="30" r="24" fill={`url(#${glowId})`} />

      {/* Isometric notched confirmation ticket */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Extruded bottom slab */}
        <Path
          d="M14 60 L32 70.4 L48 79.6 L82 60 L82 65.2 L48 84.8 L14 65.2 Z"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Ticket body */}
        <Path
          d="M48 36.8 L61.5 44.6 C58.8 47 62.6 50.8 66.8 47.6 L82 56.4 L48 76 L32.6 67.1 C35.4 64.5 31.6 60.8 27.4 64 L14 56.4 Z"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Bright lit half */}
        <Path
          d="M48 36.8 L61.5 44.6 L32.6 61.3 L27.4 64 L14 56.4 Z"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* White card inset */}
        <Polygon
          points="33,55 48,46.4 61.2,54 46.2,62.6"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={1.6}
        />
        <Line x1="39" y1="56.2" x2="50.5" y2="49.6" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
        <Line x1="42.5" y1="58.6" x2="53.5" y2="52.2" stroke={p.primary} strokeWidth={2} strokeLinecap="round" />
        {/* Perforation */}
        <Line
          x1="49"
          y1="44.2"
          x2="65.5"
          y2="53.8"
          stroke={p.white}
          strokeWidth={2}
          strokeDasharray="3,4"
          strokeLinecap="round"
        />
      </G>

      {/* Rising emerald check disc */}
      <G transform="translate(0, -2.5)" strokeLinejoin="round" strokeLinecap="round">
        <Circle
          cx="50.5"
          cy="31"
          r="17"
          fill={p.successDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle
          cx="48.2"
          cy="29"
          r="17"
          fill={`url(#${discId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M40.5 29.4 L45.8 34.8 L56.5 23.6"
          fill="none"
          stroke={p.white}
          strokeWidth={4.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>

      {/* Warm amber celebration spark ticks */}
      <G strokeLinecap="round">
        <Line x1="25" y1="18" x2="31" y2="21.5" stroke={p.ink} strokeWidth={5.2} />
        <Line x1="25" y1="18" x2="31" y2="21.5" stroke={p.amber} strokeWidth={2.6} />

        <Line x1="21.5" y1="31.5" x2="27.5" y2="30.5" stroke={p.ink} strokeWidth={5.2} />
        <Line x1="21.5" y1="31.5" x2="27.5" y2="30.5" stroke={p.amberLit} strokeWidth={2.6} />

        <Line x1="69" y1="14.5" x2="73.5" y2="10.2" stroke={p.ink} strokeWidth={5.2} />
        <Line x1="69" y1="14.5" x2="73.5" y2="10.2" stroke={p.amberLit} strokeWidth={2.6} />

        <Line x1="72.5" y1="28.5" x2="79" y2="29.5" stroke={p.ink} strokeWidth={5.2} />
        <Line x1="72.5" y1="28.5" x2="79" y2="29.5" stroke={p.amber} strokeWidth={2.6} />
      </G>
    </Svg>
  );
}
