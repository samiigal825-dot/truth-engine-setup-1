// src/components/Navbar.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert, Sun, Moon, LogIn, LogOut, LayoutDashboard, Search, History, User } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, onOpenAuth }) {
  const { user, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(true);

  // Initialize theme from HTML class list
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
      localStorage.setItem('te_theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
      localStorage.setItem('te_theme', 'dark');
    }
  };

  // Sync saved theme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('te_theme') || 'dark';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    } else {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    }
  }, []);

  return (
    <nav className="navbar">
      <a href="#" className="nav-logo" onClick={() => setActiveTab('search')}>
        <div className="nav-logo-symbol">T</div>
        <span>TruthEngine</span>
      </a>

      <div className="nav-links">
        <button 
          className={`nav-link btn-ghost ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={16} />
          <span className="hide-mobile">Search</span>
        </button>
        
        <button 
          className={`nav-link btn-ghost ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} />
          <span className="hide-mobile">History</span>
        </button>

        <button 
          className={`nav-link btn-ghost ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <LayoutDashboard size={16} />
          <span className="hide-mobile">Dashboard</span>
        </button>

        <span style={{ borderLeft: '1px solid var(--card-border)', height: '20px', margin: '0 0.25rem' }}></span>

        <button 
          className="btn btn-secondary btn-icon"
          onClick={toggleTheme}
          title="Toggle Light/Dark Theme"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img 
              src={user.photoURL} 
              alt={user.displayName}
              style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid var(--accent)' }}
              title={`Logged in as ${user.displayName}`}
            />
            <button 
              className="btn btn-secondary btn-icon"
              onClick={logout}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button 
            className="btn btn-primary"
            onClick={onOpenAuth}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
        )}
      </div>

      <style>{`
        @media(max-width: 640px) {
          .hide-mobile {
            display: none;
          }
          .navbar {
            padding: 1rem;
          }
        }
      `}</style>
    </nav>
  );
}
