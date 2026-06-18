import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { subscribeToMatch } from '../../services/db';
import { Match } from '../../services/firebase';
import { Trophy, Clock, Activity } from 'lucide-react';

export const LiveViewer: React.FC<{ externalMatchId?: string }> = ({ externalMatchId }) => {
  const { matchId } = useParams<{ matchId: string }>();
  const id = externalMatchId || matchId;
  const [match, setMatch] = useState<Match | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsubscribe = subscribeToMatch(id, setMatch);
    return unsubscribe;
  }, [id]);

  if (!match) return <div style={{ textAlign: 'center', padding: '4rem' }}>Finding Live Stream...</div>;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto', padding: '1rem' }}>
      <div className="glass" style={{ padding: '2.5rem', textAlign: 'center', background: 'radial-gradient(circle at center, rgba(59, 130, 246, 0.1), transparent)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', alignItems: 'center', color: match.status === 'live' ? 'var(--accent-danger)' : 'var(--text-secondary)', marginBottom: '1.5rem', fontWeight: 600 }}>
          {match.status === 'live' ? <Activity size={18} className="pulse" /> : <Clock size={18} />}
          {match.status.toUpperCase()}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div style={{ flex: 1 }}>
            <h4 style={{ margin: 0 }}>{match.teamA.name}</h4>
          </div>
          <div style={{ padding: '0 1rem', color: 'var(--text-secondary)', fontWeight: 700 }}>VS</div>
          <div style={{ flex: 1 }}>
            <h4 style={{ margin: 0 }}>{match.teamB.name}</h4>
          </div>
        </div>

        <div style={{ margin: '2rem 0' }}>
          <h1 style={{ fontSize: '4.5rem', margin: 0, fontWeight: 900, color: 'white' }}>
            {match.score.runs}<span style={{ opacity: 0.5 }}>/</span>{match.score.wickets}
          </h1>
          <p style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
            {match.score.overs}.{match.score.balls} OVERS
          </p>
        </div>

        <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '1.5rem', marginTop: '2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
             <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Cr. Run Rate</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{((match.score.runs / (match.score.overs * 6 + match.score.balls)) * 6 || 0).toFixed(2)}</div>
             </div>
             <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Batting Team</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{match.score.battingTeam === match.teamA.id ? match.teamA.name : match.teamB.name}</div>
             </div>
          </div>
        </div>
        
        {match.status === 'finished' && (
          <div style={{ marginTop: '2rem', padding: '1rem', borderRadius: '8px', border: '1px solid var(--accent-success)', color: 'var(--accent-success)', fontWeight: 600 }}>
            <Trophy size={20} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
            Match Completed
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.4; }
          100% { opacity: 1; }
        }
        .pulse {
          animation: pulse 1.5s infinite;
        }
      `}</style>
    </div>
  );
};
