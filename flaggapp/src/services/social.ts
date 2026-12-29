import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, documentId, getCountFromServer, getDoc, getDocs, limit,
  onSnapshot, orderBy, query, runTransaction, setDoc, updateDoc, where,
  type DocumentData, type Firestore, type Unsubscribe,
} from 'firebase/firestore';
import { create } from 'zustand';

import { catalog, catalogEntry, loadPack, packSizes } from '@/data/catalog';
import { flagDirectory, flagIdentity } from '@/data/directory';
import { t } from '@/i18n';
import { buildMixedRound, streakSummary } from '@/lib/daily';
import type { DirectoryFlag } from '@/lib/directory';
import { nichePacks } from '@/lib/niches';
import type { GameMode } from '@/lib/quiz';
import {
  DUEL_LENGTH, DUEL_NICHES, earnsStamp, FRIEND_CODE_LENGTH, isApprovedLeagueName, isApprovedName, LEAGUE_CODE_LENGTH, makeCode,
  masteryCounts, pairID, pickDuel, rarestBadges, weekID, weeklyLearned,
  type DuelScore, type MasteryCounts,
} from '@/lib/social';
import { Mastery, masteryOf } from '@/lib/srs';
import { useLaunch } from '@/state/launch';
import { useAppStore } from '@/state/store';

import { addAccountHooks } from './auth';
import { firebase } from './firebase';

/**
 * Friends, leagues, duels and the weekly leaderboard, in Firestore beside each player's
 * private data (see firestore.rules for who can read what):
 *
 *   profiles/{uid}             display name and friend code; any signed-in player can read
 *   friendCodes/{code}         → uid, to add a friend by code
 *   friendships/{uidA_uidB}    a request, then a friendship; only the two can read it
 *   passports/{uid}            the friends-only profile: streak, mastery, badges, stamps
 *   weeks/{week}/scores/{uid}  flags learned that week, for the leaderboards
 *   leagues/{id}               a private league: name, code, up to 30 members
 *   leagueCodes/{code}         → league, to join by code
 *   duels/{id}                 ten flags both friends play; each writes only their own score
 *
 * Everything here needs a signed-in account; signed out, the Social tab explains why.
 */

export interface Profile {
  uid: string;
  name: string | null;
  friendCode: string | null;
}

export interface Friendship {
  id: string;
  /** The other person. */
  friend: string;
  /** Whether you sent the request. */
  sentByMe: boolean;
  accepted: boolean;
}

export interface League {
  id: string;
  name: string;
  code: string;
  owner: string;
  members: string[];
}

export interface Duel {
  id: string;
  members: [string, string];
  challenger: string;
  seed: number;
  mode: GameMode;
  createdAt: number;
  scores: Record<string, DuelScore>;
}

export interface Passport {
  name: string | null;
  streak: number;
  longestStreak: number;
  weekly: number;
  mastery: MasteryCounts;
  favouriteRegion: { title: string; asset: string | null; known: number } | null;
  badges: string[];
  stamps: { packID: string; title: string; asset: string | null; known: number }[];
  updatedAt: number;
}

export interface LeaderboardRow {
  uid: string;
  name: string;
  score: number;
  rank: number;
}

interface SocialState {
  uid: string | null;
  profile: Profile | null;
  friendships: Friendship[];
  /** Friends' (and requesters') names, by uid. */
  names: Record<string, string>;
  leagues: League[];
  duels: Duel[];
  error: string | null;
}

export const useSocial = create<SocialState>(() => ({
  uid: null, profile: null, friendships: [], names: {}, leagues: [], duels: [], error: null,
}));

const MAX_LEAGUE_MEMBERS = 30;
/** Finished duels go after two weeks; unfinished ones after four. */
const DUEL_KEEP_MS = 14 * 86_400_000;

const db = (): Firestore | null => firebase()?.db ?? null;
const seconds = (ms: number) => Math.round(ms / 1000);
const message = (error: unknown) => {
  // What Firestore says when the rules in the Firebase console are older than the app's.
  if ((error as { code?: unknown } | null)?.code === 'permission-denied') {
    return t('The server turned this down. Its rules need updating: publish the newest firestore.rules in Firebase.');
  }
  return error instanceof Error ? error.message : String(error);
};

/** Runs an action, keeping its error for the Social tab instead of throwing. */
async function attempt<T>(action: () => Promise<T>): Promise<T | null> {
  try {
    useSocial.setState({ error: null });
    return await action();
  } catch (error) {
    useSocial.setState({ error: message(error) });
    return null;
  }
}

