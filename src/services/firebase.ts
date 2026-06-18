import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getMessaging } from 'firebase/messaging';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics & Messaging with safety checks
let analytics = null;
let messaging: any = null;

if (typeof window !== 'undefined') {
  try {
    analytics = getAnalytics(app);
    messaging = getMessaging(app);
  } catch (e) {
    console.warn("Firebase Analytics or Messaging not supported in this environment");
  }
}

export { messaging, analytics };

export interface Team {
  id: string;
  name: string;
  players: string[];
  createdBy: string;
}

export interface Match {
  id: string;
  teamA: Team;
  teamB: Team;
  status: 'pending' | 'live' | 'finished';
  toss?: {
    wonBy: string;
    decision: 'bat' | 'bowl';
  };
  score: {
    battingTeam: string;
    runs: number;
    wickets: number;
    overs: number;
    balls: number;
    target?: number;
    striker?: string;
    nonStriker?: string;
    bowler?: string;
  };
  events: MatchEvent[];
  startedAt: any;
  updatedAt: any;
}

export interface MatchEvent {
  type: 'run' | 'wicket' | 'wide' | 'noball' | 'bye' | 'legbye';
  value: number;
  batter: string;
  bowler: string;
  timestamp: any;
}
