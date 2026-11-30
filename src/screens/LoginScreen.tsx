import React, { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton } from "../components/ActionButton";
import { PasswordToggle } from "../components/PasswordToggle";
import { showDialog } from "../components/SecureDialog";
import { TextField } from "../components/TextField";
import { verifyBiometrics } from "../services/biometrics";
import { useLabels } from "../services/cmsLabels";
import { useAppColors } from "../theme";

export function LoginScreen({
  onLogin,
  biometricEnabled,
  biometricEmail,
}: {
  onLogin: (email: string | null) => void;
  biometricEnabled: boolean;
  biometricEmail: string | null;
}) {
  const labels = useLabels();
  const colors = useAppColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [error, setError] = useState<
    "loginError" | "biometricUnavailable" | "biometricError" | null
  >(null);

  function submit() {
    if (biometricBusy) {
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password.trim()) {
      setError("loginError");
      return;
    }

    confirmLogin(email.trim());
  }

  function confirmLogin(accountEmail: string | null) {
    setError(null);
    Keyboard.dismiss();
    showDialog(
      labels.welcomeTitle,
      undefined,
      [{ text: labels.confirm, onPress: () => onLogin(accountEmail) }],
      {
        cancelable: false,
      },
    );
  }

  async function submitBiometrics() {
    Keyboard.dismiss();
    setError(null);
    setBiometricBusy(true);
    const result = await verifyBiometrics(labels.biometricLogin, labels.cancel);
    setBiometricBusy(false);
    if (result === "verified") {
      confirmLogin(biometricEmail);
    } else if (result !== "cancelled") {
      setError(
        result === "unavailable" ? "biometricUnavailable" : "biometricError",
      );
    }
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardArea}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {labels.loginTitle}
          </Text>
          <TextField
            label={labels.emailLabel}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder={labels.demoUsername}
            value={email}
          />

          <TextField
            label={labels.passwordLabel}
            autoCapitalize="none"
            autoComplete="current-password"
            autoCorrect={false}
            onChangeText={setPassword}
            onSubmitEditing={submit}
            placeholder={labels.passwordPlaceholder}
            returnKeyType="go"
            secureTextEntry={!visible}
            value={password}
            trailing={
              <PasswordToggle
                visible={visible}
                onPress={() => setVisible((value) => !value)}
              />
            }
          />
          {error ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.error, { color: colors.error }]}
            >
              {labels[error]}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <ActionButton
              title={labels.loginButton}
              onPress={submit}
              disabled={biometricBusy}
            />
            {biometricEnabled && (
              <ActionButton
                title={labels.biometricLogin}
                onPress={submitBiometrics}
                disabled={biometricBusy}
                secondary
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  keyboardArea: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 24 },
  error: { marginBottom: 12 },
  actions: { gap: 10 },
});
