import type { ComponentType } from "react";
import { useId } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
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

/** Fire & Rescue: isometric safety shield with warm layered flame. */
export function HotlineFireIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  const flameId = useSvgId("hf-flame");
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Defs>
        <LinearGradient id={flameId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={p.amberLit} />
          <Stop offset="0.55" stopColor={p.amber} />
          <Stop offset="1" stopColor={p.alert} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="32" cy="54" rx="18" ry="6" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Isometric red shield base */}
      <Path
        d="M32 9 L50 16 L48 35 C46 44 40 49 32 52 C24 49 18 44 16 35 L14 16 Z"
        fill={p.alert}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      <Path
        d="M32 9 L50 16 L48 35 C46 44 40 49 32 52 Z"
        fill={p.alertDeep}
        opacity={0.35}
      />
      {/* Flame */}
      <Path
        d="M32 18 C36 24 41 28 40 35 C39 40 36 43 32 43 C27 43 24 39 24 34 C24 30 26 27 28 25 C28 28 29.5 29.5 31 29 C30 25 30.5 21 32 18 Z"
        fill={`url(#${flameId})`}
        stroke={p.ink}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M32 32 C34 34.5 35 36.5 34.5 38.5 C34 40 33 41 32 41 C30.5 41 29.5 39.5 29.5 38 C29.5 36 30.5 34 32 32 Z"
        fill={p.amberLit}
      />
    </Svg>
  );
}

/** Hospitals & Medical: isometric civic clinic building with bold coral cross. */
export function HotlineHospitalIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="22" ry="7.5" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Base pad */}
      <Polygon points="32,33 54,43 32,53 10,43" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Main building left & right walls */}
      <Polygon points="16,25 32,33 32,48 16,40" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,33 48,25 48,40 32,48" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Flat roof */}
      <Polygon points="32,17 48,25 32,33 16,25" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Roof parapet trim */}
      <Polygon points="32,20.5 42.5,25.5 32,30.5 21.5,25.5" fill={p.alertLit} opacity={0.45} />
      {/* Red cross on left facade */}
      <Path
        d="M22.5 33 L25.5 34.5 L25.5 37.5 L28 38.8 L28 41.4 L25.5 40.1 L25.5 42.6 L22.5 41.1 L22.5 38.6 L20 37.3 L20 34.7 L22.5 36 Z"
        fill={p.alert}
        stroke={p.ink}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {/* Elevated cross badge on top */}
      <Circle cx="32" cy="18" r="8.5" fill={p.white} stroke={p.ink} strokeWidth={STROKE} />
      <Path
        d="M30 13.5 H34 V16 H36.5 V20 H34 V22.5 H30 V20 H27.5 V16 H30 Z"
        fill={p.alert}
      />
      {/* Door & window on right wall */}
      <Polygon points="37,39 42,36.5 42,43 37,45.5" fill={p.primarySky} stroke={p.ink} strokeWidth={STROKE_INNER} strokeLinejoin="round" />
    </Svg>
  );
}

/** Local Government Units: isometric civic hall with columns & pitched roof. */
export function HotlineLguIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="53" rx="23" ry="7" fill={p.shadow} opacity={p.shadowOpacity} />
      {/* Stepped civic plinth */}
      <Polygon points="32,33 54,43 32,53 10,43" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Left & right hall walls */}
      <Polygon points="15,27 32,35 32,48 15,40" fill={p.wallLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,35 49,27 49,40 32,48" fill={p.wallRight} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Columns on left face */}
      <Path d="M20 31.5 V42.5 M24.5 33.8 V44.8 M29 36 V47" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round" />
      {/* Classic doorway on right face */}
      <Polygon points="37.5,39 43,36.3 43,42.5 37.5,45.2" fill={p.door} stroke={p.ink} strokeWidth={1.4} strokeLinejoin="round" />
      {/* Roof slab */}
      <Polygon points="32,19 51,28 32,37 13,28" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Dome / cupola */}
      <Path d="M24 25 C24 17 27.5 13 32 13 C36.5 13 40 17 40 25 Z" fill={p.primaryLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* Flagpole + amber pennant */}
      <Path d="M32 13 V6" stroke={p.ink} strokeWidth={2} strokeLinecap="round" />
      <Polygon points="32,6 41,9 32,12" fill={p.amber} stroke={p.ink} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

