export type AppLocale = "en" | "fil" | "bcl";

export const APP_LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  fil: "Filipino (Tagalog)",
  bcl: "Bikol (Albay)",
};

export const MESSAGES = {
  en: {
    "tabs.home": "Home",
    "tabs.reports": "Reports",
    "tabs.advisories": "Advisories",
    "tabs.hotlines": "Hotlines",
    "tabs.account": "Account",
    "common.retry": "Try again",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.language": "Language",
    "outage.active": "Active interruption in your area",
    "outage.none": "No confirmed outage affecting your account",
    "outage.affectsMe": "This affects me",
    "report.new": "Report a power issue",
    "report.savedOffline": "Saved on your phone. Will send when signal returns.",
    "safety.title": "Electrical safety reminder",
    "safety.stayClear": "Stay at least 10 meters away from downed wires or leaning poles.",
    "safety.noWater": "Do not touch metal fences, wet walls, or flooded outlets near live lines.",
    "safety.callEmergency": "If someone is injured or there is an active fire, call BFP or MDRRMO immediately.",
  },
  fil: {
    "tabs.home": "Home",
    "tabs.reports": "Mga Ulat",
    "tabs.advisories": "Mga Abiso",
    "tabs.hotlines": "Hotline",
    "tabs.account": "Account",
    "common.retry": "Subukan muli",
    "common.save": "I-save",
    "common.cancel": "Kanselahin",
    "common.language": "Wika",
    "outage.active": "May aktibong brownout sa inyong lugar",
    "outage.none": "Walang kumpirmadong brownout sa inyong account",
    "outage.affectsMe": "Apektado rin ako",
    "report.new": "Mag-ulat ng problema sa kuryente",
    "report.savedOffline": "Naka-save sa iyong telepono. Ipapadala kapag bumalik ang signal.",
    "safety.title": "Paalala sa kaligtasan sa kuryente",
    "safety.stayClear": "Lumayo ng hindi bababa sa 10 metro mula sa bumagsak na kawad o poste.",
    "safety.noWater": "Huwag hawakan ang bakal na bakod, basang pader, o binahang saksakan malapit sa live wire.",
    "safety.callEmergency": "Kung may nasaktan o may sunog, tumawag agad sa BFP o MDRRMO.",
  },
  bcl: {
    "tabs.home": "Harong",
    "tabs.reports": "Mga Report",
    "tabs.advisories": "Mga Abiso",
    "tabs.hotlines": "Hotline",
    "tabs.account": "Account",
    "common.retry": "Purbaran giraray",
    "common.save": "I-save",
    "common.cancel": "Kanselahon",
    "common.language": "Tataramon",
    "outage.active": "Igwa nin aktibong brownout sa saindong lugar",
    "outage.none": "Mayo nin kumpirmadong brownout sa saindong account",
    "outage.affectsMe": "Apektado man ako",
    "report.new": "Mag-report nin problema sa kuryente",
    "report.savedOffline": "Naka-save sa saindong cellphone. Ipapadara pagbalik kan signal.",
    "safety.title": "Pagirumdom sa kaligtasan sa kuryente",
    "safety.stayClear": "Lumikay nin dai mababa sa 10 metro sa natumbang kable o poste.",
    "safety.noWater": "Dai magkapot nin bakal na kudal, basang lanob, o binahang saksakan harani sa live wire.",
    "safety.callEmergency": "Kun igwa nin naulugad o kasulo, mag-apod tulos sa BFP o MDRRMO.",
  },
} as const;

export type MessageKey = keyof typeof MESSAGES.en;

export function translate(locale: AppLocale, key: MessageKey): string {
  return MESSAGES[locale]?.[key] ?? MESSAGES.en[key];
}

export function isAppLocale(value: unknown): value is AppLocale {
  return value === "en" || value === "fil" || value === "bcl";
}
