import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../src/constants/theme';
import { Button } from '../src/components/ui/Button';
import { Card } from '../src/components/ui/Card';
import { generateMonthlyReport, previewMonthlyReport } from '../src/services/reports';
import { useExpenseStore } from '../src/stores/expenseStore';
import { useAccountStore } from '../src/stores/accountStore';
import { useBudgetStore } from '../src/stores/budgetStore';
import { formatCurrency } from '../src/services/currency';
import { getCategoryById } from '../src/constants/categories';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export default function ReportScreen() {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isGenerating, setIsGenerating] = useState(false);

  const { expenses, loadExpenses } = useExpenseStore();
  const { creditCards, savingsAccounts, loadCreditCards, loadSavingsAccounts, loadAll } = useAccountStore();
  const { budgetStatuses, loadBudgets, setMonth } = useBudgetStore();

  useEffect(() => {
    loadExpenses();
    loadAll();
  }, []);

  useEffect(() => {
    setMonth(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear]);

  // Filtrar gastos del mes seleccionado
  const monthExpenses = expenses.filter(exp => {
    const date = new Date(exp.date);
    return date.getMonth() + 1 === selectedMonth && date.getFullYear() === selectedYear;
  });

  // Calcular totales
  const totalExpenses = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalByCategory = monthExpenses.reduce((acc, exp) => {
    acc[exp.categoryId] = (acc[exp.categoryId] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  // Top categorías
  const topCategories = Object.entries(totalByCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([catId, amount]) => ({
      category: getCategoryById(catId),
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
    }));

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      await generateMonthlyReport(selectedMonth, selectedYear);
      Alert.alert('¡Listo!', 'El reporte ha sido generado y está listo para compartir');
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert('Error', 'No se pudo generar el reporte');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (selectedMonth === 1) {
        setSelectedMonth(12);
        setSelectedYear(y => y - 1);
      } else {
        setSelectedMonth(m => m - 1);
      }
    } else {
      if (selectedMonth === 12) {
        setSelectedMonth(1);
        setSelectedYear(y => y + 1);
      } else {
        setSelectedMonth(m => m + 1);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Reporte Mensual</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Selector de mes */}
        <View style={styles.monthSelector}>
          <TouchableOpacity onPress={() => handleMonthChange('prev')}>
            <Text style={styles.monthArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthText}>{MONTHS[selectedMonth - 1]} {selectedYear}</Text>
          <TouchableOpacity onPress={() => handleMonthChange('next')}>
            <Text style={styles.monthArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Resumen */}
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Resumen del mes</Text>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total de gastos:</Text>
            <Text style={[styles.summaryValue, { color: Colors.expense }]}>
              {formatCurrency(totalExpenses, 'COP')}
            </Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Número de transacciones:</Text>
            <Text style={styles.summaryValue}>{monthExpenses.length}</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Promedio por gasto:</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(monthExpenses.length > 0 ? totalExpenses / monthExpenses.length : 0, 'COP')}
            </Text>
          </View>
        </Card>

        {/* Top categorías */}
        {topCategories.length > 0 && (
          <Card style={styles.categoriesCard}>
            <Text style={styles.sectionTitle}>Top categorías</Text>
            {topCategories.map((item, index) => (
              <View key={item.category?.id || index} style={styles.categoryItem}>
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryIcon}>{item.category?.icon || '📌'}</Text>
                  <View>
                    <Text style={styles.categoryName}>{item.category?.name || 'Sin categoría'}</Text>
                    <Text style={styles.categoryPercent}>{item.percentage.toFixed(1)}% del total</Text>
                  </View>
                </View>
                <Text style={styles.categoryAmount}>{formatCurrency(item.amount, 'COP')}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Estado de tarjetas */}
        {creditCards.length > 0 && (
          <Card style={styles.cardsCard}>
            <Text style={styles.sectionTitle}>Tarjetas de crédito</Text>
            {creditCards.map(card => (
              <View key={card.id} style={styles.cardItem}>
                <View>
                  <Text style={styles.cardName}>{card.name}</Text>
                  <Text style={styles.cardLimit}>
                    Límite: {formatCurrency(card.creditLimit, card.currency)}
                  </Text>
                </View>
                <View style={styles.cardBalance}>
                  <Text style={[styles.cardAmount, { color: Colors.expense }]}>
                    {formatCurrency(card.currentBalance, card.currency)}
                  </Text>
                  <Text style={styles.cardPercent}>
                    {((card.currentBalance / card.creditLimit) * 100).toFixed(0)}% usado
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* Estado de ahorros */}
        {savingsAccounts.length > 0 && (
          <Card style={styles.savingsCard}>
            <Text style={styles.sectionTitle}>Cuentas de ahorro</Text>
            {savingsAccounts.map(account => (
              <View key={account.id} style={styles.savingsItem}>
                <Text style={styles.savingsName}>{account.name}</Text>
                <View>
                  <Text style={[styles.savingsAmount, { color: Colors.success }]}>
                    {formatCurrency(account.balanceCOP, 'COP')}
                  </Text>
                  {account.balanceUSD > 0 && (
                    <Text style={[styles.savingsAmountSmall, { color: Colors.info }]}>
                      {formatCurrency(account.balanceUSD, 'USD')}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* Botones de acción */}
        <View style={styles.actions}>
          <Button
            title={isGenerating ? "Generando..." : "Generar y Compartir PDF"}
            onPress={handleGenerateReport}
            loading={isGenerating}
            fullWidth
            style={styles.generateButton}
          />
        </View>

        {/* Nota */}
        <Text style={styles.note}>
          El reporte PDF incluirá un desglose detallado de todos tus gastos, 
          estado de tarjetas y comparación con presupuestos.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
  },
  monthArrow: {
    fontSize: 36,
    color: Colors.primary,
    paddingHorizontal: Spacing.xl,
  },
  monthText: {
    fontSize: FontSize.xl,
    fontWeight: 'bold',
    color: Colors.text,
    minWidth: 180,
    textAlign: 'center',
  },
  summaryCard: {
    marginBottom: Spacing.md,
  },
  summaryTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  categoriesCard: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: FontSize.xxl,
    marginRight: Spacing.sm,
  },
  categoryName: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  categoryPercent: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  categoryAmount: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.expense,
  },
  cardsCard: {
    marginBottom: Spacing.md,
  },
  cardItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cardName: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  cardLimit: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  cardBalance: {
    alignItems: 'flex-end',
  },
  cardAmount: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  cardPercent: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  savingsCard: {
    marginBottom: Spacing.md,
  },
  savingsItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  savingsName: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  savingsAmount: {
    fontSize: FontSize.md,
    fontWeight: '600',
    textAlign: 'right',
  },
  savingsAmountSmall: {
    fontSize: FontSize.sm,
    textAlign: 'right',
  },
  actions: {
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  generateButton: {
    marginBottom: Spacing.sm,
  },
  note: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
});
