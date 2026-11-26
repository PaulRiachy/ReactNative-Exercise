import { CMS_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import english from '../labels.json';
import arabic from '../labels.ar.json';

export type Language = 'en' | 'ar';
type Labels = typeof english;
const fallbacks: Record<Language, Labels> = { en: english, ar: arabic };
const languageKey = 'apex.language';
const labelKeys = Object.keys(english) as Array<keyof Labels>;
export const cmsUrl = (CMS_URL?.trim() || (__DEV__ ? 'http://127.0.0.1:3000' : '')).replace(
  /\/+$/,
  '',
);

export const LabelsContext = createContext<Labels>(english);

export function useLabels() {
  return useContext(LabelsContext);
}

function parseLabels(value: unknown, language: Language): Labels {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid CMS response.');
  }

  const incoming = value as Record<string, unknown>;
  const labels = { ...fallbacks[language] };
  for (const key of labelKeys) {
    const text = incoming[key];
    if (typeof text === 'string' && text.trim() && text.length <= 200) {
      labels[key] = text;
    }
  }
  return labels;
}

export function useCmsLabels() {
  const [language, setLanguage] = useState<Language | null>(null);
  const [content, setContent] = useState<Partial<Record<Language, Labels>>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(languageKey)
      .catch(() => null)
      .then(saved => {
        if (mounted) setLanguage(saved === 'ar' ? 'ar' : 'en');
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!language) return;
    const selectedLanguage = language;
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
        const suffix = selectedLanguage === 'ar' ? '?lang=ar' : '';
        const response = await fetch(cmsUrl + '/api/labels' + suffix, {
          signal: controller.signal,
        });
        if (!response.ok) {
          return;
        }
        const next = parseLabels(await response.json(), selectedLanguage);
        if (mounted) {
          setContent(current => {
            const previous = current[selectedLanguage];
            return previous && labelKeys.every(key => previous[key] === next[key])
              ? current
              : { ...current, [selectedLanguage]: next };
          });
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
  }, [language]);

  function changeLanguage(next: Language) {
    setLanguage(next);
    AsyncStorage.setItem(languageKey, next).catch(() => {
      console.warn('Could not save the language preference.');
    });
  }

  const activeLanguage = language ?? 'en';
  return {
    labels: content[activeLanguage] ?? fallbacks[activeLanguage],
    language: activeLanguage,
    changeLanguage,
    ready,
  };
}
