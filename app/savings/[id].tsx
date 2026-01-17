import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { Card } from '../../src/components/ui/Card';
import { useAccountStore } from '../../src/stores/accountStore';
import { useExpenseStore } from '../../src/stores/expenseStore';
import { formatCurrency } from '../../src/services/currency';
import { getIncomes } from '../../src/services/database';
import { getCategoryById } from '../../src/constants/categories';
import { Expense, Income, SavingsAccount } from '../../src/types/finance';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Tipo unificado para movimientos
interface Movement {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: 'COP' | 'USD';
  type: 'expense' | 'income';
  categoryId?: string;
  incomeType?: string;
}

export default function SavingsDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [movements, setMovements] = useState<Movement[]>([]);
  
  const { savingsAccounts, loadSavingsAccounts } = useAccountStore();
  const { expenses, loadExpenses } = useExpenseStore();
  
  const account = useMemo(() => 
    savingsAccounts.find(a => a.id === id),
    [savingsAccounts, id]
  );

  const loadMovements = useCallback(async () => {
    if (!id) return;
    
    setLoading(true);
    try {
      // Cargar gastos de esta cuenta
      await loadExpenses({ paymentSourceId: id, paymentSourceType: 'savings' });
      
      // Cargar ingresos de esta cuenta
      const allIncomes = await getIncomes();
      const accountIncomes = allIncomes.filter(i => i.savingsAccountId === id);
      
      // Obtener gastos filtrados del store
      const accountExpenses = expenses.filter(
        e => e.paymentSource.type === 'savings' && e.paymentSource.id === id
      );
      
      // Combinar y convertir a formato unificado
      const expenseMovements: Movement[] = accountExpenses.map(e => ({
        id: e.id,
        date: e.date,
        description: e.description || getCategoryById(e.categoryId)?.name || 'Gasto',
        amount: e.amount,
        currency: e.currency,
        type: 'expense' as const,
        categoryId: e.categoryId,
      }));
      
      const incomeMovements: Movement[] = accountIncomes.map(i => ({
        id: i.id,
        date: i.date,
        description: i.description || getIncomeTypeLabel(i.type),
        amount: i.amount,
        currency: i.currency,
        type: 'income' as const,
        incomeType: i.type,
      }));
      
      // Combinar y ordenar por fecha (más reciente primero)
      const allMovements = [...expenseMovements, ...incomeMovements]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setMovements(allMovements);
    } catch (error) {
      console.error('Error loading movements:', error);
    } finally {
      setLoading(false);
    }
  }, [id, expenses, loadExpenses]);

  useEffect(() => {
    loadSavingsAccounts();
    loadMovements();
  }, [id]);

  // Recargar cuando cambien los gastos
  useEffect(() => {
    if (!loading) {
      loadMovements();
    }
  }, [expenses.length]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSavingsAccounts();
    await loadMovements();
    setRefreshing(false);
  }, [loadSavingsAccounts, loadMovements]);

  // Agrupar por fecha
  const groupedMovements = useMemo(() => {
    const grouped: { [key: string]: Movement[] } = {};
    
    movements.forEach(m => {
      const dateKey = m.date.slice(0, 10);
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(m);
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({
        date,
        title: format(new Date(date), "EEEE, d 'de' MMMM", { locale: es }),
        data: items,
      }));
  }, [movements]);

  // Calcular totales y saldo calculado
  const { totals, calculatedBalance } = useMemo(() => {
    const incomeCOP = movements
      .filter(m => m.type === 'income' && m.currency === 'COP')
      .reduce((sum, m) => sum + m.amount, 0);
    const expenseCOP = movements
      .filter(m => m.type === 'expense' && m.currency === 'COP')
      .reduce((sum, m) => sum + m.amount, 0);
    const incomeUSD = movements
      .filter(m => m.type === 'income' && m.currency === 'USD')
      .reduce((sum, m) => sum + m.amount, 0);
    const expenseUSD = movements
      .filter(m => m.type === 'expense' && m.currency === 'USD')
      .reduce((sum, m) => sum + m.amount, 0);
    
    return { 
      totals: { incomeCOP, expenseCOP, incomeUSD, expenseUSD },
      // Saldo calculado = ingresos - gastos
      calculatedBalance: {
        COP: incomeCOP - expenseCOP,
        USD: incomeUSD - expenseUSD,
      }
    };
  }, [movements]);

  if (!account) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Cuenta no encontrada</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.linkText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderMovement = ({ item }: { item: Movement }) => {
    const category = item.categoryId ? getCategoryById(item.categoryId) : null;
    const isIncome = item.type === 'income';
    
    return (
      <TouchableOpacity 
        style={styles.movementItem}
        onPress={() => {
          if (isIncome) {
            router.push(`/income/${item.id}`);
          } else {
            router.push(`/expense/${item.id}`);
          }
        }}
      >
        <View style={[
          styles.movementIcon,
          { backgroundColor: isIncome ? Colors.income + '20' : Colors.expense + '20' }
        ]}>
          <Text style={styles.movementEmoji}>
            {isIncome ? '💵' : (category?.icon || '💸')}
          </Text>
        </View>
        <View style={styles.movementInfo}>
          <Text style={styles.movementDescription} numberOfLines={1}>
            {item.description}
          </Text>
          <Text style={styles.movementCategory}>
            {isIncome ? getIncomeTypeLabel(item.incomeType) : category?.name || 'Gasto'}
          </Text>
        </View>
        <Text style={[
          styles.movementAmount,
          { color: isIncome ? Colors.income : Colors.expense }
        ]}>
          {isIncome ? '+' : '-'}{formatCurrency(item.amount, item.currency)}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSection = ({ item }: { item: typeof groupedMovements[0] }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{item.title}</Text>
      {item.data.map(movement => (
        <View key={movement.id}>
          {renderMovement({ item: movement })}
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{account.name}</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Balance Card */}
      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Saldo actual (calculado)</Text>
        <View style={styles.balances}>
          {(calculatedBalance.COP !== 0 || totals.incomeCOP > 0 || totals.expenseCOP > 0) && (
            <View style={styles.balanceItem}>
              <Text style={styles.currencyLabel}>COP</Text>
              <Text style={[
                styles.balanceValue,
                { color: calculatedBalance.COP >= 0 ? Colors.income : Colors.expense }
              ]}>
                {formatCurrency(calculatedBalance.COP, 'COP')}
              </Text>
            </View>
          )}
          {(calculatedBalance.USD !== 0 || totals.incomeUSD > 0 || totals.expenseUSD > 0) && (
            <View style={styles.balanceItem}>
              <Text style={styles.currencyLabel}>USD</Text>
              <Text style={[
                styles.balanceValue,
                { color: calculatedBalance.USD >= 0 ? Colors.info : Colors.expense }
              ]}>
                {formatCurrency(calculatedBalance.USD, 'USD')}
              </Text>
            </View>
          )}
        </View>
        
        {/* Resumen de movimientos */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Ingresos</Text>
            {totals.incomeCOP > 0 && (
              <Text style={[styles.summaryValue, { color: Colors.income }]}>
                +{formatCurrency(totals.incomeCOP, 'COP')}
              </Text>
            )}
            {totals.incomeUSD > 0 && (
              <Text style={[styles.summaryValue, { color: Colors.income }]}>
                +{formatCurrency(totals.incomeUSD, 'USD')}
              </Text>
            )}
            {totals.incomeCOP === 0 && totals.incomeUSD === 0 && (
              <Text style={styles.summaryValue}>$0</Text>
            )}
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Gastos</Text>
            {totals.expenseCOP > 0 && (
              <Text style={[styles.summaryValue, { color: Colors.expense }]}>
                -{formatCurrency(totals.expenseCOP, 'COP')}
              </Text>
            )}
            {totals.expenseUSD > 0 && (
              <Text style={[styles.summaryValue, { color: Colors.expense }]}>
                -{formatCurrency(totals.expenseUSD, 'USD')}
              </Text>
            )}
            {totals.expenseCOP === 0 && totals.expenseUSD === 0 && (
              <Text style={styles.summaryValue}>$0</Text>
            )}
          </View>
        </View>
      </Card>

      {/* Lista de movimientos */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : movements.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyTitle}>Sin movimientos</Text>
          <Text style={styles.emptyText}>
            Los gastos e ingresos asociados a esta cuenta aparecerán aquí
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedMovements}
          keyExtractor={(item) => item.date}
          renderItem={renderSection}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={5}
        />
      )}
    </SafeAreaView>
  );
}

// Helper para labels de tipo de ingreso
const getIncomeTypeLabel = (type?: string): string => {
  const labels: Record<string, string> = {
    salary: 'Salario',
    freelance: 'Freelance',
    investment: 'Inversión',
    gift: 'Regalo',
    refund: 'Reembolso',
    other: 'Otro ingreso',
  };
  return type ? labels[type] || 'Ingreso' : 'Ingreso';
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  backButton: {
    minWidth: 60,
  },
  backText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  balanceCard: {
    margin: Spacing.lg,
    padding: Spacing.lg,
  },
  balanceLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  balances: {
    flexDirection: 'row',
    gap: Spacing.xl,
    marginBottom: Spacing.md,
  },
  balanceItem: {},
  currencyLabel: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginBottom: 2,
  },
  balanceValue: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  summaryItem: {},
  summaryLabel: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'capitalize',
  },
  movementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  movementIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  movementEmoji: {
    fontSize: 20,
  },
  movementInfo: {
    flex: 1,
  },
  movementDescription: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  movementCategory: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  movementAmount: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    fontSize: FontSize.md,
    color: Colors.error,
    marginBottom: Spacing.md,
  },
  linkText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
});