/** Public Safety / Police: crisp isometric badge shield with star. */
export function HotlineSafetyIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="54" rx="17" ry="5.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Path
        d="M32 8 L50 15 L48 35 C46 44 40 49 32 52 C24 49 18 44 16 35 L14 15 Z"
        fill={p.primary}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
      {/* Highlight left plane */}
      <Path
        d="M32 8 L32 52 C24 49 18 44 16 35 L14 15 Z"
        fill={p.primaryLit}
        opacity={0.45}
      />
      {/* Inner rim */}
      <Path
        d="M32 13.5 L45 18.5 L43.5 33.5 C42 40.5 37.5 44.5 32 46.8 C26.5 44.5 22 40.5 20.5 33.5 L19 18.5 Z"
        fill="none"
        stroke={p.white}
        strokeWidth={1.4}
        opacity={0.7}
      />
      {/* Star */}
      <Polygon
        points="32,20 34.7,26.2 41.3,26.8 36.2,31.2 37.8,37.8 32,34.2 26.2,37.8 27.8,31.2 22.7,26.8 29.3,26.2"
        fill={p.amber}
        stroke={p.ink}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Disaster / DRRMO / Flood / Coast Guard: isometric lifebuoy ring. */
export function HotlineDisasterIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="20" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Circle cx="32" cy="30" r="19" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M18 17 A19 19 0 0 1 46 17 L39 24 A9 9 0 0 0 25 24 Z" fill={p.alert} stroke={p.ink} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M46 43 A19 19 0 0 1 18 43 L25 36 A9 9 0 0 0 39 36 Z" fill={p.alert} stroke={p.ink} strokeWidth={1.8} strokeLinejoin="round" />
      <Circle cx="32" cy="30" r="9.5" fill={p.primarySoft} stroke={p.ink} strokeWidth={STROKE} />
      <Path d="M22 30 C25 27.5 29 27.5 32 30 C35 32.5 39 32.5 42 30" stroke={p.primary} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Utilities / Electric / Water / Telecom: isometric energy tower tile. */
