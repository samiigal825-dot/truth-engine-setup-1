// src/components/ChatFeed.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useEngine } from '../contexts/EngineContext';
import {
  ArrowUp, Bookmark, BookmarkCheck, ExternalLink, ShieldAlert, Award,
  FileText, ChevronDown, ChevronUp, Menu, Sun, Moon, Trash2, Paperclip,
  CheckCircle, Clock, Sparkles, Search, Copy, Check, Zap, Globe, Info,
  RotateCcw, AlignLeft, List, BarChart2, ArrowRight
} from 'lucide-react';

// ─── Typewriter Hook ─────────────────────────────────────────────────────────
const useTypewriter = (text, speed = 22) => {
  const [displayed, setDisplayed] = useState('');
  const prevText = useRef('');
  useEffect(() => {
    if (!text) { setDisplayed(''); return; }
    if (text === prevText.current) return;
    prevText.current = text;
    const words = text.split(' ');
    let i = 0;
    setDisplayed('');
    const id = setInterval(() => {
      i++;
      setDisplayed(words.slice(0, i).join(' '));
      if (i >= words.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return displayed;
};

// ─── Markdown Parser ────────────────────────────────────────────────────────
const formatMarkdown = (text) => {
  if (!text) return '';
  let clean = text.replace(/^Rule-Based Summary:\s*/i, '').trim();
  const lines = clean.split('\n');
  let inList = false, inNumList = false;
  const out = [];

  for (let line of lines) {
    const t = line.trim();
    if (!t) { if (inList) { out.push('</ul>'); inList = false; } if (inNumList) { out.push('</ol>'); inNumList = false; } out.push('<br/>'); continue; }
    if (t.startsWith('### ')) { if (inList) { out.push('</ul>'); inList = false; } if (inNumList) { out.push('</ol>'); inNumList = false; } out.push(`<h4 class="md-h4">${inline(t.slice(4))}</h4>`); continue; }
    if (t.startsWith('## ')) { if (inList) { out.push('</ul>'); inList = false; } if (inNumList) { out.push('</ol>'); inNumList = false; } out.push(`<h3 class="md-h3">${inline(t.slice(3))}</h3>`); continue; }
    if (t.startsWith('# ')) { if (inList) { out.push('</ul>'); inList = false; } if (inNumList) { out.push('</ol>'); inNumList = false; } out.push(`<h2 class="md-h2">${inline(t.slice(2))}</h2>`); continue; }
    if (/^\d+\.\s/.test(t)) {
      if (inList) { out.push('</ul>'); inList = false; }
      if (!inNumList) { out.push('<ol class="md-ol">'); inNumList = true; }
      out.push(`<li>${inline(t.replace(/^\d+\.\s/, ''))}</li>`);
      continue;
    }
    if (t.startsWith('- ') || t.startsWith('* ')) {
      if (inNumList) { out.push('</ol>'); inNumList = false; }
      if (!inList) { out.push('<ul class="md-ul">'); inList = true; }
      out.push(`<li>${inline(t.slice(2))}</li>`);
      continue;
    }
    if (t.startsWith('> ')) { if (inList) { out.push('</ul>'); inList = false; } if (inNumList) { out.push('</ol>'); inNumList = false; } out.push(`<blockquote class="md-blockquote">${inline(t.slice(2))}</blockquote>`); continue; }
    if (inList) { out.push('</ul>'); inList = false; }
    if (inNumList) { out.push('</ol>'); inNumList = false; }
    out.push(`<p class="md-p">${inline(t)}</p>`);
  }
  if (inList) out.push('</ul>');
  if (inNumList) out.push('</ol>');
  return out.join('');
};

const inline = (text) => text
  .replace(/`([^`]+)`/g, '<code class="md-code">$1</code>')
  .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/~~([^~]+)~~/g, '<del>$1</del>');

// ─── Domain Favicon ─────────────────────────────────────────────────────────
const FaviconImg = ({ url }) => {
  const [err, setErr] = useState(false);
  try {
    const host = new URL(url).hostname;
    if (err) return <Globe size={12} style={{ color: 'var(--text-muted)' }} />;
    return <img src={`https://www.google.com/s2/favicons?domain=${host}&sz=16`} width={14} height={14} alt="" onError={() => setErr(true)} style={{ borderRadius: 2, flexShrink: 0 }} />;
  } catch { return <Globe size={12} style={{ color: 'var(--text-muted)' }} />; }
};

const getDomain = (url) => { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } };

// ─── Score Badge ─────────────────────────────────────────────────────────────
const ScoreBadge = ({ score, type }) => {
  const color = score >= 9 ? '#34d399' : score >= 7 ? '#818cf8' : score >= 5 ? '#fbbf24' : '#f87171';
  const label = score >= 9 ? '✓ High' : score >= 7 ? '· Good' : score >= 5 ? '· Medium' : '⚠ Low';
  return (
    <span style={{ fontSize: '0.65rem', fontWeight: 600, color, padding: '1px 6px', borderRadius: 20, background: color + '18', border: `1px solid ${color}30`, whiteSpace: 'nowrap' }}>
      {label} · {type}
    </span>
  );
};

// ─── Copy Button ─────────────────────────────────────────────────────────────
const CopyBtn = ({ text, small }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); };
  return (
    <button onClick={copy} className="icon-btn" title="Copy" style={{ padding: small ? '4px' : '6px 10px', gap: 4, display: 'flex', alignItems: 'center', fontSize: '0.75rem' }}>
      {copied ? <Check size={13} style={{ color: 'var(--success)' }} /> : <Copy size={13} />}
      {!small && (copied ? 'Copied' : 'Copy')}
    </button>
  );
};

