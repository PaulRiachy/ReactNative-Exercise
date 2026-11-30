import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { showDialog } from './components/SecureDialog';
import { verifyBiometrics } from './services/biometrics';
import { useLabels } from './services/cmsLabels';
import {
  notificationsKey,
  requestNotificationPermission,
  updatePushSubscription,
} from './services/notifications';

const themeKey = 'apex.dark-mode';
const biometricsKey = 'apex.biometric-login';
const walkthroughKey = 'apex.walkthrough-complete';

export function usePreferences() {
  const labels = useLabels();
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricEmail, setBiometricEmail] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationsBusy, setNotificationsBusy] = useState(false);
  const [walkthroughComplete, setWalkthroughComplete] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.multiGet([themeKey, biometricsKey, walkthroughKey, notificationsKey])
      .then(entries => {
        if (mounted) {
          const saved = new Map(entries);
          setDark(saved.get(themeKey) === 'true');
          const biometric = saved.get(biometricsKey);
          const email = biometric?.includes('@') ? biometric : null;
          setBiometricEmail(email);
          setBiometricEnabled(biometric === 'true' || email !== null);
          setWalkthroughComplete(saved.get(walkthroughKey) === 'true');
          if (saved.get(notificationsKey) === 'false') {
            setNotificationsEnabled(false);
            updatePushSubscription(false).catch(() => {
              console.warn('Could not pause the Firebase subscription.');
            });
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) {
          setReady(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (ready) {
      Appearance.setColorScheme(dark ? 'dark' : 'light');
    }
  }, [dark, ready]);

  function changeTheme(enabled: boolean) {
    setDark(enabled);
    AsyncStorage.setItem(themeKey, String(enabled)).catch(() => {
      showDialog(labels.settingsError);
    });
  }

  async function changeBiometrics(enabled: boolean, email: string | null) {
    if (biometricBusy) {
      return;
    }

    setBiometricBusy(true);
    try {
      if (enabled) {
        const result = await verifyBiometrics(labels.enableBiometrics, labels.cancel);
        if (result !== 'verified') {
          if (result !== 'cancelled') {
            showDialog(
              result === 'unavailable' ? labels.biometricUnavailable : labels.biometricError,
            );
          }
          return;
        }
      }

      await AsyncStorage.setItem(biometricsKey, enabled ? (email ?? 'true') : 'false');
      setBiometricEnabled(enabled);
      setBiometricEmail(enabled ? email : null);
    } catch {
      showDialog(labels.settingsError);
    } finally {
      setBiometricBusy(false);
    }
  }

  async function changeNotifications(enabled: boolean) {
    if (notificationsBusy) return;
    setNotificationsBusy(true);
    try {
      await AsyncStorage.setItem(notificationsKey, String(enabled));
      setNotificationsEnabled(enabled);
      await updatePushSubscription(enabled);
      if (enabled) await requestNotificationPermission();
    } catch {
      showDialog(labels.notificationSettingsError);
    } finally {
      setNotificationsBusy(false);
    }
  }

  async function completeWalkthrough() {
    setWalkthroughComplete(true);
    await AsyncStorage.setItem(walkthroughKey, 'true').catch(error => {
      console.warn('Could not save walkthrough completion.', error);
    });
  }

  return {
    ready,
    dark,
    biometricEnabled,
    biometricBusy,
    biometricEmail,
    notificationsEnabled,
    notificationsBusy,
    changeTheme,
    changeBiometrics,
    changeNotifications,
    walkthroughComplete,
    completeWalkthrough,
  };
}
