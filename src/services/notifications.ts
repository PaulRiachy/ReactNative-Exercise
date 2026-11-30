import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps } from '@react-native-firebase/app';
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  setAutoInitEnabled,
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { showDialog } from '../components/SecureDialog';
import { useLabels } from './cmsLabels';

const storageKey = 'apex.notification-message-ids';
export const notificationsKey = 'apex.notifications-enabled';
type RemoteMessage = FirebaseMessagingTypes.RemoteMessage;

// Android foreground and headless handlers can both see the same message.
// Serialize storage updates and persist IDs so a later notification tap counts once.
let pendingWrite: Promise<unknown> = Promise.resolve();
let subscriptionUpdate: Promise<unknown> = Promise.resolve();
const countListeners = new Set<(count: number) => void>();

async function readMessageIds(): Promise<string[]> {
  const stored = await AsyncStorage.getItem(storageKey);
  return stored === null ? [] : JSON.parse(stored);
}

export function recordNotification({
  messageId: id,
}: Pick<RemoteMessage, 'messageId'>) {
  const write = pendingWrite.then(async () => {
    const ids = await readMessageIds();
    if (!id || ids.includes(id) || await AsyncStorage.getItem(notificationsKey) === 'false') {
      return { count: ids.length, added: false };
    }

    ids.push(id);
    await AsyncStorage.setItem(storageKey, JSON.stringify(ids));
    for (const listener of countListeners) {
      listener(ids.length);
    }
    return { count: ids.length, added: true };
  });
  pendingWrite = write.catch(() => undefined);
  return write;
}

export function getExerciseMessaging() {
  return getApps().length ? getMessaging() : null;
}

export function updatePushSubscription(enabled: boolean) {
  const update = subscriptionUpdate.then(async () => {
    const messaging = getExerciseMessaging();
    if (messaging) {
      await setAutoInitEnabled(messaging, enabled);
      if (!enabled) await deleteToken(messaging);
    }
  });
  subscriptionUpdate = update.catch(() => undefined);
  return update;
}

export async function requestNotificationPermission() {
  if (
    getExerciseMessaging() &&
    Platform.OS === 'android' &&
    Number(Platform.Version) >= 33
  ) {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }
}

function logNotificationError(error: unknown) {
  console.warn('Could not update Apex notifications.', error);
}

export function useNotificationCount() {
  const [count, setCount] = useState(0);
  const notificationTitle = useLabels().notificationTitle;

  useEffect(() => {
    let active = true;

    function updateCount(value: number) {
      if (active) {
        setCount(current => Math.max(current, value));
      }
    }

    async function refreshCount() {
      await pendingWrite;
      updateCount((await readMessageIds()).length);
    }

    async function handle(message: RemoteMessage | null, foreground = false) {
      if (!message) {
        return;
      }

      const result = await recordNotification(message);
      updateCount(result.count);
      if (active && foreground && result.added && message.notification) {
        showDialog(
          message.notification.title || notificationTitle,
          message.notification.body,
        );
      }
    }

    refreshCount().catch(logNotificationError);
    countListeners.add(updateCount);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshCount().catch(logNotificationError);
      }
    });
    const messaging = getExerciseMessaging();
    const unsubscribeForeground =
      messaging &&
      onMessage(messaging, message => {
        handle(message, true).catch(logNotificationError);
      });
    const unsubscribeOpened =
      messaging &&
      onNotificationOpenedApp(messaging, message => {
        handle(message).catch(logNotificationError);
      });

    if (messaging) {
      getInitialNotification(messaging)
        .then(message => handle(message))
        .catch(logNotificationError);
    }

    return () => {
      active = false;
      countListeners.delete(updateCount);
      appState.remove();
      unsubscribeForeground?.();
      unsubscribeOpened?.();
    };
  }, [notificationTitle]);

  return count;
}
