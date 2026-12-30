import Svg, {
  Circle,
  Ellipse,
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

const STROKE = 2.1;
const STROKE_INNER = 1.5;

/* -------------------------------------------------------------------------- */
/* Power Quality Types (3 unique icons)                                       */
/* -------------------------------------------------------------------------- */

/** Low Voltage: isometric battery/meter bar drained low with downward arrow. */
export function TypeLowVoltageIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Battery shell */}
      <Rect x="16" y="16" width="24" height="34" rx="4" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} />
      <Rect x="23" y="11" width="10" height="6" rx="2" fill={p.clipMetal} stroke={p.ink} strokeWidth={1.8} />
      {/* Low bar */}
      <Rect x="20" y="38" width="16" height="8" rx="2" fill={p.alert} stroke={p.ink} strokeWidth={1.5} />
      <Line x1="21" y1="25" x2="35" y2="25" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" strokeDasharray="3 3" />
      <Line x1="21" y1="31" x2="35" y2="31" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" strokeDasharray="3 3" />
      {/* Down arrow badge */}
      <Circle cx="46" cy="39" r="9" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M46 34 V44 M42.5 40.5 L46 44 L49.5 40.5" stroke={p.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Fluctuating Voltage: isometric zig-zag flicker wave dial. */
export function TypeFluctuatingVoltageIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,12 52,22 52,39 32,49 12,39 12,22" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,12 52,22 32,32 12,22" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M16 32 L21 20 L26 40 L31 18 L36 38 L41 24 L46 32" stroke={p.alert} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="48" cy="17" r="4.5" fill={p.amber} stroke={p.ink} strokeWidth={1.6} />
      <Circle cx="16" cy="41" r="3.5" fill={p.amberLit} stroke={p.ink} strokeWidth={1.4} />
    </Svg>
  );
}

/** Loose Connection: partly separated plug terminals with spark star. */
export function TypeLooseConnectionIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Left cord & terminal */}
      <Path d="M8 42 L20 34" stroke={p.primary} strokeWidth={5.5} strokeLinecap="round" />
      <Polygon points="15,31 24,25 29,33 20,39" fill={p.primaryLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Right cord & terminal */}
      <Path d="M44 20 L56 12" stroke={p.primaryDeep} strokeWidth={5.5} strokeLinecap="round" />
      <Polygon points="36,20 45,14 50,22 41,28" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Spark star in gap */}
      <Polygon
        points="32.5,20 35,26.5 41.5,28 36,31.5 38,38 32.5,34 27,38 29,31.5 23.5,28 30,26.5"
        fill={p.amber}
        stroke={p.ink}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx="32.5" cy="29.5" r="2.2" fill={p.white} />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Poles and Lines Types (4 unique icons)                                     */
/* -------------------------------------------------------------------------- */

/** Rotten Pole: weathered wooden pole with crack notch & hazard dot. */
export function TypeRottenPoleIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Wooden pole body */}
      <Path d="M26 11 H34 L36 33 L29 36 L36 40 L37 51 H23 L25 38 L29 34 L25 31 Z" fill={p.amberDeep} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Wood grain / fracture */}
      <Path d="M29 18 V27 M26 35 L33 37 L27 42" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Falling wood chips */}
      <Polygon points="42,35 46,33 47,38" fill={p.amber} stroke={p.ink} strokeWidth={1.3} strokeLinejoin="round" />
      <Polygon points="15,41 19,39 18,44" fill={p.amber} stroke={p.ink} strokeWidth={1.3} strokeLinejoin="round" />
      {/* Alert badge */}
      <Circle cx="44" cy="20" r="8" fill={p.alert} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M44 15.5 V20.5" stroke={p.white} strokeWidth={2.4} strokeLinecap="round" />
      <Circle cx="44" cy="24" r="1.2" fill={p.white} />
    </Svg>
  );
}

