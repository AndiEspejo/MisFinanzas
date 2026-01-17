/**
 * Componentes para estados de carga y resultados
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Colors, FontSize, Spacing, BorderRadius } from '../../constants/theme';
import { Card } from '../ui/Card';
import { SaveImportResult } from '../../types/csv';

// Props para el componente de carga durante guardado
interface SavingProgressProps {
  current: number;
  total: number;
}

export const SavingProgress: React.FC<SavingProgressProps> = ({ current, total }) => {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.loadingText}>Guardando transacciones...</Text>
      <Text style={styles.progressText}>{current} de {total}</Text>
    </View>
  );
};

// Props para el componente de resultado
interface ImportCompleteProps {
  result: SaveImportResult;
  accountName: string;
  onFinish: () => void;
}

export const ImportComplete: React.FC<ImportCompleteProps> = ({
  result,
  accountName,
  onFinish,
}) => {
  return (
    <View style={styles.completeContainer}>
      <Text style={styles.completeIcon}>✅</Text>
      <Text style={styles.completeTitle}>¡Importación completada!</Text>
      
      <Card style={styles.resultCard}>
        <View style={styles.resultRow}>
          <Text style={styles.resultLabel}>Gastos guardados</Text>
          <Text style={[styles.resultValue, { color: Colors.expense }]}>
            {result.savedExpenses}
          </Text>
        </View>
        <View style={styles.resultRow}>
          <Text style={styles.resultLabel}>Ingresos guardados</Text>
          <Text style={[styles.resultValue, { color: Colors.income }]}>
            {result.savedIncomes}
          </Text>
        </View>
        {result.duplicatesSkipped > 0 && (
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Duplicados omitidos</Text>
            <Text style={[styles.resultValue, { color: Colors.textSecondary }]}>
              {result.duplicatesSkipped}
            </Text>
          </View>
        )}
      </Card>

      {result.errors.length > 0 && (
        <Card style={styles.errorsCard}>
          <Text style={styles.errorsTitle}>⚠️ Algunos errores:</Text>
          {result.errors.slice(0, 3).map((err, i) => (
            <Text key={i} style={styles.errorItem}>{err}</Text>
          ))}
          {result.errors.length > 3 && (
            <Text style={styles.errorItem}>+{result.errors.length - 3} más...</Text>
          )}
        </Card>
      )}

      <Text style={styles.accountSavedText}>
        Guardado en: {accountName}
      </Text>

      <TouchableOpacity 
        style={styles.finishButton}
        onPress={onFinish}
      >
        <Text style={styles.finishButtonText}>Listo</Text>
      </TouchableOpacity>
    </View>
  );
};

// Props para carga genérica
interface LoadingStateProps {
  message: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message }) => {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  progressText: {
    marginTop: Spacing.sm,
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  completeContainer: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  completeIcon: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  completeTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.lg,
  },
  resultCard: {
    width: '100%',
    marginBottom: Spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  resultLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  resultValue: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  errorsCard: {
    width: '100%',
    backgroundColor: Colors.expense + '10',
    borderColor: Colors.expense,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  errorsTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.expense,
    marginBottom: Spacing.sm,
  },
  errorItem: {
    fontSize: FontSize.sm,
    color: Colors.expense,
    marginBottom: 4,
  },
  accountSavedText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginVertical: Spacing.md,
  },
  finishButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
  },
  finishButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
});

export default { SavingProgress, ImportComplete, LoadingState };
