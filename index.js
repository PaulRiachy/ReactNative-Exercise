/**
 * @format
 */

import 'react-native-gesture-handler';
import { setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { getExerciseMessaging, recordNotification } from './src/services/notifications';

const messaging = getExerciseMessaging();
if (messaging) {
  setBackgroundMessageHandler(messaging, async message => {
    await recordNotification(message);
  });
}

AppRegistry.registerComponent(appName, () => App);
