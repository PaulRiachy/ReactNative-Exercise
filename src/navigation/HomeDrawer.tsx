import {
  DrawerContentScrollView,
  DrawerItem,
  type DrawerContentComponentProps,
} from "@react-navigation/drawer";
import { getToken } from "@react-native-firebase/messaging";
import React, { useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLabels } from "../services/cmsLabels";
import { getExerciseMessaging } from "../services/notifications";
import { useAppColors } from "../theme";

export type HomeDrawerSettings = {
  count: number;
  dark: boolean;
  biometricEnabled: boolean;
  biometricBusy: boolean;
  onChangeTheme: (dark: boolean) => void;
  onChangeBiometrics: (enabled: boolean) => void;
  onLogout: () => void;
};

export function HomeDrawer({
  count,
  dark,
  biometricEnabled,
  biometricBusy,
  onChangeTheme,
  onChangeBiometrics,
  onLogout,
  ...drawer
}: DrawerContentComponentProps & HomeDrawerSettings) {
  const labels = useLabels();
  const colors = useAppColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.drawer}>
      <DrawerContentScrollView {...drawer}>
        <DrawerItem
          label={labels.home}
          focused
          onPress={drawer.navigation.closeDrawer}
        />
        <Text style={[styles.counter, { color: colors.muted }]}>
          {labels.notifications} ({count})
        </Text>
        <View style={styles.setting}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {labels.darkMode}
          </Text>
          <Switch
            accessibilityLabel={labels.darkMode}
            onValueChange={onChangeTheme}
            value={dark}
          />
        </View>
        <View style={styles.setting}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>
            {labels.biometrics}
          </Text>
          <Switch
            accessibilityLabel={labels.biometrics}
            disabled={biometricBusy}
            onValueChange={onChangeBiometrics}
            value={biometricEnabled}
          />
        </View>
        {__DEV__ && <DeviceToken />}
      </DrawerContentScrollView>
      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        <DrawerItem label={labels.logout} onPress={onLogout} />
      </View>
    </View>
  );
}

function DeviceToken() {
  const labels = useLabels();
  const colors = useAppColors();
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);

  async function showToken() {
    if (loading) {
      return;
    }

    const messaging = getExerciseMessaging();
    if (!messaging) {
      Alert.alert(labels.firebaseSetupError);
      return;
    }

    setLoading(true);
    try {
      setToken(await getToken(messaging));
    } catch {
      Alert.alert(labels.deviceTokenError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <DrawerItem
        label={loading ? labels.gettingDeviceToken : labels.deviceToken}
        onPress={showToken}
      />
      {token ? (
        <Text selectable style={[styles.token, { color: colors.text }]}>
          {token}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  drawer: { flex: 1 },
  counter: { paddingHorizontal: 16, paddingVertical: 12 },
  setting: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
  },
  settingLabel: { flex: 1, fontSize: 15 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4 },
  token: { marginHorizontal: 16, fontSize: 13 },
});
