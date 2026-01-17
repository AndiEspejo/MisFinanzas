/**
 * Componente para previsualización de transacciones importadas
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../constants/theme';
import { Card } from '../ui/Card';
import { ImportedTransaction } from '../../types/csv';
import { SavingsAccount } from '../../types/finance';
import { formatCurrency } from '../../services/currency';
import { getCategoryById } from '../../constants/categories';

interface TransactionPreviewProps {
  transactions: ImportedTransaction[];
  selectedAccountId: string | null;
  selectedAccount: SavingsAccount | undefined;
  savingsAccounts: SavingsAccount[];
  onSelectAccount: () => void;
  onCancel: () => void;
  onAnalyze: () => void;
  onSave: () => void;
}

export const TransactionPreview: React.FC<TransactionPreviewProps> = ({
  transactions,
  selectedAccountId,
  selectedAccount,
  savingsAccounts,
  onSelectAccount,
  onCancel,
  onAnalyze,
  onSave,
}) => {
  // Filtrar por tipo de transacción
  const expenses = transactions.filter(t => t.type === 'expense' || t.isExpense);
  const incomes = transactions.filter(t => t.type === 'income' || (!t.isExpense && t.type !== 'expense'));
  
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
  const currency = transactions[0]?.currency || 'COP';
  const source = transactions[0]?.source || 'Desconocido';

  return (
    <>
      {/* Resumen */}
      <Card style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summarySource}>{source}</Text>
          <Text style={styles.summaryCurrency}>{currency}</Text>
        </View>
        <View style={styles.summaryStats}>
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatLabel}>Transacciones</Text>
            <Text style={styles.summaryStatValue}>{transactions.length}</Text>
          </View>
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatLabel}>Gastos</Text>
            <Text style={[styles.summaryStatValue, { color: Colors.expense }]}>
              {formatCurrency(totalExpenses, currency)}
            </Text>
          </View>
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatLabel}>Ingresos</Text>
            <Text style={[styles.summaryStatValue, { color: Colors.income }]}>
              {formatCurrency(totalIncome, currency)}
            </Text>
          </View>
        </View>
      </Card>

      {/* Lista de transacciones */}
      <Text style={styles.sectionTitle}>
        Vista previa ({expenses.length} gastos)
      </Text>
      
      {expenses.slice(0, 20).map((transaction) => {
        const categoryId = transaction.category || transaction.suggestedCategoryId || 'otros';
        const category = getCategoryById(categoryId);
        const date = new Date(transaction.date);
        const confidence = transaction.categoryConfidence ?? 1;
        
        return (
          <Card key={transaction.id} style={styles.transactionCard}>
            <View style={styles.transactionRow}>
              <View style={[styles.categoryBadge, { backgroundColor: (category?.color || Colors.primary) + '20' }]}>
                <Text style={styles.categoryIcon}>{category?.icon || '📌'}</Text>
              </View>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionDesc} numberOfLines={1}>
                  {transaction.description}
                </Text>
                <Text style={styles.transactionDate}>
                  {date.toLocaleDateString('es-CO')} • {category?.name}
                  {confidence < 0.5 && ' ⚠️'}
                </Text>
              </View>
              <Text style={styles.transactionAmount}>
                -{formatCurrency(transaction.amount, currency)}
              </Text>
            </View>
          </Card>
        );
      })}

      {expenses.length > 20 && (
        <Text style={styles.moreText}>
          +{expenses.length - 20} transacciones más...
        </Text>
      )}

      {/* Selector de cuenta */}
      <Text style={styles.sectionTitle}>Guardar en cuenta</Text>
      
      <TouchableOpacity 
        style={styles.accountSelector}
        onPress={onSelectAccount}
      >
        {selectedAccountId ? (
          <View style={styles.selectedAccountRow}>
            <Text style={styles.accountIcon}>🏦</Text>
            <View style={styles.accountInfo}>
              <Text style={styles.accountName}>{selectedAccount?.name}</Text>
              <Text style={styles.accountSubtitle}>Cuenta seleccionada</Text>
            </View>
            <Text style={styles.changeText}>Cambiar</Text>
          </View>
        ) : (
          <View style={styles.selectAccountPrompt}>
            <Text style={styles.selectAccountIcon}>👆</Text>
            <Text style={styles.selectAccountText}>Selecciona una cuenta</Text>
            <Text style={styles.selectAccountArrow}>›</Text>
          </View>
        )}
      </TouchableOpacity>

      {savingsAccounts.length === 0 && (
        <Card style={styles.noAccountsCard}>
          <Text style={styles.noAccountsText}>
            ⚠️ No tienes cuentas creadas. Ve a Cuentas para crear una.
          </Text>
          <TouchableOpacity 
            style={styles.goToAccountsBtn}
            onPress={() => router.push('/(tabs)/accounts')}
          >
            <Text style={styles.goToAccountsBtnText}>Ir a Cuentas</Text>
          </TouchableOpacity>
        </Card>
      )}

      {/* Botones */}
      <View style={styles.buttonRow}>
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={onCancel}
        >
          <Text style={styles.secondaryButtonText}>Cancelar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={onAnalyze}
        >
          <Text style={styles.secondaryButtonText}>Solo analizar</Text>
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity 
        style={[
          styles.primaryButton, 
          styles.saveButton,
          !selectedAccountId && styles.primaryButtonDisabled
        ]}
        onPress={onSave}
        disabled={!selectedAccountId}
      >
        <Text style={styles.primaryButtonText}>
          💾 Guardar {transactions.length} transacciones
        </Text>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: Spacing.md,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summarySource: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  summaryCurrency: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryStat: {
    alignItems: 'center',
  },
  summaryStatLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  summaryStatValue: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  transactionCard: {
    marginBottom: Spacing.xs,
    padding: Spacing.sm,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryBadge: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIcon: {
    fontSize: 18,
  },
  transactionInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  transactionDesc: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
  },
  transactionDate: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.expense,
  },
  moreText: {
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginVertical: Spacing.md,
  },
  accountSelector: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  selectedAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  accountSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  changeText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  selectAccountPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectAccountIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  selectAccountText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  selectAccountArrow: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
  noAccountsCard: {
    backgroundColor: Colors.expense + '10',
    borderColor: Colors.expense,
    borderWidth: 1,
  },
  noAccountsText: {
    fontSize: FontSize.sm,
    color: Colors.expense,
    marginBottom: Spacing.sm,
  },
  goToAccountsBtn: {
    backgroundColor: Colors.expense,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  goToAccountsBtnText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  primaryButtonDisabled: {
    backgroundColor: Colors.textTertiary,
  },
  primaryButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  saveButton: {
    backgroundColor: Colors.income,
  },
});

export default TransactionPreview;
