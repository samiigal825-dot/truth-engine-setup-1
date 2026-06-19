import { pipeline, env } from '@huggingface/transformers';

env.backends.onnx.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
env.allowLocalModels = false;

const MODEL_ID = 'Xenova/flan-t5-small';
let pipe = null;
let isLoading = false;

async function loadModel() {
  if (pipe) return true;
  if (isLoading) return false;
  isLoading = true;

  self.postMessage({ type: 'loading_start' });

  try {
    pipe = await pipeline('text2text-generation', MODEL_ID, {
      progress_callback: ({ status, progress, file, loaded, total }) => {
        if (status === 'downloading' || status === 'progress') {
          self.postMessage({
            type: 'progress',
            progress: Math.round(progress || 0),
            file: (file || '').split('/').pop(),
            loaded: loaded || 0,
            total: total || 0,
          });
        }
      },
    });
    self.postMessage({ type: 'ready' });
    return true;
  } catch (err) {
    self.postMessage({ type: 'load_error', error: err.message });
    pipe = null;
    return false;
  } finally {
    isLoading = false;
  }
}

self.addEventListener('message', async ({ data }) => {
  const { type, payload } = data;

  if (type === 'load') {
    await loadModel();
    return;
  }

  if (type === 'infer') {
    const { prompt, id } = payload;

    if (!pipe) {
      const ok = await loadModel();
      if (!ok) {
        self.postMessage({ type: 'infer_error', id, error: 'Model failed to load' });
        return;
      }
    }

    try {
      const result = await pipe(prompt, {
        max_new_tokens: 280,
        do_sample: false,
      });

      const text = (result[0]?.generated_text || '').trim();

      const chunks = text.match(/\S+\s*/g) || [];
      let accumulated = '';
      for (const chunk of chunks) {
        accumulated += chunk;
        self.postMessage({ type: 'token', id, token: chunk, partial: accumulated });
        await new Promise((r) => setTimeout(r, 18));
      }

      self.postMessage({ type: 'infer_done', id, text });
    } catch (err) {
      self.postMessage({ type: 'infer_error', id, error: err.message });
    }
  }
});
