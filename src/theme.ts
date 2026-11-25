import { DarkTheme, DefaultTheme, useTheme } from '@react-navigation/native';

const light = {
  background: '#f7f9fc',
  surface: '#ffffff',
  text: '#202733',
  muted: '#495567',
  placeholder: '#626b78',
  border: '#c6cfda',
  subtle: '#eef3fa',
  primary: '#2454a4',
  primaryPressed: '#1c4384',
  onPrimary: '#ffffff',
  error: '#a12633',
};

const dark: typeof light = {
  background: '#131821',
  surface: '#1e2633',
  text: '#edf2fa',
  muted: '#bbc6d8',
  placeholder: '#aebbd0',
  border: '#546079',
  subtle: '#303c50',
  primary: '#9bbdff',
  primaryPressed: '#7c9ee0',
  onPrimary: '#162747',
  error: '#ff9ba6',
};

function navigationTheme(base: typeof DefaultTheme, colors: typeof light) {
  return {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      border: colors.border,
      text: colors.text,
      primary: colors.primary,
    },
  };
}

export const lightTheme = navigationTheme(DefaultTheme, light);
export const darkTheme = navigationTheme(DarkTheme, dark);

export function useAppColors() {
  return useTheme().dark ? dark : light;
}
