import { FloatingAppBar } from "@/components/floating-app-bar";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useGuestAccess } from "@/context/guest-access-context";
import { View } from "react-native";

export function FloatingTabsBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { guest, requestSignIn } = useGuestAccess();

  return (
    <View style={{ flex: 0 }} pointerEvents="box-none">
      <FloatingAppBar
        guideNavigation
        currentIndex={state.index}
        labels={state.routes.map((route) => descriptors?.[route.key]?.options?.title ?? route.name)}
        onSelect={(index) => {
          const route = state.routes[index];

          if (!route) {
            return false;
          }

          if (guest && route.name === "reports") { requestSignIn("/reports", "reports"); return false; }
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (event.defaultPrevented) return false;
          navigateToTab(route.key);
          return true;
        }}
      />
    </View>
  );
}
