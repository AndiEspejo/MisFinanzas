import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Expense } from '../types/finance';
import { formatCurrency } from '../services/currency';
import { getCategoryById } from '../constants/categories';
import { Colors, FontSize, BorderRadius, Spacing } from '../constants/theme';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ExpenseItemProps {
  expense: Expense;
  onPress?: () => void;
  showDate?: boolean;
}

/**
 * Componente memoizado para item de gasto
 * Se re-renderiza solo cuando cambian las props
 */
const ExpenseItemComponent: React.FC<ExpenseItemProps> = ({
  expense,
  onPress,
  showDate = true,
}) => {
  const category = getCategoryById(expense.categoryId);
  const formattedDate = format(new Date(expense.date), "d 'de' MMM", { locale: es });

  const content = (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: `${category?.color}20` }]}>
        <Text style={styles.icon}>{category?.icon || '📌'}</Text>
      </View>

      <View style={styles.details}>
        <Text style={styles.description} numberOfLines={1}>
          {expense.description || category?.name || 'Gasto'}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.category}>{category?.name}</Text>
          {showDate && (
            <>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.date}>{formattedDate}</Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.amountContainer}>
        <Text style={styles.amount}>-{formatCurrency(expense.amount, expense.currency)}</Text>
        <Text style={styles.source}>
          {expense.paymentSource.type === 'credit_card' ? '💳' : '🏦'}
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

// Función de comparación personalizada para memo
const areEqual = (prevProps: ExpenseItemProps, nextProps: ExpenseItemProps): boolean => {
  return (
    prevProps.expense.id === nextProps.expense.id &&
    prevProps.expense.amount === nextProps.expense.amount &&
    prevProps.expense.description === nextProps.expense.description &&
    prevProps.showDate === nextProps.showDate
  );
};

export const ExpenseItem = memo(ExpenseItemComponent, areEqual);

interface ExpenseListHeaderProps {
  title: string;
  subtitle?: string;
  rightText?: string;
}

export const ExpenseListHeader: React.FC<ExpenseListHeaderProps> = memo(({
  title,
  subtitle,
  rightText,
}) => {
  return (
    <View style={styles.headerContainer}>
      <View>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
      </View>
      {rightText && <Text style={styles.headerRight}>{rightText}</Text>}
    </View>
  );
});

interface EmptyExpenseListProps {
  message?: string;
}

export const EmptyExpenseList: React.FC<EmptyExpenseListProps> = memo(({
  message = 'No hay gastos registrados',
}) => {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📭</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  icon: {
    fontSize: FontSize.xxl,
  },
  details: {
    flex: 1,
  },
  description: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  category: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  dot: {
    color: Colors.textTertiary,
    marginHorizontal: Spacing.xs,
  },
  date: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: FontSize.md,
    color: Colors.expense,
    fontWeight: '600',
  },
  source: {
    fontSize: FontSize.sm,
    marginTop: Spacing.xs,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  headerTitle: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  headerRight: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
