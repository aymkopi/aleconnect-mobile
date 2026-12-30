import { useMemo, useRef } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import {
  CandleSafeSpot,
  CoolAirSpot,
  DamagedCordSpot,
  DownedWireSpot,
  EnergySaverSpot,
  FlashlightKitSpot,
  GeneratorSafetySpot,
  HotlineReadySpot,
  KiteLineSpot,
  LadderClearanceSpot,
  LeaningPoleSpot,
  LineSafetySpot,
  MainBreakerSpot,
  MeterSealSpot,
  OverloadOutletSpot,
  ReportIssueSpot,
  SafeChargeSpot,
  SurgeProtectSpot,
  UnplugStormSpot,
  WetHazardSpot,
  useBrandPalette,
} from "@/components/brand-icons";
import { Carousel } from "@/components/panelui/carousel";
import { Text } from "@/components/panelui/text";
import { MANILA_TIME_ZONE } from "@/utils/manila-time";

const CARD_GAP = 12;
const NEXT_CARD_PEEK = 28;
const SCREEN_GUTTER = 16;
const DRAG_TAP_SLOP = 8;
const DAILY_TIP_COUNT = 5;

export type SafetyTip = {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  surfaceClass: string;
  accentClass: string;
  glowKey: "amber" | "primary" | "info" | "success" | "alert";
  Spot: typeof ReportIssueSpot;
};

