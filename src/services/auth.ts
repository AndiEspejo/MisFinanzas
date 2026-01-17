import * as LocalAuthentication from 'expo-local-authentication';

export interface AuthResult {
  success: boolean;
  error?: string;
}

export interface BiometricSupport {
  available: boolean;
  biometricTypes: LocalAuthentication.AuthenticationType[];
  hasFaceId: boolean;
  hasTouchId: boolean;
}

// Verificar soporte biométrico
export const checkBiometricSupport = async (): Promise<BiometricSupport> => {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

  return {
    available: hasHardware && isEnrolled,
    biometricTypes: supportedTypes,
    hasFaceId: supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION),
    hasTouchId: supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT),
  };
};

// Autenticar usuario
export const authenticate = async (
  promptMessage: string = 'Autentícate para acceder a Mis Finanzas'
): Promise<AuthResult> => {
  try {
    const support = await checkBiometricSupport();

    if (!support.available) {
      // Si no hay biométricos, permitir acceso (el usuario puede no tenerlo configurado)
      return { success: true };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false, // Permitir PIN como respaldo
      fallbackLabel: 'Usar código',
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error: result.error || 'Autenticación cancelada',
    };
  } catch (error) {
    return {
      success: false,
      error: 'Error al autenticar',
    };
  }
};

// Autenticar para acciones sensibles
export const authenticateForSensitiveAction = async (
  action: string
): Promise<AuthResult> => {
  return authenticate(`Confirma tu identidad para ${action}`);
};

// Obtener texto descriptivo del tipo de autenticación
export const getBiometricTypeLabel = async (): Promise<string> => {
  const support = await checkBiometricSupport();

  if (support.hasFaceId) {
    return 'Face ID';
  }
  if (support.hasTouchId) {
    return 'Touch ID';
  }
  return 'Biométrico';
};
