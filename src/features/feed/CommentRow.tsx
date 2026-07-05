/**
 * CommentRow — one comment under a post's expanded thread.
 *
 * Author name (body medium), a mono relative timestamp (data-feels-like-data,
 * per CLAUDE.md), then the comment text. No motion of its own — new comments
 * arrive inside the thread's fade-in (PostCard owns the comment-expand
 * animation). Kept flat and quiet: this is read tens of times, not celebrated.
 */

import { View } from "react-native";

import { Text } from "@/ui";
import { fonts } from "@/ui/tokens";
import type { FeedComment } from "@/data";
import { relativeTime } from "@/lib/time";

export type CommentRowProps = {
  comment: FeedComment;
  /** Resolved display name for the comment's author. */
  authorName: string;
};

export function CommentRow({ comment, authorName }: CommentRowProps): React.JSX.Element {
  return (
    <View className="mb-3">
      <View className="flex-row items-baseline">
        <Text variant="secondary" tone="ink" style={{ fontFamily: fonts.bodyMedium }}>
          {authorName}
        </Text>
        <Text variant="mono" tone="muted" className="ml-2" style={{ fontSize: 11 }}>
          {relativeTime(comment.createdAt)}
        </Text>
      </View>
      <Text variant="secondary" tone="secondary" className="mt-0.5">
        {comment.text}
      </Text>
    </View>
  );
}
