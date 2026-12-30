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

const STROKE = 2.2;
const STROKE_INNER = 1.5;

function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replaceAll(":", "")}`;
}

/** Isometric mini house on a rounded tile with a floating amber lightning bolt. */
export function ReportOutageIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("ro-glow");
  const boltId = useSvgId("ro-bolt");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.4} />
          <Stop offset="0.6" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 0.45} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={boltId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.amberLit} />
          <Stop offset="1" stopColor={p.amber} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="29" cy="51.5" rx="22" ry="8" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Isometric rounded tile base */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Tile side slab */}
        <Path
          d="M7 39.2 L29 52 L51 39.2 L51 43.2 L29 56 L7 43.2 Z"
          fill={p.tileRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M7 39.2 L29 52 L29 56 L7 43.2 Z"
          fill={p.tileLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Tile top plane */}
        <Polygon
          points="29,26.5 51,39.2 29,52 7,39.2"
          fill={p.tileTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>

      {/* Mini isometric house */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Left wall */}
        <Polygon
          points="15.5,31.2 29,39 29,47.5 15.5,39.7"
          fill={p.wallLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Right wall */}
        <Polygon
          points="29,39 42.5,31.2 42.5,39.7 29,47.5"
          fill={p.wallRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Warm door & tiny window */}
        <Polygon
          points="20,37.8 24.4,40.3 24.4,44.8 20,42.3"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={1.6}
        />
        <Polygon
          points="33,38.4 37.8,35.6 37.8,39.6 33,42.4"
          fill={p.windowLit}
          stroke={p.ink}
          strokeWidth={1.6}
        />
        {/* Pitched roof back-right slope */}
        <Polygon
          points="29,18.5 44.5,29 29,39 29,25.5"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Pitched roof front-left slope (lit) */}
        <Polygon
          points="29,18.5 13.5,29.2 29,39 44.5,29"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Highlighted ridge plane */}
        <Polygon
          points="29,18.5 13.5,29.2 20,33.1 35.5,22.8"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
      </G>

      {/* Soft amber glow behind bolt */}
      <Circle cx="46.5" cy="20.5" r="14.5" fill={`url(#${glowId})`} />

      {/* Floating faceted amber lightning bolt */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path
          d="M49 9.5 L38 24 L44.8 24 L41.5 35.5 L54.5 19.8 L47.5 19.8 Z"
          fill={p.amberDeep}
          transform="translate(1.4, 1.3)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M49 9.5 L38 24 L44.8 24 L41.5 35.5 L54.5 19.8 L47.5 19.8 Z"
          fill={`url(#${boltId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>
    </Svg>
  );
}

/** Isometric house connected by a curved blue cable to a power meter card. */
export function LinkAccountIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      {/* Contact shadows */}
      <Ellipse cx="18.5" cy="44.5" rx="13" ry="4.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Ellipse cx="46.5" cy="43.5" rx="11.5" ry="4.2" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Curved linking cable (outline then blue inner) */}
      <Path
        d="M21 37 C20 51, 44 53, 45 41"
        fill="none"
        stroke={p.ink}
        strokeWidth={6.4}
        strokeLinecap="round"
      />
      <Path
        d="M21 37 C20 51, 44 53, 45 41"
        fill="none"
        stroke={p.primaryLit}
        strokeWidth={2.6}
        strokeLinecap="round"
      />

      {/* Left: isometric mini house */}
      <G strokeLinejoin="round" strokeLinecap="round">
        <Polygon
          points="8.5,29.8 18.5,35.6 18.5,43.5 8.5,37.7"
          fill={p.wallLeft}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="18.5,35.6 28.5,29.8 28.5,37.7 18.5,43.5"
          fill={p.wallRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="11.8,35 15.2,37 15.2,40.8 11.8,38.8"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={1.5}
        />
        <Circle cx="23.2" cy="36.2" r="2.2" fill={p.primarySky} stroke={p.ink} strokeWidth={1.5} />
        <Polygon
          points="18.5,19.8 6.5,27.5 18.5,34.8 30.5,27.5"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="18.5,19.8 6.5,27.5 12,30.8 24,23.2"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
      </G>

      {/* Right: upright isometric power meter card */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Side bevel */}
        <Polygon
          points="51.5,14 57.5,17.2 57.5,38.2 51.5,41.4"
          fill={p.wallRight}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Top bevel */}
        <Polygon
          points="36.5,17.2 42.5,14 57.5,17.2 51.5,20.4"
          fill={p.tileTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Front body */}
        <Path
          d="M36.5 18.8 Q36.5 16.5 38.8 16 L49.4 14 Q51.8 13.6 51.8 16.2 L51.8 39 Q51.8 41.2 49.6 41.8 L38.8 44 Q36.5 44.5 36.5 42 Z"
          fill={p.wallLit}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Recessed meter display */}
        <Polygon
          points="39.5,21 48.8,19.3 48.8,26.8 39.5,28.5"
          fill={p.meterScreen}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Tiny readout bars */}
        <Line x1="41.4" y1="24.2" x2="43.5" y2="23.8" stroke={p.primarySky} strokeWidth={1.8} strokeLinecap="round" />
        <Line x1="45.2" y1="23.5" x2="47" y2="23.2" stroke={p.amber} strokeWidth={1.8} strokeLinecap="round" />
        {/* Indicator dots (green active!) */}
        <Circle cx="41.2" cy="33.2" r="2.1" fill={p.successLit} stroke={p.ink} strokeWidth={1.3} />
        <Circle cx="46.2" cy="32.2" r="1.8" fill={p.amber} stroke={p.ink} strokeWidth={1.2} />
        {/* Meter socket plate */}
        <Polygon
          points="39.8,37.8 48.2,36.2 48.2,39.6 39.8,41.2"
          fill={p.primarySoft}
          stroke={p.ink}
          strokeWidth={1.3}
        />
      </G>
    </Svg>
  );
}

/** Tilted notched cobalt-blue ticket stub with a floating green check disc. */
export function TrackTicketIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const discId = useSvgId("tt-disc");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <LinearGradient id={discId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.successLit} />
          <Stop offset="1" stopColor={p.success} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="32" cy="50" rx="23" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Isometric notched ticket stub */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Extruded bottom thickness */}
        <Path
          d="M8.5 39.6 L20.8 46.8 C23.2 45.2 26.2 45.8 26.8 48.2 L32 51.2 L55.5 37.6 L55.5 41.2 L32 54.8 L8.5 41.2 Z"
          fill={p.primaryDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Ticket top face with notches */}
        <Path
          d="M32 23.2 L41.2 28.5 C39.4 30.2 41.8 32.8 44.8 30.6 L55.5 36.8 L32 50.4 L21.2 44.1 C23 42.3 20.5 39.7 17.6 42 L8.5 36.8 Z"
          fill={p.primary}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Lit sheen stripe */}
        <Path
          d="M32 23.2 L41.2 28.5 L20.6 40.4 L17.6 42 L8.5 36.8 Z"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={STROKE_INNER}
        />
        {/* Perforated tear line */}
        <Line
          x1="31.5"
          y1="30.2"
          x2="43.8"
          y2="37.4"
          stroke={p.white}
          strokeWidth={1.8}
          strokeDasharray="2.5,3.2"
          strokeLinecap="round"
        />
        {/* Inner ticket stub detail bars */}
        <Line
          x1="21.5"
          y1="40.5"
          x2="30.5"
          y2="45.8"
          stroke={p.white}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.92}
        />
        <Line
          x1="37.2"
          y1="39.5"
          x2="46.2"
          y2="34.2"
          stroke={p.primarySky}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.9}
        />
      </G>

      {/* Floating emerald check disc */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Slight 3D rim behind disc */}
        <Circle
          cx="26.2"
          cy="22.5"
          r="12.5"
          fill={p.successDeep}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle
          cx="24.5"
          cy="21"
          r="12.5"
          fill={`url(#${discId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M18.8 21.3 L22.9 25.4 L30.6 17.2"
          fill="none"
          stroke={p.white}
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

/** Isometric folded notice flyer with warm amber broadcast waves. */
export function AdvisoriesIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("adv-glow");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.4} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="27" cy="51.5" rx="18" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* Warm amber broadcast wave glow */}
      <Circle cx="46" cy="20" r="14" fill={`url(#${glowId})`} />

      {/* Isometric folded flyer / notice */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Back folded sheet */}
        <Polygon
          points="15,15.5 19.5,13 39.5,24.8 39.5,51.2 35,53.8 15,42"
          fill={p.paperEdge}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Front notice sheet */}
        <Polygon
          points="12,17.2 34.5,30.2 34.5,53.8 12,40.8"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Subtle fold crease shadow strip */}
        <Polygon
          points="34.5,30.2 39.5,27.3 39.5,50.8 34.5,53.8"
          fill={p.paperMid}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Cobalt headline block */}
        <Polygon
          points="16,24.5 28.5,31.7 28.5,36.2 16,29"
          fill={p.primaryLit}
          stroke={p.ink}
          strokeWidth={1.6}
        />
        {/* Notice text lines */}
        <Line x1="16" y1="33.2" x2="30" y2="41.3" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
        <Line x1="16" y1="37.2" x2="26.5" y2="43.3" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
      </G>

      {/* Warm amber broadcast arcs */}
      <G strokeLinecap="round" fill="none">
        <Circle cx="41.5" cy="24.5" r="2.6" fill={p.amber} stroke={p.ink} strokeWidth={1.8} />
        {/* Amber arcs */}
        {/* Inner arc */}
        <Path d="M40.5 17.8 A7.2 7.2 0 0 1 48.2 25.2" stroke={p.ink} strokeWidth={4.8} />
        <Path d="M40.5 17.8 A7.2 7.2 0 0 1 48.2 25.2" stroke={p.amber} strokeWidth={2.5} />
        {/* Outer arc */}
        <Path d="M40.2 12.2 A12.8 12.8 0 0 1 53.8 25.6" stroke={p.ink} strokeWidth={4.8} />
        <Path d="M40.2 12.2 A12.8 12.8 0 0 1 53.8 25.6" stroke={p.amberLit} strokeWidth={2.5} />
      </G>
    </Svg>
  );
}

