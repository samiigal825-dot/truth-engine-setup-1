import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const AIContext = createContext();
export const useAI = () => useContext(AIContext);

export const AIProvider = ({ children }) => {
  const [modelStatus, setModelStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [progressFile, setProgressFile] = useState('');
  const workerRef = useRef(null);
  const pendingRef = useRef({});

  useEffect(() => {
    let worker;
    try {
      worker = new Worker(new URL('../workers/ai.worker.js', import.meta.url), { type: 'module' });
      workerRef.current = worker;

      worker.addEventListener('message', ({ data }) => {
        const { type, ...rest } = data;

        if (type === 'loading_start') {
          setModelStatus('loading');
        } else if (type === 'progress') {
          setProgress(rest.progress || 0);
          setProgressFile(rest.file || '');
        } else if (type === 'ready') {
          setModelStatus('ready');
          setProgress(100);
        } else if (type === 'load_error') {
          setModelStatus('error');
          console.error('AI worker load error:', rest.error);
        } else if (type === 'token') {
          const cb = pendingRef.current[rest.id];
          if (cb?.onToken) cb.onToken(rest.token, rest.partial);
        } else if (type === 'infer_done') {
          const cb = pendingRef.current[rest.id];
          if (cb?.onDone) cb.onDone(rest.text);
          delete pendingRef.current[rest.id];
        } else if (type === 'infer_error') {
          const cb = pendingRef.current[rest.id];
          if (cb?.onError) cb.onError(rest.error);
          delete pendingRef.current[rest.id];
        }
      });
    } catch (e) {
      console.error('Failed to create AI worker:', e);
      setModelStatus('error');
    }

    return () => {
      worker?.terminate();
    };
  }, []);

  const loadModel = useCallback(() => {
    if (modelStatus === 'idle') {
      setModelStatus('loading');
      workerRef.current?.postMessage({ type: 'load' });
    }
  }, [modelStatus]);

  const runInference = useCallback(({ prompt, onToken, onDone, onError }) => {
    const id = 'inf_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    pendingRef.current[id] = { onToken, onDone, onError };
    workerRef.current?.postMessage({ type: 'infer', payload: { prompt, id } });
    if (modelStatus === 'idle') {
      setModelStatus('loading');
    }
    return id;
  }, [modelStatus]);

  return (
    <AIContext.Provider value={{ modelStatus, progress, progressFile, loadModel, runInference }}>
      {children}
    </AIContext.Provider>
  );
};
