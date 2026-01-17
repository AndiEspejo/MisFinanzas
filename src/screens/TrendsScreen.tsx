import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import * as db from '../services/database';
import { Currency } from '../types/finance';
import { CATEGORIES, getCategoryById, getCategoryName, getCategoryColor } from '../constants/categories';

const { width } = Dimensions.get('window');
const CHART_HEIGHT = 200;
const CHART_PADDING = 20;

interface MonthlyData {
  month: string;
  shortMonth: string;
  total: number;
  byCategory: Record<string, number>;
}

interface CategoryTotal {
  categoryId: string;
  total: number;
  percentage: number;
}

const formatCurrency = (amount: number, currency: Currency): string => {
  if (currency === 'COP') {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    }
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const formatFullCurrency = (amount: number, currency: Currency): string => {
  if (currency === 'COP') {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export default function TrendsScreen() {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [currency, setCurrency] = useState<Currency>('COP');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [categoryTotals, setCategoryTotals] = useState<CategoryTotal[]>([]);
  const [viewMode, setViewMode] = useState<'chart' | 'categories'>('chart');

  const loadData = async () => {
    try {
      const months: MonthlyData[] = [];
      const now = new Date();

      // Get last 6 months of data
      for (let i = 5; i >= 0; i--) {
        const monthDate = subMonths(now, i);
        const monthStart = startOfMonth(monthDate);
        const monthEnd = endOfMonth(monthDate);

        const expenses = await db.getExpenses({
          startDate: monthStart.toISOString(),
          endDate: monthEnd.toISOString(),
        });

        const filteredExpenses = expenses.filter(e => e.currency === currency);

        const byCategory: Record<string, number> = {};

        let total = 0;
        filteredExpenses.forEach(expense => {
          total += expense.amount;
          byCategory[expense.categoryId] = (byCategory[expense.categoryId] || 0) + expense.amount;
        });

        months.push({
          month: format(monthDate, 'MMMM yyyy', { locale: es }),
          shortMonth: format(monthDate, 'MMM', { locale: es }).substring(0, 3),
          total,
          byCategory,
        });
      }

      setMonthlyData(months);

      // Calculate category totals for all time
      const allCategoryTotals: Record<string, number> = {};

      months.forEach(month => {
        Object.keys(month.byCategory).forEach(catId => {
          allCategoryTotals[catId] = (allCategoryTotals[catId] || 0) + month.byCategory[catId];
        });
      });

      const totalAllCategories = Object.values(allCategoryTotals).reduce((a, b) => a + b, 0);
      const sortedCategories: CategoryTotal[] = Object.entries(allCategoryTotals)
        .map(([categoryId, total]) => ({
          categoryId,
          total,
          percentage: totalAllCategories > 0 ? (total / totalAllCategories) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total)
        .filter(c => c.total > 0);

      setCategoryTotals(sortedCategories);
    } catch (error) {
      console.error('Error loading trends:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currency]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [currency]);

  const maxValue = Math.max(...monthlyData.map(m => m.total), 1);

  const renderBarChart = () => {
    if (monthlyData.length === 0) return null;

    const barWidth = (width - CHART_PADDING * 2 - 60) / monthlyData.length - 8;

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Gastos Mensuales</Text>
        
        <View style={styles.chart}>
          {/* Y-axis labels */}
          <View style={styles.yAxis}>
            <Text style={styles.yAxisLabel}>{formatCurrency(maxValue, currency)}</Text>
            <Text style={styles.yAxisLabel}>{formatCurrency(maxValue / 2, currency)}</Text>
            <Text style={styles.yAxisLabel}>$0</Text>
          </View>
          
          {/* Bars */}
          <View style={styles.barsContainer}>
            {/* Grid lines */}
            <View style={[styles.gridLine, { bottom: CHART_HEIGHT }]} />
            <View style={[styles.gridLine, { bottom: CHART_HEIGHT / 2 }]} />
            <View style={[styles.gridLine, { bottom: 0 }]} />
            
            {monthlyData.map((month, index) => {
              const barHeight = maxValue > 0 ? (month.total / maxValue) * CHART_HEIGHT : 0;
              const isSelected = selectedMonth === index;
              
              return (
                <TouchableOpacity
                  key={month.month}
                  style={styles.barWrapper}
                  onPress={() => setSelectedMonth(isSelected ? null : index)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.bar,
                      {
                        height: Math.max(barHeight, 2),
                        width: barWidth,
                        backgroundColor: isSelected ? '#00D9A5' : '#6C63FF',
                      },
                    ]}
                  />
                  <Text style={styles.barLabel}>{month.shortMonth}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Selected month details */}
        {selectedMonth !== null && monthlyData[selectedMonth] && (
          <View style={styles.selectedDetails}>
            <Text style={styles.selectedMonth}>
              {monthlyData[selectedMonth].month.charAt(0).toUpperCase() + 
               monthlyData[selectedMonth].month.slice(1)}
            </Text>
            <Text style={styles.selectedTotal}>
              {formatFullCurrency(monthlyData[selectedMonth].total, currency)}
            </Text>
            
            {/* Category breakdown for selected month */}
            <View style={styles.selectedCategories}>
              {Object.entries(monthlyData[selectedMonth].byCategory)
                .filter(([_, value]) => value > 0)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([categoryId, value]) => (
                  <View key={categoryId} style={styles.selectedCategoryItem}>
                    <View
                      style={[
                        styles.selectedCategoryDot,
                        { backgroundColor: getCategoryColor(categoryId) },
                      ]}
                    />
                    <Text style={styles.selectedCategoryName}>
                      {getCategoryName(categoryId)}
                    </Text>
                    <Text style={styles.selectedCategoryValue}>
                      {formatFullCurrency(value, currency)}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderCategoryBreakdown = () => {
    if (categoryTotals.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>Sin datos</Text>
          <Text style={styles.emptySubtitle}>
            No hay gastos registrados en los últimos 6 meses
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.categoriesContainer}>
        <Text style={styles.chartTitle}>Por Categoría (6 meses)</Text>
        
        {/* Pie chart visualization using bars */}
        <View style={styles.pieContainer}>
          {categoryTotals.slice(0, 6).map((item, index) => (
            <View key={item.categoryId} style={styles.pieBarWrapper}>
              <View style={styles.pieBarInfo}>
                <View
                  style={[
                    styles.pieBarDot,
                    { backgroundColor: getCategoryColor(item.categoryId) },
                  ]}
                />
                <Text style={styles.pieBarName}>{getCategoryName(item.categoryId)}</Text>
                <Text style={styles.pieBarPercent}>{item.percentage.toFixed(1)}%</Text>
              </View>
              <View style={styles.pieBarBg}>
                <View
                  style={[
                    styles.pieBarFill,
                    {
                      width: `${item.percentage}%`,
                      backgroundColor: getCategoryColor(item.categoryId),
                    },
                  ]}
                />
              </View>
              <Text style={styles.pieBarValue}>
                {formatFullCurrency(item.total, currency)}
              </Text>
            </View>
          ))}
        </View>

        {/* Full category list */}
        {categoryTotals.length > 6 && (
          <View style={styles.moreCategories}>
            <Text style={styles.moreCategoriesTitle}>Otras categorías</Text>
            {categoryTotals.slice(6).map(item => (
              <View key={item.categoryId} style={styles.otherCategoryItem}>
                <View
                  style={[
                    styles.otherCategoryDot,
                    { backgroundColor: getCategoryColor(item.categoryId) },
                  ]}
                />
                <Text style={styles.otherCategoryName}>
                  {getCategoryName(item.categoryId)}
                </Text>
                <Text style={styles.otherCategoryValue}>
                  {formatFullCurrency(item.total, currency)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  const calculateTrend = () => {
    if (monthlyData.length < 2) return null;
    
    const currentMonth = monthlyData[monthlyData.length - 1]?.total || 0;
    const previousMonth = monthlyData[monthlyData.length - 2]?.total || 0;
    
    if (previousMonth === 0) return null;
    
    const percentChange = ((currentMonth - previousMonth) / previousMonth) * 100;
    return {
      percent: Math.abs(percentChange).toFixed(1),
      isUp: percentChange > 0,
      isEqual: Math.abs(percentChange) < 1,
    };
  };

  const trend = calculateTrend();
  const totalLastSixMonths = monthlyData.reduce((sum, m) => sum + m.total, 0);
  const avgMonthly = monthlyData.length > 0 ? totalLastSixMonths / monthlyData.length : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Tendencias</Text>
        <View style={styles.currencyToggle}>
          {(['COP', 'USD'] as Currency[]).map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.currencyButton, currency === c && styles.currencyButtonActive]}
              onPress={() => setCurrency(c)}
            >
              <Text
                style={[
                  styles.currencyButtonText,
                  currency === c && styles.currencyButtonTextActive,
                ]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6C63FF" />
        }
      >
        {/* Summary cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Promedio Mensual</Text>
            <Text style={styles.summaryValue}>{formatFullCurrency(avgMonthly, currency)}</Text>
          </View>
          
          {trend && (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>vs. Mes Anterior</Text>
              <View style={styles.trendContainer}>
                <Text
                  style={[
                    styles.trendValue,
                    {
                      color: trend.isEqual
                        ? '#888'
                        : trend.isUp
                        ? '#FF6B6B'
                        : '#00D9A5',
                    },
                  ]}
                >
                  {trend.isEqual ? '=' : trend.isUp ? '↑' : '↓'} {trend.percent}%
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* View mode toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'chart' && styles.viewButtonActive]}
            onPress={() => setViewMode('chart')}
          >
            <Text
              style={[styles.viewButtonText, viewMode === 'chart' && styles.viewButtonTextActive]}
            >
              📊 Mensual
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewButton, viewMode === 'categories' && styles.viewButtonActive]}
            onPress={() => setViewMode('categories')}
          >
            <Text
              style={[
                styles.viewButtonText,
                viewMode === 'categories' && styles.viewButtonTextActive,
              ]}
            >
              🏷️ Categorías
            </Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'chart' ? renderBarChart() : renderCategoryBreakdown()}

        {/* Total for period */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Últimos 6 Meses</Text>
          <Text style={styles.totalValue}>{formatFullCurrency(totalLastSixMonths, currency)}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D0D',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    padding: 2,
  },
  currencyButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  currencyButtonActive: {
    backgroundColor: '#6C63FF',
  },
  currencyButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
  },
  currencyButtonTextActive: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  viewButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  viewButtonActive: {
    backgroundColor: '#6C63FF',
  },
  viewButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '600',
  },
  viewButtonTextActive: {
    color: '#fff',
  },
  chartContainer: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 20,
  },
  chart: {
    flexDirection: 'row',
    height: CHART_HEIGHT + 40,
  },
  yAxis: {
    width: 50,
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
    paddingRight: 8,
  },
  yAxisLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'right',
  },
  barsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: CHART_HEIGHT,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#333',
  },
  barWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: CHART_HEIGHT + 24,
  },
  bar: {
    borderRadius: 4,
    minHeight: 2,
  },
  barLabel: {
    fontSize: 10,
    color: '#888',
    marginTop: 8,
    textTransform: 'capitalize',
  },
  selectedDetails: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  selectedMonth: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  selectedTotal: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00D9A5',
    marginBottom: 16,
  },
  selectedCategories: {
    gap: 8,
  },
  selectedCategoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedCategoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  selectedCategoryName: {
    flex: 1,
    fontSize: 14,
    color: '#ccc',
  },
  selectedCategoryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  categoriesContainer: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  pieContainer: {
    gap: 16,
  },
  pieBarWrapper: {
    gap: 8,
  },
  pieBarInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pieBarDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  pieBarName: {
    flex: 1,
    fontSize: 14,
    color: '#fff',
  },
  pieBarPercent: {
    fontSize: 14,
    color: '#888',
  },
  pieBarBg: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  pieBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  pieBarValue: {
    fontSize: 12,
    color: '#888',
    textAlign: 'right',
  },
  moreCategories: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  moreCategoriesTitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  otherCategoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  otherCategoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  otherCategoryName: {
    flex: 1,
    fontSize: 14,
    color: '#ccc',
  },
  otherCategoryValue: {
    fontSize: 14,
    color: '#888',
  },
  totalCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#6C63FF',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    marginBottom: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
});
