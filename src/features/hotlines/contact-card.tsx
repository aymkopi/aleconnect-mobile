import { Fragment } from "react";
import { Image, Linking, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  ChevronRight,
  ContactRound,
  Copy,
  Globe,
  Phone,
  PhoneCall,
  Printer,
  Smartphone,
} from "lucide-react-native";
import { Button } from "@/components/panelui/button";
import { Separator } from "@/components/panelui/separator";
import { Text } from "@/components/panelui/text";
import { toast } from "@/components/panelui/toast";
import { useAppColors } from "@/hooks/use-app-colors";
import { useLocale } from "@/i18n/locale-context";
import type { HotlineAgency } from "@/services/hotlines";
import { contactPresentation, phoneUrl, websiteUrl } from "./contact-actions";

export async function openContact(url: string | null) {
  if (!url) {
    toast.show({ variant: "destructive", label: "Contact unavailable" });
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    toast.show({
      variant: "destructive",
      label: "Could not open",
      description: "Try copying the contact number instead.",
    });
  }
}

export function ContactCard({
  agency,
  disableActions = false,
  onViewContacts,
}: {
  agency: HotlineAgency;
  disableActions?: boolean;
  onViewContacts?: () => void;
}) {
  const { locale, t } = useLocale();
  const [primary, muted, buttonForeground] = useAppColors([
    "primary",
    "muted-foreground",
    "primary-foreground",
  ]);
  const website = websiteUrl(agency.websiteLink);
  const subtitle = agency.description ?? agency.address;

  return (
    <View className="overflow-hidden rounded-lg bg-card">
      <View className="flex-row items-center gap-3 px-4 py-3.5">
        {agency.logoUrl ? (
          <Image
            source={{ uri: agency.logoUrl }}
            accessibilityLabel={agency.name + " logo"}
            style={{ width: 40, height: 40, borderRadius: 20 }}
          />
        ) : (
          <View
            className="items-center justify-center rounded-full bg-secondary"
            style={{ width: 40, height: 40 }}
          >
            <Text size="base" weight="semibold" className="text-primary">
              {agency.name[0]?.toUpperCase() ?? "A"}
            </Text>
          </View>
        )}
        <View className="flex-1 min-w-0 gap-0.5">
          <Text size="base" weight="semibold" className="leading-snug">
            {agency.name}
          </Text>
          {subtitle ? (
            <Text muted size="xs" numberOfLines={2} className="leading-4">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {website ? (
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 rounded-full"
            hitSlop={6}
            accessibilityLabel={"Website for " + agency.name}
            disabled={disableActions}
            onPress={() => void openContact(website)}
          >
            <Globe size={18} color={primary} />
          </Button>
        ) : null}
      </View>

      {agency.contacts.length ? (
        <View>
          {agency.contacts.map((contact) => {
            const presentation = contactPresentation(contact.type, contact.label);
            const Icon = { Phone, Smartphone, PhoneCall, Printer, ContactRound }[
              presentation.icon
            ];
            const url = phoneUrl(contact.number);
            const secondaryLabel = presentation.label ?? presentation.type;

            return (
              <Fragment key={contact.id}>
                <View className="px-4">
                  <Separator />
                </View>
                <View
                  className="flex-row items-center gap-3 px-4 py-3"
                  style={{ minHeight: 60 }}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-muted">
                    <Icon size={16} color={muted} accessibilityLabel={presentation.type} />
                  </View>
                  <View className="flex-1 min-w-0 gap-0.5">
                    <Text
                      size="base"
                      weight="semibold"
                      className="leading-snug"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {contact.number}
                    </Text>
                    <Text muted size="xs" numberOfLines={1} className="leading-4">
                      {secondaryLabel}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full"
                      hitSlop={6}
                      disabled={disableActions}
                      accessibilityLabel={`${t("common.copy")} ${contact.number}`}
                      onPress={() =>
                        void Clipboard.setStringAsync(contact.number)
                          .then(() =>
                            toast.show({
                              label:
                                locale === "en" ? "Number copied" : t("common.copied"),
                            }),
                          )
                          .catch(() =>
                            toast.show({
                              variant: "destructive",
                              label: "Could not copy number",
                            }),
                          )
                      }
                    >
                      <Copy size={16} color={muted} />
                    </Button>
                    <Button
                      size="icon"
                      className="h-9 w-9 rounded-full"
                      hitSlop={6}
                      disabled={disableActions || !url}
                      accessibilityLabel={
                        "Open dialer for " +
                        presentation.type.toLowerCase() +
                        " " +
                        contact.number
                      }
                      onPress={() => void openContact(url)}
                    >
                      <Phone size={16} color={buttonForeground} />
                    </Button>
                  </View>
                </View>
              </Fragment>
            );
          })}
        </View>
      ) : (
        <>
          <View className="px-4">
            <Separator />
          </View>
          <View className="px-4 py-3">
            <Text muted size="xs">
              {locale === "en"
                ? "No contact numbers published."
                : t("hotlines.noContacts")}
            </Text>
          </View>
        </>
      )}

      {onViewContacts ? (
        <>
          <View className="px-4">
            <Separator />
          </View>
          <View className="px-2 py-1.5">
            <Button
              variant="ghost"
              fullWidth
              onPress={onViewContacts}
              endContent={<ChevronRight size={16} color={primary} />}
            >
              View ALECO contacts
            </Button>
          </View>
        </>
      ) : null}
    </View>
  );
}
