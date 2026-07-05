/**
 * VolunteerInvite — the role gate shown when volunteering is off.
 *
 * An in-voice invitation (warm neighbour, not a permission wall) with a single
 * **marigold** opt-in — the dashboard's one primary action while gated. Flipping
 * it on calls `updateCurrentUser({ isVolunteer: true })`; the dashboard's live
 * current-user stream then swaps this out for the real views.
 *
 * Motion: the Button primitive's press feedback only. No entrance motion — a
 * first-load gate that's simply present; the interesting motion is downstream
 * (claim settle, resolve bloom).
 */

import { useCallback, useState } from "react";
import { View } from "react-native";

import { Button, Text } from "@/ui";
import { colors } from "@/ui/tokens";
import { useRepository } from "@/data";
import { strings } from "@/lib/strings";
import { VolunteerIcon } from "@/ui/icons";

export type VolunteerInviteProps = {
  /** Called after the role is successfully turned on (the stream also updates). */
  onOptedIn: () => void;
};

export function VolunteerInvite({ onOptedIn }: VolunteerInviteProps): React.JSX.Element {
  const repo = useRepository();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(false);

  const optIn = useCallback(async () => {
    setWorking(true);
    setError(false);
    try {
      await repo.updateCurrentUser({ isVolunteer: true });
      onOptedIn();
    } catch {
      setError(true);
    } finally {
      setWorking(false);
    }
  }, [repo, onOptedIn]);

  return (
    <View className="flex-1 items-center justify-center px-8">
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: "rgba(52,81,143,0.10)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <VolunteerIcon color={colors.indigo} size={34} />
      </View>

      <Text variant="title" className="mt-6 text-center">
        {strings.volunteer.inviteTitle}
      </Text>
      <Text
        variant="body"
        tone="secondary"
        className="mt-2 text-center"
        style={{ maxWidth: 320 }}
      >
        {strings.volunteer.inviteBody}
      </Text>

      <View className="mt-7 w-full" style={{ maxWidth: 360 }}>
        <Button
          label={working ? strings.volunteer.invitingLabel : strings.volunteer.inviteAction}
          disabled={working}
          onPress={() => void optIn()}
        />
        {error ? (
          <Text variant="secondary" tone="sos" className="mt-3 text-center">
            {strings.volunteer.inviteError}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
