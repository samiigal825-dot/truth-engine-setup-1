// src/components/AuthModal.jsx
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { X, Mail, Lock, User, ShieldCheck } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const { loginWithEmail, registerWithEmail, loginWithGoogle, authError, isFirebaseEnabled } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setLoading(true);

    if (!email || !password || (isSignUp && !displayName)) {
      setLocalError('Please fill out all fields.');
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        await registerWithEmail(email, password, displayName);
      } else {
        await loginWithEmail(email, password);
      }
      onClose();
    } catch (err) {
      console.error(err);
      // AuthContext sets state variables but we also catch here
      setLocalError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      onClose();
    } catch (err) {
      console.error(err);
      setLocalError(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>

        <h3 className="modal-title">
          {isSignUp ? 'Create Account' : 'Welcome Back'}
        </h3>

        {/* Info notice about authentication mode */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.8rem',
          padding: '0.5rem 0.75rem',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: isFirebaseEnabled ? 'var(--success-light)' : 'var(--accent-light)',
          color: isFirebaseEnabled ? 'var(--success)' : 'var(--accent)',
          marginBottom: '1rem',
          fontWeight: '600'
        }}>
          <ShieldCheck size={14} />
          <span>
            {isFirebaseEnabled 
              ? 'Security: Live Firebase Auth Active' 
              : 'Security: Local-First Session Auth Active'}
          </span>
        </div>

        {(localError || authError) && (
          <div className="alert-box alert-error" style={{ fontSize: '0.85rem', margin: '0 0 1rem 0', padding: '0.75rem' }}>
            <span>{localError || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {isSignUp && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-secondary)' }} />
                <input 
                  type="text" 
                  placeholder="John Doe" 
                  className="input-text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  style={{ paddingLeft: '32px' }}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-secondary)' }} />
              <input 
                type="email" 
                placeholder="yourname@example.com" 
                className="input-text" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '32px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-secondary)' }} />
              <input 
                type="password" 
                placeholder="••••••••" 
                className="input-text" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '32px' }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '0.5rem', height: '42px' }}
            disabled={loading}
          >
            {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Sign In')}
          </button>
        </form>

        <div className="oauth-divider">or</div>

        <button 
          className="btn btn-secondary" 
          onClick={handleGoogleSignIn}
          style={{ width: '100%', gap: '0.75rem', height: '42px' }}
          disabled={loading}
        >
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.47h4.84c-.21 1.12-.84 2.07-1.79 2.7v2.25h2.91c1.7-1.56 2.68-3.86 2.68-6.58z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.2l-2.91-2.25c-.8.54-1.83.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.92v2.33C2.4 16.03 5.48 18 9 18z"/>
            <path fill="#FBBC05" d="M3.96 10.7c-.18-.54-.28-1.12-.28-1.7s.1-1.16.28-1.7V4.97H.92C.33 6.14 0 7.48 0 9s.33 2.86.92 4.03l3.04-2.33z"/>
            <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35L15 2.03C13.46.6 11.43 0 9 0 5.48 0 2.4 1.97.92 4.97l3.04 2.33c.71-2.13 2.7-3.71 5.04-3.71z"/>
          </svg>
          <span>Continue with Google</span>
        </button>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {isSignUp ? (
            <span>Already have an account? <a href="#" onClick={() => setIsSignUp(false)} style={{ color: 'var(--accent)', fontWeight: 'bold' }}>Sign In</a></span>
          ) : (
            <span>Don't have an account? <a href="#" onClick={() => setIsSignUp(true)} style={{ color: 'var(--accent)', fontWeight: 'bold' }}>Register</a></span>
          )}
        </div>
      </div>
    </div>
  );
}
