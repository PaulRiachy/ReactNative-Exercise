import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLabels } from '../services/cmsLabels';
import { useAppColors } from '../theme';

type PasswordToggleProps = {
  visible: boolean;
  onPress: () => void;
};

export function PasswordToggle({ visible, onPress }: PasswordToggleProps) {
  const labels = useLabels();
  const colors = useAppColors();

  return (
    <Pressable
      accessibilityLabel={visible ? labels.hidePassword : labels.showPassword}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <View style={[styles.eye, { borderColor: colors.muted }]}>
        <View style={[styles.pupil, { backgroundColor: colors.muted }]} />
      </View>
      {!visible && (
        <View style={[styles.slash, { borderTopColor: colors.surface, backgroundColor: colors.muted }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eye: {
    width: 17,
    height: 17,
    borderWidth: 2,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    transform: [{ rotate: '45deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: { width: 6, height: 6, borderRadius: 3 },
  slash: {
    position: 'absolute',
    width: 27,
    height: 3,
    borderTopWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
});
