import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Login } from './components/auth/Login'
import { Dashboard } from './components/Dashboard'
import { ScoringBoard } from './components/match/ScoringBoard'
import { LiveViewer } from './components/live/LiveViewer'
import { auth } from './services/firebase'
import { LogOut, Trophy } from 'lucide-react'
import { requestNotificationPermission } from './services/notifications'
import { useEffect } from 'react'

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
};

const ScoringBoardWrapper = () => {
    const { matchId } = useParams();
    const navigate = useNavigate();
    return <ScoringBoard matchId={matchId || ''} onEndMatch={() => navigate('/')} />;
}

function MainLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="container" style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto', minHeight: '100vh' }}>
      <header style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '1.5rem 0',
        marginBottom: '2rem',
        borderBottom: '1px solid var(--glass-border)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
          <div style={{ background: 'var(--accent-primary)', padding: '0.5rem', borderRadius: '10px' }}>
            <Trophy size={24} color="white" />
          </div>
          <h1 style={{ 
            fontSize: '1.5rem', 
            fontWeight: 700, 
            margin: 0, 
            background: 'linear-gradient(to right, #fff, #94a3b8)', 
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent' 
          }}>
            CricketLive
          </h1>
        </div>

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', opacity: 0.8 }}>
              {user.email?.split('@')[0]}
            </span>
            <button 
              onClick={() => auth.signOut()} 
              className="secondary-btn" 
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        )}
      </header>

      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Dashboard onStartMatch={(id) => navigate(`/match/${id}`)} />
          </ProtectedRoute>
        } />
        <Route path="/match/:matchId" element={
          <ProtectedRoute>
            <ScoringBoardWrapper />
          </ProtectedRoute>
        } />
        <Route path="/live/:matchId" element={<LiveViewer />} />
      </Routes>
    </div>
  );
}

function App() {
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  return (
    <Router>
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    </Router>
  )
}

export default App
