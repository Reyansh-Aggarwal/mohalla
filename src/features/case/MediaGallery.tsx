/**
 * MediaGallery — the case's photos at the top of the detail screen.
 *
 * One photo: a single framed image. More than one: a horizontal paged carousel
 * with a quiet dot indicator (the active dot is ink, the rest ink/20%). Paging
 * is native scroll (interruptible, momentum-correct); no custom animation is
 * added — swiping a gallery is a 10s/session gesture, and per review-animations
 * frequent gestures should ride the platform's own physics, not bespoke motion.
 *
 * Falls back to a quiet tinted category glyph tile when a case has no media
 * (e.g. a quick SOS), so the header never renders an empty grey box.
 */

import { useCallback, useState } from "react";
import {
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";

import { colors, radius } from "@/ui/tokens";
import type { Category, MediaAsset } from "@/data";
import { strings } from "@/lib/strings";
import { CategoryGlyph } from "@/features/map";

/** Gallery height — a calm 4:3-ish frame that leaves the fold for content. */
const GALLERY_H = 260;

export type MediaGalleryProps = {
  media: MediaAsset[];
  category: Category;
  /** Horizontal page width — the screen width (media is full-bleed). */
  width: number;
};

export function MediaGallery({
  media,
  category,
  width,
}: MediaGalleryProps): React.JSX.Element {
  const [page, setPage] = useState(0);
  const { width: winW } = useWindowDimensions();
  const pageW = width || winW;

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const next = Math.round(x / pageW);
      setPage((p) => (p === next ? p : next));
    },
    [pageW],
  );

  if (media.length === 0) {
    return (
      <View
        style={{
          height: GALLERY_H,
          width: pageW,
          backgroundColor: "rgba(52,81,143,0.06)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CategoryGlyph category={category} color={colors.indigo} size={48} />
      </View>
    );
  }

  if (media.length === 1) {
    const only = media[0];
    return (
      <View style={{ height: GALLERY_H, width: pageW }}>
        {only ? (
          <Image
            source={{ uri: only.uri }}
            style={{ width: pageW, height: GALLERY_H }}
            resizeMode="cover"
            accessibilityLabel={strings.caseDetail.photoLabel(1, 1)}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ height: GALLERY_H, width: pageW }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {media.map((m, i) => (
          <Image
            key={`${m.uri}-${i}`}
            source={{ uri: m.uri }}
            style={{ width: pageW, height: GALLERY_H }}
            resizeMode="cover"
            accessibilityLabel={strings.caseDetail.photoLabel(i + 1, media.length)}
          />
        ))}
      </ScrollView>

      {/* Dot indicator — quiet, over the image's lower edge. */}
      <View
        style={{
          position: "absolute",
          bottom: 12,
          left: 0,
          right: 0,
          flexDirection: "row",
          justifyContent: "center",
        }}
        pointerEvents="none"
      >
        {media.map((m, i) => (
          <View
            key={`dot-${m.uri}-${i}`}
            style={{
              width: i === page ? 18 : 6,
              height: 6,
              borderRadius: radius.pill,
              marginHorizontal: 3,
              backgroundColor:
                i === page ? colors.whitewash : "rgba(251,249,244,0.55)",
            }}
          />
        ))}
      </View>
    </View>
  );
}
