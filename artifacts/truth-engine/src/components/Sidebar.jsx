// src/components/Sidebar.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useEngine } from '../contexts/EngineContext';
import { 
  Plus, 
  Settings as SettingsIcon, 
  LogIn, 
  LogOut, 
  MessageSquare, 
  User, 
  Sparkles, 
  HelpCircle,
  ChevronRight,
  Edit2,
  Trash2,
  Check
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onOpenAuth, onOpenSettings, sidebarOpen, setSidebarOpen }) {
  const { user, logout } = useAuth();
  const { history, selectSession, deleteSession, renameSession, activeSessionId, startNewChat, settings, dailyUsage } = useEngine();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const menuRef = useRef(null);

  // Auto-close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleHistoryClick = (id) => {
    if (editingId) return; // Prevent navigation during rename
    selectSession(id);
    setActiveTab('search');
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const handleNewChat = () => {
    startNewChat();
    setActiveTab('search');
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const startRename = (e, item) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditTitle(item.query);
  };

  const saveRename = (e, id) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      renameSession(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (window.confirm("Delete this conversation?")) {
      deleteSession(id);
    }
  };

  const handleSettingsClick = () => {
    setProfileMenuOpen(false);
    onOpenSettings();
  };

  const handleLogoutClick = () => {
    setProfileMenuOpen(false);
    logout();
  };

  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ position: 'relative' }}>
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <a href="#" className="nav-logo" onClick={handleNewChat} style={{ padding: '0.5rem 0.25rem' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem', color: 'var(--accent)' }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <circle cx="12" cy="11" r="3"/>
            <line x1="12" y1="14" x2="12" y2="17"/>
          </svg>
          <span style={{ fontWeight: '800', fontSize: '1.1rem' }}>TruthEngine</span>
        </a>

        <button className="new-chat-btn" onClick={handleNewChat}>
          <span>New search</span>
          <Plus size={16} />
        </button>
      </div>

      {/* Navigation tabs */}
      <div className="sidebar-nav">
        <button 
          className={`sidebar-nav-item ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => { setActiveTab('search'); if (window.innerWidth <= 768) setSidebarOpen(false); }}
        >
          <MessageSquare size={16} />
          <span>Chat Search</span>
        </button>

        <button 
          className={`sidebar-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => { setActiveTab('dashboard'); if (window.innerWidth <= 768) setSidebarOpen(false); }}
        >
          <SettingsIcon size={16} />
          <span>Usage Dashboard</span>
        </button>
      </div>

      {/* Recent History Section (with interactive Rename/Delete options!) */}
      <div className="sidebar-history-section">
        <span className="history-label">Recents</span>
        {history.length === 0 ? (
          <div style={{ padding: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            No recent searches.
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className={`history-link-container ${activeSessionId === item.id ? 'active' : ''}`}
              onClick={() => handleHistoryClick(item.id)}
            >
              {editingId === item.id ? (
                <div style={{ display: 'flex', width: '100%', gap: '0.25rem', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                  <input
                    type="text"
                    className="sidebar-edit-input"
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && saveRename(e, item.id)}
                    autoFocus
                  />
                  <button className="sidebar-action-btn" onClick={e => saveRename(e, item.id)}>
                    <Check size={12} />
                  </button>
                </div>
              ) : (
                <>
                  <span className="history-link-text">{item.query}</span>
                  <div className="history-actions">
                    <button className="sidebar-action-btn" onClick={e => startRename(e, item)} title="Rename chat">
                      <Edit2 size={12} />
                    </button>
                    <button className="sidebar-action-btn" onClick={e => handleDelete(e, item.id)} title="Delete chat">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Sidebar Footer User profile */}
      <div className="sidebar-footer" ref={menuRef} style={{ position: 'relative' }}>
        {user ? (
          <div style={{ width: '100%' }}>
            {/* Clickable Profile Bar */}
            <div 
              className="sidebar-nav-item" 
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              style={{ 
                margin: '0', 
                padding: '0.35rem 0.5rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                width: '100%',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                <img src={user.photoURL} alt={user.displayName} className="profile-avatar" style={{ width: '28px', height: '28px' }} />
                <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', textAlign: 'left' }}>
                  <span style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', fontSize: '0.85rem' }}>
                    {user.displayName}
                  </span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    Free Account
                  </span>
                </div>
              </div>
              <ChevronRight size={14} style={{ transform: profileMenuOpen ? 'rotate(-90deg)' : 'none', transition: 'transform 0.2s', color: 'var(--text-muted)' }} />
            </div>

            {/* Profile Dropdown Menu */}
            {profileMenuOpen && (
              <div className="profile-dropdown-menu">
                <div className="profile-dropdown-header">
                  <img src={user.photoURL} alt="Avatar" style={{ width: '28px', height: '28px', borderRadius: '50%' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.85rem' }}>{user.displayName}</strong>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Free Plan</span>
                  </div>
                </div>

                <div className="dropdown-divider"></div>

                <button className="dropdown-item" onClick={() => alert("Upgrade system simulated. You are already on the highest search volume plan.")}>
                  <Sparkles size={14} />
                  <span>Upgrade plan</span>
                </button>

                <button className="dropdown-item" onClick={handleSettingsClick}>
                  <User size={14} />
                  <span>Personalization</span>
                </button>

                <button className="dropdown-item" onClick={handleSettingsClick}>
                  <SettingsIcon size={14} />
                  <span>Settings</span>
                </button>

                <div className="dropdown-divider"></div>

                <button className="dropdown-item" onClick={() => alert("TruthEngine Knowledge federator details: V1.0.0. No Proprietary AI memory.")}>
                  <HelpCircle size={14} />
                  <span>Help</span>
                </button>

                <button className="dropdown-item" onClick={handleLogoutClick} style={{ color: 'var(--error)' }}>
                  <LogOut size={14} />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button 
            className="new-chat-btn" 
            onClick={onOpenAuth}
            style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', borderColor: 'var(--accent)', color: 'var(--accent)' }}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
        )}
      </div>

      <style>{`
        .history-link-container {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.5rem 0.75rem;
          color: var(--text-secondary);
          font-size: 0.85rem;
          border-radius: var(--radius-sm);
          cursor: pointer;
          position: relative;
        }

        .history-link-container:hover, .history-link-container.active {
          background-color: rgba(255, 255, 255, 0.05);
          color: var(--text-primary);
        }

        html.light .history-link-container:hover, html.light .history-link-container.active {
          background-color: rgba(0, 0, 0, 0.05);
        }

        .history-link-text {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }

        .history-actions {
          display: none;
          gap: 0.25rem;
          align-items: center;
        }

        .history-link-container:hover .history-actions {
          display: flex;
        }

        .sidebar-action-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 0.15rem;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sidebar-action-btn:hover {
          background-color: rgba(255, 255, 255, 0.1);
          color: var(--text-primary);
        }

        .sidebar-edit-input {
          flex: 1;
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--card-border);
          border-radius: 4px;
          padding: 0.15rem 0.35rem;
          color: var(--text-primary);
          font-size: 0.8rem;
          outline: none;
        }

        .profile-dropdown-menu {
          position: absolute;
          bottom: 50px;
          left: 8px;
          right: 8px;
          background-color: var(--card-bg);
          border: 1px solid var(--card-border);
          border-radius: var(--radius-md);
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
          display: flex;
          flex-direction: column;
          padding: 0.35rem;
          z-index: 200;
        }

        .profile-dropdown-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem;
          color: var(--text-primary);
          text-align: left;
        }

        .dropdown-divider {
          height: 1px;
          background-color: var(--card-border);
          margin: 0.35rem 0;
        }

        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem;
          color: var(--text-secondary);
          background: transparent;
          border: none;
          cursor: pointer;
          font-size: 0.85rem;
          font-weight: 500;
          border-radius: var(--radius-sm);
          text-align: left;
          width: 100%;
        }

        .dropdown-item:hover {
          background-color: rgba(255, 255, 255, 0.05);
          color: var(--text-primary);
        }

        html.light .dropdown-item:hover {
          background-color: rgba(0, 0, 0, 0.05);
        }
      `}</style>
    </aside>
  );
}
