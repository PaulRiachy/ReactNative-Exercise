import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { showDialog } from "../components/SecureDialog";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton } from "../components/ActionButton";
import { TextField } from "../components/TextField";
import { useLabels } from "../services/cmsLabels";
import { formatPopulation, type Country } from "../services/countries";
import { useAppColors } from "../theme";

export function CashScreen({
  country,
  onFinish,
}: {
  country: Country;
  onFinish: () => void;
}) {
  const labels = useLabels();
  const colors = useAppColors();

  function pay() {
    showDialog(labels.paymentSuccess, undefined, [
      { text: labels.confirm, onPress: onFinish },
    ]);
  }

  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          {country.name}
        </Text>
        <TextField
          label={labels.population}
          editable={false}
          value={formatPopulation(country.population)}
        />
        <ActionButton title={labels.payButton} onPress={pay} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: "600", marginBottom: 16 },
});
