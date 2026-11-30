import { NavigationContainer, ThemeProvider } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MenuButton } from './src/components/MenuButton';
import { SecureDialogHost } from './src/components/SecureDialog';
import { HomeDrawer, type HomeDrawerSettings } from './src/navigation/HomeDrawer';
import { usePreferences } from './src/preferences';
import { CashScreen } from './src/screens/CashScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SettingsScreen, type SettingsProps } from './src/screens/SettingsScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { WalkthroughScreen } from './src/screens/WalkthroughScreen';
import { WhishScreen } from './src/screens/WhishScreen';
import { LabelsContext, useCmsLabels, useLabels, type Language } from './src/services/cmsLabels';
import type { Country } from './src/services/countries';
import { requestNotificationPermission, useNotificationCount } from './src/services/notifications';
import { useScreenSecurity } from './src/services/screenSecurity';
import { darkTheme, lightTheme } from './src/theme';

type StackRoutes = {
  Login: undefined;
  Walkthrough: undefined;
  Main: undefined;
  Cash: { country: Country };
  Whish: undefined;
};

const Stack = createNativeStackNavigator<StackRoutes>();
const Drawer = createDrawerNavigator<{ Home: undefined; Settings: undefined }>();

type MainProps = {
  settings: HomeDrawerSettings;
  deviceSettings: SettingsProps;
  accountEmail: string | null;
  onCash: (country: Country) => void;
  onWhish: () => void;
};

function Main({ settings, deviceSettings, accountEmail, onCash, onWhish }: MainProps) {
  const labels = useLabels();

  return (
    <Drawer.Navigator
      drawerContent={props => <HomeDrawer {...props} {...settings} />}
      screenOptions={({ navigation }) => ({
        headerLeft: () => (
          <MenuButton
            accessibilityLabel={labels.walkthroughMenuTitle}
            onPress={navigation.toggleDrawer}
          />
        ),
      })}
    >
      <Drawer.Screen name="Home" options={{ title: labels.home }}>
        {() => (
          <HomeScreen
            onCash={onCash}
            onWhish={onWhish}
            accountEmail={accountEmail}
            language={deviceSettings.language}
          />
        )}
      </Drawer.Screen>
      <Drawer.Screen name="Settings" options={{ title: labels.settings }}>
        {() => <SettingsScreen {...deviceSettings} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

function AppContent({ contentReady, language, changeLanguage }: {
  contentReady: boolean;
  language: Language;
  changeLanguage: (language: Language) => void;
}) {
  const labels = useLabels();
  const [stage, setStage] = useState<'login' | 'walkthrough' | 'home'>('login');
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const count = useNotificationCount();
  const preferences = usePreferences();
  const screenSecurity = useScreenSecurity();
  const logout = useCallback(() => {
    setAccountEmail(null);
    setStage('login');
  }, []);
  const theme = preferences.dark ? darkTheme : lightTheme;

  function openHome() {
    setStage('home');
    if (preferences.notificationsEnabled) {
      requestNotificationPermission().catch(error => {
        console.warn('Could not request notification permission.', error);
      });
    }
  }

  function login(email: string | null) {
    setAccountEmail(email);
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
    notificationsEnabled: preferences.notificationsEnabled,
    screenProtection: screenSecurity.enabled,
    onChangeTheme: preferences.changeTheme,
    onLogout: logout,
  };

  return (
    <>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
      {contentReady && preferences.ready ? (
        <NavigationContainer theme={theme} direction={language === 'ar' ? 'rtl' : 'ltr'}>
          <Stack.Navigator>
            {stage === 'home' ? (
              <Stack.Group navigationKey="authenticated">
                <Stack.Screen name="Main" options={{ headerShown: false }}>
                  {({ navigation }) => (
                    <Main
                      settings={drawerSettings}
                      deviceSettings={{
                        language,
                        onChangeLanguage: changeLanguage,
                        biometricEnabled: preferences.biometricEnabled,
                        biometricBusy: preferences.biometricBusy,
                        onChangeBiometrics: enabled =>
                          preferences.changeBiometrics(enabled, accountEmail),
                        notificationsEnabled: preferences.notificationsEnabled,
                        notificationsBusy: preferences.notificationsBusy,
                        onChangeNotifications: preferences.changeNotifications,
                      }}
                      accountEmail={accountEmail}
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
                  <LoginScreen
                    biometricEnabled={preferences.biometricEnabled}
                    biometricEmail={preferences.biometricEmail}
                    onLogin={login}
                  />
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
      <ThemeProvider value={theme}>
        <SecureDialogHost />
      </ThemeProvider>
    </>
  );
}

export default function App() {
  const { labels, language, ready, changeLanguage } = useCmsLabels();

  return (
    <GestureHandlerRootView style={[styles.root, { direction: language === 'ar' ? 'rtl' : 'ltr' }]}>
      <SafeAreaProvider>
        <LabelsContext.Provider value={labels}>
          <AppContent contentReady={ready} language={language} changeLanguage={changeLanguage} />
        </LabelsContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
