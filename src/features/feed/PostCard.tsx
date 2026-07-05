/**
 * PostCard — one community-feed post: author + relative time, text, optional
 * media, and the quiet like / comment / share row. Tapping comment expands the
 * card in place to show the thread + a comment input (no new route — one screen,
 * per the brief).
 *
 * Colour discipline (CLAUDE.md): the feed carries NO status colours and NO
 * marigold (the screen's single marigold is the compose entry). Like/comment/
 * share are social, quiet actions — ink when idle. A *liked* heart fills
 * **indigo** (community identity, warmth), never marigold/neem/sos.
 *
 * Motion (named before built — animation-vocabulary):
 *  - **Like pop** (a *pop* / spring settle): on like the heart springs
 *    0.85 → 1 (token spring, transform only). A tiny "it registered" beat on a
 *    frequently-tapped control — subtle, occasional. Reduced motion → the icon
 *    just swaps filled, no scale. State comes off the live snapshot (toggleLike
 *    → subscribeFeed re-render), so the count stays truthful.
 *  - **Comment expand** (a *fade/reveal*): the thread + input cross-fade in
 *    (FadeIn standard) / out (FadeOut micro) via Reanimated layout animators,
 *    which honour OS reduced motion. Asymmetric: opening is calmer than closing.
 *  - **Press feedback**: comment-toggle + send scale 0.97 (micro, reduced-motion
 *    aware) — the shared app press feel. Transform + opacity only (GPU).
 */

import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, Share, TextInput, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { Text } from "@/ui";
import { colors, fonts, inkAlpha, motion, radius } from "@/ui/tokens";
import type { FeedPost } from "@/data";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";
import { relativeTime } from "@/lib/time";
import { CommentRow } from "./CommentRow";
import { CommentGlyph, HeartGlyph, ShareGlyph } from "./icons";

const easeOut = Easing.bezier(...motion.easeOut);

export type PostCardProps = {
  post: FeedPost;
  /** The signed-in user's id — drives "you liked this" + comment author. */
  currentUserId: string | null;
  /** Resolved display name for any author id (cached in the hook). */
  authorName: (id: string) => string;
};

