import { NativeModules } from 'react-native';

type AuthenticationResult = 'verified' | 'cancelled' | 'unavailable' | 'failed';

const nativeBiometrics = NativeModules.ApexBiometrics as
  | { authenticate(title: string, cancel: string): Promise<AuthenticationResult> }
  | undefined;

export async function verifyBiometrics(
  title: string,
  cancel: string,
): Promise<AuthenticationResult> {
  try {
    return nativeBiometrics
      ? await nativeBiometrics.authenticate(title, cancel)
      : 'unavailable';
  } catch {
    return 'failed';
  }
}
