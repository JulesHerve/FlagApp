import { router, Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { Icon } from '@/components/Icon';
import { KEYBOARD_BAR } from '@/components/KeyboardBar';
import { ProfileButton } from '@/components/ProfileButton';
import { Avatar, initials, LeaderboardList, resetsIn, useLeaderboard } from '@/components/Social';
import { Mono } from '@/components/Specimen';
import { TabTitle } from '@/components/TabTitle';
import { Button, Caption, EmptyState, Row, Section, SegmentedControl, Separator } from '@/components/ui';
import { nativeChrome } from '@/lib/nativeChrome';
import { GAME_MODE_INFO } from '@/lib/quiz';
import { duelWinner, formatCode, FRIEND_CODE_LENGTH, LEAGUE_CODE_LENGTH, normaliseCode } from '@/lib/social';
import { useAuth } from '@/services/auth';
import { showMessage } from '@/services/dialogs';
import {
  acceptFriend, addFriend, clearSocialError, deleteDuel, friendsOf, joinLeague, playDuel, removeFriend, useSocial,
  type AddFriendResult, type Duel, type JoinLeagueResult,
} from '@/services/social';
import { Fonts, usePalette } from '@/theme';

const ADD_MESSAGES: Record<AddFriendResult, string> = {
  sent: 'Friend request sent. You’ll be friends once they accept.',
  accepted: 'You’re now friends.',
  notFound: 'No one has that friend code. Check it and try again.',
  yourself: 'That’s your own friend code!',
  already: 'You’ve already added them.',
  failed: 'Couldn’t add a friend just now. Try again.',
};

const JOIN_MESSAGES: Record<JoinLeagueResult, string> = {
  joined: 'You’ve joined the league.',
  notFound: 'No league has that code. Check it and try again.',
  full: 'That league is full (30 players).',
  already: 'You’re already in that league.',
  failed: 'Couldn’t join just now. Try again.',
};

/** Friends: your name and friend code, the weekly board, duels, friends and private leagues. */
export default function FriendsScreen() {
  const palette = usePalette();
  const { isConfigured, account } = useAuth();

  const header = nativeChrome ? (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel="Account & settings" onPress={() => router.push('/you/account')} />
    </Stack.Toolbar>
  ) : (
    <TabTitle title="Friends" right={<ProfileButton />} />
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.page}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      {header}
      {!isConfigured ? (
        <EmptyState icon="people" title="Play with friends" message="Friends needs sign-in, which isn’t set up in this build." />
      ) : !account ? (
        <View style={{ gap: 16 }}>
          <EmptyState
            icon="people"
            title="Play with friends"
            message="Sign in to get a friend code, challenge friends to duels, start a private league and join the weekly leaderboard."
          />
          <Button title="Sign in" onPress={() => router.push('/you/account')} />
        </View>
      ) : (
        <SignedIn />
      )}
    </ScrollView>
  );
}

