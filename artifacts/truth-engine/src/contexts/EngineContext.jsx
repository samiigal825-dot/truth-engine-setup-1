import React, { createContext, useContext, useState, useEffect } from 'react';

const EngineContext = createContext();
export const useEngine = () => useContext(EngineContext);

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, '') || '';

export const EngineProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    llmProvider: localStorage.getItem('te_llm_provider') || 'search',
    geminiKey: localStorage.getItem('te_gemini_key') || import.meta.env.VITE_GEMINI_API_KEY || '',
    geminiModel: localStorage.getItem('te_gemini_model') || 'gemini-1.5-flash',
    openaiKey: localStorage.getItem('te_openai_key') || import.meta.env.VITE_OPENAI_API_KEY || '',
    openaiModel: localStorage.getItem('te_openai_model') || 'gpt-4o-mini',
    ollamaHost: localStorage.getItem('te_ollama_host') || 'http://localhost:11434',
    ollamaModel: localStorage.getItem('te_ollama_model') || 'llama3',
    searchProvider: localStorage.getItem('te_search_provider') || 'auto',
    braveKey: localStorage.getItem('te_brave_key') || import.meta.env.VITE_BRAVE_SEARCH_API_KEY || '',
    serperKey: localStorage.getItem('te_serper_key') || import.meta.env.VITE_SERPER_API_KEY || '',
    googleKey: localStorage.getItem('te_google_key') || '',
    googleCx: localStorage.getItem('te_google_cx') || '',
    activeSearchEngines: JSON.parse(localStorage.getItem('te_active_search_engines') || '["duckduckgo","wikipedia"]'),
    synthesisMode: localStorage.getItem('te_synthesis_mode') || 'search',
    dailyLimit: parseInt(localStorage.getItem('te_daily_limit') || '50'),
  });

  const [history, setHistory] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [dailyUsage, setDailyUsage] = useState({ count: 0, date: '' });
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [currentResult, setCurrentResult] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [searchFocus, setSearchFocus] = useState('all');
  const [searchTimeframe, setSearchTimeframe] = useState('anytime');

  useEffect(() => {
    const stored = localStorage.getItem('te_history');
    if (stored) try { setHistory(JSON.parse(stored)); } catch {}
    const storedSaved = localStorage.getItem('te_saved');
    if (storedSaved) try { setSavedItems(JSON.parse(storedSaved)); } catch {}
    const storedSessions = localStorage.getItem('te_sessions');
    if (storedSessions) {
      try {
        const parsed = JSON.parse(storedSessions);
        setSessions(parsed);
        if (parsed.length > 0) {
          const last = [...parsed[0].messages].reverse().find(m => m.role === 'assistant' && m.results);
          if (last) setCurrentResult(last.results);
        }
      } catch {}
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const storedUsage = localStorage.getItem('te_usage');
    if (storedUsage) {
      try {
        const parsed = JSON.parse(storedUsage);
        setDailyUsage(parsed.date === todayStr ? parsed : { count: 0, date: todayStr });
      } catch { setDailyUsage({ count: 0, date: todayStr }); }
    } else {
      setDailyUsage({ count: 0, date: todayStr });
    }
  }, []);

  const saveSettings = (newSettings) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    const toStore = {
      te_llm_provider: updated.llmProvider,
      te_gemini_key: updated.geminiKey,
      te_gemini_model: updated.geminiModel,
      te_openai_key: updated.openaiKey,
      te_openai_model: updated.openaiModel,
      te_ollama_host: updated.ollamaHost,
      te_ollama_model: updated.ollamaModel,
      te_search_provider: updated.searchProvider,
      te_brave_key: updated.braveKey,
      te_serper_key: updated.serperKey,
      te_google_key: updated.googleKey,
      te_google_cx: updated.googleCx,
      te_synthesis_mode: updated.synthesisMode,
      te_daily_limit: updated.dailyLimit.toString(),
    };
    Object.entries(toStore).forEach(([k, v]) => localStorage.setItem(k, v));
    localStorage.setItem('te_active_search_engines', JSON.stringify(updated.activeSearchEngines));
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setActiveMessages([]);
    setCurrentResult(null);
  };

  const selectSession = (id) => {
    const sess = sessions.find(s => s.id === id);
    if (sess) {
      setActiveSessionId(id);
      setActiveMessages(sess.messages || []);
      const last = [...(sess.messages || [])].reverse().find(m => m.role === 'assistant' && m.results);
      setCurrentResult(last?.results || null);
    }
  };

  const deleteSession = (id) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));
    const newHistory = history.filter(h => h.id !== id);
    setHistory(newHistory);
    localStorage.setItem('te_history', JSON.stringify(newHistory));
    localStorage.removeItem(`te_res_${id}`);
    if (activeSessionId === id) {
      updated.length > 0 ? selectSession(updated[0].id) : startNewChat();
    }
  };

  const renameSession = (id, newTitle) => {
    const updated = sessions.map(s => s.id === id ? { ...s, title: newTitle } : s);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));
    const newHistory = history.map(h => h.id === id ? { ...h, query: newTitle } : h);
    setHistory(newHistory);
    localStorage.setItem('te_history', JSON.stringify(newHistory));
  };

  const togglePinSession = (id) => {
    const updated = sessions.map(s => s.id === id ? { ...s, pinned: !s.pinned } : s);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));
  };

  const toggleSaveResult = (result) => {
    setSavedItems(prev => {
      const exists = prev.some(item => item.id === result.id);
      const updated = exists ? prev.filter(item => item.id !== result.id) : [...prev, result];
      localStorage.setItem('te_saved', JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    setSessions([]);
    setCurrentResult(null);
    localStorage.removeItem('te_history');
    localStorage.removeItem('te_sessions');
    startNewChat();
  };

  // ─── Math Calculator ─────────────────────────────────────────────────────
  const calcMath = (query) => {
    try {
      const sanitized = query.replace(/[^0-9+\-*/().\s^%]/g, '').trim();
      if (!sanitized) return null;
      const result = new Function(`return (${sanitized})`)();
      if (typeof result !== 'number' || !isFinite(result)) return null;
      return {
        id: 'res_calc_' + Date.now(),
        query,
        questionType: 'math',
        featuredAnswer: `${query} = ${result}`,
        featuredSource: 'Calculator',
        featuredUrl: '',
        detailedAnswer: `**${query} = ${result}**\n\nCalculated instantly.`,
        sources: [],
        timeline: [],
        tables: [],
        followUpQuestions: [`What is ${result} squared?`, `Convert ${result} to binary`, `Factors of ${Math.round(result)}`],
        confidenceScore: 100,
        routedEngine: 'Local Calculator',
        contradictions: '',
      };
    } catch { return null; }
  };

  // ─── Execute Search ───────────────────────────────────────────────────────
  const executeSearch = async (query, isDeep = false) => {
    if (!query?.trim()) return;
    if (dailyUsage.count >= settings.dailyLimit) {
      alert(`Daily limit of ${settings.dailyLimit} queries reached. Increase limit in Settings → General.`);
      return;
    }

    setLoading(true);

    // Check cache first (quick search only)
    if (!isDeep) {
      const normQ = query.toLowerCase().trim();
      const cached = history.find(h => h.query.toLowerCase().trim() === normQ);
      if (cached) {
        const cachedData = localStorage.getItem(`te_res_${cached.id}`);
        if (cachedData) {
          try {
            const parsed = JSON.parse(cachedData);
            parsed.routedEngine = (parsed.routedEngine || 'TruthEngine') + ' (Cache)';
            await _deliver(parsed, query, null, false);
            setLoading(false);
            return;
          } catch {}
        }
      }
    }

    // Math shortcut
    const mathRegex = /^[\d\s+\-*/().^%]+$/;
    const hasMath = /[+\-*/]/.test(query);
    if (mathRegex.test(query) && hasMath) {
      const mathResult = calcMath(query);
      if (mathResult) {
        await _deliver(mathResult, query, null, false);
        setLoading(false);
        return;
      }
    }

    const sessId = activeSessionId || ('sess_' + Date.now());
    const isNewSess = !activeSessionId;
    const asstLoadingId = 'msg_asst_loading';

    const deepSteps = [
      { id: 'route',    label: '🔍 Query Analysis',         text: 'Deep research mode — planning 9 research rounds' },
      { id: 'r1',       label: '🌐 Round 1: Core Search',   text: 'Fetching DDG Instant + Wikipedia summary + web results...' },
      { id: 'r2',       label: '📖 Round 2: Wikipedia Full','text': 'Reading full Wikipedia article and related links...' },
      { id: 'r3',       label: '🌐 Round 3: Detailed View', text: 'Searching for detailed analysis and expert explanations...' },
      { id: 'r4',       label: '📜 Round 4: History',       text: 'Researching historical background and origins...' },
      { id: 'r5',       label: '📚 Round 5: Related Wiki',  text: 'Fetching related Wikipedia articles for broader context...' },
      { id: 'r6',       label: '🔬 Round 6: Research Data', text: 'Looking for studies, research findings, and evidence...' },
      { id: 'r7',       label: '📰 Round 7: Latest News',   text: 'Checking 2024–2025 developments and updates...' },
      { id: 'r8',       label: '⚖️ Round 8: Perspectives',  text: 'Gathering alternative views and criticism...' },
      { id: 'r9',       label: '📖 Round 9: Secondary Wiki','text': 'Fetching secondary Wikipedia sources...' },
      { id: 'compile',  label: '⚡ Synthesizing Answer',    text: 'Building comprehensive answer from all 9 rounds...' },
    ];

    const quickTrace = [
      { id: 'route',   label: '🔍 Query Analysis',       status: 'done',    text: 'Query routed to search engines' },
      { id: 'search',  label: '🌐 Web Search',           status: 'active',  text: `Querying DuckDuckGo + Wikipedia...` },
      { id: 'extract', label: '📄 Content Extraction',   status: 'active',  text: 'Extracting key facts' },
      { id: 'compile', label: '⚡ Answer Compilation',   status: 'pending', text: 'Synthesizing verified answer...' },
    ];

    const initialTrace = isDeep
      ? deepSteps.map((s, i) => ({ ...s, status: i === 0 ? 'done' : i === 1 ? 'active' : 'pending' }))
      : quickTrace;

    const userMsg = { id: 'msg_user_' + Date.now(), role: 'user', content: query };
    const loadingMsg = { id: asstLoadingId, role: 'assistant', loading: true, isDeep, trace: initialTrace };

    let msgs = [];
    if (isNewSess) {
      msgs = [userMsg, loadingMsg];
      setActiveMessages(msgs);
      setActiveSessionId(sessId);
    } else {
      setActiveMessages(prev => { msgs = [...prev, userMsg, loadingMsg]; return msgs; });
    }

    const engines = settings.activeSearchEngines.join(',');
    const params = new URLSearchParams({
      q: query.trim(),
      focus: searchFocus,
      timeframe: searchTimeframe,
      engines,
      ...(settings.braveKey ? { braveKey: settings.braveKey } : {}),
      ...(settings.serperKey ? { serperKey: settings.serperKey } : {}),
    });

    const endpoint = isDeep ? 'deep' : 'quick';
    const apiUrl = `${BASE_URL}/api/search/${endpoint}?${params}`;

    // For deep search: advance trace steps on a timer every ~7s
    let traceTimer = null;
    if (isDeep) {
      let currentStep = 1; // start at index 1 (r1 is active)
      traceTimer = setInterval(() => {
        currentStep++;
        if (currentStep >= deepSteps.length) { clearInterval(traceTimer); return; }
        setActiveMessages(prev => prev.map(m => {
          if (m.id !== asstLoadingId) return m;
          const updated = (m.trace || []).map((t, idx) => {
            if (idx < currentStep) return { ...t, status: 'done' };
            if (idx === currentStep) return { ...t, status: 'active' };
            return { ...t, status: 'pending' };
          });
          return { ...m, trace: updated };
        }));
      }, 7000);
    }

    try {
      if (!isDeep) {
        setActiveMessages(prev => prev.map(m => m.id === asstLoadingId
          ? { ...m, trace: m.trace.map(t => t.id === 'search' ? { ...t, status: 'done' } : t.id === 'extract' ? { ...t, status: 'active' } : t) }
          : m));
      }

      const res = await fetch(apiUrl);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `HTTP ${res.status}`);
      }
      const data = await res.json();

      if (traceTimer) clearInterval(traceTimer);

      // Mark all steps done before delivery
      setActiveMessages(prev => prev.map(m => m.id === asstLoadingId
        ? { ...m, trace: (m.trace || []).map(t => ({ ...t, status: 'done' })) }
        : m));

      await new Promise(r => setTimeout(r, 350));

      await _deliver(data, query, sessId, isNewSess, msgs, asstLoadingId);
    } catch (err) {
      if (traceTimer) clearInterval(traceTimer);
      setActiveMessages(prev => prev.map(m =>
        m.id === asstLoadingId
          ? { ...m, loading: false, error: true, errorMessage: `Search failed: ${err.message}. Check your network connection and try again.` }
          : m
      ));
    } finally {
      setLoading(false);
    }
  };

  const _deliver = async (finalResult, query, sessId, isNewSess, msgs, loadingId) => {
    setCurrentResult(finalResult);

    const resolvedMsgs = msgs || activeMessages;
    const resolvedLoadingId = loadingId || 'msg_asst_loading';

    const updatedMsgs = resolvedMsgs.map(m =>
      m.id === resolvedLoadingId
        ? { id: finalResult.id, role: 'assistant', results: finalResult, loading: false }
        : m
    );

    // If no loading msg found (cache/math case), just append
    const hasResult = updatedMsgs.some(m => m.id === finalResult.id);
    const finalMsgs = hasResult ? updatedMsgs : [
      ...resolvedMsgs.filter(m => m.role !== 'assistant' || !m.loading),
      { id: finalResult.id, role: 'assistant', results: finalResult }
    ];

    setActiveMessages(finalMsgs);

    setSessions(prev => {
      let updated;
      const resolvedSessId = sessId || activeSessionId;
      if (isNewSess) {
        const newSess = {
          id: resolvedSessId,
          title: query.slice(0, 35) + (query.length > 35 ? '...' : ''),
          messages: finalMsgs,
          pinned: false,
          timestamp: new Date().toISOString(),
        };
        updated = [newSess, ...prev];
      } else {
        updated = prev.map(s =>
          s.id === resolvedSessId ? { ...s, messages: finalMsgs, timestamp: new Date().toISOString() } : s
        );
      }
      localStorage.setItem('te_sessions', JSON.stringify(updated));
      return updated;
    });

    setHistory(prev => {
      const resolvedSessId = sessId || activeSessionId;
      const newHistory = [
        { id: resolvedSessId || finalResult.id, query, timestamp: new Date().toISOString() },
        ...prev.filter(h => h.id !== resolvedSessId).slice(0, 49),
      ];
      localStorage.setItem('te_history', JSON.stringify(newHistory));
      localStorage.setItem(`te_res_${resolvedSessId || finalResult.id}`, JSON.stringify(finalResult));
      return newHistory;
    });

    setDailyUsage(prev => {
      const newUsage = { count: prev.count + 1, date: new Date().toISOString().split('T')[0] };
      localStorage.setItem('te_usage', JSON.stringify(newUsage));
      return newUsage;
    });
  };

  const executeDeepSearch = (query) => executeSearch(query, true);

  return (
    <EngineContext.Provider value={{
      settings, saveSettings,
      history, savedItems, dailyUsage,
      loading, statusText, currentResult,
      sessions, activeSessionId, activeMessages,
      searchFocus, setSearchFocus,
      searchTimeframe, setSearchTimeframe,
      executeSearch, executeDeepSearch,
      selectSession, deleteSession, renameSession, togglePinSession,
      toggleSaveResult, clearHistory, startNewChat,
    }}>
      {children}
    </EngineContext.Provider>
  );
};