export function PostCard({
  post,
  currentUserId,
  authorName,
}: PostCardProps): React.JSX.Element {
  const repo = useRepository();
  const reduceMotion = useReducedMotion();

  const liked = currentUserId ? post.likes.includes(currentUserId) : false;
  const likeCount = post.likes.length;
  const commentCount = post.comments.length;
  const media = post.media ?? null;

  const [expanded, setExpanded] = useState(false);

  // ── Like pop — spring the heart on each like (not on unlike). ─────────────
  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const toggleLike = useCallback(() => {
    if (!currentUserId) return;
    const willLike = !liked;
    if (willLike && !reduceMotion) {
      heartScale.value = 0.85;
      heartScale.value = withSpring(1, motion.spring);
    }
    // The snapshot re-render swaps the count + filled state.
    void repo.toggleLike(post.id, currentUserId);
  }, [repo, post.id, currentUserId, liked, reduceMotion, heartScale]);

  return (
    <View
      style={{ borderRadius: radius.card, borderWidth: 1, borderColor: inkAlpha.border }}
      className="bg-whitewash p-4"
    >
      {/* Author + relative time. */}
      <View className="flex-row items-baseline">
        <Text variant="section" numberOfLines={1} className="flex-1 mr-2">
          {authorName(post.authorId)}
        </Text>
        <Text variant="mono" tone="muted" style={{ fontSize: 12 }}>
          {relativeTime(post.createdAt)}
        </Text>
      </View>

      {/* Body. */}
      <Text variant="body" tone="ink" className="mt-2">
        {post.text}
      </Text>

      {/* Optional media. */}
      {media ? (
        <View
          style={{
            marginTop: 12,
            borderRadius: radius.input,
            overflow: "hidden",
            aspectRatio: 4 / 3,
            backgroundColor: "rgba(52,81,143,0.06)",
          }}
        >
          <Image
            source={{ uri: media.uri }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>
      ) : null}

      {/* Action row — quiet: ink / indigo, never marigold or status colours. */}
      <View className="flex-row items-center mt-3" style={{ gap: 20 }}>
        <ActionButton
          label={liked ? strings.feed.liked : strings.feed.like}
          onPress={toggleLike}
          disabled={!currentUserId}
          count={likeCount > 0 ? strings.feed.likeCount(likeCount) : undefined}
          tone={liked ? "indigo" : "muted"}
        >
          <Animated.View style={heartStyle}>
            <HeartGlyph color={liked ? colors.indigo : colors.ink} filled={liked} />
          </Animated.View>
        </ActionButton>

        <ActionButton
          label={strings.feed.comment}
          onPress={() => setExpanded((e) => !e)}
          count={strings.feed.commentCount(commentCount)}
          tone="muted"
        >
          <CommentGlyph color={colors.ink} />
        </ActionButton>

        <ActionButton
          label={strings.feed.share}
          onPress={() => {
            void Share.share({ message: `${post.text} ${strings.feed.shareSuffix}` });
          }}
          tone="muted"
        >
          <ShareGlyph color={colors.ink} />
        </ActionButton>
      </View>

      {/* Inline comments — expand in place, no new route. */}
      {expanded ? (
        <Animated.View
          // A pure fade is already the reduced-motion form — safe either way.
          entering={FadeIn.duration(motion.duration.standard)}
          exiting={FadeOut.duration(motion.duration.micro)}
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTopWidth: 1,
            borderTopColor: inkAlpha.border,
          }}
        >
          {post.comments.length === 0 ? (
            <Text variant="secondary" tone="muted" className="mb-3">
              {strings.feed.noComments}
            </Text>
          ) : (
            post.comments.map((cm) => (
              <CommentRow key={cm.id} comment={cm} authorName={authorName(cm.authorId)} />
            ))
          )}

          <CommentComposer postId={post.id} authorId={currentUserId} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * A quiet action in the like/comment/share row: a glyph + an optional count,
 * with the shared 0.97 press-scale. Never marigold — social actions stay quiet.
 */
function ActionButton({
  label,
  onPress,
  disabled = false,
  count,
  tone,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  count?: string;
  tone: "muted" | "indigo";
  children: React.ReactNode;
}): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.97, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        hitSlop={8}
        className="flex-row items-center"
        style={{ opacity: disabled ? 0.5 : 1 }}
      >
        {children}
        {count ? (
          <Text variant="caption" tone={tone} className="ml-1.5">
            {count}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/** The inline comment input under an expanded thread. Submits via addComment;
 *  the new comment arrives from the live snapshot. */
function CommentComposer({
  postId,
  authorId,
}: {
  postId: string;
  authorId: string | null;
}): React.JSX.Element {
  const repo = useRepository();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);

  const send = useCallback(async () => {
    const body = text.trim();
    if (body.length === 0 || !authorId) return;
    setSending(true);
    setError(false);
    try {
      await repo.addComment(postId, authorId, body);
      setText(""); // the comment appears from the live snapshot
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }, [repo, postId, authorId, text]);

  const canSend = text.trim().length > 0 && !sending && !!authorId;

  return (
    <View className="mt-1">
      <View className="flex-row items-end" style={{ gap: 8 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={strings.feed.commentPlaceholder}
          placeholderTextColor={inkAlpha.muted}
          editable={!!authorId}
          multiline
          style={{
            flex: 1,
            borderRadius: radius.input,
            borderWidth: 1,
            borderColor: inkAlpha.border,
            backgroundColor: colors.whitewash,
            paddingHorizontal: 12,
            paddingVertical: 9,
            maxHeight: 96,
            fontFamily: fonts.body,
            fontSize: 14,
            color: colors.ink,
          }}
        />
        <SendComment
          label={sending ? strings.feed.sendingComment : strings.feed.sendComment}
          disabled={!canSend}
          onPress={() => void send()}
        />
      </View>
      {error ? (
        <Text variant="caption" tone="sos" className="mt-2">
          {strings.feed.commentError}
        </Text>
      ) : null}
    </View>
  );
}

/** Quiet indigo comment-send affordance with the shared press feel. */
function SendComment({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const onPressIn = useCallback(() => {
    scale.value = reduceMotion
      ? 1
      : withTiming(0.97, { duration: motion.duration.micro, easing: easeOut });
  }, [reduceMotion, scale]);
  const onPressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: motion.duration.micro, easing: easeOut });
  }, [scale]);

  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.feed.sendComment}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          height: 40,
          paddingHorizontal: 14,
          borderRadius: radius.input,
          backgroundColor: "rgba(52,81,143,0.10)",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text variant="secondary" tone="indigo" style={{ fontFamily: fonts.bodySemibold }}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
