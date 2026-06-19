import React, { useState } from 'react';
import { useEngine } from '../contexts/EngineContext';
import { useAI } from '../contexts/AIContext';
import { ArrowUp, Sparkles, Globe, Brain, Loader, ExternalLink, AlertCircle } from 'lucide-react';

const getDomain = (url) => { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } };

export default function Widget() {
  const { executeSearch, activeMessages, loading } = useEngine();
  const { modelStatus, progress, progressFile, runInference } = useAI();
  const [query, setQuery] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiStatus, setAiStatus] = useState('idle');

  const lastResult = [...(activeMessages || [])]
    .reverse()
    .find((m) => m.role === 'assistant' && m.results)?.results;

  const handleSearch = () => {
    const q = query.trim();
    if (!q) return;
    executeSearch(q);
    setQuery('');
    setAiText('');
    setAiStatus('idle');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleAI = () => {
    if (!lastResult) return;
    const ctx = [lastResult.featuredAnswer, ...(lastResult.sources || []).slice(0, 3).map((s) => s.snippet)]
      .filter(Boolean)
      .join('\n')
      .slice(0, 800);
    const prompt = `Answer briefly: "${lastResult.query}"\n\nContext: ${ctx}\n\nAnswer:`;

    setAiText('');
    setAiStatus('running');

    runInference({
      prompt,
      onToken: (_, partial) => setAiText(partial),
      onDone: (text) => { setAiText(text); setAiStatus('done'); },
      onError: (err) => { setAiText('Error: ' + err); setAiStatus('error'); },
    });
  };

  const isLoading = loading;
  const lastMessage = [...(activeMessages || [])].reverse().find((m) => m.role === 'assistant');

  return (
    <div style={{
      width: '100%', minHeight: '100vh', background: 'var(--bg-app)',
      color: 'var(--text-primary)', fontFamily: 'var(--font-sans)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Sparkles size={14} style={{ color: 'var(--accent)' }} />
        <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>TruthEngine</span>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: 2 }}>powered by DDG + AI</span>
      </div>

      <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: 6 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Search anything..."
          style={{
            flex: 1, background: 'var(--bg-input)', border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)', padding: '0.5rem 0.75rem', color: 'var(--text-primary)',
            fontSize: '0.88rem', fontFamily: 'var(--font-sans)', outline: 'none',
          }}
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || isLoading}
          style={{
            background: query.trim() ? 'var(--accent)' : 'var(--bg-input)', color: 'white',
            border: 'none', borderRadius: 'var(--radius-md)', padding: '0.5rem 0.75rem',
            cursor: query.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center',
          }}
        >
          <ArrowUp size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '0.75rem' }}>
        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.82rem', padding: '0.5rem' }}>
            <div className="spinner-xs" /> Searching...
          </div>
        )}

        {lastMessage?.error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--error)', fontSize: '0.82rem', padding: '0.5rem', background: 'var(--error-light)', borderRadius: 'var(--radius-md)' }}>
            <AlertCircle size={14} /> {lastMessage.errorMessage}
          </div>
        )}

        {lastResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {lastResult.featuredAnswer && (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.75rem' }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={10} /> Answer
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>
                  {lastResult.featuredAnswer.slice(0, 300)}{lastResult.featuredAnswer.length > 300 ? '...' : ''}
                </p>
              </div>
            )}

            {lastResult.sources?.slice(0, 3).map((src, i) => (
              <a
                key={i}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '0.5rem 0.6rem', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', textDecoration: 'none', color: 'inherit' }}
              >
                <Globe size={12} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{getDomain(src.url)}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src.title}</div>
                </div>
                <ExternalLink size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </a>
            ))}

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.6rem' }}>
              {aiStatus === 'idle' && (
                <button
                  onClick={handleAI}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent-light)', color: 'var(--accent)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-md)', padding: '0.4rem 0.85rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-sans)', width: '100%', justifyContent: 'center' }}
                >
                  <Brain size={13} />
                  {modelStatus === 'idle' ? 'Summarize with Local AI' : modelStatus === 'loading' ? `Loading AI... ${progress}%` : 'Summarize with AI'}
                </button>
              )}

              {(aiStatus === 'running' || aiStatus === 'done') && (
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.65rem' }}>
                  <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Brain size={10} /> AI Summary
                  </div>
                  <p style={{ fontSize: '0.82rem', lineHeight: 1.6, margin: 0, color: 'var(--text-primary)' }}>
                    {aiText}
                    {aiStatus === 'running' && <span style={{ display: 'inline-block', width: 2, height: '0.9em', background: 'var(--accent)', marginLeft: 2, verticalAlign: 'middle', animation: 'pulse-glow 1s ease-in-out infinite' }} />}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {!lastResult && !isLoading && (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            Search anything — free, no API key needed
          </div>
        )}
      </div>

      <div style={{ padding: '0.4rem 0.75rem', borderTop: '1px solid var(--border-color)', fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
        <span>DDG + Wikipedia</span>
        <a href="/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Open TruthEngine ↗</a>
      </div>
    </div>
  );
}