// ─── Thinking / Thoughts Block (DeepSeek / o1 style) ─────────────────────────
const ThinkingBlock = ({ thoughts }) => {
  const [open, setOpen] = useState(false);
  if (!thoughts) return null;

  return (
    <div style={{
      marginBottom: '1rem',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border-color)',
      background: 'var(--bg-card)',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.65rem 1rem',
          background: 'var(--bg-input)',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          fontSize: '0.78rem',
          fontWeight: 700,
          fontFamily: 'var(--font-sans)',
          outline: 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={13} style={{ color: 'var(--accent)' }} />
          <span>{open ? 'Hide Thinking Process' : 'Show Thinking Process'}</span>
        </div>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div style={{
          padding: '1rem',
          borderTop: '1px solid var(--border-color)',
          fontSize: '0.78rem',
          lineHeight: '1.65',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)',
          whiteSpace: 'pre-wrap',
          maxHeight: '200px',
          overflowY: 'auto',
          textAlign: 'left'
        }}>
          {thoughts}
        </div>
      )}
    </div>
  );
};

// ─── Featured Answer (Google AI Overview style) ──────────────────────────────
const FeaturedAnswer = ({ result }) => {
  const [expanded, setExpanded] = useState(false);
  const { featuredAnswer, featuredSource, featuredUrl, questionType, confidenceScore, routedEngine } = result;
  const typed = useTypewriter(featuredAnswer, 20);
  const isTyping = typed.length < (featuredAnswer || '').length;

  if (!featuredAnswer) return null;

  const showFull = expanded || !isTyping;
  const displayText = showFull
    ? (expanded ? featuredAnswer : featuredAnswer.length > 400 ? featuredAnswer.slice(0, 400) + '...' : featuredAnswer)
    : typed;
  const isLong = !isTyping && featuredAnswer.length > 400;

  const typeIcons = { definition: <AlignLeft size={14} />, howto: <List size={14} />, comparison: <BarChart2 size={14} />, news: <Zap size={14} />, math: <span style={{ fontSize: '1rem' }}>∑</span> };
  const typeLabels = { definition: 'Definition', howto: 'How-to', comparison: 'Comparison', news: 'Latest', math: 'Answer', historical: 'Historical', list: 'Overview', general: 'Summary', explanatory: 'Explanation' };

  return (
    <div className="featured-answer-box">
      <div className="featured-answer-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="featured-badge">
            <Sparkles size={12} />
            <span>Featured Answer</span>
          </div>
          <span className="type-chip">{typeIcons[questionType] || <Info size={12} />} {typeLabels[questionType] || 'Answer'}</span>
        </div>
        <CopyBtn text={featuredAnswer} small />
      </div>

      <div className="featured-answer-body">
        {isTyping
          ? <span style={{ whiteSpace: 'pre-wrap' }}>{typed}<span className="cursor-blink">▍</span></span>
          : <div dangerouslySetInnerHTML={{ __html: formatMarkdown(displayText) }} />
        }
        {isLong && !isTyping && (
          <button className="expand-btn" onClick={() => setExpanded(e => !e)}>
            {expanded ? <><ChevronUp size={13} /> Show less</> : <><ChevronDown size={13} /> Show more</>}
          </button>
        )}
      </div>

      <div className="featured-answer-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {featuredSource && !isTyping && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Globe size={11} />
              {featuredUrl
                ? <a href={featuredUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none' }}>{featuredSource}</a>
                : featuredSource}
            </span>
          )}
          {!isTyping && (
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle size={11} style={{ color: confidenceScore > 80 ? 'var(--success)' : 'var(--warning)' }} />
              {confidenceScore}% confidence
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── How-To Answer ───────────────────────────────────────────────────────────
const HowToAnswer = ({ text }) => {
  if (!text) return null;
  const steps = text.split(/\n/).map(l => l.trim()).filter(l => /^\d+\./.test(l) || l.startsWith('-') || l.startsWith('•'));
  if (steps.length < 2) return <div dangerouslySetInnerHTML={{ __html: formatMarkdown(text) }} />;
  return (
    <div className="howto-steps">
      {steps.map((step, i) => (
        <div key={i} className="howto-step">
          <div className="step-num">{i + 1}</div>
          <div className="step-text">{step.replace(/^[\d\.\-•]\s*/, '')}</div>
        </div>
      ))}
    </div>
  );
};

// ─── Source Card ─────────────────────────────────────────────────────────────
const SourceCard = ({ source, index }) => {
  const [exp, setExp] = useState(false);
  const domain = getDomain(source.url);
  return (
    <div className={`source-card ${exp ? 'expanded' : ''}`}>
      <div className="source-card-main" onClick={() => setExp(e => !e)}>
        <div className="source-num">{index}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <FaviconImg url={source.url} />
            <span className="source-domain">{domain}</span>
            <ScoreBadge score={source.score} type={source.type} />
          </div>
          <div className="source-title">{source.title}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <a href={source.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="icon-btn" title="Open">
            <ExternalLink size={12} />
          </a>
          {exp ? <ChevronUp size={13} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />}
        </div>
      </div>
      {exp && source.snippet && (
        <div className="source-snippet">{source.snippet}</div>
      )}
    </div>
  );
};

// ─── Timeline ────────────────────────────────────────────────────────────────
const Timeline = ({ events }) => {
  if (!events?.length) return null;
  return (
    <div className="timeline-section">
      <h5 className="section-title"><Clock size={14} /> Timeline</h5>
      <div className="timeline-list">
        {events.map((ev, i) => (
          <div key={i} className="timeline-item">
            <div className="timeline-dot" />
            <div className="timeline-year">{ev.date}</div>
            <div className="timeline-event">{ev.event}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Loading Trace ───────────────────────────────────────────────────────────
const LoadingTrace = ({ trace, isDeep }) => {
  const logRef = useRef(null);
  const steps = trace || [];
  const doneSteps = steps.filter(s => s.status === 'done');
  const activeStep = steps.find(s => s.status === 'active');
  const totalSteps = steps.length;
  const doneCount = doneSteps.length;
  const pct = totalSteps > 0 ? Math.round((doneCount / totalSteps) * 100) : 0;

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [doneCount]);

  return (
    <div className="loading-trace-box">
      {/* Header */}
      <div className="trace-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div className="pulse-dot" />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {isDeep ? '🔬 Deep Research' : '🔎 Searching...'}
          </span>
        </div>
        {isDeep && (
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {doneCount}/{totalSteps} rounds
          </span>
        )}
      </div>

      {/* Progress bar */}
      {isDeep && (
        <div className="trace-progress-bar">
          <div className="trace-progress-fill" style={{ width: `${pct}%` }} />
        </div>
      )}

      {/* Log area — scrollable, only done steps */}
      <div className="trace-log" ref={logRef}>
        {doneSteps.map((step, i) => (
          <div key={i} className="trace-log-line">
            <CheckCircle size={11} style={{ color: 'var(--success)', flexShrink: 0 }} />
            <span>{step.label}</span>
          </div>
        ))}
      </div>

      {/* Active step — prominently shown */}
      {activeStep && (
        <div className="trace-active-step">
          <div className="spinner-xs" />
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>{activeStep.label}</div>
            <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: 2 }}>{activeStep.text}</div>
          </div>
        </div>
      )}

      {/* Footer hint */}
      {isDeep && !activeStep && doneCount === totalSteps && (
        <div style={{ fontSize: '0.72rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 8 }}>
          <CheckCircle size={11} /> All rounds complete — synthesizing answer...
        </div>
      )}
    </div>
  );
};

// ─── Result Block ─────────────────────────────────────────────────────────────
const ResultBlock = ({ message }) => {
  const { toggleSaveResult, savedItems, executeSearch, executeDeepSearch } = useEngine();
  const [showSources, setShowSources] = useState(false);
  const [showAllSources, setShowAllSources] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showFollowups, setShowFollowups] = useState(false);

  if (message.loading) return <LoadingTrace trace={message.trace} isDeep={message.isDeep} />;
  if (message.error) return (
    <div className="error-block">
      <ShieldAlert size={16} style={{ color: 'var(--error)', flexShrink: 0 }} />
      <div>
        <div style={{ fontWeight: 600, color: 'var(--error)', fontSize: '0.85rem' }}>Search Failed</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{message.errorMessage}</div>
        <button className="btn-secondary" style={{ marginTop: 10, fontSize: '0.78rem' }} onClick={() => executeSearch(message.content)}>
          <RotateCcw size={12} /> Retry
        </button>
      </div>
    </div>
  );

  const result = message.results;
  if (!result) return null;

  const isSaved = savedItems.some(s => s.id === result.id);
  const visibleSources = showAllSources ? result.sources : result.sources?.slice(0, 4);
  const hasTimeline = result.timeline?.length > 0;
  const srcCount = result.sources?.length || 0;
  const fqCount = result.followUpQuestions?.length || 0;

  return (
    <div className="result-block">
      {result.thoughts && <ThinkingBlock thoughts={result.thoughts} />}
      {/* Featured Answer — always visible */}
      <FeaturedAnswer result={result} />

      {/* How-to format if applicable */}
      {result.questionType === 'howto' && result.detailedAnswer && result.detailedAnswer !== result.featuredAnswer && (
        <div className="card result-section">
          <h5 className="section-title"><List size={14} /> Step-by-Step</h5>
          <HowToAnswer text={result.detailedAnswer} />
        </div>
      )}

      {/* Action Bar */}
      <div className="result-actions">
        <button className="icon-btn" onClick={() => toggleSaveResult(result)} title={isSaved ? 'Unsave' : 'Save'}>
          {isSaved ? <BookmarkCheck size={14} style={{ color: 'var(--success)' }} /> : <Bookmark size={14} />}
          {isSaved ? 'Saved' : 'Save'}
        </button>
        <CopyBtn text={result.featuredAnswer || result.detailedAnswer || ''} />
        <button className="icon-btn icon-btn-deep" onClick={() => executeDeepSearch(result.query)} title="Deep search">
          <Search size={14} /> Deep Search
        </button>

        {/* Collapsible toggles */}
        {srcCount > 0 && (
          <button className="icon-btn" onClick={() => setShowSources(s => !s)}>
            <Globe size={14} />
            {showSources ? 'Hide' : `Sources (${srcCount})`}
            {showSources ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
        {hasTimeline && (
          <button className="icon-btn" onClick={() => setShowTimeline(s => !s)}>
            <Clock size={14} />
            {showTimeline ? 'Hide timeline' : `Timeline (${result.timeline.length})`}
            {showTimeline ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
        {fqCount > 0 && (
          <button className="icon-btn" onClick={() => setShowFollowups(s => !s)}>
            <ArrowRight size={14} />
            {showFollowups ? 'Hide' : `Related (${fqCount})`}
            {showFollowups ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}

        <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          <CheckCircle size={11} style={{ color: result.confidenceScore > 80 ? 'var(--success)' : 'var(--warning)' }} />
          {' '}{result.confidenceScore}%
        </span>
      </div>

      {/* Sources — collapsed by default */}
      {showSources && srcCount > 0 && (
        <div className="result-section">
          <div className="sources-list">
            {visibleSources.map((src, i) => <SourceCard key={src.url || i} source={src} index={src.index || i + 1} />)}
          </div>
          {srcCount > 4 && (
            <button className="show-more-btn" onClick={() => setShowAllSources(s => !s)}>
              {showAllSources ? <><ChevronUp size={13} /> Show fewer</> : <><ChevronDown size={13} /> Show {srcCount - 4} more</>}
            </button>
          )}
        </div>
      )}

      {/* Timeline — collapsed by default */}
      {showTimeline && hasTimeline && <Timeline events={result.timeline} />}

      {/* Follow-up Questions — collapsed by default */}
      {showFollowups && fqCount > 0 && (
        <div className="followup-pills" style={{ marginTop: 8 }}>
          {result.followUpQuestions.map((q, i) => (
            <button key={i} className="followup-pill" onClick={() => executeSearch(q)}>{q}</button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Welcome Screen ───────────────────────────────────────────────────────────
const WelcomeScreen = ({ onSearch, suggestions }) => {
  return (
    <div className="welcome-container">
      <div className="welcome-logo-icon" style={{ background: 'transparent', boxShadow: 'none', width: 'auto', height: 'auto' }}>
        <img src="/logo.svg" alt="TruthEngine" style={{ width: 64, height: 64, objectFit: 'contain' }} />
      </div>
      <h1 className="welcome-title">Where should we search?</h1>
      <p className="welcome-sub">Real web search — no API key needed</p>
      <div className="suggestion-grid">
        {suggestions.map((s, i) => (
          <button key={i} className="suggestion-pill" onClick={() => onSearch(s.query)}>
            <span className="suggestion-title">{s.title}</span>
            <span className="suggestion-desc">{s.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ─── Input Area ───────────────────────────────────────────────────────────────
const InputArea = ({ onSearch }) => {
  const { settings, dailyUsage, saveSettings } = useEngine();
  const [query, setQuery] = useState('');
  const [deepMode, setDeepMode] = useState(false);
  const textRef = useRef(null);

  const handleSubmit = () => {
    const q = query.trim();
    if (!q) return;
    onSearch(q, deepMode);
    setQuery('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const usedPct = Math.min(100, (dailyUsage.count / settings.dailyLimit) * 100);

  return (
    <div className="input-area">
      {/* Mode Toggle + Input */}
      <div className="input-box-wrapper">
        {/* Fast / Deep toggle and Search Engine / Model dropdowns */}
        <div className="input-options-bar">
          <button
            onClick={() => setDeepMode(false)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '4px 12px', borderRadius: 20, border: '1px solid',
              fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
              fontFamily: 'var(--font-sans)', transition: 'all 0.15s',
              background: !deepMode ? 'var(--accent-light)' : 'transparent',
              borderColor: !deepMode ? 'var(--accent)' : 'var(--border-color)',
              color: !deepMode ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Search size={12} /> Fast
          </button>
          <button
            onClick={() => setDeepMode(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '4px 12px', borderRadius: 20, border: '1px solid',
              fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
              fontFamily: 'var(--font-sans)', transition: 'all 0.15s',
              background: deepMode ? 'var(--accent-light)' : 'transparent',
              borderColor: deepMode ? 'var(--accent)' : 'var(--border-color)',
              color: deepMode ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Zap size={12} /> Deep Research
          </button>

          <span className="option-separator"></span>

          {/* Search Engine Dropdown */}
          <select
            value={settings.searchEngine || 'all'}
            onChange={e => saveSettings({ searchEngine: e.target.value })}
            style={{
              padding: '4px 8px', borderRadius: 20, border: '1px solid var(--border-color)',
              fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
              fontFamily: 'var(--font-sans)', transition: 'all 0.15s',
              background: 'var(--bg-card)', color: 'var(--text-primary)',
              outline: 'none',
            }}
          >
            <option value="all">🌐 All Search Engines</option>
            <option value="google">🔍 Google Search</option>
            <option value="bing">🔎 Bing Search</option>
            <option value="news">📰 Google News</option>
          </select>

          {/* Summarizer Dropdown */}
          <select
            value={settings.summarizerType || 'api'}
            onChange={e => saveSettings({ summarizerType: e.target.value })}
            style={{
              padding: '4px 8px', borderRadius: 20, border: '1px solid var(--border-color)',
              fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
              fontFamily: 'var(--font-sans)', transition: 'all 0.15s',
              background: 'var(--bg-card)', color: 'var(--text-primary)',
              outline: 'none',
            }}
          >
            <option value="api">🤖 Cloud AI Summarizer</option>
            <option value="local">💻 Chrome AI (Gemini Nano)</option>
          </select>
        </div>

        <div className="input-box">
          <textarea
            ref={textRef}
            className="search-textarea"
            placeholder={deepMode ? 'Deep research query...' : 'Ask anything or search the web...'}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
          />
          <button
            className={`send-btn ${query.trim() ? 'active' : ''}`}
            onClick={handleSubmit}
            disabled={!query.trim()}
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>

      {/* Minimal Status Bar */}
      <div className="status-bar">
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {dailyUsage.count} / {settings.dailyLimit} searches today
          <div className="usage-bar">
            <div className="usage-bar-fill" style={{ width: `${usedPct}%`, background: usedPct > 80 ? 'var(--error)' : 'var(--accent)' }} />
          </div>
        </span>
        <span style={{ color: usedPct > 80 ? 'var(--warning)' : 'var(--text-muted)' }}>
          {usedPct > 80 ? 'Limit nearly reached' : 'Free · No key needed'}
        </span>
      </div>
    </div>
  );
};

// ─── Main ChatFeed ────────────────────────────────────────────────────────────
export default function ChatFeed({ sidebarOpen, setSidebarOpen, romanUrdu, setRomanUrdu }) {
  const {
    activeMessages, executeSearch, executeDeepSearch, startNewChat, loading,
    searchFocus, searchTimeframe, settings, saveSettings, downloadChat
  } = useEngine();
  const [showExportMenu, setShowExportMenu] = useState(false);
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [activeMessages]);

  const suggestions = [
    { title: 'Artemis II Launch', desc: 'NASA crew lunar flight timing', query: 'Artemis II mission launch date' },
    { title: 'Superconductivity', desc: 'Room-temperature claims & verifications', query: 'room temperature superconductor latest research' },
    { title: 'Fed Interest Rates', desc: 'Historic targets set by FOMC', query: 'Federal Reserve interest rate history 2024 2025' },
    { title: 'AI Safety Accords', desc: 'Bilateral agreements between US & UK', query: 'US UK AI safety accord bilateral agreement' },
  ];

  const handleSearch = (q, deep = false) => {
    if (deep) executeDeepSearch(q);
    else executeSearch(q);
  };

  const isEmpty = !activeMessages || activeMessages.length === 0;

  return (
    <div className="chat-area">
      {/* Mobile Header */}
      <div className="mobile-header">
        <button className="mobile-menu-btn icon-btn" onClick={() => setSidebarOpen && setSidebarOpen(o => !o)}>
          <Menu size={18} />
        </button>
        <div className="mobile-logo">
          <img src="/logo.png" alt="Logo" style={{ width: 18, height: 18, objectFit: 'contain', borderRadius: 2 }} />
          <span style={{ marginLeft: 6 }}>TruthEngine</span>
        </div>
        <button className="icon-btn" onClick={() => saveSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}>
          {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Desktop Top Actions */}
      <div className="top-actions-container" style={{ position: 'absolute', top: 16, right: 24, display: 'flex', gap: 8, alignItems: 'center', zIndex: 50 }}>
        {/* Export Button Menu (only visible when not empty) */}
        {!isEmpty && (
          <div className="export-menu-container" style={{ position: 'relative' }}>
            <button
              className="action-btn"
              onClick={() => setShowExportMenu(!showExportMenu)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 20, border: '1px solid var(--border-color)',
                fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                background: 'var(--bg-card)', color: 'var(--text-primary)',
                outline: 'none', transition: 'all 0.15s'
              }}
            >
              <FileText size={14} /> Export <ChevronDown size={12} />
            </button>
            
            {showExportMenu && (
              <div
                className="export-dropdown"
                style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: 6,
                  background: 'var(--bg-card)', border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)', padding: 6, width: 140,
                  boxShadow: 'var(--shadow-md)', display: 'flex', flexDirection: 'column', gap: 4,
                  zIndex: 100
                }}
              >
                <button
                  onClick={() => { downloadChat('pdf'); setShowExportMenu(false); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-primary)',
                    textAlign: 'left', padding: '6px 12px', fontSize: '0.78rem',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', width: '100%',
                    display: 'flex', alignItems: 'center', gap: 6
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  📄 PDF
                </button>
                <button
                  onClick={() => { downloadChat('excel'); setShowExportMenu(false); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-primary)',
                    textAlign: 'left', padding: '6px 12px', fontSize: '0.78rem',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', width: '100%',
                    display: 'flex', alignItems: 'center', gap: 6
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  📊 Excel
                </button>
                <button
                  onClick={() => { downloadChat('csv'); setShowExportMenu(false); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-primary)',
                    textAlign: 'left', padding: '6px 12px', fontSize: '0.78rem',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', width: '100%',
                    display: 'flex', alignItems: 'center', gap: 6
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  📝 CSV
                </button>
                <button
                  onClick={() => { downloadChat('zip'); setShowExportMenu(false); }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-primary)',
                    textAlign: 'left', padding: '6px 12px', fontSize: '0.78rem',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', width: '100%',
                    display: 'flex', alignItems: 'center', gap: 6
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  🤐 ZIP Archive
                </button>
              </div>
            )}
          </div>
        )}

        <button
          className="theme-toggle-desktop"
          style={{ position: 'static' }}
          onClick={() => saveSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          title={settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Scrollable feed */}
      <div ref={feedRef} className="chat-feed">
        {isEmpty ? (
          <div className="chat-feed-container" style={{ justifyContent: 'center', minHeight: '100%' }}>
            <WelcomeScreen onSearch={(q) => handleSearch(q)} suggestions={suggestions} />
          </div>
        ) : (
          <div className="chat-feed-container">
            {activeMessages.map((msg) => (
              <div key={msg.id} className={`message-row ${msg.role}`}>
                {msg.role === 'user' ? (
                  <div className="user-message">{msg.content}</div>
                ) : (
                  <ResultBlock message={msg} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sticky Input */}
      <InputArea onSearch={handleSearch} />
    </div>
  );
}