/** Leaning Pole: tilted pole against vertical dashed plumb line. */
export function TypeLeaningPoleIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="22" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Vertical reference line */}
      <Line x1="25" y1="10" x2="25" y2="50" stroke={p.paperLine} strokeWidth={2} strokeDasharray="3 3" />
      {/* Leaning pole */}
      <Polygon points="37,10 43,12 29,51 22,50" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M30 14 L50 22" stroke={p.ink} strokeWidth={5.5} strokeLinecap="round" />
      <Path d="M30 14 L50 22" stroke={p.primary} strokeWidth={2.5} strokeLinecap="round" />
      {/* Tilt angle arc */}
      <Path d="M25 27 A16 16 0 0 1 35 29" stroke={p.alert} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Circle cx="48" cy="40" r="7.5" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M48 36 V40.5" stroke={p.ink} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="48" cy="43.5" r="1.1" fill={p.ink} />
    </Svg>
  );
}

/** Relocation of Pole: solid pole shifting with curved arrow to dashed outline. */
export function TypeRelocatePoleIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="23" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Current solid pole (left) */}
      <Polygon points="17,17 22,17 23,49 16,49" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Rect x="11" y="21" width="17" height="4.5" rx="1.5" fill={p.primary} stroke={p.ink} strokeWidth={1.7} />
      {/* Target dashed pole (right) */}
      <Rect x="41" y="17" width="6" height="32" rx="1.5" fill={p.primarySoft} stroke={p.primary} strokeWidth={1.8} strokeDasharray="3 2.5" />
      <Rect x="36" y="21" width="16" height="4.5" rx="1.5" fill={p.primarySoft} stroke={p.primary} strokeWidth={1.6} strokeDasharray="3 2" />
      {/* Curved move arrow */}
      <Path d="M23 13 Q32 5 41 13" stroke={p.amber} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M38 10 L42 13.5 L37.5 16" stroke={p.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="44" cy="49" r="3" fill={p.success} stroke={p.ink} strokeWidth={1.4} />
    </Svg>
  );
}

/** Distribution Transformer Replacement: circular swap arrows around drum. */
export function TypeTransformerReplaceIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Swap ring arrows */}
      <Path d="M16 24 A18 18 0 0 1 46 17" stroke={p.primary} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M44 12 L47.5 18 L41 19" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M48 39 A18 18 0 0 1 18 46" stroke={p.amber} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M20 51 L16.5 45 L23 44" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Mini transformer core */}
      <Path d="M23 24 V39 C23 42 27 44 32 44 C37 44 41 42 41 39 V24 Z" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} />
      <Ellipse cx="32" cy="24" rx="9" ry="3.8" fill={p.wallLit} stroke={p.ink} strokeWidth={1.8} />
      <Line x1="28" y1="29" x2="28" y2="40" stroke={p.primaryDeep} strokeWidth={1.8} strokeLinecap="round" />
      <Line x1="36" y1="29" x2="36" y2="40" stroke={p.primaryDeep} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Electric Meter Types (4 unique icons)                                      */
/* -------------------------------------------------------------------------- */

/** Check-up of KWHM Meter: magnifying glass inspecting meter dial. */
export function TypeMeterCheckIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Rect x="13" y="13" width="28" height="36" rx="4" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="27" cy="27" r="8.5" fill={p.meterScreen} stroke={p.ink} strokeWidth={1.8} />
      <Line x1="19" y1="41" x2="35" y2="41" stroke={p.paperLine} strokeWidth={2.2} strokeLinecap="round" />
      {/* Magnifier */}
      <Line x1="45" y1="41" x2="54" y2="50" stroke={p.ink} strokeWidth={5.5} strokeLinecap="round" />
      <Line x1="45" y1="41" x2="54" y2="50" stroke={p.amber} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx="38" cy="34" r="10.5" fill={p.primarySky} fillOpacity={0.35} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M33.5 34 L36.8 37.3 L43 31" stroke={p.successDeep} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Meter Calibration / Testing: precision gauge arc + needle & check. */
export function TypeMeterCalibrationIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="22" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Path d="M11 40 A21 21 0 0 1 53 40 Z" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M16 38 A16 16 0 0 1 25 24" stroke={p.success} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <Path d="M27 23 A16 16 0 0 1 38 23" stroke={p.amber} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <Path d="M40 24 A16 16 0 0 1 48 38" stroke={p.alert} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <Line x1="32" y1="39" x2="41" y2="27" stroke={p.ink} strokeWidth={2.8} strokeLinecap="round" />
      <Circle cx="32" cy="39" r="4" fill={p.primary} stroke={p.ink} strokeWidth={1.8} />
      <Rect x="21" y="42" width="22" height="7" rx="3" fill={p.primarySoft} stroke={p.ink} strokeWidth={1.7} />
    </Svg>
  );
}

