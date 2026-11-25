import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useAppColors } from "../theme";

type ActionButtonProps = {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
};

export function ActionButton({
  title,
  onPress,
  secondary,
  disabled,
}: ActionButtonProps) {
  const colors = useAppColors();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary
          ? {
              backgroundColor: pressed ? colors.subtle : colors.surface,
              borderColor: colors.border,
            }
          : {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
              borderColor: "transparent",
            },
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: secondary ? colors.text : colors.onPrimary },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
  },
  disabled: { opacity: 0.6 },
  label: { fontSize: 16, fontWeight: "600", textAlign: "center" },
});
