import {
  DrawerContentScrollView,
  DrawerItem,
  type DrawerContentComponentProps,
} from "@react-navigation/drawer";
import { getToken } from "@react-native-firebase/messaging";
import React, { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { showDialog } from "../components/SecureDialog";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLabels } from "../services/cmsLabels";
import { getExerciseMessaging } from "../services/notifications";
import { useAppColors } from "../theme";

export type HomeDrawerSettings = {
  count: number;
  dark: boolean;
  notificationsEnabled: boolean;
  screenProtection: boolean;
  onChangeTheme: (dark: boolean) => void;
  onLogout: () => void;
};

export function HomeDrawer({
  count,
  dark,
  notificationsEnabled,
  screenProtection,
  onChangeTheme,
  onLogout,
  ...drawer
}: DrawerContentComponentProps & HomeDrawerSettings) {
  const labels = useLabels();
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const activeRoute = drawer.state.routes[drawer.state.index].name;

  function openRoute(name: "Home" | "Settings") {
    drawer.navigation.navigate(name);
    drawer.navigation.closeDrawer();
  }

  return (
    <View style={styles.drawer}>
      <DrawerContentScrollView {...drawer}>
        <DrawerItem
          label={labels.home}
          focused={activeRoute === "Home"}
          onPress={() => openRoute("Home")}
        />
        <DrawerItem
          label={labels.settings}
          focused={activeRoute === "Settings"}
          onPress={() => openRoute("Settings")}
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
        <View
          style={styles.setting}
          accessible
          accessibilityLabel={`${labels.screenProtection}: ${
            screenProtection ? labels.enabled : labels.disabled
          }. ${labels.screenProtectionHint}`}
        >
          <View style={styles.settingText}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {labels.screenProtection}
            </Text>
            <Text style={[styles.hint, { color: colors.muted }]}>
              {labels.screenProtectionHint}
            </Text>
          </View>
          <Text
            style={[
              styles.status,
              { color: screenProtection ? colors.text : colors.muted },
            ]}
          >
            {screenProtection ? labels.enabled : labels.disabled}
          </Text>
        </View>
        {__DEV__ && notificationsEnabled && <DeviceToken />}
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
      showDialog(labels.firebaseSetupError);
      return;
    }

    setLoading(true);
    try {
      setToken(await getToken(messaging));
    } catch {
      showDialog(labels.deviceTokenError);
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
  settingText: { flex: 1, paddingVertical: 6 },
  hint: { fontSize: 12 },
  status: { fontSize: 14, fontWeight: "600" },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 4 },
  token: { marginHorizontal: 16, fontSize: 13 },
});
