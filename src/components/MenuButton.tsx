import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useAppColors } from "../theme";

type MenuButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
};

/**
 * Drawer toggle drawn with views so it always uses the theme text color. The default
 * React Navigation icon is a tinted image, and on Android it showed up white on the light header.
 */
export function MenuButton({ accessibilityLabel, onPress }: MenuButtonProps) {
  const colors = useAppColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={onPress}
      android_ripple={{ color: colors.subtle, borderless: true, radius: 22 }}
      style={styles.button}
    >
      {[0, 1, 2].map(line => (
        <View key={line} style={[styles.line, { backgroundColor: colors.text }]} />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    marginHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  line: { width: 20, height: 2, borderRadius: 1 },
});
