// Checks firestore.rules: who can read and write each collection. Run: cd tools/rules && npm install && npm test
// (the Firestore emulator needs Java). The PERMISSION_DENIED lines it logs are the refusals being tested.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, orderBy, limit, arrayUnion, arrayRemove, getCountFromServer } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-flags', firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8089 } });
const db = (uid) => env.authenticatedContext(uid).firestore();
const A = db('alice'), B = db('bob'), C = db('carol'), anon = env.unauthenticatedContext().firestore();
let failures = 0, passes = 0;
const check = async (label, p, ok) => {
  try { await (ok ? assertSucceeds(p) : assertFails(p)); passes++; }
  catch (e) { failures++; console.log('FAIL', label, e.message?.slice(0, 200)); }
};

// Profiles
await check('approved name', setDoc(doc(A, 'profiles/alice'), { name: 'Crimson Pennant', updatedAt: 1 }, { merge: true }), true);
await check('rude name', setDoc(doc(A, 'profiles/alice'), { name: 'Rude Word' }, { merge: true }), false);
await check('other profile', setDoc(doc(B, 'profiles/alice'), { name: 'Bold Lion' }), false);
await check('extra field', setDoc(doc(A, 'profiles/alice'), { bio: 'hi' }, { merge: true }), false);
await check('friend code set', setDoc(doc(A, 'profiles/alice'), { friendCode: 'ABCDEFGH' }, { merge: true }), true);
await check('friend code change', setDoc(doc(A, 'profiles/alice'), { friendCode: 'ZZZZZZZZ' }, { merge: true }), false);
await check('weeks arrayUnion', setDoc(doc(A, 'profiles/alice'), { weeks: arrayUnion('w2918') }, { merge: true }), true);
await check('read profile', getDoc(doc(B, 'profiles/alice')), true);
await check('anon read profile', getDoc(doc(anon, 'profiles/alice')), false);
await setDoc(doc(B, 'profiles/bob'), { name: 'Bold Lion' });
await setDoc(doc(C, 'profiles/carol'), { name: 'Swift Fox' });

// Friend codes
await check('claim code', setDoc(doc(A, 'friendCodes/ABCDEFGH'), { uid: 'alice' }), true);
await check('claim for someone else', setDoc(doc(A, 'friendCodes/BBBBBBBB'), { uid: 'bob' }), false);
await check('steal code', setDoc(doc(B, 'friendCodes/ABCDEFGH'), { uid: 'bob' }), false);
await check('look up code', getDoc(doc(B, 'friendCodes/ABCDEFGH')), true);
await check('list codes', getDocs(collection(B, 'friendCodes')), false);

// Friendships
await check('request', setDoc(doc(A, 'friendships/alice_bob'), { members: ['alice', 'bob'], requester: 'alice', status: 'pending', createdAt: 1 }), true);
await check('request pre-accepted', setDoc(doc(A, 'friendships/alice_carol'), { members: ['alice', 'carol'], requester: 'alice', status: 'accepted', createdAt: 1 }), false);
await check('request for others', setDoc(doc(C, 'friendships/alice_bob2'), { members: ['alice', 'bob'], requester: 'carol', status: 'pending', createdAt: 1 }), false);
await check('passport before accept', getDoc(doc(B, 'passports/alice')), false);
await check('self accept', updateDoc(doc(A, 'friendships/alice_bob'), { status: 'accepted' }), false);
await check('outsider read', getDoc(doc(C, 'friendships/alice_bob')), false);
await check('list own friendships', getDocs(query(collection(B, 'friendships'), where('members', 'array-contains', 'bob'))), true);
await check('accept', updateDoc(doc(B, 'friendships/alice_bob'), { status: 'accepted' }), true);

// Passports
await check('write own passport', setDoc(doc(A, 'passports/alice'), { streak: 3 }), true);
await check('write other passport', setDoc(doc(B, 'passports/alice'), { streak: 99 }), false);
await check('friend reads passport', getDoc(doc(B, 'passports/alice')), true);
await check('stranger reads passport', getDoc(doc(C, 'passports/alice')), false);