export const clearSocialError = () => useSocial.setState({ error: null });

/** The last error, for a screen that shows it itself: the Social tab won't show it again. */
export function takeSocialError(): string {
  const { error } = useSocial.getState();
  clearSocialError();
  return error ?? t('Check your connection and try again.');
}

// MARK: - Lifecycle

let listeners: Unsubscribe[] = [];

/** Call when the signed-in account changes (including at launch). */
export function socialAccountChanged(uid: string | null): void {
  if (uid === useSocial.getState().uid) return;
  listeners.forEach((stop) => stop());
  listeners = [];
  useSocial.setState({ uid, profile: null, friendships: [], names: {}, leagues: [], duels: [], error: null });
  const store = db();
  if (!uid || !store) return;
  const onError = (error: Error) => useSocial.setState({ error: message(error) });

  listeners.push(onSnapshot(doc(store, 'profiles', uid), (snapshot) => {
    const data = snapshot.data();
    useSocial.setState({
      profile: {
        uid,
        name: isApprovedName(data?.name) ? data.name : null,
        friendCode: typeof data?.friendCode === 'string' ? data.friendCode : null,
      },
    });
    if (!snapshot.exists() || typeof data?.friendCode !== 'string') void ensureFriendCode(uid);
  }, onError));

  listeners.push(onSnapshot(query(collection(store, 'friendships'), where('members', 'array-contains', uid)), (snapshot) => {
    const friendships = snapshot.docs.flatMap((document): Friendship[] => {
      const data = document.data();
      const members: string[] = Array.isArray(data.members) ? data.members : [];
      const friend = members.find((member) => member !== uid);
      if (!friend) return [];
      return [{ id: document.id, friend, sentByMe: data.requester === uid, accepted: data.status === 'accepted' }];
    });
    useSocial.setState({ friendships });
    void loadNames(friendships.map((f) => f.friend));
  }, onError));

  listeners.push(onSnapshot(query(collection(store, 'leagues'), where('members', 'array-contains', uid)), (snapshot) => {
    useSocial.setState({ leagues: snapshot.docs.flatMap((document) => leagueFromData(document.id, document.data()) ?? []) });
  }, onError));

  listeners.push(onSnapshot(query(collection(store, 'duels'), where('members', 'array-contains', uid)), (snapshot) => {
    const now = Date.now();
    const duels: Duel[] = [];
    for (const document of snapshot.docs) {
      const duel = duelFromData(document.id, document.data());
      if (!duel) continue;
      const finished = duel.members.every((member) => duel.scores[member]);
      if (now - duel.createdAt > (finished ? DUEL_KEEP_MS : 2 * DUEL_KEEP_MS)) {
        void deleteDoc(document.ref).catch(() => {});
        continue;
      }
      duels.push(duel);
    }
    useSocial.setState({ duels: duels.sort((a, b) => b.createdAt - a.createdAt) });
    void loadNames(duels.flatMap((duel) => duel.members));
  }, onError));
}

async function loadNames(uids: string[]): Promise<void> {
  const store = db();
  const known = useSocial.getState().names;
  const missing = [...new Set(uids)].filter((uid) => uid !== useSocial.getState().uid && known[uid] == null);
  if (!store || missing.length === 0) return;
  const names: Record<string, string> = {};
  for (let start = 0; start < missing.length; start += 30) {
    const snapshot = await getDocs(query(collection(store, 'profiles'), where(documentId(), 'in', missing.slice(start, start + 30)))).catch(() => null);
    snapshot?.docs.forEach((document) => {
      const name = document.data().name;
      names[document.id] = isApprovedName(name) ? name : 'Flag Hunter';
    });
  }
  useSocial.setState((s) => ({ names: { ...s.names, ...names } }));
}

/** A name for anyone: you, a friend, or a placeholder while it loads. */
export function nameOf(uid: string): string {
  const state = useSocial.getState();
  if (uid === state.uid) return state.profile?.name ?? t('You');
  return state.names[uid] ?? 'Flag Hunter';
}

// MARK: - Profile and name

let claimingCode = false;

