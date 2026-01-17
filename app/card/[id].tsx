import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, Spacing, BorderRadius, getCardColors } from '../../src/constants/theme';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { useAccountStore } from '../../src/stores/accountStore';
import { formatCurrency } from '../../src/services/currency';
import { CreditCard } from '../../src/types/finance';

export default function CardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<CreditCard | null>(null);
  const { creditCards, deleteCreditCard, loadCreditCards } = useAccountStore();

  useEffect(() => {
    const found = creditCards.find(c => c.id === id);
    if (found) {
      setCard(found);
    }
  }, [id, creditCards]);

  if (!card) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Tarjeta no encontrada</Text>
          <Button title="Volver" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const colorSet = getCardColors(card.color);
  const usagePercent = (card.currentBalance / card.creditLimit) * 100;
  const availableCredit = card.creditLimit - card.currentBalance;

  const handleDelete = () => {
    Alert.alert(
      'Eliminar tarjeta',
      '¿Estás seguro de que quieres eliminar esta tarjeta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteCreditCard(card.id);
            router.back();
          },
        },
      ]
    );
  };

  // Calcular días hasta corte y pago
  const today = new Date();
  const currentDay = today.getDate();
  let daysUntilCutoff = card.cutOffDay - currentDay;
  if (daysUntilCutoff < 0) daysUntilCutoff += 30;

  let daysUntilPayment = card.paymentDueDay - currentDay;
  if (daysUntilPayment < 0) daysUntilPayment += 30;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Detalle</Text>
        <TouchableOpacity onPress={handleDelete}>
          <Text style={styles.deleteButton}>Eliminar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Tarjeta visual */}
        <LinearGradient
          colors={colorSet}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardVisual}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.cardName}>{card.name}</Text>
            <Text style={styles.cardCurrency}>{card.currency}</Text>
          </View>

          <View style={styles.cardNumber}>
            <Text style={styles.cardNumberText}>•••• •••• •••• {card.lastFourDigits}</Text>
          </View>

          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.cardLabel}>Saldo actual</Text>
              <Text style={styles.cardBalance}>
                {formatCurrency(card.currentBalance, card.currency)}
              </Text>
            </View>
            <View style={styles.cardDates}>
              <Text style={styles.cardLabel}>Corte: {card.cutOffDay}</Text>
              <Text style={styles.cardLabel}>Pago: {card.paymentDueDay}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Uso del crédito */}
        <Card style={styles.usageCard}>
          <Text style={styles.sectionTitle}>Uso del crédito</Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(usagePercent, 100)}%`,
                    backgroundColor: usagePercent >= 80 ? Colors.error : usagePercent >= 50 ? Colors.warning : Colors.success,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>{usagePercent.toFixed(1)}% usado</Text>
          </View>

          <View style={styles.creditStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Límite de crédito</Text>
              <Text style={styles.statValue}>{formatCurrency(card.creditLimit, card.currency)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Saldo actual</Text>
              <Text style={[styles.statValue, { color: Colors.expense }]}>
                {formatCurrency(card.currentBalance, card.currency)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Disponible</Text>
              <Text style={[styles.statValue, { color: Colors.success }]}>
                {formatCurrency(availableCredit, card.currency)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Fechas importantes */}
        <Card style={styles.datesCard}>
          <Text style={styles.sectionTitle}>Fechas importantes</Text>

          <View style={styles.dateItem}>
            <View style={[styles.dateIcon, { backgroundColor: `${Colors.warning}20` }]}>
              <Text style={styles.dateIconText}>✂️</Text>
            </View>
            <View style={styles.dateInfo}>
              <Text style={styles.dateLabel}>Fecha de corte</Text>
              <Text style={styles.dateValue}>Día {card.cutOffDay} de cada mes</Text>
            </View>
            <View style={styles.dateBadge}>
              <Text style={styles.dateBadgeText}>
                {daysUntilCutoff === 0 ? '¡Hoy!' : `${daysUntilCutoff} días`}
              </Text>
            </View>
          </View>

          <View style={styles.dateItem}>
            <View style={[styles.dateIcon, { backgroundColor: `${Colors.error}20` }]}>
              <Text style={styles.dateIconText}>💰</Text>
            </View>
            <View style={styles.dateInfo}>
              <Text style={styles.dateLabel}>Fecha de pago</Text>
              <Text style={styles.dateValue}>Día {card.paymentDueDay} de cada mes</Text>
            </View>
            <View style={[styles.dateBadge, daysUntilPayment <= 3 && { backgroundColor: Colors.error }]}>
              <Text style={[styles.dateBadgeText, daysUntilPayment <= 3 && { color: Colors.text }]}>
                {daysUntilPayment === 0 ? '¡Hoy!' : `${daysUntilPayment} días`}
              </Text>
            </View>
          </View>
        </Card>

        {/* Acciones */}
        <View style={styles.actions}>
          <Button
            title="Eliminar tarjeta"
            onPress={handleDelete}
            variant="outline"
            fullWidth
            style={{ borderColor: Colors.error }}
          />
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
  deleteButton: {
    fontSize: FontSize.md,
    color: Colors.error,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  notFoundText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  cardVisual: {
    height: 220,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardName: {
    fontSize: FontSize.xl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  cardCurrency: {
    fontSize: FontSize.sm,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  cardNumber: {
    alignItems: 'center',
  },
  cardNumberText: {
    fontSize: FontSize.lg,
    color: Colors.text,
    letterSpacing: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  cardBalance: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  cardDates: {
    alignItems: 'flex-end',
  },
  usageCard: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  progressContainer: {
    marginBottom: Spacing.lg,
  },
  progressBar: {
    height: 12,
    backgroundColor: Colors.backgroundTertiary,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  creditStats: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  datesCard: {
    marginBottom: Spacing.md,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dateIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  dateIconText: {
    fontSize: 20,
  },
  dateInfo: {
    flex: 1,
  },
  dateLabel: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  dateValue: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  dateBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
  },
  dateBadgeText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  actions: {
    marginTop: Spacing.md,
  },
});