// Scores
await check('own score', setDoc(doc(A, 'weeks/w1/scores/alice'), { name: 'Crimson Pennant', score: 12, updatedAt: 1 }), true);
await setDoc(doc(B, 'weeks/w1/scores/bob'), { name: 'Bold Lion', score: 30, updatedAt: 1 });
await check('other score', setDoc(doc(A, 'weeks/w1/scores/bob'), { name: 'Bold Lion', score: 0, updatedAt: 1 }), false);
await check('huge score', setDoc(doc(A, 'weeks/w1/scores/alice'), { name: 'Crimson Pennant', score: 99999, updatedAt: 1 }), false);
await check('bad name score', setDoc(doc(A, 'weeks/w1/scores/alice'), { name: 'Rude Word', score: 1, updatedAt: 1 }), false);
await check('top 10', getDocs(query(collection(C, 'weeks/w1/scores'), orderBy('score', 'desc'), limit(10))), true);
await check('rank count', getCountFromServer(query(collection(C, 'weeks/w1/scores'), where('score', '>', 12))), true);

// Leagues
await check('create league', setDoc(doc(A, 'leagues/L1'), { name: 'Família & Friends 🏴 2026', code: 'K7PQ2M', owner: 'alice', members: ['alice'], createdAt: 1 }), true);
for (const [why, name] of [['too long', 'x'.repeat(31)], ['too short', 'x'], ['blank', '   '], ['two lines', 'Our\nleague'], ['spaces at the ends', ' Our league '], ['not text', 42]]) {
  await check(`league name: ${why}`, setDoc(doc(A, 'leagues/L2'), { name, code: 'K7PQ2N', owner: 'alice', members: ['alice'], createdAt: 1 }), false);
}
await check('longest league name', setDoc(doc(A, 'leagues/L3'), { name: 'x'.repeat(30), code: 'K7PQ2P', owner: 'alice', members: ['alice'], createdAt: 1 }), true);
await check('league code', setDoc(doc(A, 'leagueCodes/K7PQ2M'), { leagueID: 'L1', owner: 'alice' }), true);
await check('look up league code', getDoc(doc(C, 'leagueCodes/K7PQ2M')), true);
await check('outsider reads league', getDoc(doc(C, 'leagues/L1')), false);
await check('join', updateDoc(doc(C, 'leagues/L1'), { members: arrayUnion('carol') }), true);
await check('add someone else', updateDoc(doc(C, 'leagues/L1'), { members: arrayUnion('bob') }), false);
await check('rename league', updateDoc(doc(C, 'leagues/L1'), { name: 'Bold Lion Club' }), false);
await check('member reads league', getDoc(doc(C, 'leagues/L1')), true);
await check('list my leagues', getDocs(query(collection(C, 'leagues'), where('members', 'array-contains', 'carol'))), true);
await check('kick someone', updateDoc(doc(C, 'leagues/L1'), { members: arrayRemove('alice') }), false);
await check('leave', updateDoc(doc(C, 'leagues/L1'), { members: arrayRemove('carol') }), true);
await check('non-owner delete', deleteDoc(doc(C, 'leagues/L1')), false);

// Duels
await check('duel a friend', setDoc(doc(A, 'duels/D1'), { members: ['alice', 'bob'], challenger: 'alice', seed: 5, mode: 'flagToName', scores: {}, createdAt: 1 }), true);
await check('duel a stranger', setDoc(doc(A, 'duels/D2'), { members: ['alice', 'carol'], challenger: 'alice', seed: 5, mode: 'flagToName', scores: {}, createdAt: 1 }), false);
await check('stranger reads duel', getDoc(doc(C, 'duels/D1')), false);
await check('own score', updateDoc(doc(B, 'duels/D1'), { 'scores.bob': { correct: 7, total: 10, time: 5000 } }), true);
await check('rewrite own score', updateDoc(doc(B, 'duels/D1'), { 'scores.bob': { correct: 10, total: 10, time: 1 } }), false);
await check('write their score', updateDoc(doc(B, 'duels/D1'), { 'scores.alice': { correct: 0, total: 10, time: 1 } }), false);
await check('impossible score', updateDoc(doc(A, 'duels/D1'), { 'scores.alice': { correct: 11, total: 10, time: 1 } }), false);
await check('list my duels', getDocs(query(collection(A, 'duels'), where('members', 'array-contains', 'alice'))), true);

// Private data stays private
await check('read other users', getDoc(doc(B, 'users/alice/reviews/x')), false);
await check('write own review', setDoc(doc(A, 'users/alice/reviews/x'), { a: 1 }), true);

// Unfriend ends passport access
await check('unfriend', deleteDoc(doc(A, 'friendships/alice_bob')), true);
await check('ex-friend reads passport', getDoc(doc(B, 'passports/alice')), false);

console.log(`${passes} passed, ${failures} failed`);
await env.cleanup();
process.exit(failures ? 1 : 0);
