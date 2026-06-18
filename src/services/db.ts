import { collection, addDoc, updateDoc, doc, onSnapshot, query, where, getDocs, serverTimestamp, getDoc, orderBy } from 'firebase/firestore';
import { db, Team, Match, MatchEvent } from './firebase';

export const createTeam = async (name: string, players: string[], userId: string) => {
  return await addDoc(collection(db, 'teams'), {
    name,
    players,
    createdBy: userId,
    createdAt: serverTimestamp()
  });
};

export const getMyTeams = async (userId: string) => {
  const q = query(collection(db, 'teams'), where('createdBy', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Team));
};

export const createMatch = async (teamA: Team, teamB: Team, userId: string, tossWonBy?: string, decision?: 'bat' | 'bowl', config?: any) => {
  return await addDoc(collection(db, 'matches'), {
    teamA,
    teamB,
    status: 'pending',
    toss: { wonBy: tossWonBy, decision },
    config: config || { totalOvers: 20, maxOverPerBowler: 4, playersPerTeam: 11 },
    score: {
      battingTeam: decision === 'bat' ? tossWonBy : (tossWonBy === teamA.id ? teamB.id : teamA.id),
      runs: 0,
      wickets: 0,
      overs: 0,
      balls: 0
    },
    createdBy: userId,
    startedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
};

export const getMyMatches = async (userId: string) => {
  const q = query(
    collection(db, 'matches'), 
    where('createdBy', '==', userId),
    orderBy('startedAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Match));
};

export const updateMatchScore = async (matchId: string, event: Partial<Match['score']>) => {
  const matchRef = doc(db, 'matches', matchId);
  await updateDoc(matchRef, {
    score: event,
    updatedAt: serverTimestamp()
  });
};

export const subscribeToMatch = (matchId: string, callback: (match: Match) => void) => {
  return onSnapshot(doc(db, 'matches', matchId), (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() } as Match);
    }
  });
};

export const getMatch = async (matchId: string) => {
  const docRef = doc(db, 'matches', matchId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Match;
  }
  return null;
};
