import { NavigationContainer, ThemeProvider } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeDrawer, type HomeDrawerSettings } from './src/navigation/HomeDrawer';
import { usePreferences } from './src/preferences';
import { CashScreen } from './src/screens/CashScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { WalkthroughScreen } from './src/screens/WalkthroughScreen';
import { WhishScreen } from './src/screens/WhishScreen';
import { LabelsContext, useCmsLabels, useLabels } from './src/services/cmsLabels';
import type { Country } from './src/services/countries';
import { requestNotificationPermission, useNotificationCount } from './src/services/notifications';
import { darkTheme, lightTheme } from './src/theme';

type StackRoutes = {
  Login: undefined;
  Walkthrough: undefined;
  Main: undefined;
  Cash: { country: Country };
  Whish: undefined;
};

const Stack = createNativeStackNavigator<StackRoutes>();
const Drawer = createDrawerNavigator<{ Home: undefined }>();

type MainProps = {
  settings: HomeDrawerSettings;
  onCash: (country: Country) => void;
  onWhish: () => void;
};

function Main({ settings, onCash, onWhish }: MainProps) {
  const labels = useLabels();

  return (
    <Drawer.Navigator
      drawerContent={props => <HomeDrawer {...props} {...settings} />}
      screenOptions={{ drawerPosition: 'left' }}
    >
      <Drawer.Screen name="Home" options={{ title: labels.home }}>
        {() => <HomeScreen onCash={onCash} onWhish={onWhish} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

function AppContent({ contentReady }: { contentReady: boolean }) {
  const labels = useLabels();
  const [stage, setStage] = useState<'login' | 'walkthrough' | 'home'>('login');
  const count = useNotificationCount();
  const preferences = usePreferences();
  const logout = useCallback(() => setStage('login'), []);
  const theme = preferences.dark ? darkTheme : lightTheme;

  function openHome() {
    setStage('home');
    requestNotificationPermission().catch(error => {
      console.warn('Could not request notification permission.', error);
    });
  }

  function login() {
    if (preferences.walkthroughComplete) {
      openHome();
    } else {
      setStage('walkthrough');
    }
  }

  async function finishWalkthrough() {
    await preferences.completeWalkthrough();
    openHome();
  }

  const drawerSettings: HomeDrawerSettings = {
    count,
    dark: preferences.dark,
    biometricEnabled: preferences.biometricEnabled,
    biometricBusy: preferences.biometricBusy,
    onChangeTheme: preferences.changeTheme,
    onChangeBiometrics: preferences.changeBiometrics,
    onLogout: logout,
  };

  return (
    <>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
      {contentReady && preferences.ready ? (
        <NavigationContainer theme={theme}>
          <Stack.Navigator>
            {stage === 'home' ? (
              <Stack.Group navigationKey="authenticated">
                <Stack.Screen name="Main" options={{ headerShown: false }}>
                  {({ navigation }) => (
                    <Main
                      settings={drawerSettings}
                      onCash={country => navigation.navigate('Cash', { country })}
                      onWhish={() => navigation.navigate('Whish')}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Cash" options={{ title: labels.payCash }}>
                  {({ route, navigation }) => (
                    <CashScreen country={route.params.country} onFinish={navigation.goBack} />
                  )}
                </Stack.Screen>
                <Stack.Screen
                  name="Whish"
                  component={WhishScreen}
                  options={{ title: labels.payWhish }}
                />
              </Stack.Group>
            ) : stage === 'walkthrough' ? (
              <Stack.Screen name="Walkthrough" options={{ headerShown: false }}>
                {() => <WalkthroughScreen onFinish={finishWalkthrough} />}
              </Stack.Screen>
            ) : (
              <Stack.Screen name="Login" options={{ headerShown: false }}>
                {() => (
                  <LoginScreen biometricEnabled={preferences.biometricEnabled} onLogin={login} />
                )}
              </Stack.Screen>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <ThemeProvider value={theme}>
          <SplashScreen />
        </ThemeProvider>
      )}
    </>
  );
}

export default function App() {
  const { labels, ready } = useCmsLabels();

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <LabelsContext.Provider value={labels}>
          <AppContent contentReady={ready} />
        </LabelsContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