export const SAFETY_TIPS: readonly SafetyTip[] = [
  {
    id: "downed-wire",
    eyebrow: "Electrical safety",
    title: "Stay far from downed wires",
    body: "Keep at least 10 meters away from fallen or hanging cables and never try to move them.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: DownedWireSpot,
  },
  {
    id: "report-fast",
    eyebrow: "Report immediately",
    title: "Spot sparks or a leaning pole?",
    body: "Send a photo and pinned location right away so ALECO crews can respond quickly.",
    surfaceClass: "bg-card",
    accentClass: "text-primary",
    glowKey: "primary",
    Spot: ReportIssueSpot,
  },
  {
    id: "wet-hazard",
    eyebrow: "Storm & flood reminder",
    title: "Electricity and water don’t mix",
    body: "Keep away from wet outlets, submerged cords, and damp meter boxes during heavy rain.",
    surfaceClass: "bg-info-soft",
    accentClass: "text-info-foreground",
    glowKey: "info",
    Spot: WetHazardSpot,
  },
  {
    id: "line-clearing",
    eyebrow: "Line safety",
    title: "Keep clear of overhead lines",
    body: "Don’t trim trees near live lines. Request clearing in ALEConnect.",
    surfaceClass: "bg-success-soft",
    accentClass: "text-success-foreground",
    glowKey: "success",
    Spot: LineSafetySpot,
  },
  {
    id: "unplug-storm",
    eyebrow: "Storm readiness",
    title: "Unplug appliances in lightning",
    body: "Disconnect TVs, computers, and chargers when thunder rolls in to avoid surge damage.",
    surfaceClass: "bg-info-soft",
    accentClass: "text-info-foreground",
    glowKey: "info",
    Spot: UnplugStormSpot,
  },
  {
    id: "overload-outlet",
    eyebrow: "Home safety",
    title: "Don’t overload power strips",
    body: "Plug heavy appliances directly into wall outlets and avoid daisy-chaining extensions.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: OverloadOutletSpot,
  },
  {
    id: "damaged-cord",
    eyebrow: "Fire prevention",
    title: "Replace frayed or cracked cords",
    body: "Stop using any plug or cable with exposed copper, scorch marks, or unusual warmth.",
    surfaceClass: "bg-destructive-subtle",
    accentClass: "text-destructive",
    glowKey: "alert",
    Spot: DamagedCordSpot,
  },
  {
    id: "main-breaker",
    eyebrow: "Outage preparedness",
    title: "Know your main breaker",
    body: "Locate your panel box ahead of time so you can shut off power safely in an emergency.",
    surfaceClass: "bg-card",
    accentClass: "text-primary",
    glowKey: "primary",
    Spot: MainBreakerSpot,
  },
  {
    id: "generator-safety",
    eyebrow: "Backup power",
    title: "Keep generators outdoors",
    body: "Run portable generators in well-ventilated spaces away from windows and doors.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: GeneratorSafetySpot,
  },
  {
    id: "kite-safety",
    eyebrow: "Outdoor safety",
    title: "Fly kites far from power lines",
    body: "Choose open fields for kites and balloons—never climb a pole to retrieve tangled strings.",
    surfaceClass: "bg-info-soft",
    accentClass: "text-info-foreground",
    glowKey: "info",
    Spot: KiteLineSpot,
  },
  {
    id: "meter-seal",
    eyebrow: "Meter care",
    title: "Never tamper with your meter",
    body: "Keep your meter seal intact and report damaged or fogged glass directly to ALECO.",
    surfaceClass: "bg-card",
    accentClass: "text-primary",
    glowKey: "primary",
    Spot: MeterSealSpot,
  },
  {
    id: "flashlight-kit",
    eyebrow: "Brownout ready",
    title: "Keep a flashlight handy",
    body: "Store a charged lamp and spare batteries where everyone at home can reach them easily.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: FlashlightKitSpot,
  },
  {
    id: "surge-protect",
    eyebrow: "Device protection",
    title: "Guard electronics from surges",
    body: "Wait a few minutes after power returns before switching on fridges and air conditioners.",
    surfaceClass: "bg-success-soft",
    accentClass: "text-success-foreground",
    glowKey: "success",
    Spot: SurgeProtectSpot,
  },
  {
    id: "energy-saver",
    eyebrow: "Save on bills",
    title: "Switch off idle lights & fans",
    body: "Turning off unused appliances cuts phantom load and keeps monthly bills comfortable.",
    surfaceClass: "bg-success-soft",
    accentClass: "text-success-foreground",
    glowKey: "success",
    Spot: EnergySaverSpot,
  },
  {
    id: "cool-air",
    eyebrow: "Smart cooling",
    title: "Clean AC filters regularly",
    body: "Dusty filters make air conditioners work harder. Rinse them every few weeks to save power.",
    surfaceClass: "bg-info-soft",
    accentClass: "text-info-foreground",
    glowKey: "info",
    Spot: CoolAirSpot,
  },
  {
    id: "ladder-clearance",
    eyebrow: "Work safely",
    title: "Keep ladders away from wires",
    body: "Always check overhead before carrying metal ladders, poles, or long materials outside.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: LadderClearanceSpot,
  },
  {
    id: "safe-charge",
    eyebrow: "Charging safety",
    title: "Charge on hard, flat surfaces",
    body: "Keep phones off pillows and beds while charging so heat can escape safely.",
    surfaceClass: "bg-card",
    accentClass: "text-primary",
    glowKey: "primary",
    Spot: SafeChargeSpot,
  },
  {
    id: "leaning-pole",
    eyebrow: "Hazard alert",
    title: "Keep clear of leaning poles",
    body: "Steer clear of tilted or cracked utility poles and report them with a photo right away.",
    surfaceClass: "bg-destructive-subtle",
    accentClass: "text-destructive",
    glowKey: "alert",
    Spot: LeaningPoleSpot,
  },
  {
    id: "candle-safe",
    eyebrow: "Safer lighting",
    title: "Pick battery lamps over candles",
    body: "LED lanterns stay cool and bright during brownouts without open-flame fire risks.",
    surfaceClass: "bg-warning-soft",
    accentClass: "text-warning-foreground",
    glowKey: "amber",
    Spot: CandleSafeSpot,
  },
  {
    id: "hotline-ready",
    eyebrow: "Stay connected",
    title: "Save ALECO hotlines offline",
    body: "Check the Hotlines tab ahead of typhoons so emergency contacts stay within easy reach.",
    surfaceClass: "bg-success-soft",
    accentClass: "text-success-foreground",
    glowKey: "success",
    Spot: HotlineReadySpot,
  },
];

