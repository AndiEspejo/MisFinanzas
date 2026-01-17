import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius, CardColors } from '../constants/theme';
import { Button, IconButton } from '../components/ui/Button';
import { TextInput, AmountInput } from '../components/ui/Input';
import { CreditCardWidget } from '../components/CreditCardWidget';
import { useAccountStore } from '../stores/accountStore';
import { CreateCreditCard, Currency, CreditCard } from '../types/finance';
import { formatCurrency } from '../services/currency';

export default function CardsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [currentBalance, setCurrentBalance] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [cutOffDay, setCutOffDay] = useState('');
  const [paymentDueDay, setPaymentDueDay] = useState('');
  const [selectedColor, setSelectedColor] = useState(CardColors[0].id);

  const { creditCards, isLoading, loadCreditCards, addCreditCard } = useAccountStore();

  useEffect(() => {
    loadCreditCards();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCreditCards();
    setRefreshing(false);
  }, []);

  const resetForm = () => {
    setName('');
    setLastFourDigits('');
    setCreditLimit('');
    setCurrentBalance('');
    setCurrency('COP');
    setCutOffDay('');
    setPaymentDueDay('');
    setSelectedColor(CardColors[0].id);
  };

  const handleSubmit = async () => {
    if (!name || !lastFourDigits || !creditLimit || !cutOffDay || !paymentDueDay) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos');
      return;
    }

    if (lastFourDigits.length !== 4) {
      Alert.alert('Error', 'Los últimos 4 dígitos deben ser exactamente 4 números');
      return;
    }

    const cutOff = parseInt(cutOffDay, 10);
    const payment = parseInt(paymentDueDay, 10);
    if (cutOff < 1 || cutOff > 31 || payment < 1 || payment > 31) {
      Alert.alert('Error', 'Los días deben estar entre 1 y 31');
      return;
    }

    setIsSubmitting(true);
    try {
      const card: CreateCreditCard = {
        name,
        lastFourDigits,
        color: selectedColor,
        creditLimit: parseInt(creditLimit, 10) * (currency === 'COP' ? 100 : 1),
        currentBalance: parseInt(currentBalance || '0', 10) * (currency === 'COP' ? 100 : 1),
        currency,
        cutOffDay: cutOff,
        paymentDueDay: payment,
      };

      await addCreditCard(card);
      resetForm();
      setModalVisible(false);
      Alert.alert('¡Listo!', 'Tarjeta agregada correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo agregar la tarjeta');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalDebt = creditCards.reduce((sum, c) => sum + c.currentBalance, 0);
  const totalLimit = creditCards.reduce((sum, c) => sum + c.creditLimit, 0);
  const totalAvailable = totalLimit - totalDebt;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Tarjetas</Text>
        <IconButton
          icon="+"
          onPress={() => setModalVisible(true)}
          backgroundColor={Colors.primary}
          color={Colors.text}
        />
      </View>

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
        {/* Resumen */}
        {creditCards.length > 0 && (
          <View style={styles.summary}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Deuda total</Text>
              <Text style={[styles.summaryValue, { color: Colors.expense }]}>
                {formatCurrency(totalDebt, 'COP')}
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Disponible</Text>
              <Text style={[styles.summaryValue, { color: Colors.success }]}>
                {formatCurrency(totalAvailable, 'COP')}
              </Text>
            </View>
          </View>
        )}

        {/* Lista de tarjetas */}
        {creditCards.length > 0 ? (
          creditCards.map(card => (
            <CreditCardWidget
              key={card.id}
              card={card}
              onPress={() => router.push(`/card/${card.id}`)}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyTitle}>Sin tarjetas</Text>
            <Text style={styles.emptyText}>
              Agrega tu primera tarjeta de crédito para comenzar a rastrear tus gastos
            </Text>
            <Button
              title="Agregar tarjeta"
              onPress={() => setModalVisible(true)}
              style={styles.emptyButton}
            />
          </View>
        )}
      </ScrollView>

      {/* Modal para nueva tarjeta */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nueva tarjeta</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Nombre */}
            <TextInput
              label="Nombre de la tarjeta *"
              value={name}
              onChangeText={setName}
              placeholder="Ej: Visa Bancolombia"
            />

            {/* Últimos 4 dígitos */}
            <TextInput
              label="Últimos 4 dígitos *"
              value={lastFourDigits}
              onChangeText={(text) => setLastFourDigits(text.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="1234"
              keyboardType="numeric"
              maxLength={4}
            />

            {/* Color */}
            <Text style={styles.label}>Color de la tarjeta</Text>
            <View style={styles.colorSelector}>
              {CardColors.map(colorItem => (
                <TouchableOpacity
                  key={colorItem.id}
                  style={[
                    styles.colorOption,
                    { backgroundColor: colorItem.color },
                    selectedColor === colorItem.id && styles.colorOptionSelected,
                  ]}
                  onPress={() => setSelectedColor(colorItem.id)}
                >
                  {selectedColor === colorItem.id && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>

            {/* Moneda */}
            <Text style={styles.label}>Moneda</Text>
            <View style={styles.currencySelector}>
              <TouchableOpacity
                style={[styles.currencyOption, currency === 'COP' && styles.currencyOptionActive]}
                onPress={() => setCurrency('COP')}
              >
                <Text style={[styles.currencyText, currency === 'COP' && styles.currencyTextActive]}>
                  🇨🇴 COP
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.currencyOption, currency === 'USD' && styles.currencyOptionActive]}
                onPress={() => setCurrency('USD')}
              >
                <Text style={[styles.currencyText, currency === 'USD' && styles.currencyTextActive]}>
                  🇺🇸 USD
                </Text>
              </TouchableOpacity>
            </View>

            {/* Cupo */}
            <AmountInput
              label="Cupo total *"
              value={creditLimit}
              onChangeText={setCreditLimit}
              currency={currency}
            />

            {/* Saldo actual */}
            <AmountInput
              label="Deuda actual"
              value={currentBalance}
              onChangeText={setCurrentBalance}
              currency={currency}
            />

            {/* Fechas */}
            <View style={styles.datesRow}>
              <View style={styles.dateInput}>
                <TextInput
                  label="Día de corte *"
                  value={cutOffDay}
                  onChangeText={(text) => setCutOffDay(text.replace(/[^0-9]/g, '').slice(0, 2))}
                  placeholder="15"
                  keyboardType="numeric"
                  maxLength={2}
                />
              </View>
              <View style={styles.dateInput}>
                <TextInput
                  label="Día de pago *"
                  value={paymentDueDay}
                  onChangeText={(text) => setPaymentDueDay(text.replace(/[^0-9]/g, '').slice(0, 2))}
                  placeholder="5"
                  keyboardType="numeric"
                  maxLength={2}
                />
              </View>
            </View>

            {/* Preview */}
            <Text style={styles.label}>Vista previa</Text>
            <CreditCardWidget
              card={{
                id: 'preview',
                name: name || 'Mi Tarjeta',
                lastFourDigits: lastFourDigits || '0000',
                color: selectedColor,
                creditLimit: parseInt(creditLimit || '0', 10) * 100,
                currentBalance: parseInt(currentBalance || '0', 10) * 100,
                currency,
                cutOffDay: parseInt(cutOffDay || '1', 10),
                paymentDueDay: parseInt(paymentDueDay || '1', 10),
                createdAt: '',
                updatedAt: '',
              }}
              compact
            />

            <View style={styles.submitContainer}>
              <Button
                title="Guardar tarjeta"
                onPress={handleSubmit}
                loading={isSubmitting}
                fullWidth
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  summary: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  summaryLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  summaryValue: {
    fontSize: FontSize.lg,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  emptyButton: {
    marginTop: Spacing.md,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  cancelText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    marginTop: Spacing.md,
    fontWeight: '500',
  },
  colorSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: Colors.text,
  },
  checkmark: {
    color: Colors.text,
    fontWeight: 'bold',
    fontSize: FontSize.lg,
  },
  currencySelector: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  currencyOption: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  currencyOptionActive: {
    backgroundColor: Colors.primary,
  },
  currencyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  currencyTextActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  datesRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  dateInput: {
    flex: 1,
  },
  submitContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
});
