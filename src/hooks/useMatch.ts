import { useState, useEffect } from 'react';
import { Match, MatchEvent } from '../services/firebase';
import { updateMatchScore, subscribeToMatch } from '../services/db';
import { playSound } from '../utils/sounds';

export const useMatch = (matchId: string) => {
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!matchId) return;
    const unsubscribe = subscribeToMatch(matchId, (data) => {
      setMatch(data);
      setLoading(false);
    });
    return unsubscribe;
  }, [matchId]);

  const addEvent = async (type: MatchEvent['type'], val: number = 0) => {
    if (!match || match.status !== 'live') return;

    let { runs, wickets, overs, balls, battingTeam } = match.score;

    if (type === 'run') {
      runs += val;
      balls += 1;
      if (val === 4) playSound('FOUR');
      if (val === 6) playSound('SIX');
    } else if (type === 'wicket') {
      wickets += 1;
      balls += 1;
      playSound('WICKET');
    } else if (type === 'wide' || type === 'noball') {
      runs += 1 + val;
      // No extra ball added
    }

    // Handle Overs
    if (balls >= 6) {
      overs += 1;
      balls = 0;
    }

    await updateMatchScore(matchId, {
      ...match.score,
      runs,
      wickets,
      overs,
      balls
    });
  };

  return { match, loading, addEvent };
};
