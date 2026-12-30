import { useEffect, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { MapPin, QrCode, RotateCw, Star } from "lucide-react-native";
import { Badge } from "@/components/panelui/badge";
import { FlipCard } from "@/components/panelui/flip-card";
import { QRCode } from "@/components/panelui/qr-code";
import { Text } from "@/components/panelui/text";
import { SoftRadial } from "@/components/soft-radial";
import { useAppColors } from "@/hooks/use-app-colors";
import type { LinkedAccount } from "@/features/accounts/contract";

export function ServiceAccountCard({ account }: { account: LinkedAccount }) {
  const [feature, primary] = useAppColors(["feature", "primary"]);
  const { fontScale } = useWindowDimensions();
  const [flipped, setFlipped] = useState(false);

  useEffect(() => setFlipped(false), [account.id]);

  const lastFour = account.accountNumber?.slice(-4) || "—";

  return (
    <FlipCard
      flipped={flipped}
      onFlippedChange={setFlipped}
      accessibilityState={{ expanded: flipped }}
      style={{ minHeight: Math.max(216, 216 * fontScale), width: "100%" }}
      accessibilityLabel={
        flipped
          ? `Service account details. Name: ${account.registeredName}. Account number: ${account.accountNumber || "Not available"}. Address: ${account.address || "Not on file"}. Phone: ${account.phoneNumber || "Not on file"}. Tap to return.`
          : account.registeredName +
            (account.isDefault ? ", default service account." : ", service account.") +
            " Tap to view account details and QR code."
      }
    >
      <FlipCard.Front
        className="h-full justify-between overflow-hidden rounded-lg p-5"
        style={{ backgroundColor: feature }}
      >
        <SoftRadial />
        <View className="flex-row items-center justify-between gap-2">
          <Text
            size="xs"
            weight="medium"
            className="flex-1"
            numberOfLines={1}
            style={{ color: "#CBD5E1" }}
          >
            ALECO service account
          </Text>
          {account.isDefault ? (
            <Badge
              className="rounded-full bg-white/15 px-2.5 py-0.5"
              labelClassName="text-xs font-medium leading-4 text-white"
            >
              <Star size={14} color="#FFFFFF" fill="#FFFFFF" />
              <Text size="xs" weight="medium" className="leading-4" style={{ color: "#FFFFFF" }}>
                Default
              </Text>
            </Badge>
          ) : null}
        </View>

        <View className="gap-1.5 py-3">
          <Text
            size="xl"
            weight="semibold"
            style={{ color: "#FFFFFF", letterSpacing: -0.2 }}
            numberOfLines={2}
          >
            {account.registeredName}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <MapPin size={14} color="#CBD5E1" />
            <Text size="sm" className="flex-1" style={{ color: "#CBD5E1" }} numberOfLines={2}>
              {account.address || "No address on file"}
            </Text>
          </View>
          <Text
            size="lg"
            weight="semibold"
            className="pt-1 tabular-nums tracking-widest"
            style={{ color: "#FFFFFF" }}
          >
            •••• {lastFour}
          </Text>
        </View>

        <View className="flex-row items-center justify-between gap-2 pt-1">
          <View className="flex-row items-center gap-2">
            <QrCode size={16} color="#E2E8F0" />
            <Text size="xs" weight="medium" style={{ color: "#E2E8F0" }}>
              Tap to view details & QR
            </Text>
          </View>
          <View className="rounded-full bg-white/10 p-1.5">
            <RotateCw size={14} color="#E2E8F0" />
          </View>
        </View>
      </FlipCard.Front>

      <FlipCard.Back className="h-full justify-between rounded-lg bg-card p-5">
        <View className="flex-1 flex-row items-center gap-4">
          <View className="flex-1 gap-2">
            {[
              ["Name", account.registeredName],
              ["Account number", account.accountNumber || "Not available"],
              ["Address", account.address || "Not on file"],
              ["Phone", account.phoneNumber || "Not on file"],
            ].map(([label, value]) => (
              <View key={label} className="gap-0.5">
                <Text size="xs" muted className="leading-4">
                  {label}
                </Text>
                <Text
                  size="xs"
                  weight="medium"
                  className={label === "Account number" ? "tabular-nums" : undefined}
                  numberOfLines={label === "Address" ? 2 : 1}
                >
                  {value}
                </Text>
              </View>
            ))}
          </View>
          {account.accountNumber ? (
            <View className="rounded-lg bg-white p-2">
              <QRCode
                value={account.accountNumber}
                size="sm"
                accessibilityLabel="ALECO account number QR code"
              >
                <QRCode.Canvas />
              </QRCode>
            </View>
          ) : null}
        </View>

        <View className="pt-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text size="xs" weight="medium" className="flex-1" style={{ color: primary }}>
              Show this QR to ALECO personnel.
            </Text>
            <View className="flex-row items-center gap-1">
              <RotateCw size={14} color={primary} />
              <Text size="xs" weight="medium" style={{ color: primary }}>
                Flip back
              </Text>
            </View>
          </View>
        </View>
      </FlipCard.Back>
    </FlipCard>
  );
}