export function HotlineUtilityIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="20" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,12 52,22 52,40 32,50 12,40 12,22" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,12 52,22 32,32 12,22" fill={p.primaryLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,32 52,22 52,40 32,50" fill={p.primaryDeep} opacity={0.45} />
      {/* Bold amber bolt */}
      <Polygon
        points="35,14 23,31 31,31 28,46 42,27 33.5,27"
        fill={p.amber}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Transport / Traffic / Road: isometric safety cone. */
export function HotlineTransportIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="21" ry="7" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,34 52,44 32,53 12,44" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M29 13 Q32 9.5 35 13 L45 43 Q32 48 19 43 Z" fill={p.amber} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Path d="M25.5 23.5 Q32 26 38.5 23.5 L41 31 Q32 34 23 31 Z" fill={p.white} stroke={p.ink} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M21.5 35.5 Q32 39 42.5 35.5 L44.2 40.5 Q32 44.5 19.8 40.5 Z" fill={p.white} stroke={p.ink} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

/** Social Welfare / Crisis / Helpline: isometric care heart badge. */
export function HotlineWelfareIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="19" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,12 51,21 51,39 32,49 13,39 13,21" fill={p.wallLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,12 51,21 32,30 13,21" fill={p.successLit} opacity={0.35} />
      <Path
        d="M32 42 C24 36.5 19 31.5 19 25.5 C19 21 22.5 18 26.5 18 C29 18 30.8 19.4 32 21.4 C33.2 19.4 35 18 37.5 18 C41.5 18 45 21 45 25.5 C45 31.5 40 36.5 32 42 Z"
        fill={p.alert}
        stroke={p.ink}
        strokeWidth={STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** General Directory / Info fallback: isometric phone directory tile. */
export function HotlineGeneralIcon({
  size = 40,
  isDark,
  accessibilityLabel,
  testID,
}: BrandIconProps) {
  const p = useBrandPalette(isDark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" testID={testID} {...getSvgAccessibilityProps(accessibilityLabel)}>
      <Ellipse cx="32" cy="52" rx="20" ry="6.5" fill={p.shadow} opacity={p.shadowOpacity} />
      <Polygon points="32,13 51,22 51,40 32,49 13,40 13,22" fill={p.tileLeft} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Polygon points="32,13 51,22 32,31 13,22" fill={p.primaryLit} stroke={p.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <Circle cx="32" cy="30" r="10.5" fill={p.primary} stroke={p.ink} strokeWidth={STROKE} />
      <Path
        d="M27.5 25.5 L30.2 28.2 L28.8 30 C29.8 31.8 31.2 33.2 33 34.2 L34.8 32.8 L37.5 35.5 L35.8 37.2 C34.5 37.8 31.2 36.8 28.5 34.2 C25.8 31.5 24.8 28.2 25.5 26.8 Z"
        fill={p.white}
      />
    </Svg>
  );
}

const HOTLINE_ICON_RULES: readonly { pattern: RegExp; Icon: ComponentType<BrandIconProps> }[] = [
  { pattern: /\b(fires?|bfp|burns?|rescues?|ems|paramedics?|ambulances?|extinguish\w*)\b/i, Icon: HotlineFireIcon },
  { pattern: /\b(hospitals?|health|clinics?|medic(?:al|s)?|doctors?|red\s*cross|doh|cho|mho|pho|rhu|pharmac(?:y|ies)|poison|mental|first\s*aid)\b/i, Icon: HotlineHospitalIcon },
  { pattern: /\b(disasters?|drrm\w*|floods?|typhoons?|weather|pagasa|phivolcs|volcan\w*|evac\w*|coast\s*guard|pcg|maritime|search)\b/i, Icon: HotlineDisasterIcon },
  { pattern: /\b(polices?|pnp|safety|security|crime|tanods?|patrols?|emergenc(?:y|ies)|911|protection|guards?|afp|army|public\s*order)\b/i, Icon: HotlineSafetyIcon },
  { pattern: /\b(lgus?|local\s*gov\w*|governments?|city\s*halls?|municipal\w*|barangays?|brgy|capitol|provinces?|mayors?|offices?|public\s*info|civic)\b/i, Icon: HotlineLguIcon },
  { pattern: /\b(electrics?|powers?|aleco|energy|utilit(?:y|ies)|waters?|wd|telecoms?|internets?|isps?|cables?|gas|lpg|pldt|globe|smart|converge)\b/i, Icon: HotlineUtilityIcon },
  { pattern: /\b(traffic|roads?|transports?|highways?|dpwh|mmda|lto|ltfrb|airports?|ports?|terminals?|towing)\b/i, Icon: HotlineTransportIcon },
  { pattern: /\b(welfare|dswd|social|women|child(?:ren)?|vawc|seniors?|pwd|crisis|helplines?|hotlines?|support|care|animals?|vets?)\b/i, Icon: HotlineWelfareIcon },
];

/**
 * Predicts and auto-selects a matching Bold-Outlined Isometric Mini icon
 * for any existing or newly created hotline category name.
 */
export function resolveHotlineCategoryIcon(categoryName: string): ComponentType<BrandIconProps> {
  const normalized = categoryName.trim();
  for (const rule of HOTLINE_ICON_RULES) {
    if (rule.pattern.test(normalized)) {
      return rule.Icon;
    }
  }
  return HotlineGeneralIcon;
}