/** Every player gets a friend code the first time they open Social signed in. */
async function ensureFriendCode(uid: string): Promise<void> {
  const store = db();
  // The profile listener can fire twice (cache, then server) before the first claim lands.
  if (!store || claimingCode) return;
  claimingCode = true;
  await attempt(async () => {
    for (let tries = 0; tries < 5; tries++) {
      const code = makeCode(FRIEND_CODE_LENGTH);
      const claimed = await runTransaction(store, async (transaction) => {
        // A cached snapshot can say "no code" when the server already has one.
        const profile = await transaction.get(doc(store, 'profiles', uid));
        if (typeof profile.data()?.friendCode === 'string') return true;
        const codeRef = doc(store, 'friendCodes', code);
        if ((await transaction.get(codeRef)).exists()) return false;
        transaction.set(codeRef, { uid });
        transaction.set(doc(store, 'profiles', uid), { friendCode: code, updatedAt: seconds(Date.now()) }, { merge: true });
        return true;
      });
      if (claimed) return;
    }
  });
  claimingCode = false;
}

/** Sets your display name (from the approved words) and puts you on this week's board. */
export async function setDisplayName(name: string): Promise<boolean> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid || !isApprovedName(name)) return false;
  const saved = await attempt(() => setDoc(doc(store, 'profiles', uid), { name, updatedAt: seconds(Date.now()) }, { merge: true }));
  if (saved === null) return false;
  lastScore = null;
  void pushWeeklyScore();
  void pushPassport(true);
  return true;
}

// MARK: - Friends

export type AddFriendResult = 'sent' | 'accepted' | 'notFound' | 'yourself' | 'already' | 'failed';

/** Sends a friend request to the owner of a code (or accepts theirs, if they asked first). */
export async function addFriend(code: string): Promise<AddFriendResult> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return 'failed';
  const result = await attempt(async (): Promise<AddFriendResult> => {
    const owner = (await getDoc(doc(store, 'friendCodes', code))).data()?.uid;
    if (typeof owner !== 'string') return 'notFound';
    if (owner === uid) return 'yourself';
    const existing = useSocial.getState().friendships.find((f) => f.friend === owner);
    if (existing?.accepted || existing?.sentByMe) return 'already';
    if (existing) {
      await acceptFriend(existing.id);
      return 'accepted';
    }
    await setDoc(doc(store, 'friendships', pairID(uid, owner)), {
      members: [uid, owner], requester: uid, status: 'pending', createdAt: seconds(Date.now()),
    });
    return 'sent';
  });
  return result ?? 'failed';
}

export async function acceptFriend(friendshipID: string): Promise<void> {
  const store = db();
  if (!store) return;
  await attempt(() => updateDoc(doc(store, 'friendships', friendshipID), { status: 'accepted' }));
}

/** Declines a request, cancels one you sent, or ends a friendship. */
export async function removeFriend(friendshipID: string): Promise<void> {
  const store = db();
  if (!store) return;
  await attempt(() => deleteDoc(doc(store, 'friendships', friendshipID)));
}

export const friendsOf = (state: SocialState) => state.friendships.filter((f) => f.accepted).map((f) => f.friend);

// MARK: - Weekly leaderboard

let lastScore: { week: string; score: number; name: string } | null = null;

export const myWeeklyScore = (now = new Date()) =>
  weeklyLearned(Object.values(useAppStore.getState().reviews), now, flagIdentity);

/** Writes this week's count of flags learned, if it changed. Needs a display name. */
export async function pushWeeklyScore(now = new Date()): Promise<void> {
  const store = db();
  const { uid, profile } = useSocial.getState();
  if (!store || !uid || !profile?.name) return;
  const week = weekID(now);
  const score = myWeeklyScore(now);
  if (score === 0 || (lastScore?.week === week && lastScore.score === score && lastScore.name === profile.name)) return;
  lastScore = { week, score, name: profile.name };
  await setDoc(doc(store, 'weeks', week, 'scores', uid), { name: profile.name, score, updatedAt: seconds(now.getTime()) }).catch(() => {
    lastScore = null;
  });
  // Remembered so deleting the account can find every week's score.
  void setDoc(doc(store, 'profiles', uid), { weeks: arrayUnion(week) }, { merge: true }).catch(() => {});
}

export interface Leaderboard {
  top: LeaderboardRow[];
  /** You, when you're not in the top rows (null if you haven't scored this week). */
  me: LeaderboardRow | null;
  players: number;
}

const rowFromData = (uid: string, data: DocumentData, rank: number): LeaderboardRow => ({
  uid, rank, name: isApprovedName(data.name) ? data.name : 'Flag Hunter', score: typeof data.score === 'number' ? data.score : 0,
});