/** Angled coral-red isometric phone handset over a soft contact shadow. */
export function HotlinesIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const bodyId = useSvgId("hl-body");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <LinearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.alertLit} />
          <Stop offset="0.55" stopColor={p.alert} />
          <Stop offset="1" stopColor={p.alertDeep} />
        </LinearGradient>
      </Defs>

      {/* Soft contact shadow ellipse */}
      <Ellipse cx="31.5" cy="52.5" rx="16.5" ry="5" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* 3D extruded coral-red handset */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Back/underside depth face */}
        <Path
          d="M21 12.5 C16.2 14.2 14.6 20 17.8 27.6 C21.2 35.8 28.4 43.4 36.8 47.4 C42.8 50.2 48.2 48.6 50.4 44.2 C51.8 41.2 50.2 38.2 46.8 36.2 L42.4 33.8 C40.4 32.8 38.2 33.5 36.8 35.4 C35.5 37 33.6 37 31.8 35.2 L28.4 31.8 C26.6 30 26.6 28.2 28.2 26.8 C30 25.4 30.8 23.2 29.6 21 L27 16.4 C25.4 13.4 23.4 11.8 21 12.5 Z"
          fill={p.alertDeep}
          transform="translate(2.6, 2.2)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Primary handset face */}
        <Path
          d="M21 12.5 C16.2 14.2 14.6 20 17.8 27.6 C21.2 35.8 28.4 43.4 36.8 47.4 C42.8 50.2 48.2 48.6 50.4 44.2 C51.8 41.2 50.2 38.2 46.8 36.2 L42.4 33.8 C40.4 32.8 38.2 33.5 36.8 35.4 C35.5 37 33.6 37 31.8 35.2 L28.4 31.8 C26.6 30 26.6 28.2 28.2 26.8 C30 25.4 30.8 23.2 29.6 21 L27 16.4 C25.4 13.4 23.4 11.8 21 12.5 Z"
          fill={`url(#${bodyId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        {/* Crisp top highlight arc */}
        <Path
          d="M20.2 17.6 C19.8 20.4 21 24.4 23.2 28.8"
          fill="none"
          stroke={p.white}
          strokeWidth={2.2}
          strokeLinecap="round"
          opacity={0.7}
        />
        <Path
          d="M39.5 42.6 C42.4 43.8 44.8 43.8 46.2 42.6"
          fill="none"
          stroke={p.white}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.55}
        />
      </G>
    </Svg>
  );
}

/** Crisp 3-panel folded isometric map/guide booklet with glowing amber pin. */
export function GuidesFaqIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const glowId = useSvgId("gf-glow");
  const pinId = useSvgId("gf-pin");

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      testID={testID}
      {...getSvgAccessibilityProps(accessibilityLabel)}
    >
      <Defs>
        <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.amber} stopOpacity={p.amberGlowOpacity * 1.35} />
          <Stop offset="1" stopColor={p.amber} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={pinId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.amberLit} />
          <Stop offset="1" stopColor={p.amber} />
        </LinearGradient>
      </Defs>

      {/* Contact shadow */}
      <Ellipse cx="32" cy="52" rx="22" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />

      {/* 3-panel zigzag folded isometric guide map */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Left panel */}
        <Polygon
          points="9,24.5 24,29.5 24,50 9,45"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="11.2,32 21.8,35.6 21.8,43.8 11.2,40.2"
          fill={p.mapGreenSoft}
        />
        <Line x1="11.2" y1="30" x2="21.8" y2="33.5" stroke={p.mapBlue} strokeWidth={2.8} strokeLinecap="round" />

        {/* Center panel */}
        <Polygon
          points="24,29.5 40,24.5 40,45 24,50"
          fill={p.paperMid}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="26,33 38,29.2 38,39 26,42.8"
          fill={p.mapBlue}
          opacity={0.55}
        />
        <Line x1="25.8" y1="43.5" x2="38.2" y2="36.2" stroke={p.mapRoad} strokeWidth={2.2} strokeLinecap="round" />

        {/* Right panel */}
        <Polygon
          points="40,24.5 55,29.5 55,50 40,45"
          fill={p.paperTop}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Polygon
          points="42.2,29.2 52.8,32.8 52.8,40.8 42.2,37.2"
          fill={p.mapGreen}
          opacity={0.55}
        />
        <Line x1="42.2" y1="41.8" x2="52.8" y2="45.2" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
      </G>

      {/* Amber glow behind pin */}
      <Circle cx="32" cy="19.5" r="14" fill={`url(#${glowId})`} />

      {/* Glowing amber map pin */}
      <G strokeLinejoin="round" strokeLinecap="round">
        {/* Slight 3D depth */}
        <Path
          d="M32 7.5 C25.2 7.5 20.5 12.6 20.5 18.8 C20.5 26.6 32 37.2 32 37.2 C32 37.2 43.5 26.6 43.5 18.8 C43.5 12.6 38.8 7.5 32 7.5 Z"
          fill={p.amberDeep}
          transform="translate(1.4, 1)"
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Path
          d="M32 7.5 C25.2 7.5 20.5 12.6 20.5 18.8 C20.5 26.6 32 37.2 32 37.2 C32 37.2 43.5 26.6 43.5 18.8 C43.5 12.6 38.8 7.5 32 7.5 Z"
          fill={`url(#${pinId})`}
          stroke={p.ink}
          strokeWidth={STROKE}
        />
        <Circle cx="32" cy="18.6" r="4.6" fill={p.paperTop} stroke={p.ink} strokeWidth={2} />
      </G>
    </Svg>
  );
}
