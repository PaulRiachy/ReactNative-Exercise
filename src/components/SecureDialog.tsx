import React, { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useLabels } from "../services/cmsLabels";
import { useAppColors } from "../theme";
import { ActionButton } from "./ActionButton";

export type DialogButton = {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel";
};

type Dialog = {
  id: number;
  title: string;
  message?: string;
  buttons?: DialogButton[];
  cancelable: boolean;
};

/*
 * Android's native Alert opens a separate system window that ignores the activity's
 * FLAG_SECURE, so screenshots, recordings, and Vysor can still capture it. React Native's
 * Modal copies FLAG_SECURE from the activity when it opens, so these dialogs follow the
 * CMS screen capture protection setting like the rest of the app.
 */
let nextId = 1;
let queue: Dialog[] = [];
const listeners = new Set<(dialogs: Dialog[]) => void>();

function publish(next: Dialog[]) {
  queue = next;
  listeners.forEach(listener => listener(queue));
}

/** Drop-in replacement for `Alert.alert(title, message, buttons, { cancelable })`. */
export function showDialog(
  title: string,
  message?: string,
  buttons?: DialogButton[],
  options?: { cancelable?: boolean },
) {
  publish([
    ...queue,
    { id: nextId++, title, message, buttons, cancelable: options?.cancelable ?? true },
  ]);
}

function dismiss(id: number) {
  publish(queue.filter(dialog => dialog.id !== id));
}

/** Render once, inside a navigation ThemeProvider, so queued dialogs can appear on any screen. */
export function SecureDialogHost() {
  const labels = useLabels();
  const colors = useAppColors();
  const [dialogs, setDialogs] = useState(queue);

  useEffect(() => {
    listeners.add(setDialogs);
    setDialogs(queue);
    return () => {
      listeners.delete(setDialogs);
    };
  }, []);

  const dialog = dialogs[0];
  if (!dialog) {
    return null;
  }

  const buttons = dialog.buttons?.length ? dialog.buttons : [{ text: labels.confirm }];

  function press(button: DialogButton) {
    dismiss(dialog.id);
    button.onPress?.();
  }

  function requestClose() {
    if (!dialog.cancelable) {
      return;
    }
    dismiss(dialog.id);
    buttons.find(button => button.style === "cancel")?.onPress?.();
  }

  return (
    <Modal
      key={dialog.id}
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {dialog.title}
          </Text>
          {dialog.message ? (
            <Text style={[styles.message, { color: colors.muted }]}>{dialog.message}</Text>
          ) : null}
          <View style={styles.buttons}>
            {buttons.map((button, index) => (
              <View key={index} style={styles.button}>
                <ActionButton
                  title={button.text}
                  secondary={button.style === "cancel"}
                  onPress={() => press(button)}
                />
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    padding: 20,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
  },
  title: { fontSize: 18, fontWeight: "600" },
  message: { marginTop: 8, fontSize: 15, lineHeight: 21 },
  buttons: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 20 },
  button: { minWidth: 96 },
});
