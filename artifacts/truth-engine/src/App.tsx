import { AuthProvider } from './contexts/AuthContext';
import { EngineProvider } from './contexts/EngineContext';
import Sidebar from './components/Sidebar';
import ChatFeed from './components/ChatFeed';
import DashboardPanel from './components/DashboardPanel';
import AuthModal from './components/AuthModal';
import SettingsModal from './components/SettingsModal';
import { useState } from 'react';

function MainAppContent() {
  const [activeTab, setActiveTab] = useState('search');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-container">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div style={{ flex: 1, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {activeTab === 'search' && (
          <ChatFeed
            setSidebarOpen={setSidebarOpen}
            sidebarOpen={sidebarOpen}
          />
        )}

        {activeTab === 'dashboard' && (
          <div className="form-dashboard-container">
            <div className="settings-tab-container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: '800', letterSpacing: '-0.02em' }}>Usage Analytics</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Track daily queries, source categories, and average verification scores.
                  </p>
                </div>
                <button className="btn btn-secondary" onClick={() => setSettingsModalOpen(true)}>
                  Configure API Keys
                </button>
              </div>
              <DashboardPanel />
            </div>
          </div>
        )}
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <EngineProvider>
        <MainAppContent />
      </EngineProvider>
    </AuthProvider>
  );
}
