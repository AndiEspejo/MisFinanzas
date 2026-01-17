import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { Colors, Spacing } from '../../constants/theme';
import { getCategoryById } from '../../constants/categories';

interface CategoryExpenseData {
  categoryId: string;
  amount: number;
}

interface ExpensePieChartProps {
  data: CategoryExpenseData[];
  size?: number;
  showLabels?: boolean;
  donut?: boolean;
  centerLabel?: string;
  centerValue?: string;
}

export const ExpensePieChart: React.FC<ExpensePieChartProps> = ({
  data,
  size = 200,
  showLabels = true,
  donut = true,
  centerLabel,
  centerValue,
}) => {
  const total = data.reduce((sum, item) => sum + item.amount, 0);

  if (data.length === 0 || total === 0) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <View style={styles.emptyChart}>
          <View style={[styles.emptyCircle, { width: size * 0.8, height: size * 0.8 }]} />
        </View>
      </View>
    );
  }

  const chartData = data
    .filter(item => item.amount > 0)
    .map(item => {
      const category = getCategoryById(item.categoryId);
      const percentage = (item.amount / total) * 100;
      return {
        value: item.amount,
        color: category?.color || Colors.textTertiary,
        text: showLabels && percentage >= 5 ? `${percentage.toFixed(0)}%` : '',
        textColor: Colors.text,
        textSize: 10,
        shiftTextX: 0,
        shiftTextY: 0,
      };
    })
    .sort((a, b) => b.value - a.value);

  return (
    <View style={styles.container}>
      <PieChart
        data={chartData}
        radius={size / 2 - 10}
        innerRadius={donut ? size / 3 : 0}
        showText={showLabels}
        textColor={Colors.text}
        textSize={10}
        centerLabelComponent={
          centerLabel || centerValue
            ? () => (
                <View style={styles.centerLabel}>
                  {centerLabel && (
                    <View>
                      <View style={styles.centerText}>
                        {/* Workaround: text component handled by caller */}
                      </View>
                    </View>
                  )}
                </View>
              )
            : undefined
        }
      />
    </View>
  );
};

interface LegendItem {
  categoryId: string;
  amount: number;
  formattedAmount: string;
}

interface ChartLegendProps {
  items: LegendItem[];
  columns?: number;
}

export const ChartLegend: React.FC<ChartLegendProps> = ({
  items,
  columns = 2,
}) => {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const itemWidth = (Dimensions.get('window').width - Spacing.lg * 2 - Spacing.md * (columns - 1)) / columns;

  return (
    <View style={styles.legendContainer}>
      {items.slice(0, 6).map((item, index) => {
        const category = getCategoryById(item.categoryId);
        const percentage = total > 0 ? ((item.amount / total) * 100).toFixed(1) : '0';

        return (
          <View
            key={item.categoryId}
            style={[styles.legendItem, { width: itemWidth }]}
          >
            <View
              style={[styles.legendDot, { backgroundColor: category?.color || Colors.textTertiary }]}
            />
            <View style={styles.legendContent}>
              <View style={styles.legendText}>
                {category?.icon && (
                  <View style={styles.legendIcon}>
                    {/* Icon placeholder */}
                  </View>
                )}
                <View style={styles.legendName}>
                  {/* Name placeholder */}
                </View>
              </View>
              <View style={styles.legendValue}>
                {/* Value placeholder */}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCircle: {
    borderRadius: 9999,
    borderWidth: 20,
    borderColor: Colors.backgroundTertiary,
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    alignItems: 'center',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.xs,
  },
  legendContent: {
    flex: 1,
  },
  legendText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendIcon: {
    marginRight: 4,
  },
  legendName: {
    flex: 1,
  },
  legendValue: {
    marginTop: 2,
  },
});