/** Transfer of KWHM Meter: name-card account transfer arrow. */
export function TypeMeterTransferIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="22" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Back ID card */}
      <Rect x="24" y="13" width="28" height="20" rx="4" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="32" cy="23" r="4" fill={p.primary} />
      <Line x1="39" y1="21" x2="47" y2="21" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      <Line x1="39" y1="26" x2="45" y2="26" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      {/* Front ID card */}
      <Rect x="11" y="29" width="28" height="20" rx="4" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="19" cy="39" r="4" fill={p.success} />
      <Line x1="26" y1="37" x2="34" y2="37" stroke={p.ink} strokeWidth={2} strokeLinecap="round" />
      <Line x1="26" y1="42" x2="32" y2="42" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      {/* Bidirectional arrow pip */}
      <Circle cx="46" cy="40" r="8" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M41.5 38 H50.5 M48 35.5 L50.5 38 M42 42 H50.5 M44 44.5 L41.5 42" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Others (under Electric Meter): compact meter tile with ellipsis bubble. */
export function TypeMeterOtherIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Rect x="12" y="18" width="28" height="32" rx="4" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="26" cy="31" r="7.5" fill={p.meterScreen} stroke={p.ink} strokeWidth={1.7} />
      <Line x1="26" y1="31" x2="30" y2="27" stroke={p.amberLit} strokeWidth={2} strokeLinecap="round" />
      {/* Ellipsis pill */}
      <Rect x="32" y="11" width="22" height="14" rx="7" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="38.5" cy="18" r="1.7" fill={p.ink} />
      <Circle cx="43" cy="18" r="1.7" fill={p.ink} />
      <Circle cx="47.5" cy="18" r="1.7" fill={p.ink} />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Service Drop Types (3 unique icons)                                        */
/* -------------------------------------------------------------------------- */

/** Reroute Service Drop: curved dashed alternate wire path with arrow. */
export function TypeRerouteDropIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="22" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Circle cx="14" cy="40" r="6" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="50" cy="22" r="6" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
      {/* Old straight path */}
      <Line x1="19" y1="38" x2="45" y2="24" stroke={p.paperLine} strokeWidth={2.2} strokeDasharray="3 3" />
      {/* Rerouted curve */}
      <Path d="M16 34 C16 14 38 12 44 19" stroke={p.amber} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M39 19 L45 20 L43 14" stroke={p.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Obstacle box */}
      <Rect x="29" y="34" width="13" height="12" rx="2.5" fill={p.wallRight} stroke={p.ink} strokeWidth={1.7} />
    </Svg>
  );
}

/** Change/Upgrade Service Drop: heavy insulated wire with green up arrow. */
export function TypeUpgradeDropIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="21" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Thick upgraded cable arc */}
      <Path d="M10 38 Q26 14 48 30" stroke={p.ink} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Path d="M10 38 Q26 14 48 30" stroke={p.primary} strokeWidth={4.8} fill="none" strokeLinecap="round" />
      {/* End connectors */}
      <Circle cx="10" cy="38" r="4.5" fill={p.amber} stroke={p.ink} strokeWidth={1.8} />
      <Circle cx="48" cy="30" r="4.5" fill={p.amber} stroke={p.ink} strokeWidth={1.8} />
      {/* Upgrade green badge */}
      <Circle cx="42" cy="44" r="9.5" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M42 49 V39 M38 43 L42 39 L46 43" stroke={p.white} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Others (under Service Drop): angled plug wire + ellipsis pill. */