/**
 * This week's top ten and where you stand. "everyone" is the whole world; otherwise the
 * board is just these players (your friends, or a league).
 */
export async function fetchLeaderboard(among: 'everyone' | string[], size = 10, now = new Date()): Promise<Leaderboard | null> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return null;
  await pushWeeklyScore(now);
  const scores = collection(store, 'weeks', weekID(now), 'scores');
  return attempt(async () => {
    if (among === 'everyone') {
      const top = (await getDocs(query(scores, orderBy('score', 'desc'), limit(size)))).docs
        .map((document, i) => rowFromData(document.id, document.data(), i + 1));
      const players = (await getCountFromServer(scores)).data().count;
      if (top.some((row) => row.uid === uid)) return { top, me: null, players };
      const mine = await getDoc(doc(scores, uid));
      if (!mine.exists()) return { top, me: null, players };
      const ahead = (await getCountFromServer(query(scores, where('score', '>', mine.data().score ?? 0)))).data().count;
      return { top, me: rowFromData(uid, mine.data(), ahead + 1), players };
    }
    const uids = [...new Set([uid, ...among])];
    const rows: { uid: string; data: DocumentData }[] = [];
    for (let start = 0; start < uids.length; start += 30) {
      const snapshot = await getDocs(query(scores, where(documentId(), 'in', uids.slice(start, start + 30))));
      snapshot.docs.forEach((document) => rows.push({ uid: document.id, data: document.data() }));
    }
    // Players who haven't learned a flag this week still appear, at the bottom.
    for (const member of uids) {
      if (!rows.some((row) => row.uid === member)) rows.push({ uid: member, data: { name: nameOf(member), score: 0 } });
    }
    const ranked = rows.map((row) => rowFromData(row.uid, row.data, 0)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    let rank = 0;
    ranked.forEach((row, i) => {
      rank = i > 0 && ranked[i - 1].score === row.score ? rank : i + 1;
      row.rank = rank;
    });
    const top = ranked.slice(0, size);
    const me = top.some((row) => row.uid === uid) ? null : ranked.find((row) => row.uid === uid) ?? null;
    return { top, me, players: ranked.length };
  });
}

// MARK: - Leagues

function leagueFromData(id: string, data: DocumentData): League | null {
  if (typeof data.name !== 'string' || typeof data.code !== 'string' || !Array.isArray(data.members)) return null;
  return { id, name: data.name, code: data.code, owner: String(data.owner), members: data.members };
}

export async function createLeague(name: string): Promise<League | null> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid || !isApprovedLeagueName(name)) return null;
  return attempt(async () => {
    const leagueRef = doc(collection(store, 'leagues'));
    for (let tries = 0; tries < 5; tries++) {
      const code = makeCode(LEAGUE_CODE_LENGTH);
      const created = await runTransaction(store, async (transaction) => {
        const codeRef = doc(store, 'leagueCodes', code);
        if ((await transaction.get(codeRef)).exists()) return false;
        transaction.set(leagueRef, { name, code, owner: uid, members: [uid], createdAt: seconds(Date.now()) });
        transaction.set(codeRef, { leagueID: leagueRef.id, owner: uid });
        return true;
      });
      if (created) return { id: leagueRef.id, name, code, owner: uid, members: [uid] };
    }
    throw new Error(t('Couldn’t make a league code. Try again.'));
  });
}

export type JoinLeagueResult = 'joined' | 'notFound' | 'full' | 'already' | 'failed';

export async function joinLeague(code: string): Promise<JoinLeagueResult> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return 'failed';
  const result = await attempt(async (): Promise<JoinLeagueResult> => {
    const leagueID = (await getDoc(doc(store, 'leagueCodes', code))).data()?.leagueID;
    if (typeof leagueID !== 'string') return 'notFound';
    if (useSocial.getState().leagues.some((league) => league.id === leagueID)) return 'already';
    try {
      await updateDoc(doc(store, 'leagues', leagueID), { members: arrayUnion(uid) });
    } catch {
      // The rules refuse a 31st member (and a league that's gone).
      return 'full';
    }
    return 'joined';
  });
  return result ?? 'failed';
}

