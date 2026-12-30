import type { ComponentType } from "react";
import { useId } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from "react-native-svg";
import {
  type BrandIconProps,
  getSvgAccessibilityProps,
  useBrandPalette,
} from "./palette";
import {
  TypeClearingRequestIcon,
  TypeFluctuatingVoltageIcon,
  TypeGeneralOtherIcon,
  TypeLeaningPoleIcon,
  TypeLooseConnectionIcon,
  TypeLowVoltageIcon,
  TypeMeterCalibrationIcon,
  TypeMeterCheckIcon,
  TypeMeterOtherIcon,
  TypeMeterTransferIcon,
  TypeRelocatePoleIcon,
  TypeRerouteDropIcon,
  TypeRottenPoleIcon,
  TypeServiceDropOtherIcon,
  TypeTempDisconnectIcon,
  TypeTempLightingIcon,
  TypeTransformerInspectIcon,
  TypeTransformerReplaceIcon,
  TypeUpgradeDropIcon,
} from "./report-types";

const STROKE = 2.1;
const STROKE_INNER = 1.5;

function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replaceAll(":", "")}`;
}

/* -------------------------------------------------------------------------- */
/* Report Category Isometric Mini Icons (11 categories + smart fallback)       */
/* -------------------------------------------------------------------------- */

/** No Light / Power: darkened home + crisp amber lightning bolt. */
export function CategoryNoPowerIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const boltId = useSvgId("cnp-bolt");
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Defs>
        <LinearGradient id={boltId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={p.amberLit} />
          <Stop offset="1" stopColor={p.amber} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="30" cy="52" rx="20" ry="7" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="15,31 30,39 30,50 15,42" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="30,39 45,31 45,42 30,50" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="30,21 47,30 30,39 13,30" fill={p.primaryDeep} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="20,38 25,40.5 25,46 20,43.5" fill={p.door} stroke={p.ink} strokeWidth={1.3} strokeLinejoin="round" />
      <Polygon points="44,9 34,26 41,26 37.5,39 51,21.5 43.5,21.5" fill={`url(#${boltId})`} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
    </Svg>
  );
}

/** Power Quality: isometric monitor tile with pulsing voltage waveform. */
export function CategoryPowerQualityIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="21" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,34 54,44 32,53 10,44" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="14,16 48,16 51,42 17,42" fill={p.primaryDeep} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="18,20 44.5,20 46.8,37.5 20.5,37.5" fill={p.meterScreen} stroke={p.ink} strokeWidth={1.3} strokeLinejoin="round" />
      <Path d="M21 29.5 H26 L29 22.5 L33.5 34.5 L37.5 25 L40.5 29.5 H45" stroke={p.amberLit} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="48" cy="14" r="5" fill={p.amber} stroke={p.ink} strokeWidth={1.8} />
    </Svg>
  );
}

/** Service Drop: isometric home connected via drooping cable to plug node. */
export function CategoryServiceDropIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="21" ry="7" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Mini pole */}
      <Path d="M47 13 V46" stroke={p.ink} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M47 13 V46" stroke={p.clipMetal} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M40 16 H54" stroke={p.ink} strokeWidth={3.5} strokeLinecap="round" />
      {/* Drooping service wire */}
      <Path d="M44 17 Q33 34 23 26" stroke={p.ink} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M44 17 Q33 34 23 26" stroke={p.primarySky} strokeWidth={1.5} fill="none" strokeLinecap="round" />
      {/* Home */}
      <Polygon points="12,33 25,40 25,49 12,42" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="25,40 37,33 37,42 25,49" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="25,24 38,31 25,38 11,31" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Circle cx="44" cy="17" r="2.8" fill={p.amber} stroke={p.ink} strokeWidth={1.3} />
    </Svg>
  );
}

/** Electric Meter: isometric meter cabinet with dial & alert pip. */
export function CategoryMeterIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="18" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="18,16 39,11 49,17 49,47 28,53 18,46" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="18,16 28,22 28,53 18,46" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="18,16 39,11 49,17 28,22" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Dial window */}
      <Ellipse cx="38.5" cy="30" rx="8.5" ry="10.5" fill={p.meterScreen} stroke={p.ink} strokeWidth={STROKE} />
      <Ellipse cx="38.5" cy="30" rx="5.5" ry="7" fill={p.primarySky} opacity={0.3} />
      <Line x1="38.5" y1="30" x2="42" y2="25" stroke={p.amberLit} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="38.5" cy="30" r="1.8" fill={p.white} />
      <Line x1="32" y1="45" x2="44" y2="41.5" stroke={p.paperLine} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="49" cy="17" r="5" fill={p.amber} stroke={p.ink} strokeWidth={1.7} />
    </Svg>
  );
}

