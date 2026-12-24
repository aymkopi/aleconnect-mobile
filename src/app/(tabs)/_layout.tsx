import { FloatingTabsBar } from "@/components/floating-tabs-bar";
import { useAppColors } from "@/hooks/use-app-colors";
import { Tabs, Redirect, usePathname } from "expo-router";
import { authReturnRoute } from "@/features/auth/auth-state";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useLocale } from "@/i18n/locale-context";
export default function TabsLayout() {
  const [background] = useAppColors(["background"]);
  const { session } = useAuthSession();
  const { t } = useLocale();
  const pathname = usePathname();
  if (session?.user.mustChangePassword) return <Redirect href={{ pathname: "/required-password", params: { returnTo: authReturnRoute(pathname) } }} />;
  return (
    <Tabs
      detachInactiveScreens
      tabBar={(props) => <FloatingTabsBar {...props} />}
      screenOptions={{
        animation: "none",
        headerShown: false,
        lazy: true,
        sceneStyle: { backgroundColor: background },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="home" options={{ title: t("tabs.home") }} />
      <Tabs.Screen
        name="reports"
        options={{ title: t("tabs.reports") }}
      />
      <Tabs.Screen name="advisories" options={{ title: t("tabs.advisories") }} />
      <Tabs.Screen name="hotlines" options={{ title: t("tabs.hotlines") }} />
      <Tabs.Screen
        name="profile"
        options={{ title: t("tabs.account") }}
      />
    </Tabs>
  );
}
