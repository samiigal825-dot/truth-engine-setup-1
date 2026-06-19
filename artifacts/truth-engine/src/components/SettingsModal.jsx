// src/components/SettingsModal.jsx
import React, { useState } from 'react';
import { useEngine } from '../contexts/EngineContext';
import { useAuth } from '../contexts/AuthContext';
import { X, Sliders, Database, Key, Trash2, Shield, Settings, Sparkles, Eye, Info, Layers } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const { settings, saveSettings, clearHistory } = useEngine();
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('general');
  const [successMsg, setSuccessMsg] = useState(false);

  // Settings states
  const [llmProvider, setLlmProvider] = useState(settings.llmProvider);
  const [geminiKey, setGeminiKey] = useState(settings.geminiKey);
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel);
  const [openaiKey, setOpenaiKey] = useState(settings.openaiKey);
  const [openaiModel, setOpenaiModel] = useState(settings.openaiModel);
  const [ollamaHost, setOllamaHost] = useState(settings.ollamaHost);
  const [ollamaModel, setOllamaModel] = useState(settings.ollamaModel);

  const [searchProvider, setSearchProvider] = useState(settings.searchProvider);
  const [braveKey, setBraveKey] = useState(settings.braveKey);
  const [serperKey, setSerperKey] = useState(settings.serperKey);
  const [googleKey, setGoogleKey] = useState(settings.googleKey);
  const [googleCx, setGoogleCx] = useState(settings.googleCx);

  // 4-Layer settings
  const [activeSearchEngines, setActiveSearchEngines] = useState(settings.activeSearchEngines || ['google', 'bing', 'brave', 'duckduckgo']);
  const [scrapingMethod, setScrapingMethod] = useState(settings.scrapingMethod || 'readability');
  const [synthesisMode, setSynthesisMode] = useState(settings.synthesisMode || 'ai');
  const [bingKey, setBingKey] = useState(settings.bingKey || '');

  const [dailyLimit, setDailyLimit] = useState(settings.dailyLimit);
  const [themeMode, setThemeMode] = useState(localStorage.getItem('te_theme') || 'dark');
  const [citationStyle, setCitationStyle] = useState('bracket'); 
  const [safeSearch, setSafeSearch] = useState(true);
  const [anonymousMode, setAnonymousMode] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings({
      llmProvider,
      geminiKey,
      geminiModel,
      openaiKey,
      openaiModel,
      ollamaHost,
      ollamaModel,
      searchProvider,
      braveKey,
      serperKey,
      googleKey,
      googleCx,
      activeSearchEngines,
      scrapingMethod,
      synthesisMode,
      bingKey,
      dailyLimit: parseInt(dailyLimit || '50')
    });

    localStorage.setItem('te_theme', themeMode);
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }

    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 2000);
  };

  const handleClearData = () => {
    if (window.confirm("Are you sure you want to permanently clear all history? This cannot be undone.")) {
      clearHistory();
      alert("All search cache and history deleted.");
    }
  };

  const menuItems = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'appearance', label: 'Appearance', icon: Eye },
    { id: 'search', label: 'Search', icon: Key },
    { id: 'sources', label: 'Sources', icon: Layers },
    { id: 'research', label: 'Research', icon: Sparkles },
    { id: 'privacy', label: 'Privacy', icon: Trash2 },
    { id: 'account', label: 'Account', icon: Shield }
  ];

  const TabSelector = ({ options, value, onChange }) => (
    <div className="custom-tab-selector" style={{ width: '220px' }}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`tab-option ${value === opt.id ? 'active' : ''}`}
          onClick={() => onChange(opt.id)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1000 }}>
      <div className="modal-content" style={{ 
        maxWidth: '850px', 
        width: '95%',
        height: '560px', 
        padding: '0', 
        display: 'flex', 
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-sidebar)'
      }}>
        {/* Left Settings Sidebar */}
        <div style={{ 
          width: '230px', 
          borderRight: '1px solid var(--border-color)', 
          padding: '1.5rem 0.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          background: 'var(--bg-sidebar)'
        }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-secondary)', padding: '0 0.75rem', marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Settings
          </h3>
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${activeSubTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveSubTab(item.id)}
                style={{ width: '100%', display: 'flex', gap: '0.5rem', padding: '0.5rem 0.75rem' }}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Settings Content Panel */}
        <div style={{ 
          flex: 1, 
          padding: '2.5rem', 
          backgroundColor: 'var(--bg-app)', 
          display: 'flex', 
          flexDirection: 'column',
          position: 'relative',
          overflowY: 'auto'
        }}>
          {/* Close button */}
          <button className="modal-close" onClick={onClose} style={{ top: '1.5rem', right: '1.5rem' }}>
            <X size={18} />
          </button>

          {/* Success Save Notification */}
          {successMsg && (
            <div className="alert-box alert-success" style={{ position: 'absolute', top: '1rem', left: '2rem', right: '2rem', zIndex: 10, padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              <span>Settings updated successfully!</span>
            </div>
          )}

          <form onSubmit={handleSave} style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* General Tab */}
              {activeSubTab === 'general' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>General Settings</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Interface Language</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Select your preferred language.</span>
                      </div>
                      <TabSelector 
                        options={[{ id: 'en', label: 'English' }, { id: 'hi', label: 'Hindi' }]} 
                        value="en" 
                        onChange={() => {}} 
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Safe Search</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Filter out adult or sensitive contents.</span>
                      </div>
                      <label className="toggle-switch">
                        <input type="checkbox" checked={safeSearch} onChange={(e) => setSafeSearch(e.target.checked)} />
                        <span className="toggle-slider"></span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Appearance Tab */}
              {activeSubTab === 'appearance' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Appearance Settings</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Theme Mode</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Toggle default display theme</span>
                      </div>
                      <TabSelector 
                        options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }]} 
                        value={themeMode} 
                        onChange={(val) => setThemeMode(val)} 
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Contrast Accent</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Apply higher visual contrast elements</span>
                      </div>
                      <label className="toggle-switch">
                        <input type="checkbox" disabled />
                        <span className="toggle-slider"></span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Search Tab */}
              {activeSubTab === 'search' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Search Layer Aggregation</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1rem' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Active Search Engines</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '1rem' }}>
                        Check the search engines TruthEngine queries concurrently to compile facts.
                      </span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        {[
                          { id: 'google', label: 'Google Search' },
                          { id: 'bing', label: 'Bing Web Search' },
                          { id: 'brave', label: 'Brave Search API' },
                          { id: 'duckduckgo', label: 'DuckDuckGo Crawl' },
                          { id: 'wikipedia', label: 'Wikipedia API' }
                        ].map(engine => (
                          <label key={engine.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                            <input 
                              type="checkbox" 
                              checked={activeSearchEngines.includes(engine.id)} 
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setActiveSearchEngines([...activeSearchEngines, engine.id]);
                                } else {
                                  if (activeSearchEngines.length > 1) {
                                    setActiveSearchEngines(activeSearchEngines.filter(id => id !== engine.id));
                                  }
                                }
                              }} 
                            />
                            <span>{engine.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="dropdown-divider"></div>

                    {activeSearchEngines.includes('brave') && (
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>Brave Search API Key</label>
                        <input type="password" className="input-text" placeholder="Brave Key..." value={braveKey} onChange={e => setBraveKey(e.target.value)} />
                      </div>
                    )}
                    {activeSearchEngines.includes('bing') && (
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>Bing Web Search API Key</label>
                        <input type="password" className="input-text" placeholder="Bing Key..." value={bingKey} onChange={e => setBingKey(e.target.value)} />
                      </div>
                    )}
                    {activeSearchEngines.includes('google') && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: '0.75rem' }}>Serper Google API Key (Preferred)</label>
                          <input type="password" className="input-text" placeholder="Serper API Key..." value={serperKey} onChange={e => setSerperKey(e.target.value)} />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                          <div className="form-group" style={{ flex: 1 }}>
                            <label className="form-label" style={{ fontSize: '0.75rem' }}>Google CSE Key (Fallback)</label>
                            <input type="password" className="input-text" placeholder="CSE Key..." value={googleKey} onChange={e => setGoogleKey(e.target.value)} />
                          </div>
                          <div className="form-group" style={{ flex: 1 }}>
                            <label className="form-label" style={{ fontSize: '0.75rem' }}>Google CSE Engine ID (CX)</label>
                            <input type="text" className="input-text" placeholder="CX ID..." value={googleCx} onChange={e => setGoogleCx(e.target.value)} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sources Tab */}
              {activeSubTab === 'sources' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Scraping & Reliability</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Scraping Engine</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>How target pages are crawled to extract text.</span>
                      </div>
                      <select className="timeframe-select" style={{ height: '32px' }} value={scrapingMethod} onChange={(e) => setScrapingMethod(e.target.value)}>
                        <option value="readability">Readability (Content Extractor)</option>
                        <option value="playwright">Playwright Headless Browser</option>
                        <option value="puppeteer">Puppeteer Headless Browser</option>
                      </select>
                    </div>

                    <div className="dropdown-divider"></div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <Info size={14} />
                      <span>Configure default credibility scoring. Official domains prioritize higher.</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                      <span>Government Domains (`.gov`, `.mil`)</span>
                      <strong style={{ color: 'var(--success)' }}>100 Points</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                      <span>Academic Portals (`.edu`, `.ac.uk`)</span>
                      <strong style={{ color: 'var(--success)' }}>100 Points</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                      <span>Official Documentation/Github</span>
                      <strong style={{ color: 'var(--accent)' }}>90 Points</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', fontSize: '0.85rem' }}>
                      <span>Major News / Reference (Wikipedia)</span>
                      <strong style={{ color: 'var(--accent)' }}>80 Points</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Research Tab */}
              {activeSubTab === 'research' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Synthesis Engine Layer</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Synthesis Mode</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Toggle default report synthesis engine.</span>
                      </div>
                      <select className="timeframe-select" style={{ height: '32px' }} value={synthesisMode} onChange={(e) => setSynthesisMode(e.target.value)}>
                        <option value="ai">Orchestrated AI Engine</option>
                        <option value="rule-based">Deterministic Rule-Based Engine (Zero AI)</option>
                      </select>
                    </div>

                    <div className="dropdown-divider"></div>

                    {synthesisMode === 'ai' && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.9rem' }}>AI Synthesis Provider</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>LLM choice for AI-composed reports.</span>
                          </div>
                          <select className="timeframe-select" style={{ height: '32px' }} value={llmProvider} onChange={(e) => setLlmProvider(e.target.value)}>
                            <option value="gemini">Gemini API</option>
                            <option value="openai">OpenAI API</option>
                            <option value="ollama">Ollama Local Model</option>
                          </select>
                        </div>

                        {llmProvider === 'gemini' && (
                          <>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Gemini API Key</label>
                              <input type="password" className="input-text" placeholder="Gemini Key..." value={geminiKey} onChange={e => setGeminiKey(e.target.value)} />
                            </div>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Model name</label>
                              <input type="text" className="input-text" placeholder="gemini-1.5-flash" value={geminiModel} onChange={e => setGeminiModel(e.target.value)} />
                            </div>
                          </>
                        )}

                        {llmProvider === 'openai' && (
                          <>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>OpenAI API Key</label>
                              <input type="password" className="input-text" placeholder="OpenAI Key..." value={openaiKey} onChange={e => setOpenaiKey(e.target.value)} />
                            </div>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Model name</label>
                              <input type="text" className="input-text" placeholder="gpt-4o-mini" value={openaiModel} onChange={e => setOpenaiModel(e.target.value)} />
                            </div>
                          </>
                        )}

                        {llmProvider === 'ollama' && (
                          <>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Ollama Host</label>
                              <input type="text" className="input-text" placeholder="http://localhost:11434" value={ollamaHost} onChange={e => setOllamaHost(e.target.value)} />
                            </div>
                            <div className="form-group">
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Model name</label>
                              <input type="text" className="input-text" placeholder="llama3" value={ollamaModel} onChange={e => setOllamaModel(e.target.value)} />
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {synthesisMode === 'rule-based' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <Info size={14} />
                        <span>Rule-Based synthesis executes deterministic fact clustering and timeline generation on-device. No API keys are required.</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Privacy Tab */}
              {activeSubTab === 'privacy' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Data & Privacy</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Anonymous Mode</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Do not store searches in local cache history.</span>
                      </div>
                      <label className="toggle-switch">
                        <input type="checkbox" checked={anonymousMode} onChange={(e) => setAnonymousMode(e.target.checked)} />
                        <span className="toggle-slider"></span>
                      </label>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Clear Stored History</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Wipe all local search session logs and bookmarks.</span>
                      </div>
                      <button type="button" className="btn btn-secondary" style={{ color: 'var(--error)', borderColor: 'var(--border-color)', padding: '0.35rem 0.75rem' }} onClick={handleClearData}>
                        Clear Cache
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Account Tab */}
              {activeSubTab === 'account' && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>User Profile</h4>
                  
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <img 
                        src={user ? user.photoURL : 'https://api.dicebear.com/7.x/adventurer/svg?seed=guest'} 
                        alt="Avatar" 
                        style={{ width: '48px', height: '48px', borderRadius: '50%', border: '1px solid var(--border-color)' }} 
                      />
                      <div>
                        <strong style={{ display: 'block', fontSize: '1rem' }}>{user ? user.displayName : 'Guest User'}</strong>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{user ? user.email : 'Anonymous browser session'}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>Daily query target limit</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Target safety ceiling for client API calls.</span>
                      </div>
                      <input 
                        type="number" 
                        className="input-text" 
                        style={{ width: '100px' }} 
                        value={dailyLimit} 
                        onChange={e => setDailyLimit(e.target.value)} 
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Save Section */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1.25rem' }}>
                Save Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
