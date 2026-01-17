import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { Button } from '../../src/components/ui/Button';
import { TextInput, AmountInput } from '../../src/components/ui/Input';
import { Card } from '../../src/components/ui/Card';
import DatePicker from '../../src/components/DatePicker';
import { useExpenseStore } from '../../src/stores/expenseStore';
import { useAccountStore } from '../../src/stores/accountStore';
import { CATEGORIES, getCategoryById } from '../../src/constants/categories';
import { Currency, CreateExpense } from '../../src/types/finance';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function AddExpenseScreen() {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  // Form state
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [paymentSourceType, setPaymentSourceType] = useState<'credit_card' | 'savings'>('savings');
  const [paymentSourceId, setPaymentSourceId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { addExpense } = useExpenseStore();
  const { creditCards, savingsAccounts, loadAll } = useAccountStore();

  useEffect(() => {
    loadAll();
  }, []);

  // Auto-seleccionar primera fuente de pago
  useEffect(() => {
    if (!paymentSourceId) {
      if (paymentSourceType === 'savings' && savingsAccounts.length > 0) {
        setPaymentSourceId(savingsAccounts[0].id);
      } else if (paymentSourceType === 'credit_card' && creditCards.length > 0) {
        setPaymentSourceId(creditCards[0].id);
      }
    }
  }, [paymentSourceType, savingsAccounts, creditCards]);

  const handleSubmit = async () => {
    if (!amount || !categoryId) {
      Alert.alert('Error', 'Por favor completa el monto y la categoría');
      return;
    }

    // Determinar fuente de pago
    let sourceId = paymentSourceId;
    if (!sourceId) {
      if (paymentSourceType === 'savings' && savingsAccounts.length > 0) {
        sourceId = savingsAccounts[0].id;
      } else if (paymentSourceType === 'credit_card' && creditCards.length > 0) {
        sourceId = creditCards[0].id;
      }
    }

    if (!sourceId) {
      Alert.alert('Error', 'Por favor crea una cuenta o tarjeta primero');
      return;
    }

    setIsSubmitting(true);
    try {
      const expense: CreateExpense = {
        amount: Math.round(parseFloat(amount) * 100), // Convertir a centavos
        currency,
        categoryId,
        description,
        paymentSource: {
          type: paymentSourceType,
          id: sourceId,
        },
        date: selectedDate.toISOString(),
      };

      await addExpense(expense);
      Alert.alert('¡Listo!', 'Gasto registrado correctamente', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'No se pudo registrar el gasto');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCategory = categoryId ? getCategoryById(categoryId) : null;

  const getPaymentSourceName = () => {
    if (paymentSourceType === 'savings') {
      const account = savingsAccounts.find(a => a.id === paymentSourceId);
      return account?.name || 'Seleccionar cuenta';
    } else {
      const card = creditCards.find(c => c.id === paymentSourceId);
      return card ? `${card.name} •••• ${card.lastFourDigits}` : 'Seleccionar tarjeta';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nuevo Gasto</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Monto */}
        <Card style={styles.amountCard}>
          <Text style={styles.label}>Monto</Text>
          <View style={styles.amountRow}>
            <View style={styles.amountInputWrapper}>
              <AmountInput
                value={amount}
                onChangeText={setAmount}
                currency={currency}
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
            <View style={styles.currencySelector}>
              <TouchableOpacity
                style={[styles.currencyButton, currency === 'COP' && styles.currencyButtonActive]}
                onPress={() => setCurrency('COP')}
              >
                <Text style={[styles.currencyText, currency === 'COP' && styles.currencyTextActive]}>
                  COP
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.currencyButton, currency === 'USD' && styles.currencyButtonActive]}
                onPress={() => setCurrency('USD')}
              >
                <Text style={[styles.currencyText, currency === 'USD' && styles.currencyTextActive]}>
                  USD
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Categoría */}
        <Card style={styles.card}>
          <Text style={styles.label}>Categoría *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowCategoryPicker(true)}
          >
            {selectedCategory ? (
              <View style={styles.selectedCategory}>
                <Text style={styles.categoryIcon}>{selectedCategory.icon}</Text>
                <Text style={styles.categoryName}>{selectedCategory.name}</Text>
              </View>
            ) : (
              <Text style={styles.placeholder}>Seleccionar categoría</Text>
            )}
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </Card>

        {/* Fecha */}
        <Card style={styles.card}>
          <Text style={styles.label}>Fecha</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.selectorText}>
              {format(selectedDate, "EEEE, d 'de' MMMM yyyy", { locale: es })}
            </Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </Card>

        {/* Descripción */}
        <Card style={styles.card}>
          <Text style={styles.label}>Descripción (opcional)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Añadir nota..."
            multiline
            style={styles.descriptionInput}
          />
        </Card>

        {/* Fuente de pago */}
        <Card style={styles.card}>
          <Text style={styles.label}>Pagar con</Text>
          <View style={styles.paymentTypeRow}>
            <TouchableOpacity
              style={[
                styles.paymentTypeButton,
                paymentSourceType === 'savings' && styles.paymentTypeButtonActive,
              ]}
              onPress={() => setPaymentSourceType('savings')}
            >
              <Text style={styles.paymentTypeIcon}>🏦</Text>
              <Text style={[
                styles.paymentTypeText,
                paymentSourceType === 'savings' && styles.paymentTypeTextActive,
              ]}>Cuenta</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.paymentTypeButton,
                paymentSourceType === 'credit_card' && styles.paymentTypeButtonActive,
              ]}
              onPress={() => setPaymentSourceType('credit_card')}
            >
              <Text style={styles.paymentTypeIcon}>💳</Text>
              <Text style={[
                styles.paymentTypeText,
                paymentSourceType === 'credit_card' && styles.paymentTypeTextActive,
              ]}>Tarjeta</Text>
            </TouchableOpacity>
          </View>

          {/* Lista de cuentas/tarjetas */}
          <View style={styles.sourcesList}>
            {paymentSourceType === 'savings' ? (
              savingsAccounts.length > 0 ? (
                savingsAccounts.map(account => (
                  <TouchableOpacity
                    key={account.id}
                    style={[
                      styles.sourceItem,
                      paymentSourceId === account.id && styles.sourceItemActive,
                    ]}
                    onPress={() => setPaymentSourceId(account.id)}
                  >
                    <View style={[styles.sourceIcon, { backgroundColor: Colors.savings + '20' }]}>
                      <Text>🏦</Text>
                    </View>
                    <Text style={styles.sourceName}>{account.name}</Text>
                    {paymentSourceId === account.id && <Text style={styles.checkmark}>✓</Text>}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noSourcesText}>No tienes cuentas. Crea una primero.</Text>
              )
            ) : (
              creditCards.length > 0 ? (
                creditCards.map(card => (
                  <TouchableOpacity
                    key={card.id}
                    style={[
                      styles.sourceItem,
                      paymentSourceId === card.id && styles.sourceItemActive,
                    ]}
                    onPress={() => setPaymentSourceId(card.id)}
                  >
                    <View style={[styles.sourceIcon, { backgroundColor: card.color + '20' }]}>
                      <Text>💳</Text>
                    </View>
                    <Text style={styles.sourceName}>{card.name} •••• {card.lastFourDigits}</Text>
                    {paymentSourceId === card.id && <Text style={styles.checkmark}>✓</Text>}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noSourcesText}>No tienes tarjetas. Agrega una primero.</Text>
              )
            )}
          </View>
        </Card>

        {/* Botón guardar */}
        <Button
          title={isSubmitting ? 'Guardando...' : 'Guardar Gasto'}
          onPress={handleSubmit}
          disabled={isSubmitting || !amount || !categoryId}
          style={styles.submitButton}
        />

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Date Picker Modal */}
      <DatePicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setSelectedDate}
        selectedDate={selectedDate}
        maxDate={new Date()}
      />

      {/* Category Picker Modal */}
      {showCategoryPicker && (
        <View style={StyleSheet.absoluteFill}>
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowCategoryPicker(false)}
          />
          <View style={styles.categoryModal}>
            <View style={styles.categoryModalHeader}>
              <Text style={styles.categoryModalTitle}>Seleccionar Categoría</Text>
              <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
                <Text style={styles.categoryModalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.categoryList}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryItem,
                    categoryId === cat.id && styles.categoryItemActive,
                  ]}
                  onPress={() => {
                    setCategoryId(cat.id);
                    setShowCategoryPicker(false);
                  }}
                >
                  <Text style={styles.categoryItemIcon}>{cat.icon}</Text>
                  <Text style={styles.categoryItemName}>{cat.name}</Text>
                  {categoryId === cat.id && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      )}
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
    width: 80,
  },
  backText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  amountCard: {
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  card: {
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    fontWeight: '500',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  amountInputWrapper: {
    flex: 1,
  },
  currencySelector: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: 4,
  },
  currencyButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  currencyButtonActive: {
    backgroundColor: Colors.primary,
  },
  currencyText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  currencyTextActive: {
    color: Colors.background,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  selectorText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  placeholder: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  chevron: {
    fontSize: FontSize.xl,
    color: Colors.textSecondary,
  },
  selectedCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  categoryIcon: {
    fontSize: FontSize.xl,
  },
  categoryName: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  descriptionInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  paymentTypeRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  paymentTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  paymentTypeButtonActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  paymentTypeIcon: {
    fontSize: FontSize.lg,
  },
  paymentTypeText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  paymentTypeTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  sourcesList: {
    gap: Spacing.sm,
  },
  sourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  sourceItemActive: {
    backgroundColor: Colors.primary + '15',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceName: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  checkmark: {
    fontSize: FontSize.lg,
    color: Colors.primary,
    fontWeight: '700',
  },
  noSourcesText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  categoryModal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '70%',
  },
  categoryModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  categoryModalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  categoryModalClose: {
    fontSize: FontSize.xl,
    color: Colors.textSecondary,
  },
  categoryList: {
    padding: Spacing.md,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
    gap: Spacing.md,
  },
  categoryItemActive: {
    backgroundColor: Colors.primary + '15',
  },
  categoryItemIcon: {
    fontSize: FontSize.xl,
  },
  categoryItemName: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
});
