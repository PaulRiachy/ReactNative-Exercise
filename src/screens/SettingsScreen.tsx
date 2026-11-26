import React, { useEffect, useState } from 'react';
import { NativeModules, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '../components/ActionButton';
import { useLabels, type Language } from '../services/cmsLabels';
import { useAppColors } from '../theme';

type DeviceInfo = { deviceId: string; osVersion: string; appVersion: string };

export type SettingsProps = {
  language: Language;
  onChangeLanguage: (language: Language) => void;
  biometricEnabled: boolean;
  biometricBusy: boolean;
  onChangeBiometrics: (enabled: boolean) => void;
  notificationsEnabled: boolean;
  notificationsBusy: boolean;
  onChangeNotifications: (enabled: boolean) => void;
};

export function SettingsScreen(settings: SettingsProps) {
  const labels = useLabels();
  const colors = useAppColors();
  const [info, setInfo] = useState<DeviceInfo>();
  const details = [
    [labels.deviceId, info?.deviceId],
    [labels.osVersion, info?.osVersion],
    [labels.appVersion, info?.appVersion],
  ];

  useEffect(() => {
    const deviceModule = NativeModules.ApexDeviceInfo as
      | { getInfo(): Promise<DeviceInfo> }
      | undefined;
    let mounted = true;
    deviceModule?.getInfo().then(value => {
      if (mounted) setInfo(value);
    }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {details.map(([label, value]) => (
            <View key={label}>
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
              <Text selectable style={{ color: colors.muted }}>
                {value ?? labels.deviceInfoUnavailable}
              </Text>
            </View>
          ))}
        </View>
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingSwitch
            label={labels.notificationSwitch}
            value={settings.notificationsEnabled}
            busy={settings.notificationsBusy}
            onChange={settings.onChangeNotifications}
          />
          <SettingSwitch
            label={labels.biometrics}
            value={settings.biometricEnabled}
            busy={settings.biometricBusy}
            onChange={settings.onChangeBiometrics}
          />
        </View>
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>
            {labels.language}
          </Text>
          <ActionButton
            title={labels.english}
            onPress={() => settings.onChangeLanguage('en')}
            secondary={settings.language !== 'en'}
          />
          <ActionButton
            title={labels.arabic}
            onPress={() => settings.onChangeLanguage('ar')}
            secondary={settings.language !== 'ar'}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingSwitch({ label, value, busy, onChange }: {
  label: string;
  value: boolean;
  busy: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const colors = useAppColors();
  return (
    <View style={styles.row}>
      <Text style={[styles.switchLabel, { color: colors.text }]}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} disabled={busy} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 16 },
  section: { padding: 16, gap: 12, borderWidth: 1, borderRadius: 8 },
  label: { fontWeight: '600', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  switchLabel: { flex: 1 },
});
