import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionButton } from "../components/ActionButton";
import { CountryCard } from "../components/CountryCard";
import { CountryReport } from "../components/CountryReport";
import { useLabels, type Language } from "../services/cmsLabels";
import { fetchCountries, type Country } from "../services/countries";
import { useAppColors } from "../theme";

type HomeProps = {
  accountEmail: string | null;
  language: Language;
  onCash: (country: Country) => void;
  onWhish: () => void;
};

export function HomeScreen({ accountEmail, language, onCash, onWhish }: HomeProps) {
  const labels = useLabels();
  const colors = useAppColors();
  const [countries, setCountries] = useState<Country[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "done">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [selected, setSelected] = useState<Country | null>(null);
  const nextOffset = useRef<number | null>(0);
  const activeRequest = useRef<AbortController | null>(null);
  const insets = useSafeAreaInsets();

  const loadPage = useCallback(async () => {
    const offset = nextOffset.current;
    if (offset === null || activeRequest.current) {
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;
    setStatus("loading");

    try {
      const page = await fetchCountries(offset, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      nextOffset.current = page.nextOffset;
      setCountries((current) => [...current, ...page.countries]);
      setStatus(page.nextOffset === null ? "done" : "ready");
    } catch (error) {
      if (!controller.signal.aborted) {
        setErrorMessage(
          error instanceof Error ? error.message : "Couldn’t load countries.",
        );
        setStatus("error");
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
      }
    }
  }, []);

  useEffect(() => {
    loadPage();
    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, [loadPage]);

  function onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentSize, layoutMeasurement, contentOffset } = nativeEvent;
    const remaining =
      contentSize.height - layoutMeasurement.height - contentOffset.y;
    if (status === "ready" && contentOffset.y > 0 && remaining < 112) {
      loadPage();
    }
  }

  const footer =
    status === "loading" ? (
      <ActivityIndicator
        accessibilityLabel={labels.loadingCountries}
        color={colors.primary}
        style={styles.footer}
      />
    ) : status === "error" ? (
      <View style={styles.footer}>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.footerText, { color: colors.muted }]}
        >
          {language === "ar" ? labels.countriesLoadError : errorMessage}
        </Text>
        <ActionButton title={labels.retry} onPress={loadPage} />
      </View>
    ) : status === "ready" ? (
      <View style={styles.footer}>
        <ActionButton title={labels.loadMore} onPress={loadPage} />
      </View>
    ) : (
      <Text style={[styles.footer, styles.footerText, { color: colors.muted }]}>
        {countries.length ? labels.endCountries : labels.noCountries}
      </Text>
    );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 72 },
        ]}
        data={countries}
        numColumns={2}
        keyExtractor={(country) => country.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {labels.countries}
          </Text>
        }
        ListFooterComponent={footer}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <CountryCard country={item} onPress={() => setSelected(item)} />
          </View>
        )}
      />
      <CountryReport countries={countries} email={accountEmail} language={language} />
      <Modal
        animationType="slide"
        onRequestClose={() => setSelected(null)}
        transparent
        visible={selected !== null}
      >
        <View style={[styles.backdrop, { direction: language === "ar" ? "rtl" : "ltr" }]}>
          <Pressable
            accessibilityLabel={labels.dismissPayment}
            accessibilityRole="button"
            onPress={() => setSelected(null)}
            style={StyleSheet.absoluteFill}
          />
          {selected && (
            <View
              accessibilityViewIsModal
              style={[
                styles.sheet,
                {
                  paddingBottom: insets.bottom + 20,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text
                accessibilityRole="header"
                style={[styles.sheetTitle, { color: colors.text }]}
              >
                {selected.name}
              </Text>
              <ActionButton
                title={labels.payCash}
                onPress={() => {
                  setSelected(null);
                  onCash(selected);
                }}
              />
              <ActionButton
                title={labels.payWhish}
                onPress={() => {
                  setSelected(null);
                  onWhish();
                }}
              />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: 16, paddingHorizontal: 10 },
  title: {
    fontSize: 22,
    fontWeight: "600",
    marginHorizontal: 6,
    marginBottom: 12,
  },
  cell: { width: "50%", paddingHorizontal: 6, paddingBottom: 12 },
  footer: { paddingVertical: 14, marginHorizontal: 6, gap: 12 },
  footerText: { textAlign: "center" },
  backdrop: {
    flex: 1,
    backgroundColor: "#0006",
    justifyContent: "flex-end",
  },
  sheet: {
    padding: 20,
    gap: 10,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 6,
  },
});
