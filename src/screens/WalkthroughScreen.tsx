import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '../components/ActionButton';
import { useLabels } from '../services/cmsLabels';
import { useAppColors } from '../theme';

export function WalkthroughScreen({
  onFinish,
}: {
  onFinish: () => Promise<void>;
}) {
  const labels = useLabels();
  const colors = useAppColors();
  const [step, setStep] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const pages = [
    {
      title: labels.walkthroughCountriesTitle,
      body: labels.walkthroughCountriesBody,
    },
    {
      title: labels.walkthroughPaymentsTitle,
      body: labels.walkthroughPaymentsBody,
    },
    { title: labels.walkthroughMenuTitle, body: labels.walkthroughMenuBody },
  ];
  const page = pages[step];
  const isLast = step === pages.length - 1;
  const progress = labels.walkthroughProgress
    .replace('{step}', String(step + 1))
    .replace('{total}', String(pages.length));

  function finish() {
    setFinishing(true);
    void onFinish();
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.progress, { color: colors.primary }]}
          >
            {progress}
          </Text>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {page.title}
          </Text>
          <Text style={[styles.body, { color: colors.muted }]}>{page.body}</Text>
        </View>
        <View style={styles.actions}>
          <ActionButton
            title={isLast ? labels.walkthroughFinish : labels.walkthroughNext}
            onPress={isLast ? finish : () => setStep(step + 1)}
            disabled={finishing}
          />
          {step > 0 && (
            <ActionButton
              title={labels.walkthroughBack}
              onPress={() => setStep(step - 1)}
              disabled={finishing}
              secondary
            />
          )}
          {!isLast && (
            <ActionButton
              title={labels.walkthroughSkip}
              onPress={finish}
              disabled={finishing}
              secondary
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    padding: 24,
    gap: 20,
  },
  card: { padding: 20, gap: 12, borderWidth: 1, borderRadius: 12 },
  progress: { fontSize: 14, fontWeight: '600' },
  title: { fontSize: 26, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
  actions: { gap: 10 },
});
