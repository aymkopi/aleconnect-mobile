import { Platform } from "react-native";
import { useUniwind } from "uniwind";

export interface BrandIconProps {
  /** Rendered width and height in dp. */
  size?: number;
  /** Override theme detection when the parent already knows light/dark mode. */
  isDark?: boolean;
  /** Accessible label for meaningful icons; omit for decorative usage. */
  accessibilityLabel?: string;
  /** Optional test identifier forwarded to the root SVG element. */
  testID?: string;
}

export interface BrandPalette {
  ink: string;
  shadow: string;
  shadowOpacity: number;
  tileTop: string;
  tileLeft: string;
  tileRight: string;
  wallLit: string;
  wallLeft: string;
  wallRight: string;
  paperTop: string;
  paperMid: string;
  paperEdge: string;
  paperLine: string;
  primaryLit: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  primarySky: string;
  amberLit: string;
  amber: string;
  amberDeep: string;
  amberGlowOpacity: number;
  successLit: string;
  success: string;
  successDeep: string;
  successGlowOpacity: number;
  alertLit: string;
  alert: string;
  alertDeep: string;
  meterScreen: string;
  mapGreen: string;
  mapGreenSoft: string;
  mapBlue: string;
  mapRoad: string;
  clipMetal: string;
  clipMetalDark: string;
  door: string;
  windowLit: string;
  windowGlow: string;
  white: string;
}

const LIGHT_PALETTE: BrandPalette = {
  ink: "#113248",
  shadow: "#113248",
  shadowOpacity: 0.14,
  tileTop: "#F6FAFE",
  tileLeft: "#DFEEFA",
  tileRight: "#C2D4E4",
  wallLit: "#FFFFFF",
  wallLeft: "#EBF3FA",
  wallRight: "#CBD9E6",
  paperTop: "#FFFFFF",
  paperMid: "#EEF5FB",
  paperEdge: "#C9D9E8",
  paperLine: "#96B0C6",
  primaryLit: "#3B9AE1",
  primary: "#006BB8",
  primaryDeep: "#004D87",
  primarySoft: "#DFEEFA",
  primarySky: "#78C4FF",
  amberLit: "#FFE47A",
  amber: "#FBBF24",
  amberDeep: "#D98A09",
  amberGlowOpacity: 0.28,
  successLit: "#57C98F",
  success: "#23744E",
  successDeep: "#185438",
  successGlowOpacity: 0.22,
  alertLit: "#FF848C",
  alert: "#DE4C57",
  alertDeep: "#AD2835",
  meterScreen: "#1B3B52",
  mapGreen: "#63C28E",
  mapGreenSoft: "#C5EBD6",
  mapBlue: "#78C4FF",
  mapRoad: "#FFFFFF",
  clipMetal: "#9DB2C5",
  clipMetalDark: "#6E869C",
  door: "#365169",
  windowLit: "#FFE082",
  windowGlow: "#FBBF24",
  white: "#FFFFFF",
};

const DARK_PALETTE: BrandPalette = {
  ink: "#D8E7F5",
  shadow: "#00060F",
  shadowOpacity: 0.45,
  tileTop: "#2A4359",
  tileLeft: "#20364A",
  tileRight: "#141A22",
  wallLit: "#365169",
  wallLeft: "#253C52",
  wallRight: "#1A2B3C",
  paperTop: "#2F475E",
  paperMid: "#243A4E",
  paperEdge: "#182838",
  paperLine: "#8BA6BF",
  primaryLit: "#78C4FF",
  primary: "#237BC2",
  primaryDeep: "#134B7A",
  primarySoft: "#20364A",
  primarySky: "#A3D7FF",
  amberLit: "#FFE270",
  amber: "#F5B041",
  amberDeep: "#C97D0E",
  amberGlowOpacity: 0.24,
  successLit: "#89D9B5",
  success: "#2E9665",
  successDeep: "#1C6342",
  successGlowOpacity: 0.22,
  alertLit: "#FFA6AE",
  alert: "#DE5A66",
  alertDeep: "#AD2835",
  meterScreen: "#0E1D2B",
  mapGreen: "#52B081",
  mapGreenSoft: "#275343",
  mapBlue: "#78C4FF",
  mapRoad: "#C9DDF0",
  clipMetal: "#8AA4BC",
  clipMetalDark: "#536C84",
  door: "#11202E",
  windowLit: "#FFD566",
  windowGlow: "#F5B041",
  white: "#F4F9FF",
};

export function getBrandPalette(isDark: boolean): BrandPalette {
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}

export function useBrandPalette(isDarkOverride?: boolean): BrandPalette {
  const { theme } = useUniwind();
  const isDark =
    isDarkOverride ?? (theme === "dark" || theme.endsWith("-dark"));
  return getBrandPalette(isDark);
}

export function getSvgAccessibilityProps(accessibilityLabel?: string) {
  if (Platform?.OS === "web") {
    if (accessibilityLabel) {
      return {
        role: "img" as const,
        "aria-label": accessibilityLabel,
      };
    }
    return {
      "aria-hidden": true as const,
    };
  }
  if (accessibilityLabel) {
    return {
      accessible: true as const,
      accessibilityRole: "image" as const,
      accessibilityLabel,
    };
  }
  return {
    accessible: false as const,
  };
}
