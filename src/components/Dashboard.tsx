import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createTeam, getMyTeams, createMatch, getMyMatches } from '../services/db';
import { Team, Match } from '../services/firebase';
import { Users, Trophy, Play, Plus, Clock, Shuffle, Info, UserPlus, Sword, Shield, ArrowLeft, ArrowRight, X, User, Crown, Target, Star, Swords, Edit3, Hand, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DraftPlayer {
  name: string;
  role: 'bat' | 'bowl' | 'all' | 'wk' | 'none';
  isCaptain: boolean;
}

export const Dashboard: React.FC<{ onStartMatch: (id: string) => void }> = ({ onStartMatch }) => {
  const { user } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [view, setView] = useState<'new' | 'history'>('new');

  // Quick Match State
  const [team1Name, setTeam1Name] = useState('TEAM ALPHA');
  const [team2Name, setTeam2Name] = useState('TEAM BETA');
  const [playerInput, setPlayerInput] = useState('');
  const [inputRole, setInputRole] = useState<DraftPlayer['role']>('bat');
  const [inputIsCaptain, setInputIsCaptain] = useState(false);

  const [unassignedPlayers, setUnassignedPlayers] = useState<DraftPlayer[]>([]);
  const [team1Players, setTeam1Players] = useState<DraftPlayer[]>([]);
  const [team2Players, setTeam2Players] = useState<DraftPlayer[]>([]);

  // Drafting State
  const [turn, setTurn] = useState<'team1' | 'team2' | null>(null);
  const [pickOrder, setPickOrder] = useState<'alternating' | 'manual'>('manual');

  // Toss State
  const [showToss, setShowToss] = useState(false);
  const [tossing, setTossing] = useState(false);
  const [tossResult, setTossResult] = useState<{ winner: 'team1' | 'team2', decision: 'bat' | 'bowl' } | null>(null);
  const [tossSelection, setTossSelection] = useState<'HEADS' | 'TAILS' | null>(null);
  const [matchPreparing, setMatchPreparing] = useState<{ id: string, step: 1 | 2 } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Match Config
  const [totalOvers, setTotalOvers] = useState(20);
  const [maxOverPerBowler, setMaxOverPerBowler] = useState(4);
  const [targetSquadSize, setTargetSquadSize] = useState(11);

  const navigate = useNavigate();

  const isLocked = !!(showSettings || showToss || matchPreparing);

  useEffect(() => {
    if (user) {
      getMyMatches(user.uid).then(setMatches).catch(e => console.log('Query error:', e));
    }
  }, [user]);

  const addUnassigned = () => {
    if (!playerInput.trim()) return;
    setUnassignedPlayers([...unassignedPlayers, {
      name: playerInput.trim().toUpperCase(),
      role: inputRole,
      isCaptain: inputIsCaptain
    }]);
    setPlayerInput('');
    setInputRole('bat');
    setInputIsCaptain(false);
  };

  const assignPlayer = (index: number, teamNum: 1 | 2) => {
    const p = unassignedPlayers[index];
    const currentSquad = teamNum === 1 ? team1Players : team2Players;

    // Validation for Captain and WK
    if (p.isCaptain && currentSquad.some(x => x.isCaptain)) {
      alert(`TEAM ${teamNum === 1 ? team1Name : team2Name} ALREADY HAS A CAPTAIN!`);
      return;
    }
    if (p.role === 'wk' && currentSquad.some(x => x.role === 'wk')) {
      alert(`TEAM ${teamNum === 1 ? team1Name : team2Name} ALREADY HAS A WICKET KEEPER!`);
      return;
    }

    if (teamNum === 1) {
      setTeam1Players([...team1Players, p]);
      if (pickOrder === 'alternating') setTurn('team2');
    } else {
      setTeam2Players([...team2Players, p]);
      if (pickOrder === 'alternating') setTurn('team1');
    }
    setUnassignedPlayers(unassignedPlayers.filter((_, i) => i !== index));
  };

  const moveToUnassigned = (team: 1 | 2, index: number) => {
    const player = team === 1 ? team1Players[index] : team2Players[index];
    setUnassignedPlayers([...unassignedPlayers, player]);
    if (team === 1) {
      setTeam1Players(team1Players.filter((_, i) => i !== index));
    } else {
      setTeam2Players(team2Players.filter((_, i) => i !== index));
    }
  };

  const toggleRole = (team: 1 | 2, index: number) => {
    const roles: DraftPlayer['role'][] = ['none', 'bat', 'bowl', 'all'];
    const setter = team === 1 ? setTeam1Players : setTeam2Players;
    const players = team === 1 ? team1Players : team2Players;

    const current = players[index].role;
    const next = roles[(roles.indexOf(current) + 1) % roles.length];

    setter(players.map((p, i) => i === index ? { ...p, role: next } : p));
  };

  const toggleCaptain = (team: 1 | 2, index: number) => {
    const setter = team === 1 ? setTeam1Players : setTeam2Players;
    const players = team === 1 ? team1Players : team2Players;

    // Set all others to false first (only one captain per team)
    setter(players.map((p, i) => ({ ...p, isCaptain: i === index ? !p.isCaptain : false })));
  };

  const shuffleSquads = () => {
    const all = [...team1Players, ...team2Players, ...unassignedPlayers];
    if (all.length < 2) return;
    const shuffled = all.sort(() => Math.random() - 0.5);
    const half = Math.ceil(shuffled.length / 2);
    setTeam1Players(shuffled.slice(0, half));
    setTeam2Players(shuffled.slice(half));
    setUnassignedPlayers([]);
  };

  const performToss = (selection: 'HEADS' | 'TAILS') => {
    setTossSelection(selection);
    setTossing(true);
    setShowToss(true);

    // Simulate flip animation delay
    setTimeout(() => {
      const isHeads = Math.random() > 0.5;
      const won = (isHeads && selection === 'HEADS') || (!isHeads && selection === 'TAILS');

      // If controller 1 (home) wins or loses based on random result
      const winner = won ? 'team1' : 'team2';

      setTossResult({ winner, decision: 'bat' });
      setTossing(false);
    }, 2500);
  };

  const finalizeMatchStart = async () => {
    if (!user || !tossResult) return;

    try {
      const mapPlayer = (p: DraftPlayer) => `${p.name}${p.isCaptain ? ' (C)' : ''}${p.role !== 'none' ? ` (${p.role.toUpperCase()})` : ''}`;

      const teamA: Team = { id: 't1', name: team1Name, players: team1Players.map(mapPlayer), createdBy: user.uid };
      const teamB: Team = { id: 't2', name: team2Name, players: team2Players.map(mapPlayer), createdBy: user.uid };

      const tossWinnerId = tossResult.winner === 'team1' ? 't1' : 't2';
      const matchDoc = await createMatch(teamA, teamB, user.uid, tossWinnerId, tossResult.decision, {
        totalOvers,
        maxOverPerBowler,
        playersPerTeam: targetSquadSize
      });
      
      // Stage 1: Team 1 Lineup (3 seconds)
      setMatchPreparing({ id: matchDoc.id, step: 1 });
      
      setTimeout(() => {
        // Stage 2: Team 2 Lineup (3 seconds)
        setMatchPreparing({ id: matchDoc.id, step: 2 });
        
        setTimeout(() => {
          onStartMatch(matchDoc.id);
        }, 3000);
      }, 3000);
    } catch (error) {
      console.error("FAILED TO START MATCH:", error);
      alert("CRITICAL ERROR: Failed to create match in database. Please ensure Firestore is enabled in your Firebase Console and project permissions are set.");
    }
  };

  const RoleIcon = ({ role }: { role: DraftPlayer['role'] }) => {
    if (role === 'bat') return <Swords size={14} style={{ color: '#fbbf24' }} />;
    if (role === 'bowl') return <Target size={14} style={{ color: '#60a5fa' }} />;
    if (role === 'all') return <Zap size={14} style={{ color: '#a78bfa' }} />;
    if (role === 'wk') return <Hand size={14} style={{ color: '#ec4899' }} />;
    return null;
  };

  if (matchPreparing) {
    const isTeam1 = matchPreparing.step === 1;
    const currentName = isTeam1 ? team1Name : team2Name;
    const currentPlayers = isTeam1 ? team1Players : team2Players;
    const opponentName = isTeam1 ? team2Name : team1Name;

    return (
      <div className="loading-screen animate-fade-in" style={{ padding: '2rem' }}>
        <div className="preview-container lineup-centered">
          <div className="loading-header" style={{ marginBottom: '1rem' }}>PLAYING XI</div>
          <div className="match-meta">MATCH {isTeam1 ? 'HOME SQUAD' : 'AWAY SQUAD'} AGAINST {opponentName}</div>

          <div className="lineup-template animate-slide-up">
            <div className="template-header">
              <div className="t-col-num">#</div>
              <div className="t-col-name">PLAYER NAME</div>
              <div className="t-col-role">ROLE</div>
            </div>

            <div className="template-body scrollbar-hide">
              {currentPlayers.map((p, i) => (
                <div key={i} className="template-row" style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className="row-id-bar"></div>
                  <div className="row-num">{i + 1}</div>
                  <div className="row-name">
                    {p.name} {p.isCaptain && <span className="cap-tag">C</span>}
                  </div>
                  <div className="row-role-icon">
                    {p.role === 'bat' && <Swords size={20} color="#fbbf24" />}
                    {p.role === 'bowl' && <Target size={20} color="#60a5fa" />}
                    {p.role === 'all' && <Zap size={20} color="#a78bfa" />}
                    {p.role === 'wk' && <Hand size={20} color="#ec4899" />}
                    {p.role === 'none' && <User size={18} color="#475569" />}
                  </div>
                </div>
              ))}
              {currentPlayers.length === 0 && <div className="pro-empty">ROSTER NOT DEFINED</div>}
            </div>
          </div>

          <div className="loading-footer" style={{ marginTop: '2rem' }}>
            <div className="loading-text">PREPARING NEXT TEAM...</div>
            <div className="progress-bar">
              <div className="progress-fill" key={matchPreparing.step} style={{ animationDuration: '3s' }}></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ padding: '1rem', maxWidth: '1440px', margin: '0 auto' }}>

      {/* View Switcher */}
      <div className="glass" style={{ display: 'flex', padding: '0.4rem', marginBottom: '4rem', gap: '0.5rem', maxWidth: '300px', margin: '0 auto 4rem auto' }}>
        <button onClick={() => setView('new')} style={{ flex: 1, padding: '0.5rem', background: view === 'new' ? 'var(--accent-primary)' : 'transparent', color: view === 'new' ? 'white' : 'var(--text-secondary)', border: 'none', fontWeight: 900 }}>MATCH SETUP</button>
        <button onClick={() => setView('history')} style={{ flex: 1, padding: '0.5rem', background: view === 'history' ? 'var(--accent-primary)' : 'transparent', color: view === 'history' ? 'white' : 'var(--text-secondary)', border: 'none', fontWeight: 900 }}>ARCHIVES</button>
      </div>

      {view === 'new' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

          {/* Header Team Selection */}
          <div className="broadcast-header">
            <div className={`broadcast-team-box ${turn === 'team1' ? 'active-pulse' : ''} ${isLocked ? 'locked' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <input
                  value={team1Name}
                  onChange={e => setTeam1Name(e.target.value.toUpperCase())}
                  className="broadcast-input"
                  disabled={isLocked}
                />
                {!isLocked && <Edit3 size={16} className="edit-hint" />}
              </div>
              {turn === 'team1' && !isLocked && <div className="now-picking">PLAYER 1 PICKING</div>}
            </div>

            <div className="verses-divider">
              <div className="v-line"></div>
              <div className="v-text">VS</div>
              <div className="v-line"></div>
            </div>

            <div className={`broadcast-team-box ${turn === 'team2' ? 'active-pulse' : ''} ${isLocked ? 'locked' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <input
                  value={team2Name}
                  onChange={e => setTeam2Name(e.target.value.toUpperCase())}
                  className="broadcast-input"
                  disabled={isLocked}
                />
                {!isLocked && <Edit3 size={16} className="edit-hint" />}
              </div>
              {turn === 'team2' && !isLocked && <div className="now-picking">PLAYER 2 PICKING</div>}
            </div>
          </div>

          <div className="lobby-grid">

            {/* Team 1 Panel */}
            <div className={`ps-panel squad-panel animate-fade-in ${turn === 'team1' && !isLocked ? 'glow-active' : ''} ${isLocked ? 'locked' : ''}`}>
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="btn-hint wide home-hint">HOME</div>
                  <span className="panel-title">SQUAD ROSTER</span>
                </div>
                <span className="count-badge">{team1Players.length} / {targetSquadSize}</span>
              </div>
              <div className="player-list-scroll scrollbar-hide">
                {team1Players.map((p, i) => (
                  <div key={i} className={`player-row-item animate-scale-in ${isLocked ? 'readonly' : ''}`} onClick={() => !isLocked && moveToUnassigned(1, i)}>
                    <span className="jersey-num">{i + 1}</span>
                    <span className="p-name">{p.name}</span>
                    {!isLocked && (
                      <div className="pro-row-actions">
                        <button onClick={(e) => { e.stopPropagation(); toggleCaptain(1, i); }} className={`action-mini ${p.isCaptain ? 'cap-active' : ''}`}><Crown size={14} /></button>
                        <button onClick={(e) => { e.stopPropagation(); toggleRole(1, i); }} className="action-mini">
                          {p.role === 'none' ? <Plus size={14} /> : <RoleIcon role={p.role} />}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {team1Players.length === 0 && <div className="pro-empty">SQUAD VACANT</div>}
              </div>
            </div>

            <div className={`central-hub ${isLocked ? 'hub-locked' : ''}`}>
              <div className="ps-panel market-card">
                <div className="market-header">
                  <span className="market-title">FREE AGENT POOL</span>
                  <div className="btn-hint" style={{ color: '#fbbf24', marginLeft: 'auto' }}>△</div>
                </div>

                <div className="market-input-area">
                  <div className="ps-input-row">
                    <input
                      value={playerInput}
                      onChange={e => setPlayerInput(e.target.value)}
                      onKeyPress={e => e.key === 'Enter' && !isLocked && addUnassigned()}
                      placeholder={isLocked ? "MARKET CLOSED" : "SIGN NEW AGENT..."}
                      className="ps-input"
                      disabled={isLocked}
                    />
                    <button onClick={addUnassigned} className="ps-btn-add" disabled={isLocked}>
                      <span className="btn-hint">X</span>
                      ENLIST
                    </button>
                  </div>

                  {!isLocked && (
                    <div className="role-selector-row">
                      <button onClick={() => setInputRole('bat')} className={`role-chip ${inputRole === 'bat' ? 'active' : ''}`}><Swords size={14} /> BAT</button>
                      <button onClick={() => setInputRole('bowl')} className={`role-chip ${inputRole === 'bowl' ? 'active' : ''}`}><Target size={14} /> BOWL</button>
                      <button onClick={() => setInputRole('all')} className={`role-chip ${inputRole === 'all' ? 'active' : ''}`}><Star size={14} /> ALL</button>
                      <button onClick={() => setInputRole('wk')} className={`role-chip ${inputRole === 'wk' ? 'active' : ''}`}><Shield size={14} /> WK</button>
                      <div className="divider-v"></div>
                      <button onClick={() => setInputIsCaptain(!inputIsCaptain)} className={`role-chip cap-chip ${inputIsCaptain ? 'active' : ''}`}><Crown size={14} /> C</button>
                    </div>
                  )}
                </div>

                <div className="pool-grid scrollbar-hide">
                  {unassignedPlayers.length === 0 && <div className="pool-empty">POOL IS EMPTY</div>}
                  {unassignedPlayers.map((p, i) => (
                    <div key={i} className={`pool-card animate-scale-in ${isLocked ? 'pool-locked' : ''}`}>
                      <span className="p-name">{p.name}</span>
                      <div className="card-actions">
                        <button onClick={() => !isLocked && assignPlayer(i, 1)} className="ps-btn-pick left" disabled={isLocked}>
                          <span className="btn-hint">☐</span>
                          TEAM A
                        </button>
                        <button onClick={() => !isLocked && assignPlayer(i, 2)} className="ps-btn-pick right" disabled={isLocked}>
                          TEAM B
                          <span className="btn-hint" style={{ marginRight: 0, marginLeft: '8px' }}>O</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {!showToss && !showSettings ? (
                <div className="launch-btn-container animate-fade-in">
                  <button onClick={() => setShowSettings(true)} disabled={team1Players.length === 0 || team2Players.length === 0} className="ps-launch-btn">INITIALIZE MATCH</button>
                  <button onClick={shuffleSquads} className="secondary-btn pro-shuffle-btn" style={{ width: '100%', marginTop: '1rem', border: 'none', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}><Shuffle size={18} /> RANDOMIZE SQUADS</button>
                </div>
              ) : showSettings ? (
                <div className="ps-panel toss-card animate-fade-in">
                  <div className="toss-title">MATCH CONFIGURATION</div>
                  <div className="settings-grid">
                    <div className="setting-item">
                      <label>SQUAD SIZE</label>
                      <input type="number" value={targetSquadSize} onChange={e => setTargetSquadSize(parseInt(e.target.value))} className="ps-input centered" />
                    </div>
                    <div className="setting-item">
                      <label>MATCH OVERS</label>
                      <input type="number" value={totalOvers} onChange={e => {
                        const val = parseInt(e.target.value);
                        setTotalOvers(val);
                        setMaxOverPerBowler(Math.ceil(val / 5));
                      }} className="ps-input centered" />
                    </div>
                    <div className="setting-item">
                      <label>BOWLER LIMIT</label>
                      <input type="number" value={maxOverPerBowler} onChange={e => setMaxOverPerBowler(parseInt(e.target.value))} className="ps-input centered" />
                    </div>
                  </div>
                  <button onClick={() => { setShowSettings(false); setShowToss(true); }} className="ps-launch-btn" style={{ marginTop: '2rem' }}>CONFIRM RULES</button>
                  <button onClick={() => setShowSettings(false)} className="cancel-link">EDIT ROSTERS</button>
                </div>
              ) : (
                <div className="toss-card animate-fade-in">
                  {!tossResult && !tossing ? (
                    <>
                      <div className="toss-title">CALL THE TOSS</div>
                      <div className="toss-winner" style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>HOME SQUAD TO CHOOSE</div>
                      <div className="decision-grid">
                        <button onClick={() => performToss('HEADS')} className="ps-choice-btn">HEADS</button>
                        <button onClick={() => performToss('TAILS')} className="ps-choice-btn">TAILS</button>
                      </div>
                    </>
                  ) : tossing ? (
                    <div className="coin-container">
                      <div className="coin-flip">
                        <div className="coin-front">H</div>
                        <div className="coin-back">T</div>
                      </div>
                      <div className="toss-title" style={{ marginTop: '2rem' }}>FLIPPING...</div>
                    </div>
                  ) : (
                    <>
                      <div className="toss-title">COIN TOSS RESULTS</div>
                      <div className="toss-winner">{tossResult?.winner === 'team1' ? team1Name : team2Name}</div>
                      <div className="decision-grid">
                        <button onClick={() => setTossResult(prev => ({ ...prev!, decision: 'bat' }))} className={`ps-choice-btn ${tossResult?.decision === 'bat' ? 'active' : ''}`}>ELECT TO BAT</button>
                        <button onClick={() => setTossResult(prev => ({ ...prev!, decision: 'bowl' }))} className={`ps-choice-btn ${tossResult?.decision === 'bowl' ? 'active' : ''}`}>ELECT TO BOWL</button>
                      </div>
                      <button onClick={finalizeMatchStart} className="ps-launch-btn">BEGIN GAME</button>
                    </>
                  )}
                  <button onClick={() => { setShowToss(false); setTossResult(null); }} style={{ marginTop: '2rem', background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: 800 }}>RETURN TO LOBBY</button>
                </div>
              )}
            </div>

            {/* Team 2 Panel */}
            <div className={`ps-panel squad-panel animate-fade-in ${turn === 'team2' && !isLocked ? 'glow-active' : ''} ${isLocked ? 'locked' : ''}`}>
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="btn-hint wide away-hint">AWAY</div>
                  <span className="panel-title">SQUAD ROSTER</span>
                </div>
                <span className="count-badge">{team2Players.length} / {targetSquadSize}</span>
              </div>
              <div className="player-list-scroll scrollbar-hide">
                {team2Players.map((p, i) => (
                  <div key={i} className={`player-row-item animate-scale-in ${isLocked ? 'readonly' : ''}`} onClick={() => !isLocked && moveToUnassigned(2, i)}>
                    <span className="jersey-num">{i + 1}</span>
                    <span className="p-name">{p.name}</span>
                    {!isLocked && (
                      <div className="pro-row-actions">
                        <button onClick={(e) => { e.stopPropagation(); toggleCaptain(2, i); }} className={`action-mini ${p.isCaptain ? 'cap-active' : ''}`}><Crown size={14} /></button>
                        <button onClick={(e) => { e.stopPropagation(); toggleRole(2, i); }} className="action-mini">
                          {p.role === 'none' ? <Plus size={14} /> : <RoleIcon role={p.role} />}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {team2Players.length === 0 && <div className="pro-empty">SQUAD VACANT</div>}
              </div>
            </div>

          </div>

        </div>
      ) : (
        <div className="glass history-box animate-fade-in">
          <h3 className="section-title" style={{ fontSize: '1rem', letterSpacing: '4px', fontWeight: 950 }}><Clock size={24} /> ENCOUNTER LOGS</h3>
          {/* ... history items ... */}
          {matches.map(m => (
            <div key={m.id} className="history-item" onClick={() => navigate(`/match/${m.id}`)}>
              {m.teamA.name} VS {m.teamB.name} - {m.score.runs}/{m.score.wickets}
            </div>
          ))}
        </div>
      )}

      <style>{`
        :root {
          --ps-bg: #020617;
          --ps-surface: rgba(7, 10, 25, 0.85);
          --ps-accent: #22c55e;
          --ps-accent-dim: rgba(34, 197, 94, 0.15);
          --ps-accent-glow: rgba(34, 197, 94, 0.5);
          --ps-danger: #ef4444;
          --ps-gold: #fbbf24;
          --glass-border: rgba(255, 255, 255, 0.12);
        }

        .btn-hint { 
          display: inline-flex; 
          align-items: center; 
          justify-content: center;
          width: 18px; 
          height: 18px; 
          border-radius: 50%; 
          border: 1.5px solid currentColor;
          font-size: 0.6rem;
          font-weight: 950;
          margin-right: 8px;
          flex-shrink: 0;
        }

        .btn-hint.wide { 
          width: auto; 
          padding: 0 8px; 
          border-radius: 4px;
          min-width: 44px;
          border-width: 2px;
        }

        .home-hint { border-color: #3b82f6; color: #3b82f6; }
        .away-hint { border-color: #ef4444; color: #ef4444; }

        .cap-tag { 
          color: var(--ps-accent); 
          margin-left: 0.5rem; 
          font-size: 0.9rem; 
          font-weight: 950;
          border: 1.5px solid var(--ps-accent);
          padding: 0 4px;
          border-radius: 2px;
          line-height: 1;
        }

        .ps-panel {
          position: relative;
          background: linear-gradient(135deg, var(--ps-surface), rgba(15, 23, 42, 0.4));
          border: 1.5px solid var(--glass-border);
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .ps-panel.glow-active {
          border-color: var(--ps-accent);
          box-shadow: 0 0 40px var(--ps-accent-dim), inset 0 0 20px var(--ps-accent-dim);
          transform: translateY(-4px);
        }

        .ps-panel.glow-active::after {
          content: "";
          position: absolute;
          inset: -1px;
          background: linear-gradient(90deg, var(--ps-accent), transparent, var(--ps-accent));
          opacity: 0.2;
          pointer-events: none;
        }

        .broadcast-header { 
          display: grid; 
          grid-template-columns: 1fr auto 1fr; 
          gap: 3rem; 
          align-items: center; 
          margin-bottom: 3rem;
          perspective: 1000px;
        }

        .broadcast-team-box { 
          background: var(--ps-surface); 
          border: 1px solid var(--glass-border);
          padding: 1.2rem; 
          border-radius: 4px;
          backdrop-filter: blur(20px);
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          text-align: center;
          position: relative;
          skew: -10deg;
          clip-path: polygon(5% 0%, 100% 0%, 95% 100%, 0% 100%);
        }

        .broadcast-input:focus { outline: none; color: var(--ps-accent); }
        .edit-hint { color: #475569; opacity: 0.5; transition: 0.2s; }
        .broadcast-team-box:hover .edit-hint { opacity: 1; color: var(--ps-accent); }

        .broadcast-team-box.active-pulse { 
          border-color: var(--ps-accent); 
          box-shadow: 0 0 40px rgba(34, 197, 94, 0.15), inset 0 0 20px rgba(34, 197, 94, 0.1);
          transform: scale(1.05) translateZ(20px);
        }

        .team-meta { 
          font-size: 0.65rem; 
          letter-spacing: 5px; 
          color: var(--ps-accent); 
          font-weight: 900; 
          margin-bottom: 0.5rem;
          text-transform: uppercase;
        }

        .broadcast-input { 
          background: transparent; 
          border: none; 
          font-size: 1.8rem; 
          font-weight: 950; 
          color: white; 
          width: 100%; 
          text-align: center; 
          letter-spacing: -1px;
          font-style: italic;
          text-transform: uppercase;
        }

        .now-picking { 
          position: absolute; 
          top: 0; 
          left: 0; 
          right: 0; 
          background: var(--ps-accent); 
          color: black; 
          font-weight: 900; 
          font-size: 0.7rem; 
          padding: 4px 0; 
          letter-spacing: 3px;
          transform: translateY(-50%);
        }

        .verses-divider { position: relative; display: flex; justify-content: center; }
        .v-text { 
          font-size: 2rem; 
          font-weight: 950; 
          font-style: italic; 
          color: white; 
          opacity: 0.1;
          letter-spacing: -3px;
        }

        .lobby-grid {
          display: grid;
          grid-template-columns: 1fr 1.5fr 1fr;
          gap: 2rem;
          padding: 0 2rem;
        }

        .squad-panel {
          background: var(--ps-surface);
          border: 1px solid var(--glass-border);
          min-height: 700px;
          border-radius: 4px;
          display: flex;
          flex-direction: column;
        }

        .panel-header {
          padding: 1.5rem;
          background: rgba(255,255,255,0.02);
          border-bottom: 1px solid var(--glass-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .panel-title { font-weight: 900; font-size: 0.8rem; letter-spacing: 2px; color: #64748b; }
        .count-badge { background: #1e293b; color: white; padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: 900; }

        .player-list-scroll {
          flex: 1;
          overflow-y: auto;
          padding: 1rem;
        }

        .player-row-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 1rem;
          background: rgba(255,255,255,0.01);
          border: 1px solid transparent;
          margin-bottom: 0.4rem;
          transition: 0.2s;
          cursor: pointer;
        }

        .player-row-item:hover {
          background: rgba(255,255,255,0.03);
          border-color: rgba(255,255,255,0.1);
        }

        .jersey-num { font-size: 1rem; font-weight: 900; color: #334155; width: 25px; font-style: italic; }
        .p-name { font-weight: 900; font-size: 0.95rem; color: white; flex: 1; letter-spacing: 0.5px; }

        /* Central Hub */
        .central-hub { display: flex; flex-direction: column; gap: 2rem; }
        
        .market-card {
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(2, 6, 23, 0.95));
          border: 1px solid var(--glass-border);
          border-radius: 4px;
          overflow: hidden;
          box-shadow: 0 40px 100px rgba(0,0,0,0.5);
        }

        .market-header {
          padding: 1.5rem;
          background: rgba(34, 197, 94, 0.1);
          border-bottom: 1px solid rgba(34, 197, 94, 0.2);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .market-title { font-weight: 900; font-size: 1rem; letter-spacing: 4px; color: var(--ps-accent); }

        .market-input-box {
          padding: 1.2rem;
          display: flex;
          gap: 0.75rem;
        }

        .ps-input {
          flex: 1;
          background: #0f172a;
          border: 1px solid #334155;
          padding: 0.8rem 1.2rem;
          color: white;
          font-weight: 800;
          font-size: 0.9rem;
          text-transform: uppercase;
        }

        .ps-btn-add {
          background: var(--ps-accent);
          color: black;
          border: none;
          padding: 0 1.5rem;
          font-weight: 900;
          font-size: 0.8rem;
          clip-path: polygon(15% 0%, 100% 0%, 85% 100%, 0% 100%);
          transition: 0.2s;
        }

        .ps-btn-add:hover { transform: scale(1.05) skew(-10deg); box-shadow: 0 0 20px var(--ps-accent); }

        .pool-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.75rem;
          padding: 0 1.5rem 1.5rem 1.5rem;
          max-height: 450px;
          overflow-y: auto;
        }

        .pool-card {
          background: rgba(255,255,255,0.02);
          border-left: 4px solid #334155;
          padding: 1rem 1.2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          transition: 0.3s;
        }

        .pool-card:hover { 
          background: var(--ps-accent-dim); 
          border-left-color: var(--ps-accent);
          transform: translateX(5px);
        }

        .ps-btn-pick {
          background: #1e293b;
          color: white;
          border: 1px solid #334155;
          padding: 0.8rem 1.5rem;
          font-weight: 900;
          font-size: 0.75rem;
          letter-spacing: 2px;
          transition: 0.2s;
          clip-path: polygon(10% 0%, 100% 0%, 90% 100%, 0% 100%);
        }

        .ps-btn-pick:hover { background: white; color: black; }
        .ps-btn-pick.left:hover { background: var(--ps-accent); color: black; }
        .ps-btn-pick.right:hover { background: var(--ps-accent); color: black; }

        .launch-btn-container { padding: 0 1rem; }
        .ps-launch-btn {
          width: 100%;
          background: var(--ps-accent);
          color: black;
          padding: 1.2rem;
          font-weight: 950;
          font-size: 1.1rem;
          font-style: italic;
          border: none;
          clip-path: polygon(5% 0%, 100% 0%, 95% 100%, 0% 100%);
          box-shadow: 0 10px 40px rgba(34, 197, 94, 0.3);
          transition: 0.3s;
          cursor: pointer;
        }

        .ps-launch-btn:hover:not(:disabled) { transform: translateY(-5px) scale(1.02); box-shadow: 0 20px 60px rgba(34, 197, 94, 0.4); }
        .ps-launch-btn:disabled { opacity: 0.3; filter: grayscale(1); cursor: not-allowed; }

        .toss-card {
           background: linear-gradient(rgba(34, 197, 94, 0.1), transparent);
           border: 1px solid var(--ps-accent);
           padding: 2rem 1.5rem;
           text-align: center;
        }

        .toss-title { font-weight: 900; font-size: 0.75rem; letter-spacing: 5px; color: var(--ps-accent); margin-bottom: 1.5rem; }
        .toss-winner { font-size: 1.8rem; font-weight: 950; font-style: italic; color: white; line-height: 1; margin-bottom: 2rem; }

        .decision-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 2rem; }
        .ps-choice-btn {
          background: #0f172a;
          border: 1px solid #334155;
          color: white;
          padding: 1rem;
          font-weight: 900;
          font-size: 0.85rem;
          letter-spacing: 2px;
          transition: 0.3s;
          clip-path: polygon(10% 0%, 100% 0%, 90% 100%, 0% 100%);
        }

        .ps-choice-btn.active { background: var(--ps-accent); color: black; border: none; box-shadow: 0 0 30px rgba(34, 197, 94, 0.4); }

        .coin-container { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 200px; }
        .coin-flip { 
          width: 80px; 
          height: 80px; 
          background: #fbbf24; 
          border-radius: 50%; 
          position: relative; 
          transform-style: preserve-3d;
          animation: spin 0.4s linear infinite;
          box-shadow: 0 0 40px rgba(251, 191, 36, 0.4);
        }
        .coin-front, .coin-back { 
          position: absolute; 
          width: 100%; 
          height: 100%; 
          backface-visibility: hidden; 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          font-weight: 950; 
          font-size: 2rem; 
          color: rgba(0,0,0,0.5);
          border: 4px solid rgba(255,255,255,0.3);
          border-radius: 50%;
        }
        .coin-back { transform: rotateY(180deg); }
        
        @keyframes spin { 
          from { transform: rotateY(0deg); } 
          to { transform: rotateY(360deg); } 
        }

        .loading-screen { 
          position: fixed; 
          inset: 0; 
          background: #020617; 
          z-index: 1000; 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          padding: 4rem;
        }
        .lineup-centered { max-width: 600px; margin: 0 auto; text-align: center; }
        .match-meta { font-size: 0.7rem; font-weight: 800; color: #475569; letter-spacing: 2px; margin-bottom: 2rem; }
        
        .lineup-template { 
          background: #0f172a; 
          border: 1px solid var(--glass-border);
          box-shadow: 0 40px 100px rgba(0,0,0,0.8);
          overflow: hidden;
          text-align: left;
        }

        .template-header {
           display: grid;
           grid-template-columns: 60px 1fr 80px;
           padding: 1rem;
           background: rgba(255,255,255,0.05);
           font-size: 0.65rem;
           font-weight: 900;
           letter-spacing: 2px;
           color: #64748b;
        }

        .template-row {
           display: grid;
           grid-template-columns: 6px 54px 1fr 80px;
           align-items: center;
           border-bottom: 1px solid rgba(255,255,255,0.02);
           background: rgba(255,255,255,0.01);
           height: 50px;
           animation: slideIn 0.3s forwards;
           opacity: 0;
        }
        .row-id-bar { background: var(--ps-accent); height: 100%; }
        .row-num { padding-left: 1.5rem; font-weight: 900; color: #475569; font-style: italic; }
        .row-name { padding-left: 1rem; font-weight: 900; color: white; font-size: 1.1rem; letter-spacing: 0.5px; }
        .cap-tag { color: var(--ps-accent); margin-left: 0.5rem; font-size: 0.8rem; }
        .row-role-icon { display: flex; justify-content: center; }

        .template-body { max-height: 600px; overflow-y: auto; }

        @keyframes slideIn { from { transform: translateX(-10px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes slide-up { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-up { animation: slide-up 0.5s ease-out; }

        .progress-fill { position: absolute; left: 0; top: 0; height: 100%; width: 0; background: var(--ps-accent); animation: fill linear forwards; box-shadow: 0 0 20px var(--ps-accent); }
        @keyframes fill { from { width: 0; } to { width: 100%; } }
        .settings-grid { display: grid; gap: 1rem; margin: 2rem 0; text-align: left; }
        .setting-item { display: flex; flex-direction: column; gap: 0.5rem; }
        .setting-item label { font-size: 0.6rem; font-weight: 800; color: #64748b; letter-spacing: 2px; }
        .ps-input.centered { text-align: center; font-size: 1.5rem; border-color: rgba(255,255,255,0.1); }
        .cancel-link { margin-top: 1.5rem; background: transparent; border: none; color: #475569; cursor: pointer; font-weight: 900; letter-spacing: 1px; font-size: 0.75rem; text-transform: uppercase; width: 100%; transition: 0.2s; }
        .cancel-link:hover { color: var(--ps-accent); }
        .hub-locked .market-card { opacity: 0.3; pointer-events: none; }
        .pool-locked { opacity: 0.5; }

        .market-input-area { padding: 1.2rem; display: flex; flex-direction: column; gap: 0.8rem; }
        .ps-input-row { display: flex; gap: 0.75rem; }
        .role-selector-row { display: flex; gap: 0.5rem; align-items: center; }
        .role-chip { 
          background: rgba(255,255,255,0.03); 
          border: 1px solid rgba(255,255,255,0.1); 
          color: #64748b; 
          padding: 0.4rem 0.8rem; 
          border-radius: 4px; 
          font-size: 0.7rem; 
          font-weight: 900; 
          display: flex; 
          align-items: center; 
          gap: 0.4rem;
          transition: 0.2s;
        }
        .role-chip:hover { background: rgba(255,255,255,0.06); }
        .role-chip.active { background: var(--ps-accent); color: black; border-color: transparent; }
        .role-chip.cap-chip.active { background: #fbbf24; }
        .divider-v { width: 1px; height: 16px; background: rgba(255,255,255,0.1); margin: 0 0.5rem; }
      `}</style>

    </div>
  );
};  
