import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useLabels } from "../services/cmsLabels";
import { formatPopulation, type Country } from "../services/countries";
import { useAppColors } from "../theme";

type CountryCardProps = {
  country: Country;
  onPress: () => void;
};

export function CountryCard({ country, onPress }: CountryCardProps) {
  const [failedFlagUrl, setFailedFlagUrl] = useState<string>();
  const flagUrl = country.flagUrl;
  const labels = useLabels();
  const colors = useAppColors();
  const flagStyle = [styles.flag, { backgroundColor: colors.subtle }];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.subtle : colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {flagUrl && flagUrl !== failedFlagUrl ? (
        <Image
          accessible={false}
          onError={() => setFailedFlagUrl(flagUrl)}
          resizeMode="contain"
          source={{ uri: flagUrl }}
          style={flagStyle}
        />
      ) : (
        <View style={[flagStyle, styles.flagPlaceholder]}>
          <Text style={[styles.placeholderText, { color: colors.muted }]}>
            {labels.flagUnavailable}
          </Text>
        </View>
      )}
      <Text style={[styles.name, { color: colors.text }]}>{country.name}</Text>
      <Text style={[styles.population, { color: colors.muted }]}>
        {labels.population} {formatPopulation(country.population)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  flag: {
    width: "100%",
    height: 56,
    marginBottom: 10,
    borderRadius: 4,
  },
  flagPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  placeholderText: { textAlign: "center" },
  name: { fontSize: 16, fontWeight: "600" },
  population: { marginTop: 4 },
});