/** Poles and Lines: sturdy isometric utility pole with insulators & wires. */
export function CategoryPolesLinesIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="20" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,42 50,49 32,56 14,49" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE_INNER} strokeLinejoin="round" />
      {/* Side power lines */}
      <Path d="M10 21 Q21 26 20 19 M44 19 Q49 27 56 22" stroke={p.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* Pole shaft */}
      <Polygon points="29,11 35,11 37,50 27,50" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Crossarms */}
      <Rect x="15" y="17" width="34" height="5.5" rx="2" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      <Rect x="20" y="27" width="24" height="4.5" rx="1.5" fill={p.primaryLit} stroke={p.ink} strokeWidth={1.7} />
      {/* Insulators */}
      <Circle cx="19" cy="15.5" r="2.8" fill={p.amber} stroke={p.ink} strokeWidth={1.4} />
      <Circle cx="45" cy="15.5" r="2.8" fill={p.amber} stroke={p.ink} strokeWidth={1.4} />
    </Svg>
  );
}

/** Line Clearing: leafy green canopy branch + crisp shears. */
export function CategoryLineClearingIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Trunk */}
      <Rect x="20" y="34" width="8" height="17" rx="2" fill={p.amberDeep} stroke={p.ink} strokeWidth={STROKE} />
      {/* Canopy */}
      <Circle cx="24" cy="27" r="11" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="33" cy="24" r="8.5" fill={p.successLit} stroke={p.ink} strokeWidth={STROKE} />
      <Circle cx="17" cy="21" r="7" fill={p.successLit} stroke={p.ink} strokeWidth={STROKE} />
      {/* Shears cutting blade */}
      <Path d="M33 41 L49 27 M33 34 L50 40" stroke={p.ink} strokeWidth={3.8} strokeLinecap="round" />
      <Path d="M33 41 L49 27 M33 34 L50 40" stroke={p.primarySky} strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx="51" cy="26" r="4.2" fill={p.alert} stroke={p.ink} strokeWidth={1.8} />
      <Circle cx="52" cy="41" r="4.2" fill={p.alert} stroke={p.ink} strokeWidth={1.8} />
    </Svg>
  );
}

/** Temporary Disconnection: isometric switch/plug disconnected cleanly. */
export function CategoryDisconnectionIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="20" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,12 52,22 52,38 32,48 12,38 12,22" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,12 52,22 32,32 12,22" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Plug */}
      <Path d="M23 23 L31 27" stroke={p.primary} strokeWidth={6} strokeLinecap="round" />
      <Path d="M23 23 L31 27" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx="21" cy="22" r="5" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      {/* Gap indicator slash */}
      <Circle cx="36" cy="30" r="8.5" fill={p.alert} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M31.5 25.5 L40.5 34.5" stroke={p.white} strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
}

/** Temporary Lighting: warm glowing bulb on compact civic stand. */
export function CategoryLightingIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="16" ry="5.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Warm rays */}
      <Path d="M32 7 V11 M16 14 L19 17 M48 14 L45 17 M11 28 H15 M49 28 H53" stroke={p.amber} strokeWidth={2.6} strokeLinecap="round" />
      {/* Bulb glass */}
      <Path
        d="M32 14 C23 14 17 20.5 17 28.5 C17 34.5 21 38.5 24 41.5 V45 H40 V41.5 C43 38.5 47 34.5 47 28.5 C47 20.5 41 14 32 14 Z"
        fill={p.amberLit}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Highlight crescent */}
      <Path d="M24 26 C24 21.5 27 19 31 19" stroke={p.white} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {/* Screw base */}
      <Rect x="24.5" y="44.5" width="15" height="6.5" rx="2.5" fill={p.clipMetal} stroke={p.ink} strokeWidth={STROKE} />
      <Line x1="25.5" y1="48" x2="38.5" y2="48" stroke={p.ink} strokeWidth={1.3} />
    </Svg>
  );
}

