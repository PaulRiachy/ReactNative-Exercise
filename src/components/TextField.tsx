import { useLocale } from "@react-navigation/native";
import React, { type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useAppColors } from "../theme";

type TextFieldProps = Omit<TextInputProps, "style"> & {
  label: string;
  trailing?: ReactNode;
};

export function TextField({
  label,
  trailing,
  editable,
  ...props
}: TextFieldProps) {
  const colors = useAppColors();
  const { direction } = useLocale();
  const textAlign = direction === "rtl" ? "right" : "left";

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text, textAlign }]}>{label}</Text>
      <View
        style={[
          styles.box,
          {
            backgroundColor:
              editable === false ? colors.subtle : colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          editable={editable}
          placeholderTextColor={colors.placeholder}
          style={[styles.input, { color: colors.text, textAlign }]}
          underlineColorAndroid="transparent"
          {...props}
        />
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 16 },
  label: { fontWeight: "500", marginBottom: 6 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    fontSize: 16,
  },
});
