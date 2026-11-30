import { useEffect, useState } from 'react';
import { AppState, NativeModules } from 'react-native';
import { cmsUrl } from './cmsLabels';

const nativeScreenSecurity = NativeModules.ApexScreenSecurity as
  | { isEnabled(): Promise<boolean>; setEnabled(enabled: boolean): Promise<boolean> }
  | undefined;

/**
 * Keeps Android's FLAG_SECURE in sync with the CMS `screenCaptureProtection` setting.
 * Native code applies the last saved value (default: on) before JavaScript starts. This hook
 * refreshes it on startup, when the app returns to the foreground, and every 15 seconds.
 * A failed request keeps the current value.
 */
export function useScreenSecurity() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let mounted = true;
    let request: AbortController | undefined;
    let cmsAnswered = false;

    // Show the value native code applied at launch until the CMS answers.
    nativeScreenSecurity
      ?.isEnabled()
      .then(saved => {
        if (mounted && !cmsAnswered) setEnabled(saved);
      })
      .catch(() => {});

    async function refresh() {
      if (!cmsUrl || request) {
        return;
      }

      const controller = new AbortController();
      request = controller;
      const deadline = setTimeout(() => controller.abort(), 3000);

      try {
        const response = await fetch(cmsUrl + '/api/settings', { signal: controller.signal });
        if (!response.ok) {
          return;
        }
        const settings: unknown = await response.json();
        const next =
          settings && typeof settings === 'object'
            ? (settings as Record<string, unknown>).screenCaptureProtection
            : undefined;
        if (typeof next !== 'boolean') {
          return;
        }
        await nativeScreenSecurity?.setEnabled(next);
        cmsAnswered = true;
        if (mounted) {
          setEnabled(next);
        }
      } catch {
        // Keep the current protection state when the CMS is unreachable.
      } finally {
        clearTimeout(deadline);
        request = undefined;
      }
    }

    refresh();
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
      clearInterval(poll);
      appState.remove();
    };
  }, []);

  return { enabled };
}
