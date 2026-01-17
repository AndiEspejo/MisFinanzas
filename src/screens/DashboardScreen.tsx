import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PieChart } from 'react-native-gifted-charts';
import { Colors, FontSize, Spacing, BorderRadius } from '../constants/theme';
import { StatCard, Card } from '../components/ui/Card';
import { ExpenseItem, EmptyExpenseList } from '../components/ExpenseItem';
import { CreditCardWidget } from '../components/CreditCardWidget';
import { useExpenseStore } from '../stores/expenseStore';
import { useAccountStore } from '../stores/accountStore';
import { useBudgetStore } from '../stores/budgetStore';
import { formatCurrency } from '../services/currency';
import { getCategoryById } from '../constants/categories';
import { Expense, CreditCard, BudgetStatusInfo } from '../types/finance';

export default function DashboardScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const { expenses, loadExpenses } = useExpenseStore();
  const { creditCards, savingsAccounts, loadAll } = useAccountStore();
  const { budgetStatuses, summary, loadBudgets, currentMonth, currentYear } = useBudgetStore();

  useEffect(() => {
    loadAll();
    loadExpenses();
    loadBudgets();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadAll(), loadExpenses(), loadBudgets()]);
    setRefreshing(false);
  }, []);

  // Calcular totales del mes - memoizado
  const monthExpenses = useMemo(() => 
    expenses.filter(e => {
      const date = new Date(e.date);
      return date.getMonth() + 1 === currentMonth && date.getFullYear() === currentYear;
    }),
    [expenses, currentMonth, currentYear]
  );

  // Totales memoizados
  const { totalMonthExpenses, totalCreditDebt, totalSavingsCOP, totalSavingsUSD } = useMemo(() => ({
    totalMonthExpenses: monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    totalCreditDebt: creditCards.reduce((sum, c) => sum + c.currentBalance, 0),
    totalSavingsCOP: savingsAccounts.reduce((sum, a) => sum + a.balanceCOP, 0),
    totalSavingsUSD: savingsAccounts.reduce((sum, a) => sum + a.balanceUSD, 0),
  }), [monthExpenses, creditCards, savingsAccounts]);

  // Datos para el gráfico de torta - memoizados
  const { expensesByCategory, pieData } = useMemo(() => {
    const byCategory: { [key: string]: number } = {};
    monthExpenses.forEach(e => {
      byCategory[e.categoryId] = (byCategory[e.categoryId] || 0) + e.amount;
    });

    const pie = Object.entries(byCategory)
      .map(([catId, amount]) => ({
        value: amount,
        color: getCategoryById(catId)?.color || Colors.textTertiary,
        text: '',
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    return { expensesByCategory: byCategory, pieData: pie };
  }, [monthExpenses]);

  const recentExpenses = useMemo(() => expenses.slice(0, 5), [expenses]);
  const warningBudgets = useMemo(() => 
    budgetStatuses.filter(b => b.status !== 'safe'),
    [budgetStatuses]
  );

  // Handlers memoizados para evitar re-renders de children
  const handleGoToReport = useCallback(() => router.push('/report'), []);
  const handleGoToExpenseAdd = useCallback(() => router.push('/expense/add'), []);
  const handleGoToIncome = useCallback(() => router.push('/income-screen'), []);
  const handleGoToGoals = useCallback(() => router.push('/goals-screen'), []);
  const handleGoToTrends = useCallback(() => router.push('/trends-screen'), []);
  const handleGoToCards = useCallback(() => router.push('/(tabs)/cards'), []);
  const handleGoToExpenses = useCallback(() => router.push('/(tabs)/expenses'), []);
  const handleCardPress = useCallback((cardId: string) => router.push(`/card/${cardId}`), []);
  const handleExpensePress = useCallback((expenseId: string) => router.push(`/expense/${expenseId}`), []);

  const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hola 👋</Text>
            <Text style={styles.subtitle}>{MONTHS[currentMonth - 1]} {currentYear}</Text>
          </View>
          <TouchableOpacity
            style={styles.reportButton}
            onPress={handleGoToReport}
          >
            <Text style={styles.reportButtonText}>📊</Text>
          </TouchableOpacity>
        </View>

        {/* Accesos rápidos */}
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={handleGoToExpenseAdd}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.expense + '20' }]}>
              <Text style={styles.quickActionEmoji}>➕</Text>
            </View>
            <Text style={styles.quickActionText}>Gasto</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={handleGoToIncome}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.income + '20' }]}>
              <Text style={styles.quickActionEmoji}>💵</Text>
            </View>
            <Text style={styles.quickActionText}>Ingreso</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={handleGoToGoals}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.primary + '20' }]}>
              <Text style={styles.quickActionEmoji}>🎯</Text>
            </View>
            <Text style={styles.quickActionText}>Metas</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={handleGoToTrends}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.info + '20' }]}>
              <Text style={styles.quickActionEmoji}>📈</Text>
            </View>
            <Text style={styles.quickActionText}>Tendencias</Text>
          </TouchableOpacity>
        </View>

        {/* Resumen de tarjetas */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statsContainer}
          contentContainerStyle={styles.statsContent}
        >
          <StatCard
            title="Gastos del mes"
            value={formatCurrency(totalMonthExpenses, 'COP')}
            icon="📉"
            gradient
            gradientColors={[Colors.expense, '#FF8A8A'] as const}
          />
          <View style={styles.statSpacer} />
          <StatCard
            title="Deuda total"
            value={formatCurrency(totalCreditDebt, 'COP')}
            icon="💳"
            gradient
            gradientColors={[Colors.creditCard, '#C084FC'] as const}
          />
          <View style={styles.statSpacer} />
          <StatCard
            title="Ahorros COP"
            value={formatCurrency(totalSavingsCOP, 'COP')}
            icon="💰"
            gradient
            gradientColors={[Colors.success, '#34EAB9'] as const}
          />
          {totalSavingsUSD > 0 && (
            <>
              <View style={styles.statSpacer} />
              <StatCard
                title="Ahorros USD"
                value={formatCurrency(totalSavingsUSD, 'USD')}
                icon="💵"
                gradient
                gradientColors={[Colors.info, '#60A5FA'] as const}
              />
            </>
          )}
        </ScrollView>

        {/* Gráfico de gastos por categoría */}
        {pieData.length > 0 && (
          <Card style={styles.chartCard}>
            <Text style={styles.sectionTitle}>Gastos por categoría</Text>
            <View style={styles.chartContainer}>
              <PieChart
                data={pieData}
                radius={80}
                innerRadius={50}
                centerLabelComponent={() => (
                  <View style={styles.chartCenter}>
                    <Text style={styles.chartCenterLabel}>Total</Text>
                    <Text style={styles.chartCenterValue}>
                      {formatCurrency(totalMonthExpenses, 'COP')}
                    </Text>
                  </View>
                )}
              />
              <View style={styles.legendContainer}>
                {Object.entries(expensesByCategory)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 5)
                  .map(([catId, amount]) => {
                    const cat = getCategoryById(catId);
                    const percent = ((amount / totalMonthExpenses) * 100).toFixed(0);
                    return (
                      <View key={catId} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: cat?.color }]} />
                        <Text style={styles.legendText}>
                          {cat?.icon} {cat?.name}
                        </Text>
                        <Text style={styles.legendPercent}>{percent}%</Text>
                      </View>
                    );
                  })}
              </View>
            </View>
          </Card>
        )}

        {/* Alertas de presupuesto */}
        {warningBudgets.length > 0 && (
          <Card style={styles.alertCard}>
            <Text style={styles.sectionTitle}>⚠️ Alertas de presupuesto</Text>
            {warningBudgets.map(budget => (
              <View key={budget.categoryId} style={styles.alertItem}>
                <Text style={styles.alertIcon}>
                  {getCategoryById(budget.categoryId)?.icon}
                </Text>
                <View style={styles.alertContent}>
                  <Text style={styles.alertCategory}>{budget.categoryName}</Text>
                  <View style={styles.alertProgress}>
                    <View
                      style={[
                        styles.alertProgressFill,
                        {
                          width: `${Math.min(budget.percentUsed * 100, 100)}%`,
                          backgroundColor: budget.status === 'exceeded' ? Colors.error : Colors.warning,
                        },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[
                  styles.alertPercent,
                  { color: budget.status === 'exceeded' ? Colors.error : Colors.warning }
                ]}>
                  {(budget.percentUsed * 100).toFixed(0)}%
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* Tarjetas de crédito */}
        {creditCards.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Mis tarjetas</Text>
              <TouchableOpacity onPress={handleGoToCards}>
                <Text style={styles.seeAllText}>Ver todas</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cardsContainer}
            >
              {creditCards.slice(0, 3).map(card => (
                <View key={card.id} style={styles.cardWrapper}>
                  <CreditCardWidget
                    card={card}
                    compact
                    onPress={() => handleCardPress(card.id)}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Últimos gastos */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Últimos gastos</Text>
            <TouchableOpacity onPress={handleGoToExpenses}>
              <Text style={styles.seeAllText}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          {recentExpenses.length > 0 ? (
            recentExpenses.map(expense => (
              <ExpenseItem
                key={expense.id}
                expense={expense}
                onPress={() => handleExpensePress(expense.id)}
              />
            ))
          ) : (
            <EmptyExpenseList message="Aún no has registrado gastos" />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  greeting: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  reportButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportButtonText: {
    fontSize: 20,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  quickActionButton: {
    alignItems: 'center',
    flex: 1,
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  quickActionEmoji: {
    fontSize: 24,
  },
  quickActionText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  statsContainer: {
    marginBottom: Spacing.lg,
  },
  statsContent: {
    paddingHorizontal: Spacing.lg,
  },
  statSpacer: {
    width: Spacing.md,
  },
  chartCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  chartCenter: {
    alignItems: 'center',
  },
  chartCenterLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  chartCenterValue: {
    fontSize: FontSize.sm,
    fontWeight: 'bold',
    color: Colors.text,
  },
  legendContainer: {
    flex: 1,
    marginLeft: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  legendText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  legendPercent: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontWeight: '500',
  },
  alertCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  alertIcon: {
    fontSize: FontSize.xl,
    marginRight: Spacing.sm,
  },
  alertContent: {
    flex: 1,
  },
  alertCategory: {
    fontSize: FontSize.sm,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  alertProgress: {
    height: 4,
    backgroundColor: Colors.backgroundTertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  alertProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  alertPercent: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  seeAllText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  cardsContainer: {
    paddingRight: Spacing.lg,
  },
  cardWrapper: {
    width: 280,
    marginRight: Spacing.md,
  },
});
