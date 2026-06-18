import React, { useState } from 'react';
import { useMatch } from '../../hooks/useMatch';
import { Match } from '../../services/firebase';
import { Share2, Power, AlertCircle } from 'lucide-react';
import { updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';

export const ScoringBoard: React.FC<{ matchId: string, onEndMatch: () => void }> = ({ matchId, onEndMatch }) => {
  const { match, loading, addEvent } = useMatch(matchId);
  const [selecting, setSelecting] = useState(false);
  const [tempStriker, setTempStriker] = useState('');
  const [tempNonStriker, setTempNonStriker] = useState('');
  const [tempBowler, setTempBowler] = useState('');

  if (loading || !match) return <div style={{ textAlign: 'center', padding: '4rem' }}>Loading Match...</div>;

  const battingTeam = match.score.battingTeam === match.teamA.id ? match.teamA : match.teamB;
  const bowlingTeam = match.score.battingTeam === match.teamA.id ? match.teamB : match.teamA;

  const handleStartMatch = async () => {
    if (!tempStriker || !tempNonStriker || !tempBowler) {
      alert("PLEASE SELECT BOTH BATSMEN AND A BOWLER!");
      return;
    }
    if (tempStriker === tempNonStriker) {
      alert("STRIKER AND NON-STRIKER MUST BE DIFFERENT!");
      return;
    }

    await updateDoc(doc(db, 'matches', matchId), { 
      status: 'live', 
      'score.striker': tempStriker,
      'score.nonStriker': tempNonStriker,
      'score.bowler': tempBowler,
      updatedAt: serverTimestamp() 
    });
    setSelecting(false);
  };

  const handleStatusChange = async (status: Match['status']) => {
    await updateDoc(doc(db, 'matches', matchId), { status, updatedAt: serverTimestamp() });
  };

  const shareMatch = () => {
    const url = `${window.location.origin}/live/${matchId}`;
    navigator.clipboard.writeText(url);
    alert('Live link copied to clipboard! Share it with others.');
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto', gap: '1.5rem', display: 'flex', flexDirection: 'column' }}>
      {/* Score Header */}
      <div className="glass" style={{ padding: '2rem', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '0.5rem' }}>
          <button onClick={shareMatch} className="secondary-btn" style={{ padding: '0.5rem', borderRadius: '50%' }}><Share2 size={18} /></button>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.875rem', padding: '0.25rem 0.75rem', borderRadius: '20px', background: match.status === 'live' ? 'var(--accent-danger)' : 'var(--surface-color)', color: 'white', textTransform: 'uppercase', fontWeight: 700 }}>
            {match.status}
          </span>
        </div>

        <h2 style={{ fontSize: '3.5rem', margin: '1rem 0', fontWeight: 800 }}>
          {match.score.runs} / {match.score.wickets}
        </h2>
        
        <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)' }}>
          {match.score.battingTeam === match.teamA.id ? match.teamA.name : match.teamB.name}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1.5rem' }}>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{match.score.overs}.{match.score.balls}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Overs</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{((match.score.runs / (match.score.overs * 6 + match.score.balls)) * 6 || 0).toFixed(2)}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Run Rate</div>
          </div>
        </div>

        {match.status === 'live' && (
          <div style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
            <div style={{ textAlign: 'left' }}>
               <div style={{ fontSize: '0.65rem', color: 'var(--ps-accent)', fontWeight: 800 }}>ON STRIKE</div>
               <div style={{ fontWeight: 900, color: 'white' }}>{match.score.striker?.split(' (')[0]}*</div>
               <div style={{ fontSize: '0.65rem', color: '#64748b' }}>{match.score.nonStriker?.split(' (')[0]}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
               <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 800 }}>BOWLER</div>
               <div style={{ fontWeight: 900, color: 'white' }}>{match.score.bowler?.split(' (')[0]}</div>
            </div>
          </div>
        )}
      </div>

      {/* Control Panel */}
      {match.status === 'pending' && !selecting && (
        <button onClick={() => setSelecting(true)} style={{ padding: '1.5rem', fontSize: '1.25rem', background: 'var(--ps-accent)', color: 'black', fontWeight: 900 }}>
          START MATCH
        </button>
      )}

      {selecting && (
        <div className="glass animate-slide-up" style={{ padding: '1.5rem' }}>
           <h3 style={{ fontSize: '0.75rem', letterSpacing: '2px', color: 'var(--ps-accent)', marginBottom: '1.5rem' }}>SELECT OPENING LINEUP</h3>
           
           <div style={{ marginBottom: '1.5rem' }}>
             <label style={{ fontSize: '0.6rem', color: '#64748b', fontWeight: 800 }}>STRIKER</label>
             <select value={tempStriker} onChange={e => setTempStriker(e.target.value)} className="ps-select">
                <option value="">CHOOSE BATSMAN</option>
                {battingTeam.players.map((p, i) => <option key={i} value={p}>{p}</option>)}
             </select>
           </div>

           <div style={{ marginBottom: '1.5rem' }}>
             <label style={{ fontSize: '0.6rem', color: '#64748b', fontWeight: 800 }}>NON-STRIKER</label>
             <select value={tempNonStriker} onChange={e => setTempNonStriker(e.target.value)} className="ps-select">
                <option value="">CHOOSE BATSMAN</option>
                {battingTeam.players.map((p, i) => <option key={i} value={p}>{p}</option>)}
             </select>
           </div>

           <div style={{ marginBottom: '2rem' }}>
             <label style={{ fontSize: '0.6rem', color: '#64748b', fontWeight: 800 }}>OPENING BOWLER</label>
             <select value={tempBowler} onChange={e => setTempBowler(e.target.value)} className="ps-select">
                <option value="">CHOOSE BOWLER</option>
                {bowlingTeam.players.map((p, i) => <option key={i} value={p}>{p}</option>)}
             </select>
           </div>

           <button onClick={handleStartMatch} className="ps-launch-btn">CONFIRM & COMMENCE</button>
           <button onClick={() => setSelecting(false)} className="cancel-link">CANCEL</button>
        </div>
      )}

      {match.status === 'live' && (
        <div className="glass" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
            {[0, 1, 2, 3, 4, 6].map(run => (
              <button key={run} onClick={() => addEvent('run', run)} style={{ padding: '1.25rem', fontSize: '1.5rem', background: run >= 4 ? 'var(--accent-secondary)' : 'var(--surface-color)', border: '1px solid var(--glass-border)' }}>
                {run}
              </button>
            ))}
            <button onClick={() => addEvent('wicket')} style={{ padding: '1.25rem', fontSize: '1.1rem', background: 'var(--accent-danger)' }}>
              WKT
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
            <button onClick={() => addEvent('wide')} className="secondary-btn" style={{ padding: '1rem' }}>WIDE</button>
            <button onClick={() => addEvent('noball')} className="secondary-btn" style={{ padding: '1rem' }}>NO BALL</button>
          </div>

          <div style={{ marginTop: '1rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
             <button onClick={() => handleStatusChange('finished')} style={{ width: '100%', background: 'none', border: '1px solid var(--accent-danger)', color: 'var(--accent-danger)' }}>
                End Match
             </button>
          </div>
        </div>
      )}

      {match.status === 'finished' && (
        <div className="glass" style={{ padding: '2rem', textAlign: 'center' }}>
          <h3 style={{ color: 'var(--accent-success)' }}>Match Finished</h3>
          <button onClick={onEndMatch} className="secondary-btn" style={{ marginTop: '1rem' }}>Return to Dashboard</button>
        </div>
      )}

      <style>{`
        .ps-select {
          width: 100%;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          color: white;
          padding: 1rem;
          border-radius: 4px;
          font-weight: 700;
          margin-top: 0.5rem;
          outline: none;
        }
        .ps-select option { background: #0f172a; }
        
        .ps-launch-btn {
          width: 100%;
          padding: 1.25rem;
          background: var(--ps-accent);
          color: black;
          border: none;
          font-weight: 950;
          letter-spacing: 1px;
          cursor: pointer;
          transition: 0.2s;
        }
        .ps-launch-btn:hover { background: #4ade80; box-shadow: 0 0 20px rgba(34, 197, 94, 0.4); }
        .cancel-link { margin-top: 1rem; background: none; border: none; color: #475569; width: 100%; font-weight: 800; cursor: pointer; }
      `}</style>
    </div>
  );
};
