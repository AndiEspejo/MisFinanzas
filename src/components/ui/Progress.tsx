import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Colors, FontSize, BorderRadius, Spacing } from '../../constants/theme';

interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  backgroundColor?: string;
  height?: number;
  showPercentage?: boolean;
  style?: ViewStyle;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color,
  backgroundColor = Colors.backgroundTertiary,
  height = 8,
  showPercentage = false,
  style,
}) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const percentage = Math.round(clampedProgress * 100);

  // Determinar color basado en progreso
  const getProgressColor = () => {
    if (color) return color;
    if (clampedProgress >= 1) return Colors.error;
    if (clampedProgress >= 0.8) return Colors.warning;
    return Colors.success;
  };

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.track, { backgroundColor, height, borderRadius: height / 2 }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.min(percentage, 100)}%`,
              backgroundColor: getProgressColor(),
              height,
              borderRadius: height / 2,
            },
          ]}
        />
      </View>
      {showPercentage && (
        <Text style={[styles.percentage, { color: getProgressColor() }]}>{percentage}%</Text>
      )}
    </View>
  );
};

interface BudgetProgressProps {
  categoryName: string;
  categoryIcon: string;
  spent: string;
  budget: string;
  progress: number;
  status: 'safe' | 'warning' | 'exceeded';
  onPress?: () => void;
}

export const BudgetProgress: React.FC<BudgetProgressProps> = ({
  categoryName,
  categoryIcon,
  spent,
  budget,
  progress,
  status,
  onPress,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'exceeded':
        return Colors.error;
      case 'warning':
        return Colors.warning;
      default:
        return Colors.success;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'exceeded':
        return 'Excedido';
      case 'warning':
        return 'Atención';
      default:
        return 'En orden';
    }
  };

  const content = (
    <View style={styles.budgetContainer}>
      <View style={styles.budgetHeader}>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryIcon}>{categoryIcon}</Text>
          <Text style={styles.categoryName}>{categoryName}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor()}20` }]}>
          <Text style={[styles.statusText, { color: getStatusColor() }]}>{getStatusText()}</Text>
        </View>
      </View>

      <ProgressBar progress={progress} color={getStatusColor()} />

      <View style={styles.budgetFooter}>
        <Text style={styles.spentText}>
          {spent} <Text style={styles.budgetText}>/ {budget}</Text>
        </Text>
        <Text style={[styles.percentageText, { color: getStatusColor() }]}>
          {Math.round(progress * 100)}%
        </Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    flex: 1,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  percentage: {
    marginLeft: Spacing.sm,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  budgetContainer: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: FontSize.xl,
    marginRight: Spacing.sm,
  },
  categoryName: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  spentText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: '600',
  },
  budgetText: {
    color: Colors.textSecondary,
    fontWeight: 'normal',
  },
  percentageText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
});