/** Check-up of Transformer: isometric transformer drum + cooling fins + check badge. */
export function CategoryTransformerIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="30" cy="52" rx="19" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Bushings on top */}
      <Rect x="21" y="10" width="5" height="9" rx="2" fill={p.amber} stroke={p.ink} strokeWidth={1.7} />
      <Rect x="32" y="10" width="5" height="9" rx="2" fill={p.amber} stroke={p.ink} strokeWidth={1.7} />
      {/* Cylinder body */}
      <Path d="M16 21 V45 C16 49.5 22.5 52 29.5 52 C36.5 52 43 49.5 43 45 V21 Z" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Ellipse cx="29.5" cy="21" rx="13.5" ry="5.5" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      {/* Cooling ribs */}
      <Path d="M22 29 V45 M29.5 30 V47 M37 29 V45" stroke={p.primary} strokeWidth={2.2} strokeLinecap="round" />
      {/* Check badge */}
      <Circle cx="46" cy="40" r="9.5" fill={p.success} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M41.5 40 L44.7 43.2 L51 36.8" stroke={p.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Others / General concern: isometric chat/request card. */
export function CategoryOthersIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="19" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      <Path
        d="M14 16 C14 13.5 16 12 18.5 12 H45.5 C48 12 50 13.5 50 16 V36 C50 38.5 48 40 45.5 40 H28 L18 49 V40 H18.5 C16 40 14 38.5 14 36 Z"
        fill={p.primarySoft}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Circle cx="23.5" cy="26" r="3.4" fill={p.primary} stroke={p.ink} strokeWidth={1.3} />
      <Circle cx="32" cy="26" r="3.4" fill={p.amber} stroke={p.ink} strokeWidth={1.3} />
      <Circle cx="40.5" cy="26" r="3.4" fill={p.success} stroke={p.ink} strokeWidth={1.3} />
    </Svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Report Type Specific Isometric Mini Icons (No-Power subtypes + reuse)       */
/* -------------------------------------------------------------------------- */

/** Primary Line: wide main distribution poles serving multiple streets. */
export function TypePrimaryLineIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="24" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Far pole */}
      <Path d="M46 15 V43" stroke={p.ink} strokeWidth={3.5} strokeLinecap="round" />
      <Rect x="39" y="18" width="14" height="3.8" rx="1.4" fill={p.primaryLit} stroke={p.ink} strokeWidth={1.5} />
      {/* Main pole */}
      <Polygon points="17,12 22,12 24,49 15,49" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Rect x="9" y="16" width="21" height="4.8" rx="1.6" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      {/* Main distribution spans */}
      <Path d="M12 18 Q29 29 41 19 M27 18 Q39 27 51 19" stroke={p.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* Amber outage alert badge */}
      <Circle cx="46" cy="40" r="8.5" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M47 34.5 L42.5 41 H46 L45 46 L50 39 H46.5 Z" fill={p.ink} />
    </Svg>
  );
}

/** Distribution Transformer / Secondary Line: cluster of nearby homes + drum. */
export function TypeTransformerLineIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="22" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Transformer cylinder */}
      <Path d="M24 14 V31 C24 33.5 27.5 35 32 35 C36.5 35 40 33.5 40 31 V14 Z" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      <Ellipse cx="32" cy="14" rx="8" ry="3.5" fill={p.primaryLit} stroke={p.ink} strokeWidth={1.8} />
      {/* Branch wires to 2 nearby homes */}
      <Path d="M25 27 L17 37 M39 27 L47 37" stroke={p.amber} strokeWidth={2.4} strokeLinecap="round" />
      {/* Left home */}
      <Polygon points="9,40 17,44 17,51 9,47" fill={p.wallLeft} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="17,44 25,40 25,47 17,51" fill={p.wallRight} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="17,34 26,39 17,44 8,39" fill={p.tileRight} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      {/* Right home */}
      <Polygon points="39,40 47,44 47,51 39,47" fill={p.wallLeft} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="47,44 55,40 55,47 47,51" fill={p.wallRight} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="47,34 56,39 47,44 38,39" fill={p.tileRight} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
    </Svg>
  );
}

/** Residence No Power: single unlit home next to a warm lit neighbor home. */
export function TypeResidenceNoPowerIcon({ size = 40, isDark, accessibilityLabel, testID }: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="22" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Lit neighbor home (background right) */}
      <Polygon points="33,28 43,33 43,43 33,38" fill={p.wallLeft} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="43,33 53,28 53,38 43,43" fill={p.wallRight} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="43,21 54,27 43,33 32,27" fill={p.success} stroke={p.ink} strokeWidth={1.7} strokeLinejoin="round" />
      <Polygon points="36,33 40,35 40,39 36,37" fill={p.windowLit} stroke={p.ink} strokeWidth={1.2} />
      {/* Dark consumer home (foreground left) */}
      <Polygon points="11,34 24,41 24,51 11,44" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="24,41 37,34 37,44 24,51" fill={p.tileRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="24,24 39,32 24,40 9,32" fill={p.primaryDeep} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="15,40 20,42.5 20,48 15,45.5" fill={p.door} stroke={p.ink} strokeWidth={1.3} />
      {/* Small amber alert pip */}
      <Circle cx="24" cy="18" r="6" fill={p.amber} stroke={p.ink} strokeWidth={1.8} />
      <Path d="M24 14.5 V18.5" stroke={p.ink} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="24" cy="21" r="1.1" fill={p.ink} />
    </Svg>
  );
}

