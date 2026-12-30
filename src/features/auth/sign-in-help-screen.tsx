import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronRight, Compass, KeyRound, Phone } from "lucide-react-native";
import { Button } from "@/components/panelui/button";
import { Text } from "@/components/panelui/text";
import { ReportPage } from "@/features/reports/components/report-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useLocale } from "@/i18n/locale-context";
import { useProfileBackGuard } from "@/features/profile/profile-ui";
import { signInIntent } from "./auth-state";

export default function SignInHelpScreen() {
  const params = useLocalSearchParams<{
    mode?: string | string[]; context?: string | string[]; returnTo?: string | string[]; linking?: string | string[];
  }>();
  const intent = signInIntent(params), router = useRouter();
  const linkingParams = intent.linking ? { linking: "1" } : {};
  const { session, signOut } = useAuthSession();
  const { t } = useLocale();
  const [primary] = useAppColors(["primary"]);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const mounted = useRef(true), leaving = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  async function go(destination: "contact" | "method" | "guest") {
    if (leaving.current) return;
    leaving.current = true;
    setBusy(true); setError("");
    try {
      // Public help must not carry a session that still requires a password change.
      if (session && (destination !== "contact" || session.user.mustChangePassword)) await signOut();
      if (!mounted.current) return;
      allowLeave();
      if (destination === "method") router.replace({
        pathname: "/sign-in",
        params: { mode: intent.mode === "account" ? "email" : "account", context: intent.context, returnTo: intent.returnTo, ...linkingParams },
      });
      else router.replace(destination === "contact" ? "/hotlines" : "/home");
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : "Could not continue. Try again.");
    } finally {
      leaving.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function back() {
    if (busy) return;
    if (router.canGoBack()) router.back();
    else if (session?.user.mustChangePassword) router.replace({ pathname: "/required-password", params: { returnTo: intent.returnTo, ...linkingParams } });
    else router.replace({ pathname: "/sign-in", params: { mode: intent.mode, context: intent.context, returnTo: intent.returnTo, ...linkingParams } });
  }
  const allowLeave = useProfileBackGuard(busy, back);
  const actions = [
    { key: "contact", title: t("auth.contactAleco"), description: "Choose an official contact", Icon: Phone },
    { key: "method", title: "Use another sign-in method", description: "Account number or email", Icon: KeyRound },
    { key: "guest", title: t("auth.exploreGuest"), description: "Public updates and hotlines", Icon: Compass },
  ] as const;
  return <ReportPage title={t("auth.helpTitle")} onBack={back}
    footer={<Button variant="outline" disabled={busy} onPress={back} style={{ minHeight: 48 }} accessibilityLabel={t("auth.backToSignIn")}><Text size="sm" weight="semibold">{t("auth.backToSignIn")}</Text></Button>}>
    <Text accessibilityRole="header" style={{ fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 18, lineHeight: 26 }}>Let’s get you back in</Text>
    <Text muted size="sm" style={{ lineHeight: 23 }}>For password recovery or an unverified sign-in email, contact ALECO. Have your account number ready.</Text>
    {session?.user.mustChangePassword ? <Text size="sm" muted>Choosing a help option signs you out. Your account still requires a password change when you return.</Text> : null}
    {actions.map(({ key, title, description, Icon }) => <Pressable key={key} accessibilityRole="button"
      accessibilityLabel={title} accessibilityState={{ disabled: busy }} disabled={busy}
      onPress={() => void go(key)}
      className="flex-row items-center gap-3 rounded-lg bg-card p-3"
      style={{ minHeight: 64 }}>
      <View className="items-center justify-center rounded-lg bg-accent" style={{ width: 36, height: 36 }}><Icon size={18} color={primary} /></View>
      <View className="flex-1 gap-0.5"><Text size="sm" weight="semibold">{title}</Text><Text size="xs" muted>{description}</Text></View>
      <ChevronRight size={16} color={primary} />
    </Pressable>)}
    {error ? <Text accessibilityRole="alert" className="text-destructive" size="sm">{error}</Text> : null}
  </ReportPage>;
}
