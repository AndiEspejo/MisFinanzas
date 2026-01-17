import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CreditCard as CreditCardType } from '../types/finance';
import { formatCurrency } from '../services/currency';
import { Colors, FontSize, BorderRadius, Spacing, Shadow, getCardColors } from '../constants/theme';

interface CreditCardWidgetProps {
  card: CreditCardType;
  onPress?: () => void;
  compact?: boolean;
}

export const CreditCardWidget: React.FC<CreditCardWidgetProps> = memo(({
  card,
  onPress,
  compact = false,
}) => {
  // Memoizar cálculos
  const { availableCredit, usagePercent, gradientColors } = useMemo(() => ({
    availableCredit: card.creditLimit - card.currentBalance,
    usagePercent: card.creditLimit > 0 ? (card.currentBalance / card.creditLimit) * 100 : 0,
    gradientColors: getCardColors(card.color),
  }), [card.creditLimit, card.currentBalance, card.color]);

  const content = (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, compact && styles.cardCompact]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.bankName}>{card.name}</Text>
        <Text style={styles.cardIcon}>💳</Text>
      </View>

      {/* Número de tarjeta */}
      <Text style={[styles.cardNumber, compact && styles.cardNumberCompact]}>
        •••• •••• •••• {card.lastFourDigits}
      </Text>

      {/* Saldo */}
      <View style={styles.balanceContainer}>
        <View>
          <Text style={styles.balanceLabel}>Deuda actual</Text>
          <Text style={[styles.balanceAmount, compact && styles.balanceAmountCompact]}>
            {formatCurrency(card.currentBalance, card.currency)}
          </Text>
        </View>
        {!compact && (
          <View style={styles.availableContainer}>
            <Text style={styles.availableLabel}>Disponible</Text>
            <Text style={styles.availableAmount}>
              {formatCurrency(availableCredit, card.currency)}
            </Text>
          </View>
        )}
      </View>

      {/* Barra de uso */}
      {!compact && (
        <View style={styles.usageContainer}>
          <View style={styles.usageBar}>
            <View
              style={[
                styles.usageFill,
                {
                  width: `${Math.min(usagePercent, 100)}%`,
                  backgroundColor: usagePercent > 80 ? '#FF6B6B' : 'rgba(255,255,255,0.5)',
                },
              ]}
            />
          </View>
          <Text style={styles.usageText}>{usagePercent.toFixed(0)}% usado</Text>
        </View>
      )}

      {/* Fechas */}
      {!compact && (
        <View style={styles.datesContainer}>
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>Corte</Text>
            <Text style={styles.dateValue}>Día {card.cutOffDay}</Text>
          </View>
          <View style={styles.dateItem}>
            <Text style={styles.dateLabel}>Pago</Text>
            <Text style={styles.dateValue}>Día {card.paymentDueDay}</Text>
          </View>
        </View>
      )}
    </LinearGradient>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}, (prevProps, nextProps) => {
  // Custom comparison para evitar re-renders innecesarios
  return (
    prevProps.card.id === nextProps.card.id &&
    prevProps.card.currentBalance === nextProps.card.currentBalance &&
    prevProps.card.creditLimit === nextProps.card.creditLimit &&
    prevProps.card.color === nextProps.card.color &&
    prevProps.compact === nextProps.compact
  );
});

// Ajustar brillo del color
const adjustColor = (color: string, amount: number): string => {
  const clamp = (val: number) => Math.min(255, Math.max(0, val));

  let hex = color.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }

  const r = clamp(parseInt(hex.slice(0, 2), 16) + amount);
  const g = clamp(parseInt(hex.slice(2, 4), 16) + amount);
  const b = clamp(parseInt(hex.slice(4, 6), 16) + amount);

  return `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadow.large,
  },
  cardCompact: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  bankName: {
    fontSize: FontSize.md,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  cardIcon: {
    fontSize: FontSize.xxl,
  },
  cardNumber: {
    fontSize: FontSize.lg,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 2,
    marginBottom: Spacing.lg,
  },
  cardNumberCompact: {
    fontSize: FontSize.md,
    marginBottom: Spacing.sm,
  },
  balanceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  balanceLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: Spacing.xs,
  },
  balanceAmount: {
    fontSize: FontSize.xxxl,
    color: Colors.text,
    fontWeight: 'bold',
  },
  balanceAmountCompact: {
    fontSize: FontSize.xl,
  },
  availableContainer: {
    alignItems: 'flex-end',
  },
  availableLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: Spacing.xs,
  },
  availableAmount: {
    fontSize: FontSize.lg,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  usageContainer: {
    marginTop: Spacing.lg,
  },
  usageBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    borderRadius: 3,
  },
  usageText: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
  datesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  dateItem: {},
  dateLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.6)',
  },
  dateValue: {
    fontSize: FontSize.sm,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
    marginTop: 2,
  },
});