const REPORT_CATEGORY_RULES: readonly { pattern: RegExp; Icon: ComponentType<BrandIconProps> }[] = [
  { pattern: /\bno\s*(light|power)|blackout|outage|brownout\b/i, Icon: CategoryNoPowerIcon },
  { pattern: /\bpower\s*quality|voltage|flicker|fluctuat|surge|low\s*voltage\b/i, Icon: CategoryPowerQualityIcon },
  { pattern: /\bservice\s*drop|wire\s*drop|sagging\s*drop|entrance\b/i, Icon: CategoryServiceDropIcon },
  { pattern: /\bmeter|kwh|reading|billing|glass|seal\b/i, Icon: CategoryMeterIcon },
  { pattern: /\bclearing|tree|branch|vegetat|trim\b/i, Icon: CategoryLineClearingIcon },
  { pattern: /\bpoles?\b|\blines?\b|leaning|broken\s*pole|fallen\s*wire|cable\b/i, Icon: CategoryPolesLinesIcon },
  { pattern: /\bdisconnect|reconnect|temporary\s*dis\b/i, Icon: CategoryDisconnectionIcon },
  { pattern: /\blighting|lamp|street\s*light|bulb\b/i, Icon: CategoryLightingIcon },
  { pattern: /\btransformer|check-?up|substation|oil\s*leak\b/i, Icon: CategoryTransformerIcon },
  { pattern: /\bother|misc|general\b/i, Icon: CategoryOthersIcon },
];

export function resolveReportCategoryIcon(title: string): ComponentType<BrandIconProps> {
  const normalized = title.trim();
  for (const rule of REPORT_CATEGORY_RULES) {
    if (rule.pattern.test(normalized)) {
      return rule.Icon;
    }
  }
  return CategoryOthersIcon;
}

const REPORT_TYPE_RULES: readonly { pattern: RegExp; Icon: ComponentType<BrandIconProps> }[] = [
  // No Light/Power subtypes
  { pattern: /\bprimary\s*line|main\s*line|feeder\b/i, Icon: TypePrimaryLineIcon },
  { pattern: /\bdistribution\s*transformer\s*\/\s*secondary|secondary\s*line|nearby\s*homes?\b/i, Icon: TypeTransformerLineIcon },
  { pattern: /\bresidence\s*no\s*power|individual|single\s*house|own\s*home|my\s*home\b/i, Icon: TypeResidenceNoPowerIcon },
  // Power Quality subtypes
  { pattern: /\blow\s*voltage|dim\s*lights?\b/i, Icon: TypeLowVoltageIcon },
  { pattern: /\bfluctuat|flicker\b/i, Icon: TypeFluctuatingVoltageIcon },
  { pattern: /\bloose\s*connection|spark/i, Icon: TypeLooseConnectionIcon },
  // Poles & Lines subtypes
  { pattern: /\brotten\s*pole|decay/i, Icon: TypeRottenPoleIcon },
  { pattern: /\bleaning\s*pole|tilted/i, Icon: TypeLeaningPoleIcon },
  { pattern: /\brelocat\w*\s*(of\s*)?pole|move\s*pole/i, Icon: TypeRelocatePoleIcon },
  { pattern: /\btransformer\s*replacement|replace\s*transformer/i, Icon: TypeTransformerReplaceIcon },
  // KWHR Meter subtypes
  { pattern: /\bcheck-?up\s*of\s*kwhm?\s*meter|meter\s*check/i, Icon: TypeMeterCheckIcon },
  { pattern: /\bcalibrat|meter\s*test/i, Icon: TypeMeterCalibrationIcon },
  { pattern: /\btransfer\s*of\s*kwhm?\s*meter|transfer\s*meter/i, Icon: TypeMeterTransferIcon },
  // Service Drop subtypes
  { pattern: /\breroute\s*service\s*drop|reroute/i, Icon: TypeRerouteDropIcon },
  { pattern: /\bchange\s*\/\s*upgrade\s*service\s*drop|upgrade\s*service\s*drop|upgrade/i, Icon: TypeUpgradeDropIcon },
  // Single-type categories (each distinct from its parent Category icon!)
  { pattern: /\bclearing\s*of\s*distribution\s*line|clearing|tree|branch\b/i, Icon: TypeClearingRequestIcon },
  { pattern: /\btemporary\s*disconnection|disconnect\b/i, Icon: TypeTempDisconnectIcon },
  { pattern: /\btemporary\s*lighting|light|lamp\b/i, Icon: TypeTempLightingIcon },
  { pattern: /\bcheck-?up\s*of\s*transformer|transformer\b/i, Icon: TypeTransformerInspectIcon },
];

