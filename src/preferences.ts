import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Alert, Appearance } from 'react-native';
import { verifyBiometrics } from './services/biometrics';
import { useLabels } from './services/cmsLabels';

const themeKey = 'apex.dark-mode';
const biometricsKey = 'apex.biometric-login';
const walkthroughKey = 'apex.walkthrough-complete';

export function usePreferences() {
  const labels = useLabels();
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [walkthroughComplete, setWalkthroughComplete] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.multiGet([themeKey, biometricsKey, walkthroughKey])
      .then(entries => {
        if (mounted) {
          const saved = new Map(entries);
          setDark(saved.get(themeKey) === 'true');
          setBiometricEnabled(saved.get(biometricsKey) === 'true');
          setWalkthroughComplete(saved.get(walkthroughKey) === 'true');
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
      Alert.alert(labels.settingsError);
    });
  }

  async function changeBiometrics(enabled: boolean) {
    if (biometricBusy) {
      return;
    }

    setBiometricBusy(true);
    try {
      if (enabled) {
        const result = await verifyBiometrics(labels.enableBiometrics, labels.cancel);
        if (result !== 'verified') {
          if (result !== 'cancelled') {
            Alert.alert(
              result === 'unavailable' ? labels.biometricUnavailable : labels.biometricError,
            );
          }
          return;
        }
      }

      await AsyncStorage.setItem(biometricsKey, String(enabled));
      setBiometricEnabled(enabled);
    } catch {
      Alert.alert(labels.settingsError);
    } finally {
      setBiometricBusy(false);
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
    changeTheme,
    changeBiometrics,
    walkthroughComplete,
    completeWalkthrough,
  };
}
