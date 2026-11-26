import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLabels, type Language } from '../services/cmsLabels';
import type { Country } from '../services/countries';
import {
  generateCountryReport,
  getPreviewErrorLabel,
  getSendErrorLabel,
  sendCountryReport,
  type PreviewErrorLabel,
  type ReportPreview,
  type SendErrorLabel,
} from '../services/countryReport';
import { useAppColors } from '../theme';
import { ActionButton } from './ActionButton';

export function CountryReport({ countries, email, language }: {
  countries: Country[];
  email: string | null;
  language: Language;
}) {
  const labels = useLabels();
  const colors = useAppColors();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<ReportPreview | 'loading' | PreviewErrorLabel | null>(null);
  const [delivery, setDelivery] = useState<'idle' | 'sending' | 'sent' | SendErrorLabel>('idle');
  const request = useRef<AbortController | null>(null);
  const preview = typeof report === 'object' ? report : null;
  const previewError = typeof report === 'string' && report !== 'loading' ? report : null;
  const sending = delivery === 'sending';
  const deliveryError = delivery === 'idle' || sending || delivery === 'sent' ? null : delivery;

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  async function prepare() {
    if (request.current || !countries.length) return;
    const controller = new AbortController();
    request.current = controller;
    setReport('loading');
    setDelivery('idle');
    try {
      const result = await generateCountryReport(countries, email, language, controller);
      if (request.current === controller) setReport(result);
    } catch (error) {
      if (request.current === controller) setReport(getPreviewErrorLabel(error));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  async function send() {
    if (!preview || !email || request.current || delivery === 'sent') return;
    const controller = new AbortController();
    request.current = controller;
    setDelivery('sending');
    try {
      await sendCountryReport(preview.id, controller);
      if (request.current === controller) setDelivery('sent');
    } catch (error) {
      if (request.current === controller) setDelivery(getSendErrorLabel(error));
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function close() {
    if (sending) return;
    request.current?.abort();
    request.current = null;
    setReport(null);
  }

  return (
    <>
      <Pressable
        accessibilityLabel={labels.pdfTitle}
        accessibilityRole="button"
        disabled={!countries.length}
        onPress={prepare}
        style={[
          styles.floating,
          { bottom: insets.bottom + 16, backgroundColor: colors.primary },
          !countries.length && styles.disabled,
        ]}
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>{labels.pdfButton}</Text>
      </Pressable>
      <Modal visible={report !== null} transparent animationType="fade" onRequestClose={close}>
        <View style={[styles.shade, { direction: language === 'ar' ? 'rtl' : 'ltr' }]}>
          <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
              {labels.pdfPreview}
            </Text>
            {report === 'loading' && (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.primary} />
                <Text style={{ color: colors.muted }}>{labels.pdfLoading}</Text>
              </View>
            )}
            {previewError && (
              <>
                <Text accessibilityLiveRegion="polite" style={{ color: colors.error }}>
                  {labels[previewError]}
                </Text>
                <ActionButton title={labels.retry} onPress={prepare} />
              </>
            )}
            {preview && (
              <>
                <ActionButton
                  title={sending ? labels.pdfSending : labels.pdfSend}
                  onPress={send}
                  disabled={!email || sending || delivery === 'sent'}
                />
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: deliveryError ? colors.error : colors.muted }}
                >
                  {!email ? labels.pdfSignIn : delivery === 'sent' ? labels.pdfSent
                    : deliveryError ? labels[deliveryError] : email}
                </Text>
                <ScrollView style={{ maxHeight: height * 0.55, flexShrink: 1 }}>
                  <Image
                    accessibilityLabel={labels.pdfPreview}
                    resizeMode="contain"
                    source={{ uri: 'data:image/png;base64,' + preview.preview }}
                    style={{ width: '100%', aspectRatio: preview.width / preview.height }}
                  />
                </ScrollView>
              </>
            )}
            <ActionButton title={labels.pdfClose} onPress={close} disabled={sending} secondary />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floating: {
    position: 'absolute', end: 16, minWidth: 56, minHeight: 48, paddingHorizontal: 14,
    borderRadius: 24, justifyContent: 'center', alignItems: 'center', elevation: 4,
  },
  disabled: { opacity: 0.55 },
  buttonText: { fontWeight: '700' },
  shade: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#0008' },
  dialog: { width: '100%', maxWidth: 520, maxHeight: '100%', padding: 16, gap: 10, borderRadius: 12 },
  title: { fontSize: 20, fontWeight: '600' },
  loading: { gap: 10, alignItems: 'center', paddingVertical: 20 },
});