export function resolveReportTypeIcon(
  typeTitle: string,
  categoryTitle?: string,
): ComponentType<BrandIconProps> {
  const normalizedType = typeTitle.trim();
  const normalizedCat = categoryTitle?.trim() ?? "";

  // Distinguish the three separate "Others" types by parent category.
  if (/^others?$/i.test(normalizedType)) {
    if (/\bmeter|kwh/i.test(normalizedCat)) return TypeMeterOtherIcon;
    if (/\bservice\s*drop|drop/i.test(normalizedCat)) return TypeServiceDropOtherIcon;
    return TypeGeneralOtherIcon;
  }

  for (const rule of REPORT_TYPE_RULES) {
    if (rule.pattern.test(normalizedType)) {
      return rule.Icon;
    }
  }
  return TypeGeneralOtherIcon;
}

const SHORT_TYPE_DESCRIPTIONS: readonly { pattern: RegExp; text: string }[] = [
  {
    pattern: /\bprimary\s*line\b/i,
    text: "Main line outage across several streets or a wide area.",
  },
  {
    pattern: /\bdistribution\s*transformer|secondary\s*line\b/i,
    text: "No power for nearby homes on the same transformer.",
  },
  {
    pattern: /\bresidence\s*no\s*power\b/i,
    text: "Only your home is out while nearby homes still have power.",
  },
  {
    pattern: /\breroute\s*service\s*drop\b/i,
    text: "Move the wire connecting the pole to your home.",
  },
  {
    pattern: /\bchange\s*\/\s*upgrade\s*service\s*drop|upgrade\s*service\s*drop\b/i,
    text: "Replace or upgrade the wire to your home.",
  },
  {
    pattern: /\btransfer\s*of\s*kwhm?\s*meter|transfer\s*meter\b/i,
    text: "Move your electric meter to a new spot or property.",
  },
  {
    pattern: /\bcalibration\b/i,
    text: "Have ALECO test your electric meter for accuracy.",
  },
  {
    pattern: /\bcheck.*meter|inspect.*meter\b/i,
    text: "Have a technician inspect your electric meter.",
  },
  {
    pattern: /\bfluctuating\s*voltage\b/i,
    text: "Power keeps blinking or changing brightness.",
  },
  {
    pattern: /\blow\s*voltage\b/i,
    text: "Lights look dim or appliances run weakly.",
  },
  {
    pattern: /\bloose\s*connection\b/i,
    text: "Flickering power, sparks, or a loose wire at the pole or meter.",
  },
  {
    pattern: /\bleaning\s*pole\b/i,
    text: "A utility pole is tilted or looks unstable.",
  },
  {
    pattern: /\brotten\s*pole\b/i,
    text: "A damaged, cracked, or decaying utility pole.",
  },
  {
    pattern: /\brelocat.*pole\b/i,
    text: "Request moving a utility pole to another spot.",
  },
  {
    pattern: /\bclearing\s*of\s*distribution\s*line|line\s*clearing\b/i,
    text: "Trim branches growing too close to power lines.",
  },
  {
    pattern: /\btemporary\s*disconnection\b/i,
    text: "Pause power temporarily for repairs or construction.",
  },
  {
    pattern: /\btemporary\s*lighting\b/i,
    text: "Request temporary lights for an event or activity.",
  },
  {
    pattern: /\bcheck-?up\s*of\s*transformer\b/i,
    text: "Have a crew check a noisy, leaking, or faulty transformer.",
  },
];

/** Returns a concise, plain, untruncated report-type description for consumers. */
export function shortenReportTypeDescription(
  typeTitle: string,
  rawDescription?: string | null,
): string | undefined {
  for (const item of SHORT_TYPE_DESCRIPTIONS) {
    if (item.pattern.test(typeTitle)) {
      return item.text;
    }
  }
  const trimmed = rawDescription?.trim();
  if (!trimmed) return undefined;
  const cleaned = trimmed
    .replace(/\s*(Describe|Please describe|Include|Indicate|Choose this if)[^.]*\.?$/i, "")
    .trim();
  return (cleaned || trimmed).split(/(?<=\.)\s+/)[0]?.trim() || trimmed;
}
