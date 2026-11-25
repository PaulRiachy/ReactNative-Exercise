import React from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLabels } from "../services/cmsLabels";
import { useAppColors } from "../theme";

export function SplashScreen() {
  const labels = useLabels();
  const colors = useAppColors();

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {labels.appName}
      </Text>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={{ color: colors.muted }}>{labels.loadingContent}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
  },
  title: { fontSize: 32, fontWeight: "700", textAlign: "center" },
});
