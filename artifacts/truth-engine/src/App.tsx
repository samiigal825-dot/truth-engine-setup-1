import { useState } from 'react';
import { ClerkProvider, SignIn, SignUp, useUser, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { dark } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter } from 'wouter';
import { EngineProvider } from './contexts/EngineContext';
import { AIProvider } from './contexts/AIContext';
import { ProProvider } from './contexts/ProContext';
import Sidebar from './components/Sidebar';
import ChatFeed from './components/ChatFeed';
import DashboardPanel from './components/DashboardPanel';
import SettingsModal from './components/SettingsModal';
import Widget from './pages/Widget';
import Upgrade from './pages/Upgrade';

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

const clerkAppearance = {
  baseTheme: dark,
  options: {
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    socialButtonsPlacement: 'top' as const,
    socialButtonsVariant: 'blockButton' as const,
  },
  variables: {
    colorPrimary: '#ff3333',
    colorForeground: '#f0f0f0',
    colorMutedForeground: '#888888',
    colorDanger: '#ef4444',
    colorBackground: '#111111',
    colorInput: '#1a1a1a',
    colorInputForeground: '#f0f0f0',
    colorNeutral: '#2a2a2a',
    fontFamily: "'Inter', sans-serif",
    borderRadius: '10px',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: { background: '#111111', borderRadius: '16px', width: '420px', maxWidth: '100%', overflow: 'hidden', border: '1px solid #222' },
    card: { background: 'transparent', boxShadow: 'none', border: 'none' },
    footer: { background: 'transparent', boxShadow: 'none', border: 'none' },
    headerTitle: { color: '#f0f0f0' },
    headerSubtitle: { color: '#888888' },
    socialButtonsBlockButtonText: { color: '#f0f0f0' },
    socialButtonsBlockButton: { background: '#1a1a1a', border: '1px solid #2a2a2a' },
    formFieldLabel: { color: '#aaaaaa' },
    formFieldInput: { background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#f0f0f0' },
    formButtonPrimary: { background: '#ff3333', color: '#ffffff' },
    footerActionLink: { color: '#ff3333' },
    footerActionText: { color: '#888888' },
    dividerText: { color: '#555555' },
    dividerLine: { background: '#2a2a2a' },
    identityPreviewEditButton: { color: '#ff3333' },
    formFieldSuccessText: { color: '#22c55e' },
    alertText: { color: '#f0f0f0' },
    logoBox: {},
    logoImage: {},
    footerAction: {},
    alert: {},
    otpCodeFieldInput: {},
    formFieldRow: {},
    main: {},
  },
};

function SignInPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', padding: '1rem' }}>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', padding: '1rem' }}>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function MainAppContent() {
  const [activeTab, setActiveTab] = useState('search');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [romanUrdu, setRomanUrdu] = useState(false);

  return (
    <div className="app-container">
      {sidebarOpen && (
        <div 
          className="sidebar-backdrop" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setSettingsModalOpen(true)}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div style={{ flex: 1, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {activeTab === 'search' && (
          <ChatFeed
            setSidebarOpen={setSidebarOpen}
            sidebarOpen={sidebarOpen}
            romanUrdu={romanUrdu}
            setRomanUrdu={setRomanUrdu}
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
                  Configure Settings
                </button>
              </div>
              <DashboardPanel />
            </div>
          </div>
        )}
      </div>

      <SettingsModal isOpen={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
    </div>
  );
}

function AppRoutes() {
  return (
    <EngineProvider>
      <AIProvider>
        <ProProvider>
          <Switch>
            <Route path="/widget" component={Widget} />
            <Route path="/upgrade" component={Upgrade} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route component={MainAppContent} />
          </Switch>
        </ProProvider>
      </AIProvider>
    </EngineProvider>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <AppRoutes />
    </ClerkProvider>
  );
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