function manilaDateSeed(date = new Date()): number {
  const key = new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic daily shuffle of the full pool, returning `count` tips for today (Manila time). */
export function selectDailySafetyTips(
  date = new Date(),
  count = DAILY_TIP_COUNT,
): SafetyTip[] {
  let state = manilaDateSeed(date) || 1;
  const nextRand = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
  const pool = [...SAFETY_TIPS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function SafetyTipCarousel({ onPressTip }: { onPressTip?: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const palette = useBrandPalette();
  const dailyTips = useMemo(() => selectDailySafetyTips(), []);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const lastIndexChangeAt = useRef(0);

  const cardWidth = Math.max(
    240,
    width - SCREEN_GUTTER * 2 - CARD_GAP - NEXT_CARD_PEEK,
  );
  const cardHeight = Math.max(164, Math.ceil(152 * Math.max(1, fontScale)));

  const glowColors: Record<
    SafetyTip["glowKey"],
    { color: string; opacity: number }
  > = {
    amber: { color: palette.amber, opacity: 0.24 },
    primary: { color: palette.primaryLit, opacity: 0.22 },
    info: { color: palette.primarySky, opacity: 0.24 },
    success: { color: palette.successLit, opacity: 0.24 },
    alert: { color: palette.alert, opacity: 0.22 },
  };

  const handlePressIn = (event: GestureResponderEvent) => {
    pressOrigin.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
  };

  const handlePress = (event: GestureResponderEvent) => {
    const origin = pressOrigin.current;
    pressOrigin.current = null;
    if (Date.now() - lastIndexChangeAt.current < 400) return;
    if (origin) {
      const dx = Math.abs(event.nativeEvent.pageX - origin.x);
      const dy = Math.abs(event.nativeEvent.pageY - origin.y);
      if (dx > DRAG_TAP_SLOP || dy > DRAG_TAP_SLOP) return;
    }
    onPressTip?.();
  };

  return (
    <Carousel
      align="start"
      autoplay
      autoplayInterval={6000}
      loop
      itemSize={cardWidth}
      gap={CARD_GAP}
      onIndexChange={() => {
        lastIndexChangeAt.current = Date.now();
      }}
      className="w-auto"
      style={{ marginHorizontal: -SCREEN_GUTTER }}
    >
      <Carousel.Content
        style={{ height: cardHeight, paddingLeft: SCREEN_GUTTER }}
      >
        {dailyTips.map((tip) => {
          const { Spot } = tip;
          const glow = glowColors[tip.glowKey];
          const gradId = `safety-glow-${tip.id}`;
          return (
            <Carousel.Item key={tip.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${tip.eyebrow}. ${tip.title}. ${tip.body}`}
                onPressIn={handlePressIn}
                onPress={handlePress}
                className={`flex-1 flex-row items-center gap-3 overflow-hidden rounded-lg p-5 ${tip.surfaceClass}`}
              >
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <Svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    <Defs>
                      <RadialGradient
                        id={gradId}
                        cx="88%"
                        cy="95%"
                        r="65%"
                        fx="88%"
                        fy="95%"
                      >
                        <Stop
                          offset="0"
                          stopColor={glow.color}
                          stopOpacity={glow.opacity}
                        />
                        <Stop
                          offset="0.6"
                          stopColor={glow.color}
                          stopOpacity={glow.opacity * 0.3}
                        />
                        <Stop
                          offset="1"
                          stopColor={glow.color}
                          stopOpacity={0}
                        />
                      </RadialGradient>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width="100"
                      height="100"
                      fill={`url(#${gradId})`}
                    />
                  </Svg>
                </View>
                <View className="flex-1 gap-1.5 min-w-0">
                  <Text
                    size="xs"
                    weight="semibold"
                    className={tip.accentClass}
                    numberOfLines={1}
                  >
                    {tip.eyebrow}
                  </Text>
                  <Text
                    size="lg"
                    weight="bold"
                    className="leading-6"
                    numberOfLines={2}
                  >
                    {tip.title}
                  </Text>
                  <Text
                    size="xs"
                    muted
                    className="leading-4"
                    numberOfLines={3}
                  >
                    {tip.body}
                  </Text>
                </View>
                <View className="shrink-0 items-center justify-center">
                  <Spot size={96} />
                </View>
              </Pressable>
            </Carousel.Item>
          );
        })}
      </Carousel.Content>
    </Carousel>
  );
}
