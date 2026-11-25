import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useAppColors } from '../theme';

export function WhishScreen() {
  const colors = useAppColors();

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <WebView
        source={{ uri: 'https://www.google.com' }}
        startInLoadingState
        style={{ backgroundColor: colors.background }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
