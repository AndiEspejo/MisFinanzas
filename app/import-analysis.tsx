import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { Colors, FontSize, Spacing, BorderRadius } from '../src/constants/theme';
import { Card } from '../src/components/ui/Card';
import { ImportAnalysis, formatMonthName } from '../src/services/csvImport';
import { formatCurrency } from '../src/services/currency';
import { getCategoryById, CATEGORIES } from '../src/constants/categories';

const screenWidth = Dimensions.get('window').width;

export default function ImportAnalysisScreen() {
  const { data } = useLocalSearchParams<{ data: string }>();
  
  const analysis: ImportAnalysis = useMemo(() => {
    if (!data) return null as any;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }, [data]);

  if (!analysis) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error al cargar el análisis</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { 
    period, 
    source, 
    currency, 
    totalExpenses, 
    totalIncome, 
    transactionCount,
    expensesByCategory,
    expensesByMonth,
    topMerchants,
    largestExpenses,
    dailyAverage,
  } = analysis;

  const startDate = new Date(period.startDate);
  const endDate = new Date(period.endDate);
  const dateRangeStr = `${startDate.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  // Datos para gráfico de torta
  const pieData = Object.entries(expensesByCategory)
    .map(([catId, amount]) => ({
      value: amount,
      color: getCategoryById(catId)?.color || Colors.textTertiary,
      text: '',
      catId,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  // Datos para gráfico de barras por mes
  const barData = Object.entries(expensesByMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({
      value: amount / 100, // Convertir de centavos
      label: formatMonthName(month).slice(0, 3),
      frontColor: Colors.primary,
    }));

  // Categorías ordenadas por gasto
  const sortedCategories = Object.entries(expensesByCategory)
    .sort(([, a], [, b]) => b - a)
    .map(([catId, amount]) => ({
      category: getCategoryById(catId),
      amount,
      percentage: (amount / totalExpenses) * 100,
    }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/more')} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Análisis</Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Resumen del periodo */}
        <Card style={styles.periodCard}>
          <View style={styles.periodHeader}>
            <View>
              <Text style={styles.periodSource}>{source}</Text>
              <Text style={styles.periodDate}>{dateRangeStr}</Text>
            </View>
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyText}>{currency}</Text>
            </View>
          </View>
          
          <View style={styles.periodStats}>
            <View style={styles.periodStat}>
              <Text style={styles.periodStatValue}>
                {formatCurrency(totalExpenses, currency)}
              </Text>
              <Text style={styles.periodStatLabel}>Total gastado</Text>
            </View>
            <View style={styles.periodDivider} />
            <View style={styles.periodStat}>
              <Text style={[styles.periodStatValue, { color: Colors.income }]}>
                {formatCurrency(totalIncome, currency)}
              </Text>
              <Text style={styles.periodStatLabel}>Ingresos</Text>
            </View>
          </View>

          <View style={styles.periodMeta}>
            <Text style={styles.periodMetaItem}>
              📊 {transactionCount} transacciones
            </Text>
            <Text style={styles.periodMetaItem}>
              📅 {formatCurrency(dailyAverage, currency)}/día
            </Text>
          </View>
        </Card>

        {/* Gráfico por categoría */}
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>¿En qué te lo gastaste?</Text>
          
          <View style={styles.pieContainer}>
            {pieData.length > 0 && (
              <PieChart
                data={pieData}
                radius={80}
                innerRadius={50}
                centerLabelComponent={() => (
                  <View style={styles.pieCenter}>
                    <Text style={styles.pieCenterLabel}>Total</Text>
                    <Text style={styles.pieCenterValue}>
                      {formatCurrency(totalExpenses, currency)}
                    </Text>
                  </View>
                )}
              />
            )}
          </View>

          {/* Lista de categorías */}
          <View style={styles.categoryList}>
            {sortedCategories.slice(0, 6).map(({ category, amount, percentage }) => (
              <View key={category?.id} style={styles.categoryItem}>
                <View style={[styles.categoryDot, { backgroundColor: category?.color }]} />
                <Text style={styles.categoryIcon}>{category?.icon}</Text>
                <Text style={styles.categoryName}>{category?.name}</Text>
                <Text style={styles.categoryPercent}>{percentage.toFixed(0)}%</Text>
                <Text style={styles.categoryAmount}>
                  {formatCurrency(amount, currency)}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Gráfico por mes (si hay más de 1 mes) */}
        {barData.length > 1 && (
          <Card style={styles.chartCard}>
            <Text style={styles.sectionTitle}>Gastos por mes</Text>
            <View style={styles.barContainer}>
              <BarChart
                data={barData}
                width={screenWidth - 100}
                height={150}
                barWidth={30}
                spacing={20}
                roundedTop
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={styles.axisText}
                xAxisLabelTextStyle={styles.axisText}
                noOfSections={4}
                hideRules
              />
            </View>
          </Card>
        )}

        {/* Top comercios */}
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>🏪 Dónde más gastas</Text>
          {topMerchants.slice(0, 7).map((merchant, index) => (
            <View key={merchant.name} style={styles.merchantItem}>
              <Text style={styles.merchantRank}>#{index + 1}</Text>
              <View style={styles.merchantInfo}>
                <Text style={styles.merchantName} numberOfLines={1}>
                  {merchant.name}
                </Text>
                <Text style={styles.merchantCount}>
                  {merchant.count} {merchant.count === 1 ? 'vez' : 'veces'}
                </Text>
              </View>
              <Text style={styles.merchantTotal}>
                {formatCurrency(merchant.total, currency)}
              </Text>
            </View>
          ))}
        </Card>

        {/* Mayores gastos */}
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>💸 Gastos más grandes</Text>
          {largestExpenses.slice(0, 5).map((expense, index) => {
            const category = getCategoryById(expense.suggestedCategoryId);
            const date = new Date(expense.date);
            
            return (
              <View key={expense.id} style={styles.largeExpenseItem}>
                <View style={[styles.expenseIcon, { backgroundColor: category?.color + '20' }]}>
                  <Text>{category?.icon}</Text>
                </View>
                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseDesc} numberOfLines={1}>
                    {expense.description}
                  </Text>
                  <Text style={styles.expenseDate}>
                    {date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                  </Text>
                </View>
                <Text style={styles.expenseAmount}>
                  {formatCurrency(expense.amount, currency)}
                </Text>
              </View>
            );
          })}
        </Card>

        {/* Insights */}
        <Card style={styles.insightCard}>
          <Text style={styles.insightTitle}>💡 Resumen</Text>
          <Text style={styles.insightText}>
            Durante este periodo, gastaste principalmente en{' '}
            <Text style={styles.insightHighlight}>
              {sortedCategories[0]?.category?.name || 'varias categorías'}
            </Text>
            {sortedCategories[0] && ` (${sortedCategories[0].percentage.toFixed(0)}% del total)`}.
            {'\n\n'}
            Tu gasto promedio diario fue de{' '}
            <Text style={styles.insightHighlight}>
              {formatCurrency(dailyAverage, currency)}
            </Text>
            , lo que equivale a{' '}
            <Text style={styles.insightHighlight}>
              {formatCurrency(dailyAverage * 30, currency)}
            </Text>
            {' '}al mes.
          </Text>
        </Card>

        {/* Acciones */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.newImportButton}
            onPress={() => router.replace('/import-csv')}
          >
            <Text style={styles.newImportText}>📁 Importar otro extracto</Text>
          </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
  },
  backBtn: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
  },
  backBtnText: {
    color: Colors.primary,
    fontSize: FontSize.md,
  },
  periodCard: {
    marginBottom: Spacing.lg,
  },
  periodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  periodSource: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  periodDate: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  currencyBadge: {
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  currencyText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  periodStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  periodStat: {
    flex: 1,
    alignItems: 'center',
  },
  periodStatValue: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.expense,
  },
  periodStatLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  periodDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  periodMeta: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  periodMetaItem: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  chartCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  pieContainer: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  pieCenter: {
    alignItems: 'center',
  },
  pieCenterLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  pieCenterValue: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.text,
  },
  categoryList: {
    gap: Spacing.sm,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  categoryName: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  categoryPercent: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginRight: Spacing.sm,
    width: 35,
    textAlign: 'right',
  },
  categoryAmount: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text,
    minWidth: 90,
    textAlign: 'right',
  },
  barContainer: {
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  axisText: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  merchantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  merchantRank: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textTertiary,
    width: 30,
  },
  merchantInfo: {
    flex: 1,
  },
  merchantName: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
  },
  merchantCount: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  merchantTotal: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.expense,
  },
  largeExpenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  expenseIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  expenseDesc: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
  },
  expenseDate: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  expenseAmount: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.expense,
  },
  insightCard: {
    backgroundColor: Colors.primary + '10',
    borderColor: Colors.primary + '30',
    borderWidth: 1,
  },
  insightTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: Spacing.sm,
  },
  insightText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    lineHeight: 22,
  },
  insightHighlight: {
    fontWeight: '700',
    color: Colors.primary,
  },
  actions: {
    marginTop: Spacing.lg,
  },
  newImportButton: {
    backgroundColor: Colors.card,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  newImportText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
});