/** Leaves a league; the last one out (or the owner) deletes it. */
export async function leaveLeague(league: League): Promise<void> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return;
  await attempt(async () => {
    if (league.owner === uid || league.members.length <= 1) {
      await deleteDoc(doc(store, 'leagueCodes', league.code)).catch(() => {});
      await deleteDoc(doc(store, 'leagues', league.id));
    } else {
      await updateDoc(doc(store, 'leagues', league.id), { members: arrayRemove(uid) });
    }
  });
}

export const LEAGUE_LIMIT = MAX_LEAGUE_MEMBERS;

// MARK: - Duels

function duelFromData(id: string, data: DocumentData): Duel | null {
  if (!Array.isArray(data.members) || data.members.length !== 2 || typeof data.seed !== 'number') return null;
  const scores: Record<string, DuelScore> = {};
  for (const [uid, score] of Object.entries((data.scores ?? {}) as Record<string, DocumentData>)) {
    if (typeof score?.correct === 'number' && typeof score.total === 'number') {
      scores[uid] = { correct: score.correct, total: score.total, time: typeof score.time === 'number' ? score.time : 0 };
    }
  }
  return {
    id, members: [data.members[0], data.members[1]], challenger: String(data.challenger), seed: data.seed,
    mode: (typeof data.mode === 'string' ? data.mode : 'flagToName') as GameMode,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt * 1000 : 0, scores,
  };
}

const packsByNiche = nichePacks(catalog);
const duelPacks = new Set(DUEL_NICHES.flatMap((niche) => packsByNiche[niche]));
const duelFlags = (): DirectoryFlag[] => flagDirectory.flags.filter((flag) => duelPacks.has(flag.p));

export const DUEL_MODES: GameMode[] = ['flagToName', 'nameToFlag', 'typeName'];

/** Challenges a friend and starts your round straight away. */
export async function challenge(friend: string, mode: GameMode): Promise<boolean> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return false;
  const duelRef = doc(collection(store, 'duels'));
  const seed = Math.floor(Math.random() * 2 ** 31);
  const saved = await attempt(() => setDoc(duelRef, {
    members: [uid, friend], challenger: uid, seed, mode, scores: {}, createdAt: seconds(Date.now()),
  }));
  if (saved === null) return false;
  return playDuel({ id: duelRef.id, members: [uid, friend], challenger: uid, seed, mode, createdAt: Date.now(), scores: {} });
}

/** Opens the duel's ten flags in the quiz. */
export function playDuel(duel: Duel): boolean {
  const { asked, pool } = pickDuel(duelFlags(), duel.seed);
  const round = buildMixedRound(asked.slice(0, DUEL_LENGTH), pool, loadPack, 'duel', t('Duel'), { mode: duel.mode, duelID: duel.id });
  if (round.config.questionCount === 0) return false;
  useLaunch.setState({ quiz: { pack: round.pack, config: round.config, regions: round.regions } });
  return true;
}

/** Called by the quiz at the end of a duel round. Only your first go counts. */
export async function submitDuelScore(duelID: string, score: DuelScore): Promise<void> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid) return;
  const existing = useSocial.getState().duels.find((duel) => duel.id === duelID);
  if (existing?.scores[uid]) return;
  await attempt(() => updateDoc(doc(store, 'duels', duelID), { [`scores.${uid}`]: score }));
}

export async function deleteDuel(duelID: string): Promise<void> {
  const store = db();
  if (!store) return;
  await attempt(() => deleteDoc(doc(store, 'duels', duelID)));
}

// MARK: - Passport (the friends-only profile)

