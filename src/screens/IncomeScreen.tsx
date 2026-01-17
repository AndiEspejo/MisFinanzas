import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../constants/theme';
import { useIncomeStore } from '../stores/incomeStore';
import { useAccountStore } from '../stores/accountStore';
import { useAppStore } from '../stores/appStore';
import { formatCurrency } from '../services/currency';
import { Income, Currency, IncomeType, INCOME_TYPES, CreateIncome } from '../types/finance';
import DatePicker from '../components/DatePicker';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function IncomeScreen() {
  const { incomes, loadIncomes, addIncome, deleteIncome, monthlyTotals, loadMonthlyTotals } = useIncomeStore();
  const { savingsAccounts, loadSavingsAccounts } = useAccountStore();
  const { preferredCurrency } = useAppStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Campos del formulario
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(preferredCurrency);
  const [incomeType, setIncomeType] = useState<IncomeType>('salary');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Mes y año actual
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    loadIncomes(currentMonth, currentYear);
    loadMonthlyTotals(currentMonth, currentYear);
    loadSavingsAccounts();
  }, [currentMonth, currentYear]);

  useEffect(() => {
    if (savingsAccounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(savingsAccounts[0].id);
    }
  }, [savingsAccounts]);

  const handleAddIncome = async () => {
    const amountNumber = parseFloat(amount.replace(',', '.'));
    
    if (isNaN(amountNumber) || amountNumber <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }

    if (!selectedAccountId) {
      Alert.alert('Error', 'Selecciona una cuenta de destino');
      return;
    }

    try {
      const newIncome: CreateIncome = {
        amount: Math.round(amountNumber * 100),
        currency,
        type: incomeType,
        description,
        savingsAccountId: selectedAccountId,
        date: selectedDate.toISOString(),
        isRecurring,
      };

      await addIncome(newIncome);
      await loadMonthlyTotals(currentMonth, currentYear);
      
      // Reset form
      setAmount('');
      setDescription('');
      setIsRecurring(false);
      setSelectedDate(new Date());
      setShowAddModal(false);
      
      Alert.alert('Éxito', 'Ingreso registrado correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo registrar el ingreso');
    }
  };

  const handleDeleteIncome = (income: Income) => {
    Alert.alert(
      'Eliminar ingreso',
      '¿Estás seguro de que quieres eliminar este ingreso?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteIncome(income.id);
            await loadMonthlyTotals(currentMonth, currentYear);
          },
        },
      ]
    );
  };

  const changeMonth = (delta: number) => {
    let newMonth = currentMonth + delta;
    let newYear = currentYear;

    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }

    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  const getIncomeTypeInfo = (type: IncomeType) => {
    return INCOME_TYPES.find(t => t.type === type) || INCOME_TYPES[5];
  };

  const selectedAccount = savingsAccounts.find(a => a.id === selectedAccountId);
  const selectedTypeInfo = getIncomeTypeInfo(incomeType);

  const renderIncomeItem = ({ item }: { item: Income }) => {
    const typeInfo = getIncomeTypeInfo(item.type);
    const account = savingsAccounts.find(a => a.id === item.savingsAccountId);

    return (
      <TouchableOpacity
        style={styles.incomeItem}
        onPress={() => router.push(`/income/${item.id}`)}
        onLongPress={() => handleDeleteIncome(item)}
      >
        <View style={[styles.incomeIcon, { backgroundColor: typeInfo.color + '20' }]}>
          <Text style={styles.incomeEmoji}>{typeInfo.icon}</Text>
        </View>
        <View style={styles.incomeInfo}>
          <Text style={styles.incomeType}>{typeInfo.name}</Text>
          {item.description ? (
            <Text style={styles.incomeDescription} numberOfLines={1}>{item.description}</Text>
          ) : null}
          <Text style={styles.incomeDate}>
            {format(new Date(item.date), "d MMM", { locale: es })} • {account?.name || 'Cuenta'}
          </Text>
        </View>
        <View style={styles.incomeAmountContainer}>
          <Text style={styles.incomeAmount}>+{formatCurrency(item.amount, item.currency)}</Text>
          {item.isRecurring && <Text style={styles.recurringBadge}>🔄</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Ingresos</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Text style={styles.addButtonText}>+ Nuevo</Text>
        </TouchableOpacity>
      </View>

      {/* Month Selector */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthArrow}>
          <Text style={styles.monthArrowText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>
          {format(new Date(currentYear, currentMonth - 1), "MMMM yyyy", { locale: es })}
        </Text>
        <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthArrow}>
          <Text style={styles.monthArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total del mes</Text>
        <View style={styles.summaryRow}>
          {monthlyTotals.COP > 0 && (
            <View style={styles.summaryItem}>
              <Text style={styles.summaryAmount}>+{formatCurrency(monthlyTotals.COP, 'COP')}</Text>
              <Text style={styles.summaryCurrency}>COP</Text>
            </View>
          )}
          {monthlyTotals.USD > 0 && (
            <View style={styles.summaryItem}>
              <Text style={styles.summaryAmount}>+{formatCurrency(monthlyTotals.USD, 'USD')}</Text>
              <Text style={styles.summaryCurrency}>USD</Text>
            </View>
          )}
          {monthlyTotals.COP === 0 && monthlyTotals.USD === 0 && (
            <Text style={styles.noIncome}>Sin ingresos este mes</Text>
          )}
        </View>
      </View>

      {/* Income List */}
      {incomes.length > 0 ? (
        <FlatList
          data={incomes}
          renderItem={renderIncomeItem}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>💰</Text>
          <Text style={styles.emptyText}>No hay ingresos registrados</Text>
          <Text style={styles.emptySubtext}>Toca "Nuevo" para agregar tu primer ingreso</Text>
        </View>
      )}

      {/* Add Income Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Text style={styles.modalCancel}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nuevo Ingreso</Text>
            <TouchableOpacity onPress={handleAddIncome}>
              <Text style={styles.modalSave}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
            {/* Amount */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Monto</Text>
              <View style={styles.amountRow}>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={Colors.textTertiary}
                />
                <View style={styles.currencyToggle}>
                  <TouchableOpacity
                    style={[styles.currencyButton, currency === 'COP' && styles.currencyButtonActive]}
                    onPress={() => setCurrency('COP')}
                  >
                    <Text style={[styles.currencyButtonText, currency === 'COP' && styles.currencyButtonTextActive]}>
                      COP
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.currencyButton, currency === 'USD' && styles.currencyButtonActive]}
                    onPress={() => setCurrency('USD')}
                  >
                    <Text style={[styles.currencyButtonText, currency === 'USD' && styles.currencyButtonTextActive]}>
                      USD
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Type */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Tipo de ingreso</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setShowTypePicker(!showTypePicker)}
              >
                <Text style={styles.selectorIcon}>{selectedTypeInfo.icon}</Text>
                <Text style={styles.selectorText}>{selectedTypeInfo.name}</Text>
                <Text style={styles.chevron}>{showTypePicker ? '▼' : '›'}</Text>
              </TouchableOpacity>
              
              {showTypePicker && (
                <View style={styles.dropdownList}>
                  {INCOME_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type.type}
                      style={[styles.dropdownItem, incomeType === type.type && styles.dropdownItemActive]}
                      onPress={() => {
                        setIncomeType(type.type);
                        setShowTypePicker(false);
                      }}
                    >
                      <Text style={styles.dropdownItemIcon}>{type.icon}</Text>
                      <Text style={[styles.dropdownItemText, incomeType === type.type && styles.dropdownItemTextActive]}>
                        {type.name}
                      </Text>
                      {incomeType === type.type && <Text style={styles.dropdownCheckmark}>✓</Text>}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Account */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Cuenta destino</Text>
              <TouchableOpacity
                style={styles.selector}
                onPress={() => setShowAccountPicker(!showAccountPicker)}
              >
                <Text style={styles.selectorIcon}>🏦</Text>
                <Text style={styles.selectorText}>{selectedAccount?.name || 'Seleccionar cuenta'}</Text>
                <Text style={styles.chevron}>{showAccountPicker ? '▼' : '›'}</Text>
              </TouchableOpacity>
              
              {showAccountPicker && (
                <View style={styles.dropdownList}>
                  {savingsAccounts.map((account) => (
                    <TouchableOpacity
                      key={account.id}
                      style={[styles.dropdownItem, selectedAccountId === account.id && styles.dropdownItemActive]}
                      onPress={() => {
                        setSelectedAccountId(account.id);
                        setShowAccountPicker(false);
                      }}
                    >
                      <Text style={styles.dropdownItemIcon}>🏦</Text>
                      <View style={styles.dropdownAccountInfo}>
                        <Text style={[styles.dropdownItemText, selectedAccountId === account.id && styles.dropdownItemTextActive]}>
                          {account.name}
                        </Text>
                        <Text style={styles.dropdownAccountBalance}>
                          {account.balanceCOP > 0 && formatCurrency(account.balanceCOP, 'COP')}
                          {account.balanceCOP > 0 && account.balanceUSD > 0 && ' • '}
                          {account.balanceUSD > 0 && formatCurrency(account.balanceUSD, 'USD')}
                          {!account.balanceCOP && !account.balanceUSD && 'Sin saldo'}
                        </Text>
                      </View>
                      {selectedAccountId === account.id && <Text style={styles.dropdownCheckmark}>✓</Text>}
                    </TouchableOpacity>
                  ))}
                  {savingsAccounts.length === 0 && (
                    <View style={styles.noAccounts}>
                      <Text style={styles.noAccountsText}>No hay cuentas de ahorro</Text>
                      <Text style={styles.noAccountsSubtext}>Crea una en "Cuentas"</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Date */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Fecha</Text>
              <TouchableOpacity
                style={styles.dateSelector}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateSelectorIcon}>📅</Text>
                <Text style={styles.dateSelectorText}>{format(selectedDate, 'dd/MM/yyyy')}</Text>
              </TouchableOpacity>
            </View>

            {/* Description */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Descripción (opcional)</Text>
              <TextInput
                style={styles.descriptionInput}
                value={description}
                onChangeText={setDescription}
                placeholder="Ej: Pago de enero"
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            {/* Recurring */}
            <TouchableOpacity
              style={styles.recurringRow}
              onPress={() => setIsRecurring(!isRecurring)}
            >
              <View style={styles.recurringInfo}>
                <Text style={styles.recurringLabel}>Ingreso recurrente</Text>
                <Text style={styles.recurringDescription}>Marcar si es un ingreso mensual fijo</Text>
              </View>
              <View style={[styles.checkbox, isRecurring && styles.checkboxActive]}>
                {isRecurring && <Text style={styles.checkmark}>✓</Text>}
              </View>
            </TouchableOpacity>
          </ScrollView>

          <DatePicker
            visible={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            onSelect={(date) => {
              setSelectedDate(date);
              setShowDatePicker(false);
            }}
            selectedDate={selectedDate}
          />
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
    fontSize: FontSize.xxxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  addButton: {
    backgroundColor: Colors.income,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  addButtonText: {
    color: Colors.text,
    fontWeight: '600',
    fontSize: FontSize.sm,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  monthArrow: {
    padding: Spacing.sm,
  },
  monthArrowText: {
    fontSize: FontSize.xxl,
    color: Colors.primary,
    fontWeight: '300',
  },
  monthText: {
    fontSize: FontSize.lg,
    color: Colors.text,
    fontWeight: '500',
    marginHorizontal: Spacing.lg,
    textTransform: 'capitalize',
  },
  summaryCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    backgroundColor: Colors.income + '15',
    borderColor: Colors.income + '30',
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  summaryItem: {
    marginRight: Spacing.lg,
  },
  summaryAmount: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.income,
  },
  summaryCurrency: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  noIncome: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  incomeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  incomeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  incomeEmoji: {
    fontSize: 24,
  },
  incomeInfo: {
    flex: 1,
  },
  incomeType: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  incomeDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  incomeDate: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 4,
  },
  incomeAmountContainer: {
    alignItems: 'flex-end',
  },
  incomeAmount: {
    fontSize: FontSize.lg,
    fontWeight: 'bold',
    color: Colors.income,
  },
  recurringBadge: {
    fontSize: 12,
    marginTop: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  emptySubtext: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  // Modal Styles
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
  modalCancel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  modalSave: {
    fontSize: FontSize.md,
    color: Colors.income,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  formSection: {
    marginBottom: Spacing.lg,
  },
  formLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInput: {
    flex: 1,
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginRight: Spacing.sm,
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  currencyButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  currencyButtonActive: {
    backgroundColor: Colors.income,
  },
  currencyButtonText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  currencyButtonTextActive: {
    color: Colors.text,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  selectorIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  selectorText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  chevron: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
  dropdownList: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dropdownItemActive: {
    backgroundColor: Colors.income + '20',
  },
  dropdownItemIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  dropdownItemText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  dropdownItemTextActive: {
    fontWeight: '600',
    color: Colors.income,
  },
  dropdownCheckmark: {
    fontSize: FontSize.lg,
    color: Colors.income,
    fontWeight: 'bold',
  },
  dropdownAccountInfo: {
    flex: 1,
  },
  dropdownAccountBalance: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  dateSelectorIcon: {
    fontSize: 20,
  },
  dateSelectorText: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  descriptionInput: {
    fontSize: FontSize.md,
    color: Colors.text,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  recurringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  recurringInfo: {
    flex: 1,
  },
  recurringLabel: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  recurringDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.income,
    borderColor: Colors.income,
  },
  checkmark: {
    color: Colors.text,
    fontWeight: 'bold',
  },
  // Picker Styles
  pickerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  pickerTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  pickerClose: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  pickerItemActive: {
    backgroundColor: Colors.card,
  },
  pickerItemIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  pickerItemText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  pickerItemTextActive: {
    fontWeight: '600',
    color: Colors.income,
  },
  pickerCheckmark: {
    fontSize: FontSize.lg,
    color: Colors.income,
    fontWeight: 'bold',
  },
  pickerAccountInfo: {
    flex: 1,
  },
  pickerAccountBalance: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noAccounts: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  noAccountsText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  noAccountsSubtext: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.xs,
  },
});
