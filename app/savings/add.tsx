import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { Button } from '../../src/components/ui/Button';
import { TextInput, AmountInput } from '../../src/components/ui/Input';
import { useAccountStore } from '../../src/stores/accountStore';
import { CreateSavingsAccount } from '../../src/types/finance';

export default function AddSavingsAccountScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [balanceCOP, setBalanceCOP] = useState('');
  const [balanceUSD, setBalanceUSD] = useState('');

  const { addSavingsAccount } = useAccountStore();

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la cuenta');
      return;
    }

    setIsSubmitting(true);
    try {
      const account: CreateSavingsAccount = {
        name: name.trim(),
        balanceCOP: parseInt(balanceCOP || '0', 10) * 100, // Convertir a centavos
        balanceUSD: parseInt(balanceUSD || '0', 10) * 100, // Convertir a centavos
      };

      await addSavingsAccount(account);
      Alert.alert('¡Listo!', 'Cuenta de ahorros agregada', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'No se pudo agregar la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Nueva cuenta</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Nombre de la cuenta */}
          <TextInput
            label="Nombre de la cuenta"
            value={name}
            onChangeText={setName}
            placeholder="Ej: Cuenta Bancolombia, Nequi..."
          />

          {/* Saldo en COP */}
          <AmountInput
            label="Saldo inicial en COP"
            value={balanceCOP}
            onChangeText={setBalanceCOP}
            currency="COP"
          />

          {/* Saldo en USD */}
          <AmountInput
            label="Saldo inicial en USD (opcional)"
            value={balanceUSD}
            onChangeText={setBalanceUSD}
            currency="USD"
          />

          {/* Información */}
          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>💡</Text>
            <Text style={styles.infoText}>
              Esta cuenta se usará como fuente de pago para tus gastos.
              Puedes tener múltiples cuentas (banco, billetera digital, efectivo, etc.)
            </Text>
          </View>

          {/* Botón guardar */}
          <Button
            title={isSubmitting ? 'Guardando...' : 'Agregar cuenta'}
            onPress={handleSubmit}
            disabled={isSubmitting || !name.trim()}
            fullWidth
          />

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cancelText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary + '10',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
    alignItems: 'flex-start',
  },
  infoIcon: {
    fontSize: FontSize.xl,
    marginRight: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  bottomSpacer: {
    height: Spacing.xxl,
  },
});
