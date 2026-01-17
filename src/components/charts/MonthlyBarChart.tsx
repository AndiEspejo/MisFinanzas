import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { Colors, FontSize, Spacing } from '../../constants/theme';

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

interface MonthlyData {
  month: number; // 1-12
  year: number;
  amount: number;
}

interface MonthlyBarChartProps {
  data: MonthlyData[];
  height?: number;
  barColor?: string;
  showValues?: boolean;
  formatValue?: (value: number) => string;
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  data,
  height = 200,
  barColor = Colors.primary,
  showValues = true,
  formatValue = (v) => `${(v / 100000).toFixed(0)}k`,
}) => {
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - Spacing.lg * 2;

  if (data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.emptyText}>Sin datos para mostrar</Text>
      </View>
    );
  }

  const maxAmount = Math.max(...data.map(d => d.amount), 1);

  const chartData = data.map(item => ({
    value: item.amount,
    label: MONTH_LABELS[item.month - 1],
    frontColor: barColor,
    topLabelComponent: showValues && item.amount > 0
      ? () => (
          <Text style={styles.barLabel}>
            {formatValue(item.amount)}
          </Text>
        )
      : undefined,
  }));

  return (
    <View style={styles.container}>
      <BarChart
        data={chartData}
        width={chartWidth - 50}
        height={height}
        barWidth={chartWidth / data.length - 20}
        spacing={10}
        roundedTop
        roundedBottom
        hideRules
        xAxisThickness={0}
        yAxisThickness={0}
        yAxisTextStyle={styles.yAxisText}
        xAxisLabelTextStyle={styles.xAxisText}
        noOfSections={4}
        maxValue={maxAmount * 1.2}
        isAnimated
        animationDuration={500}
        barBorderRadius={4}
        frontColor={barColor}
        gradientColor={Colors.primaryLight}
        showGradient
        yAxisLabelWidth={50}
        formatYLabel={(label) => {
          const num = parseFloat(label);
          if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
          if (num >= 1000) return `${(num / 1000).toFixed(0)}k`;
          return label;
        }}
      />
    </View>
  );
};

interface ComparisonBarChartProps {
  currentMonth: number;
  currentYear: number;
  currentAmount: number;
  previousAmount: number;
  formatValue?: (value: number) => string;
}

export const ComparisonBarChart: React.FC<ComparisonBarChartProps> = ({
  currentMonth,
  currentYear,
  currentAmount,
  previousAmount,
  formatValue = (v) => `$${(v / 100).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`,
}) => {
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const percentChange = previousAmount > 0
    ? ((currentAmount - previousAmount) / previousAmount) * 100
    : currentAmount > 0 ? 100 : 0;

  const maxAmount = Math.max(currentAmount, previousAmount, 1);

  const chartData = [
    {
      value: previousAmount,
      label: MONTH_LABELS[prevMonth - 1],
      frontColor: Colors.textTertiary,
    },
    {
      value: currentAmount,
      label: MONTH_LABELS[currentMonth - 1],
      frontColor: Colors.primary,
    },
  ];

  return (
    <View style={styles.comparisonContainer}>
      <View style={styles.comparisonHeader}>
        <Text style={styles.comparisonTitle}>Comparación mensual</Text>
        <View style={[
          styles.changeBadge,
          { backgroundColor: percentChange > 0 ? `${Colors.error}20` : `${Colors.success}20` }
        ]}>
          <Text style={[
            styles.changeText,
            { color: percentChange > 0 ? Colors.error : Colors.success }
          ]}>
            {percentChange > 0 ? '↑' : '↓'} {Math.abs(percentChange).toFixed(1)}%
          </Text>
        </View>
      </View>

      <BarChart
        data={chartData}
        width={200}
        height={120}
        barWidth={60}
        spacing={40}
        roundedTop
        hideRules
        xAxisThickness={0}
        yAxisThickness={0}
        hideYAxisText
        xAxisLabelTextStyle={styles.xAxisText}
        noOfSections={3}
        maxValue={maxAmount * 1.2}
        isAnimated
        barBorderRadius={6}
      />

      <View style={styles.comparisonLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.textTertiary }]} />
          <Text style={styles.legendText}>
            {MONTH_LABELS[prevMonth - 1]}: {formatValue(previousAmount)}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendText}>
            {MONTH_LABELS[currentMonth - 1]}: {formatValue(currentAmount)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  barLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginBottom: 4,
  },
  yAxisText: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
  },
  xAxisText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
  },
  comparisonContainer: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: Spacing.md,
  },
  comparisonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  comparisonTitle: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '600',
  },
  changeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: 20,
  },
  changeText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  comparisonLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    gap: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  legendText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
});
