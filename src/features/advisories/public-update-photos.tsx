import { useIsFocused } from "expo-router/react-navigation";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { ImageViewer } from "@/components/panelui/image-viewer";
import { Text } from "@/components/panelui/text";
import { Skeleton } from "@/components/panelui/skeleton";
import { Button } from "@/components/panelui/button";
import type { MobilePublicPhoto } from "@/services/advisories";
import { safePublicUrl } from "./presentation";

export function PublicUpdatePhotos({
  photos,
  fixtures,
  hero = false,
}: {
  photos: readonly MobilePublicPhoto[];
  fixtures: boolean;
  hero?: boolean;
}) {
  const first = photos[0];
  if (!first) return null;

  const uris = photos.map((photo) =>
    fixtures || safePublicUrl(photo.url) ? photo.url : "",
  );
  const singleGallery = !hero && photos.length === 1;

  return (
    <View className="gap-2">
      <ImageViewer>
        {hero ? (
          <PhotoTile
            key={`hero:${first.id}:${first.url}`}
            photo={first}
            uri={uris[0]}
            index={0}
            className="h-60 w-full rounded-lg overflow-hidden bg-muted"
          />
        ) : singleGallery ? (
          <PhotoTile
            key={`single:${first.id}:${first.url}`}
            photo={first}
            uri={uris[0]}
            index={0}
            className="h-52 w-full rounded-lg overflow-hidden bg-muted"
          />
        ) : null}
        {!singleGallery && (!hero || photos.length > 1) ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {photos.map((photo, index) => {
              if (hero && index === 0) return null;
              return (
                <PhotoTile
                  key={`${photo.id}:${photo.url}`}
                  photo={photo}
                  uri={uris[index]}
                  index={index}
                  className="h-24 w-32 rounded-lg overflow-hidden bg-muted"
                />
              );
            })}
          </ScrollView>
        ) : null}
      </ImageViewer>
      <Text muted size="xs">
        Tap a photo to view full size
        {photos.length > 1 ? ` (${photos.length} photos)` : ""}
      </Text>
    </View>
  );
}

function PhotoTile({
  photo,
  uri,
  index,
  className,
}: {
  photo: MobilePublicPhoto;
  uri: string;
  index: number;
  className: string;
}) {
  const focused = useIsFocused();
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  const [naturalSize, setNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const label = photo.altText || "ALECO photo";

  if (!uri || state === "error") {
    return (
      <View className={`${className} items-center justify-center p-2 gap-1`}>
        <Text size="xs" muted>
          Photo unavailable
        </Text>
        {uri ? (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              setState("loading");
              setAttempt((a) => a + 1);
            }}
          >
            Retry
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <ImageViewer.Trigger
      source={{ uri }}
      alt={label}
      caption={photo.altText || undefined}
      index={index}
      radius={12}
      width={naturalSize?.width}
      height={naturalSize?.height}
      className={className}
    >
      <Image
        key={`${uri}:${attempt}`}
        source={{ uri }}
        contentFit="cover"
        style={{ width: "100%", height: "100%" }}
        accessibilityLabel={label}
        onLoad={(event) => {
          setState("loaded");
          if (event.source?.width && event.source?.height) {
            setNaturalSize({
              width: event.source.width,
              height: event.source.height,
            });
          }
        }}
        onError={() => setState("error")}
      />
      {state === "loading" ? (
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <Skeleton
            animated={focused}
            className="absolute inset-0 rounded-lg"
            label="Loading ALECO photo"
          />
        </View>
      ) : null}
    </ImageViewer.Trigger>
  );
}