function SignedIn() {
  const palette = usePalette();
  const { profile, friendships, leagues, duels, error } = useSocial();
  const names = useSocial((s) => s.names);
  const uid = useSocial((s) => s.uid)!;
  const friends = useSocial(useShallow(friendsOf));
  const [scope, setScope] = useState<'everyone' | 'friends'>('everyone');
  const { board, loading } = useLeaderboard(scope === 'everyone' ? 'everyone' : friends);
  const requests = friendships.filter((f) => !f.accepted && !f.sentByMe);
  const sent = friendships.filter((f) => !f.accepted && f.sentByMe);

  const shareCode = () => {
    if (!profile?.friendCode) return;
    void Share.share({ message: `Add me as a friend on Flag Hunter! My friend code is ${formatCode(profile.friendCode)}.` });
  };

  return (
    <View style={{ gap: 4 }}>
      {error && (
        <Pressable onPress={clearSocialError} style={[styles.error, { backgroundColor: palette.fill }]} accessibilityRole="button" accessibilityHint="Dismisses the message">
          <Icon name="info" size={16} color={palette.danger} />
          <Text style={{ flex: 1, color: palette.text, fontFamily: Fonts.body, fontSize: 13 }}>{error}</Text>
          <Icon name="xmark" size={12} color={palette.secondaryText} />
        </Pressable>
      )}

      {/* You */}
      <Section>
        <Pressable
          onPress={() => (profile?.name ? router.push({ pathname: '/friends/[uid]', params: { uid } }) : router.push('/friends/name'))}
          accessibilityRole="button"
          style={({ pressed }) => [styles.me, { opacity: pressed ? 0.7 : 1 }]}>
          <View style={[styles.avatar, { backgroundColor: palette.tintFill }]}>
            <Text style={[styles.avatarText, { color: palette.onTint }]}>{initials(profile?.name ?? null)}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.meName, { color: palette.text }]}>{profile?.name ?? 'Spin for a display name'}</Text>
            <Caption>{profile?.name ? 'See your profile as friends see it' : 'Needed for the leaderboard and friends'}</Caption>
          </View>
          <Icon name="chevronRight" size={14} color={palette.tertiaryText} />
        </Pressable>
        <Separator />
        <View style={styles.codeRow}>
          <View style={{ flex: 1 }}>
            <Mono style={{ fontSize: 11 }}>Your friend code</Mono>
            <Text style={[styles.code, { color: palette.text }]} selectable>{profile?.friendCode ? formatCode(profile.friendCode) : '····-····'}</Text>
          </View>
          <Button title="Share" icon="share" kind="bordered" size="small" onPress={shareCode} disabled={!profile?.friendCode} />
        </View>
        {profile?.name && (
          <>
            <Separator />
            <Row title="Change display name" icon="name" onPress={() => router.push('/friends/name')} chevron />
          </>
        )}
      </Section>

      {/* This week */}
      <Section
        header={
          <View style={styles.sectionHeader}>
            <Text style={[styles.heading, { color: palette.text }]}>Leaderboard</Text>
            <Mono style={{ fontSize: 11 }}>{resetsIn()}</Mono>
          </View>
        }
        footer="Flags learned this week: a flag counts once you get it right twice in a row. Top 10, and you.">
        <View style={{ padding: 12, gap: 10 }}>
          <SegmentedControl
            options={[{ value: 'everyone', label: 'Everyone' }, { value: 'friends', label: 'Friends' }]}
            value={scope}
            onChange={setScope}
          />
          {!profile?.name ? (
            <Caption>Spin for a display name to appear on the board.</Caption>
          ) : (
            <LeaderboardList
              board={board}
              loading={loading}
              emptyText={scope === 'friends' ? 'Add friends to compare your week.' : undefined}
            />
          )}
        </View>
      </Section>

      {/* Duels */}
      <Section
        header={<Text style={[styles.heading, { color: palette.text }]}>Duels</Text>}
        footer="Ten flags, the same for both of you. Most right wins; the faster round breaks a tie. Challenge a friend from their profile.">
        {duels.length === 0 ? (
          <Caption style={{ padding: 16 }}>{friends.length === 0 ? 'Add a friend to start a duel.' : 'No duels yet. Open a friend to challenge them.'}</Caption>
        ) : (
          duels.map((duel, i) => (
            <View key={duel.id}>
              {i > 0 && <Separator />}
              <DuelRow duel={duel} uid={uid} names={names} />
            </View>
          ))
        )}
      </Section>

      {/* Friends */}
      <Section header={<Text style={[styles.heading, { color: palette.text }]}>Friends</Text>}>
        {requests.map((request) => (
          <View key={request.id}>
            <Row
              icon="person"
              title={names[request.friend] ?? 'Flag Hunter'}
              subtitle="Wants to be friends"
              trailing={
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Button title="Accept" size="small" onPress={() => void acceptFriend(request.id)} />
                  <Button title="Decline" kind="bordered" size="small" onPress={() => void removeFriend(request.id)} />
                </View>
              }
            />
            <Separator />
          </View>
        ))}
        {friends.map((friend) => (
          <View key={friend}>
            <Row
              leading={<Avatar name={names[friend] ?? null} />}
              title={names[friend] ?? 'Flag Hunter'}
              onPress={() => router.push({ pathname: '/friends/[uid]', params: { uid: friend } })}
              chevron
            />
            <Separator />
          </View>
        ))}
        {sent.map((request) => (
          <View key={request.id}>
            <Row
              icon="hourglass"
              iconColor={palette.secondaryText}
              title={names[request.friend] ?? 'Flag Hunter'}
              subtitle="Request sent"
              trailing={<Button title="Cancel" kind="plain" size="small" onPress={() => void removeFriend(request.id)} />}
            />
            <Separator />
          </View>
        ))}
        <CodeEntry
          placeholder="Friend code, e.g. ABCD-EFGH"
          action="Add"
          length={FRIEND_CODE_LENGTH}
          onSubmit={async (code) => showMessage('Add a friend', ADD_MESSAGES[await addFriend(code)])}
        />
      </Section>

      {/* Leagues */}
      <Section
        header={<Text style={[styles.heading, { color: palette.text }]}>Private leagues</Text>}
        footer="A weekly leaderboard for up to 30 players. Share its code to invite people.">
        {leagues.map((league) => (
          <View key={league.id}>
            <Row
              icon="trophy"
              title={league.name}
              subtitle={`${league.members.length} player${league.members.length === 1 ? '' : 's'}`}
              onPress={() => router.push({ pathname: '/friends/league/[id]', params: { id: league.id } })}
              chevron
            />
            <Separator />
          </View>
        ))}
        <Row icon="plusCircle" title="Start a league" onPress={() => router.push({ pathname: '/friends/name', params: { league: '1' } })} disabled={!profile?.name} />
        <Separator />
        <CodeEntry
          placeholder="League code, e.g. K7PQ2M"
          action="Join"
          length={LEAGUE_CODE_LENGTH}
          onSubmit={async (code) => showMessage('Join a league', JOIN_MESSAGES[await joinLeague(code)])}
        />
      </Section>
    </View>
  );
}

