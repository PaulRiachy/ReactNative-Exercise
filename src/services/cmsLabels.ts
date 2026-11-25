import { CMS_URL } from '@env';
import { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import fallback from '../labels.json';

type Labels = typeof fallback;
const labelKeys = Object.keys(fallback) as Array<keyof Labels>;
const cmsUrl = (CMS_URL?.trim() || (__DEV__ ? 'http://127.0.0.1:3000' : '')).replace(
  /\/+$/,
  '',
);

export const LabelsContext = createContext<Labels>(fallback);

export function useLabels() {
  return useContext(LabelsContext);
}

function parseLabels(value: unknown): Labels {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid CMS response.');
  }

  const incoming = value as Record<string, unknown>;
  const labels = { ...fallback };
  for (const key of labelKeys) {
    const text = incoming[key];
    if (typeof text === 'string' && text.trim() && text.length <= 200) {
      labels[key] = text;
    }
  }
  return labels;
}

export function useCmsLabels() {
  const [labels, setLabels] = useState(fallback);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    let request: AbortController | undefined;
    let splashVisible = false;
    let firstFetchDone = false;
    const splashDelay = setTimeout(() => {
      splashVisible = true;
      finishStartup();
    }, 450);

    function finishStartup() {
      if (mounted && firstFetchDone && splashVisible) {
        setReady(true);
      }
    }

    async function refresh() {
      if (!cmsUrl || request) {
        return;
      }

      const controller = new AbortController();
      request = controller;
      const deadline = setTimeout(() => controller.abort(), 3000);

      try {
        const response = await fetch(cmsUrl + '/api/labels', {
          signal: controller.signal,
        });
        if (!response.ok) {
          return;
        }
        const next = parseLabels(await response.json());
        if (mounted) {
          setLabels(current =>
            labelKeys.every(key => current[key] === next[key]) ? current : next,
          );
        }
      } catch {
        // Keep the bundled labels on startup and the last loaded labels afterward.
      } finally {
        clearTimeout(deadline);
        request = undefined;
      }
    }

    refresh().finally(() => {
      firstFetchDone = true;
      finishStartup();
    });
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refresh();
      }
    });
    const poll = setInterval(() => {
      if (AppState.currentState === 'active') {
        refresh();
      }
    }, 15000);

    return () => {
      mounted = false;
      request?.abort();
      clearTimeout(splashDelay);
      clearInterval(poll);
      appState.remove();
    };
  }, []);

  return { labels, ready };
}