/** Your profile as friends see it, from your progress on this device. */
export function makePassport(now = new Date()): Passport {
  const { reviews, results, achievements } = useAppStore.getState();
  const records = Object.values(reviews);
  const streak = streakSummary(results.map((r) => r.date), now);
  const knownByPack = new Map<string, number>();
  const firstKnown = new Map<string, string>();
  for (const record of records) {
    if (masteryOf(record) < Mastery.Familiar) continue;
    knownByPack.set(record.packID, (knownByPack.get(record.packID) ?? 0) + 1);
  }
  for (const flag of flagDirectory.flags) {
    if (knownByPack.has(flag.p) && !firstKnown.has(flag.p)) {
      const key = `${flag.p}/${flag.r}`;
      if (reviews[key] && masteryOf(reviews[key]) >= Mastery.Familiar) firstKnown.set(flag.p, flag.a);
    }
  }
  const entryAsset = (packID: string) => catalogEntry(packID)?.countryFlag ?? firstKnown.get(packID) ?? null;
  const nationalPacks = new Set(catalog.sections.find((section) => section.id === 'national')?.packs.map((p) => p.id) ?? []);
  const packs = [...knownByPack.entries()].sort((a, b) => b[1] - a[1]);
  // The place you know best, beyond the world's countries if you've gone further.
  const favourite = packs.find(([packID]) => !nationalPacks.has(packID)) ?? packs[0];
  const stamps = packs
    .filter(([packID, known]) => earnsStamp(known, packSizes[packID] ?? known))
    .slice(0, 60)
    .map(([packID, known]) => ({ packID, title: catalogEntry(packID)?.english ?? packID, asset: entryAsset(packID), known }));
  return {
    name: useSocial.getState().profile?.name ?? null,
    streak: streak.current,
    longestStreak: streak.longest,
    weekly: weeklyLearned(records, now, flagIdentity),
    mastery: masteryCounts(records, flagIdentity),
    favouriteRegion: favourite
      ? { title: catalogEntry(favourite[0])?.english ?? favourite[0], asset: entryAsset(favourite[0]), known: favourite[1] }
      : null,
    badges: rarestBadges(Object.keys(achievements), 3),
    stamps,
    updatedAt: now.getTime(),
  };
}

let lastPassport = 0;

/** Shares your profile with friends. At most once a minute unless forced. */
export async function pushPassport(force = false): Promise<void> {
  const store = db();
  const uid = useSocial.getState().uid;
  if (!store || !uid || (!force && Date.now() - lastPassport < 60_000)) return;
  lastPassport = Date.now();
  const passport = makePassport();
  await setDoc(doc(store, 'passports', uid), { ...passport, updatedAt: seconds(passport.updatedAt) }).catch(() => {});
}

/** A friend's profile, or null if it can't be read (not friends, or never shared). */
export async function fetchPassport(uid: string): Promise<Passport | null> {
  const store = db();
  if (!store) return null;
  const snapshot = await getDoc(doc(store, 'passports', uid)).catch(() => null);
  const data = snapshot?.data();
  if (!data) return null;
  const number = (value: unknown) => (typeof value === 'number' ? value : 0);
  return {
    name: isApprovedName(data.name) ? data.name : null,
    streak: number(data.streak),
    longestStreak: number(data.longestStreak),
    weekly: number(data.weekly),
    mastery: { learning: number(data.mastery?.learning), familiar: number(data.mastery?.familiar), mastered: number(data.mastery?.mastered) },
    favouriteRegion: data.favouriteRegion ?? null,
    badges: Array.isArray(data.badges) ? data.badges.filter((b: unknown) => typeof b === 'string') : [],
    stamps: Array.isArray(data.stamps) ? data.stamps : [],
    updatedAt: number(data.updatedAt) * 1000,
  };
}

/** After progress is saved: refreshes this week's score and the profile friends see. */
export function socialProgressChanged(): void {
  void pushWeeklyScore();
  void pushPassport();
}

// MARK: - Deleting

/** Removes everything social for an account. Call before deleting the account. */
export async function deleteSocialData(uid: string): Promise<void> {
  const store = db();
  if (!store) return;
  const profile = (await getDoc(doc(store, 'profiles', uid)).catch(() => null))?.data();
  const deletions: Promise<unknown>[] = [];
  const remove = (path: string, ...segments: string[]) => deletions.push(deleteDoc(doc(store, path, ...segments)).catch(() => {}));
  for (const week of Array.isArray(profile?.weeks) ? profile.weeks : []) remove('weeks', String(week), 'scores', uid);
  if (typeof profile?.friendCode === 'string') remove('friendCodes', profile.friendCode);
  remove('passports', uid);
  for (const name of ['friendships', 'duels']) {
    const snapshot = await getDocs(query(collection(store, name), where('members', 'array-contains', uid))).catch(() => null);
    snapshot?.docs.forEach((document) => deletions.push(deleteDoc(document.ref).catch(() => {})));
  }
  const leagues = await getDocs(query(collection(store, 'leagues'), where('members', 'array-contains', uid))).catch(() => null);
  for (const document of leagues?.docs ?? []) {
    const league = leagueFromData(document.id, document.data());
    if (league) deletions.push(leaveLeague(league));
  }
  await Promise.all(deletions);
  await deleteDoc(doc(store, 'profiles', uid)).catch(() => {});
}

addAccountHooks({ changed: socialAccountChanged, deleting: deleteSocialData });