function DuelRow({ duel, uid, names }: { duel: Duel; uid: string; names: Record<string, string> }) {
  const palette = usePalette();
  const other = duel.members.find((member) => member !== uid) ?? duel.members[1];
  const otherName = names[other] ?? 'Flag Hunter';
  const mine = duel.scores[uid];
  const theirs = duel.scores[other];
  const winner = duelWinner(duel.scores, duel.members);
  const mode = GAME_MODE_INFO[duel.mode]?.title ?? 'Duel';

  let status: string;
  let trailing: ReactNode = null;
  if (!mine) {
    status = theirs ? `${otherName} scored ${theirs.correct}/${theirs.total}. Your turn!` : 'Your turn';
    trailing = <Button title="Play" size="small" onPress={() => playDuel(duel) && router.push('/quiz')} />;
  } else if (!theirs) {
    status = `You scored ${mine.correct}/${mine.total}. Waiting for ${otherName}.`;
  } else {
    const result = winner === uid ? 'You won' : winner === other ? `${otherName} won` : 'A draw';
    status = `${result}: ${mine.correct}–${theirs.correct}`;
    trailing = (
      <Pressable onPress={() => void deleteDuel(duel.id)} accessibilityRole="button" accessibilityLabel="Clear this duel" hitSlop={10}>
        <Icon name="xmark" size={14} color={palette.tertiaryText} />
      </Pressable>
    );
  }
  return (
    <Row
      icon={!mine ? 'bolt' : !theirs ? 'hourglass' : winner === uid ? 'trophy' : 'checkmarkCircleOutline'}
      iconColor={!mine ? palette.text : palette.secondaryText}
      title={`vs ${otherName} · ${mode}`}
      subtitle={status}
      trailing={trailing}
    />
  );
}

/** A code box with a button: friend codes, league codes. */
function CodeEntry({ placeholder, action, length, onSubmit }: {
  placeholder: string;
  action: string;
  length: number;
  onSubmit: (code: string) => Promise<void>;
}) {
  const palette = usePalette();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const code = normaliseCode(text, length);
  const submit = async () => {
    if (!code || busy) return;
    setBusy(true);
    await onSubmit(code);
    setBusy(false);
    setText('');
  };
  return (
    <View style={styles.entry}>
      <TextInput
        inputAccessoryViewID={KEYBOARD_BAR}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={palette.secondaryText}
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        maxLength={length + 3}
        onSubmitEditing={() => void submit()}
        returnKeyType="done"
        style={[styles.input, { backgroundColor: palette.fill, color: palette.text }]}
        accessibilityLabel={placeholder}
      />
      <Button title={action} size="small" onPress={() => void submit()} disabled={!code} busy={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 14 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, marginBottom: 12 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Fonts.bold, fontSize: 18 },
  meName: { fontFamily: Fonts.bold, fontSize: 20, letterSpacing: -0.3 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  code: { fontFamily: Fonts.bold, fontSize: 24, letterSpacing: 2, fontVariant: ['tabular-nums'] },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  heading: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.4 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  input: { flex: 1, fontFamily: Fonts.semibold, fontSize: 16, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, letterSpacing: 1 },
});