export function TypeServiceDropOtherIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Path d="M12 46 Q18 32 32 32" stroke={p.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M12 46 Q18 32 32 32" stroke={p.primarySky} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Rect x="28" y="25" width="16" height="14" rx="4" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      <Line x1="44" y1="29.5" x2="49" y2="29.5" stroke={p.amber} strokeWidth={2.8} strokeLinecap="round" />
      <Line x1="44" y1="34.5" x2="49" y2="34.5" stroke={p.amber} strokeWidth={2.8} strokeLinecap="round" />
      {/* Ellipsis pill */}
      <Rect x="29" y="10" width="22" height="13" rx="6.5" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="35.5" cy="16.5" r="1.7" fill={p.primary} />
      <Circle cx="40" cy="16.5" r="1.7" fill={p.primary} />
      <Circle cx="44.5" cy="16.5" r="1.7" fill={p.primary} />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Single-Type Categories — Unique Type Icons (distinct from Category icons!) */
/* -------------------------------------------------------------------------- */

/** Clearing of Distribution Line (Type): clean wire + trimmed leaf check. */
export function TypeClearingRequestIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="21" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Clear taut distribution wire */}
      <Path d="M10 19 Q32 25 54 19" stroke={p.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx="12" cy="19" r="3" fill={p.amber} stroke={p.ink} strokeWidth={1.4} />
      <Circle cx="52" cy="19" r="3" fill={p.amber} stroke={p.ink} strokeWidth={1.4} />
      {/* Leafy branch safely below */}
      <Path d="M18 46 Q25 35 34 39 Q27 49 18 46 Z" fill={p.successLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M23 44 Q29 41 33 40" stroke={p.successDeep} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      {/* Safe check disc */}
      <Circle cx="44" cy="40" r="9" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M40 40 L43 43 L48.5 37" stroke={p.white} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Temporary Disconnection (Type): breaker switch OFF + small clock badge. */
export function TypeTempDisconnectIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Rect x="13" y="13" width="28" height="36" rx="5" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} />
      <Rect x="19" y="21" width="16" height="20" rx="3" fill={p.tileRight} stroke={p.ink} strokeWidth={1.6} />
      {/* Toggle lever DOWN (OFF) */}
      <Rect x="21" y="32" width="12" height="7" rx="2" fill={p.alert} stroke={p.ink} strokeWidth={1.6} />
      {/* Clock badge */}
      <Circle cx="46" cy="39" r="9.5" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M46 34 V39.5 L49.5 41.5" stroke={p.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Temporary Lighting (Type): event string lamp post + calendar badge. */
export function TypeTempLightingIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Streetlamp post */}
      <Line x1="20" y1="15" x2="20" y2="50" stroke={p.ink} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M20 16 Q32 10 38 19" stroke={p.ink} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {/* Hanging warm lantern */}
      <Circle cx="38" cy="24" r="7" fill={p.amberLit} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="38" cy="24" r="2.5" fill={p.white} />
      {/* Calendar pip */}
      <Rect x="34" y="34" width="19" height="17" rx="3.5" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      <Rect x="34" y="34" width="19" height="5.5" rx="2" fill={p.primary} stroke={p.ink} strokeWidth={1.6} />
      <Line x1="39.5" y1="31.5" x2="39.5" y2="35.5" stroke={p.ink} strokeWidth={2} strokeLinecap="round" />
      <Line x1="47.5" y1="31.5" x2="47.5" y2="35.5" stroke={p.ink} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** Check-up of Transformer (Type): wrench + inspection clipboard badge. */
export function TypeTransformerInspectIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Isometric pad */}
      <Polygon points="32,14 52,24 52,40 32,50 12,40 12,24" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Wrench diagonal */}
      <Path
        d="M21 41 L36 26 C35 22 37 17.5 41.5 16.5 C43.5 16 45 16.5 45.5 17.5 L41 22 L44.5 25.5 L49 21 C50 22 50 23.5 49.5 25 C48.5 29.5 44 31.5 40 30.5 L25 45.5 C23 47 20 46 19.5 44 C19 42.5 19.8 41.5 21 41 Z"
        fill={p.clipMetal}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Oil/amber bolt indicator */}
      <Circle cx="18" cy="21" r="6" fill={p.amber} stroke={p.ink} strokeWidth={STROKE_INNER} />
      <Circle cx="18" cy="21" r="2" fill={p.ink} />
    </Svg>
  );
}

/** Others (General Type): crisp note card with pencil. */
export function TypeGeneralOtherIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Rect x="13" y="13" width="30" height="37" rx="4.5" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      <Line x1="19" y1="23" x2="36" y2="23" stroke={p.primary} strokeWidth={2.2} strokeLinecap="round" />
      <Line x1="19" y1="30" x2="33" y2="30" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      <Line x1="19" y1="37" x2="29" y2="37" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      {/* Tilted amber pencil */}
      <Polygon points="48,18 54,24 38,40 31,42 33,35" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="48,18 54,24 51,27 45,21" fill={p.alert} stroke={p.ink} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}
