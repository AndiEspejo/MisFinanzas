import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../src/constants/theme';
import { Button } from '../src/components/ui/Button';
import { useAppStore } from '../src/stores/appStore';
import { checkBiometricSupport, getBiometricTypeLabel } from '../src/services/auth';

export default function AuthScreen() {
  const [biometricType, setBiometricType] = useState<string>('Face ID');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const { authenticateUser, setBiometricEnabled } = useAppStore();

  useEffect(() => {
    checkBiometrics();
  }, []);

  const checkBiometrics = async () => {
    const support = await checkBiometricSupport();
    if (support.available) {
      const label = await getBiometricTypeLabel();
      setBiometricType(label);
      // Intentar autenticación automática
      handleAuthenticate();
    }
  };

  const handleAuthenticate = async () => {
    setIsAuthenticating(true);
    try {
      const success = await authenticateUser();
      if (success) {
        router.replace('/(tabs)');
      } else {
        Alert.alert('Error', 'No se pudo verificar tu identidad. Intenta de nuevo.');
      }
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSkipAuth = () => {
    // Opción para desactivar biometría si el usuario lo desea
    Alert.alert(
      '¿Desactivar autenticación?',
      'Esto dejará tu información financiera sin protección adicional',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desactivar',
          style: 'destructive',
          onPress: async () => {
            await setBiometricEnabled(false);
            router.replace('/(tabs)');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Logo/Icono */}
        <View style={styles.iconContainer}>
          <Text style={styles.iconEmoji}>🔐</Text>
        </View>

        <Text style={styles.title}>Mis Finanzas</Text>
        <Text style={styles.subtitle}>
          Usa {biometricType || 'Face ID'} para acceder a tu información
        </Text>

        {/* Botón de autenticación */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.faceIdButton}
            onPress={handleAuthenticate}
            disabled={isAuthenticating}
            activeOpacity={0.7}
          >
            <View style={styles.faceIdIcon}>
              <Text style={styles.faceIdEmoji}>
                {biometricType === 'Touch ID' ? '👆' : '😊'}
              </Text>
            </View>
            <Text style={styles.faceIdText}>
              {isAuthenticating ? 'Verificando...' : `Usar ${biometricType || 'Face ID'}`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Opción para saltar */}
        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkipAuth}
        >
          <Text style={styles.skipText}>Desactivar autenticación</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Tu información financiera está protegida
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconEmoji: {
    fontSize: 64,
  },
  title: {
    fontSize: FontSize.xxl + 4,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
  },
  buttonContainer: {
    width: '100%',
    marginBottom: Spacing.lg,
  },
  faceIdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  faceIdIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  faceIdEmoji: {
    fontSize: 24,
  },
  faceIdText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  skipButton: {
    padding: Spacing.md,
  },
  skipText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
  },
  footerText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
});
