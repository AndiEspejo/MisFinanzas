import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  RefreshControl,
  Alert,
  TextInput as RNTextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../constants/theme';
import { Button, IconButton } from '../components/ui/Button';
import { TextInput, AmountInput } from '../components/ui/Input';
import { ExpenseItem, EmptyExpenseList } from '../components/ExpenseItem';
import DatePicker from '../components/DatePicker';
import { useExpenseStore } from '../stores/expenseStore';
import { useAccountStore } from '../stores/accountStore';
import { CATEGORIES, Category, getCategoryById } from '../constants/categories';
import { Currency, CreateExpense, PaymentSource, Expense, CreditCard, SavingsAccount } from '../types/finance';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function ExpensesScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Form state
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [paymentSourceType, setPaymentSourceType] = useState<'credit_card' | 'savings'>('savings');
  const [paymentSourceId, setPaymentSourceId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { expenses, isLoading, loadExpenses, addExpense, filters, setFilters, clearFilters } = useExpenseStore();
  const { creditCards, savingsAccounts, loadAll } = useAccountStore();

  useEffect(() => {
    loadExpenses();
    loadAll();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadExpenses();
    setRefreshing(false);
  }, []);

  const resetForm = () => {
    setAmount('');
    setCategoryId('');
    setDescription('');
    setPaymentSourceType('savings');
    setPaymentSourceId('');
    setSelectedDate(new Date());
  };

  const handleSubmit = async () => {
    if (!amount || !categoryId) {
      Alert.alert('Error', 'Por favor completa los campos requeridos');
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
      Alert.alert('Error', 'Por favor selecciona una fuente de pago');
      return;
    }

    setIsSubmitting(true);
    try {
      const expense: CreateExpense = {
        amount: parseInt(amount, 10) * (currency === 'COP' ? 100 : 1), // Convertir a centavos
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
      resetForm();
      setModalVisible(false);
      Alert.alert('¡Listo!', 'Gasto registrado correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo registrar el gasto');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtrar gastos por búsqueda
  const filteredExpenses = useMemo(() => {
    if (!searchQuery.trim()) return expenses;
    
    const query = searchQuery.toLowerCase().trim();
    return expenses.filter(expense => {
      const category = getCategoryById(expense.categoryId);
      return (
        expense.description?.toLowerCase().includes(query) ||
        category?.name.toLowerCase().includes(query) ||
        (expense.amount / 100).toString().includes(query)
      );
    });
  }, [expenses, searchQuery]);

  // Agrupar gastos por fecha - memoizado para evitar recálculos
  const sections = useMemo(() => {
    const grouped: { [key: string]: typeof expenses } = {};
    
    filteredExpenses.forEach(expense => {
      // Usar slice en lugar de format para mejor performance
      const dateKey = expense.date.slice(0, 10);
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(expense);
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({
        date,
        title: format(new Date(date), "EEEE, d 'de' MMMM", { locale: es }),
        data: items,
        total: items.reduce((sum, e) => sum + e.amount, 0),
      }));
  }, [filteredExpenses]);

  const hasFilters = Object.keys(filters).length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Gastos</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.filterButton, showSearch && styles.filterButtonActive]}
            onPress={() => setShowSearch(!showSearch)}
          >
            <Text style={styles.filterIcon}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, hasFilters && styles.filterButtonActive]}
            onPress={() => setFilterModalVisible(true)}
          >
            <Text style={styles.filterIcon}>⚙️</Text>
            {hasFilters && <View style={styles.filterBadge} />}
          </TouchableOpacity>
          <IconButton
            icon="+"
            onPress={() => router.push('/expense/add')}
            backgroundColor={Colors.primary}
            color={Colors.text}
          />
        </View>
      </View>

      {/* Search Bar */}
      {showSearch && (
        <View style={styles.searchContainer}>
          <RNTextInput
            style={styles.searchInput}
            placeholder="Buscar por descripción, categoría..."
            placeholderTextColor={Colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearSearch}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Search Results Info */}
      {searchQuery.length > 0 && (
        <View style={styles.searchInfo}>
          <Text style={styles.searchInfoText}>
            {filteredExpenses.length} resultado{filteredExpenses.length !== 1 ? 's' : ''} para "{searchQuery}"
          </Text>
        </View>
      )}

      {/* Filter chips */}
      {hasFilters && (
        <View style={styles.filterChips}>
          <TouchableOpacity style={styles.clearFilter} onPress={clearFilters}>
            <Text style={styles.clearFilterText}>✕ Limpiar filtros</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de gastos */}
      <FlatList
        data={sections}
        keyExtractor={(item) => item.date}
        renderItem={({ item }) => (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{item.title}</Text>
              <Text style={styles.sectionTotal}>
                ${(item.total / 100).toLocaleString('es-CO', { maximumFractionDigits: 0 })}
              </Text>
            </View>
            {item.data.map(expense => (
              <ExpenseItem
                key={expense.id}
                expense={expense}
                showDate={false}
                onPress={() => router.push(`/expense/${expense.id}`)}
              />
            ))}
          </View>
        )}
        ListEmptyComponent={<EmptyExpenseList />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        // Performance optimizations
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={10}
      />

      {/* Modal para nuevo gasto */}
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
            <Text style={styles.modalTitle}>Nuevo gasto</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Monto */}
            <AmountInput
              label="Monto"
              value={amount}
              onChangeText={setAmount}
              currency={currency}
            />

            {/* Selector de moneda */}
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

            {/* Fecha */}
            <Text style={styles.label}>Fecha</Text>
            <TouchableOpacity
              style={styles.dateSelector}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateIcon}>📅</Text>
              <Text style={styles.dateText}>
                {format(selectedDate, "EEEE, d 'de' MMMM yyyy", { locale: es })}
              </Text>
              <Text style={styles.dateChevron}>›</Text>
            </TouchableOpacity>

            {/* Categoría */}
            <Text style={styles.label}>Categoría *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    categoryId === cat.id && { backgroundColor: cat.color },
                  ]}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                  <Text style={[
                    styles.categoryName,
                    categoryId === cat.id && styles.categoryNameActive,
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Descripción */}
            <TextInput
              label="Descripción (opcional)"
              value={description}
              onChangeText={setDescription}
              placeholder="Ej: Almuerzo con amigos"
            />

            {/* Fuente de pago */}
            <Text style={styles.label}>Pagar con</Text>
            <View style={styles.paymentSourceSelector}>
              <TouchableOpacity
                style={[
                  styles.sourceOption,
                  paymentSourceType === 'savings' && styles.sourceOptionActive,
                ]}
                onPress={() => setPaymentSourceType('savings')}
              >
                <Text style={styles.sourceIcon}>🏦</Text>
                <Text style={[
                  styles.sourceText,
                  paymentSourceType === 'savings' && styles.sourceTextActive,
                ]}>
                  Ahorros
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sourceOption,
                  paymentSourceType === 'credit_card' && styles.sourceOptionActive,
                ]}
                onPress={() => setPaymentSourceType('credit_card')}
              >
                <Text style={styles.sourceIcon}>💳</Text>
                <Text style={[
                  styles.sourceText,
                  paymentSourceType === 'credit_card' && styles.sourceTextActive,
                ]}>
                  Tarjeta
                </Text>
              </TouchableOpacity>
            </View>

            {/* Lista de tarjetas o cuentas */}
            {paymentSourceType === 'credit_card' && creditCards.length > 0 && (
              <View style={styles.accountList}>
                {creditCards.map(card => (
                  <TouchableOpacity
                    key={card.id}
                    style={[
                      styles.accountItem,
                      paymentSourceId === card.id && styles.accountItemActive,
                    ]}
                    onPress={() => setPaymentSourceId(card.id)}
                  >
                    <View style={[styles.cardColorDot, { backgroundColor: card.color }]} />
                    <Text style={styles.accountName}>{card.name}</Text>
                    <Text style={styles.accountNumber}>****{card.lastFourDigits}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {paymentSourceType === 'savings' && savingsAccounts.length > 0 && (
              <View style={styles.accountList}>
                {savingsAccounts.map(account => (
                  <TouchableOpacity
                    key={account.id}
                    style={[
                      styles.accountItem,
                      paymentSourceId === account.id && styles.accountItemActive,
                    ]}
                    onPress={() => setPaymentSourceId(account.id)}
                  >
                    <Text style={styles.accountIcon}>🏦</Text>
                    <Text style={styles.accountName}>{account.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.submitContainer}>
              <Button
                title="Guardar gasto"
                onPress={handleSubmit}
                loading={isSubmitting}
                fullWidth
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Modal de filtros */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
              <Text style={styles.cancelText}>Cerrar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Filtros</Text>
            <TouchableOpacity onPress={() => { clearFilters(); setFilterModalVisible(false); }}>
              <Text style={styles.clearText}>Limpiar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.label}>Categoría</Text>
            <View style={styles.filterGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.filterChip,
                    filters.categoryId === cat.id && { backgroundColor: cat.color },
                  ]}
                  onPress={() => setFilters({ ...filters, categoryId: cat.id })}
                >
                  <Text style={styles.filterChipIcon}>{cat.icon}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Fuente de pago</Text>
            <View style={styles.filterOptions}>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filters.paymentSourceType === 'savings' && styles.filterOptionActive,
                ]}
                onPress={() => setFilters({ ...filters, paymentSourceType: 'savings' })}
              >
                <Text>🏦 Ahorros</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filters.paymentSourceType === 'credit_card' && styles.filterOptionActive,
                ]}
                onPress={() => setFilters({ ...filters, paymentSourceType: 'credit_card' })}
              >
                <Text>💳 Tarjeta</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Date Picker */}
      <DatePicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setSelectedDate}
        selectedDate={selectedDate}
        maxDate={new Date()}
      />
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: Colors.primaryDark,
  },
  filterIcon: {
    fontSize: 20,
  },
  filterBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  filterChips: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  clearFilter: {
    backgroundColor: Colors.card,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  clearFilterText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  sectionTotal: {
    fontSize: FontSize.sm,
    color: Colors.expense,
    fontWeight: '500',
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
  clearText: {
    fontSize: FontSize.md,
    color: Colors.error,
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
  categoryScroll: {
    marginBottom: Spacing.md,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    marginRight: Spacing.sm,
  },
  categoryIcon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.xs,
  },
  categoryName: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  categoryNameActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  paymentSourceSelector: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sourceOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
  },
  sourceOptionActive: {
    backgroundColor: Colors.primary,
  },
  sourceIcon: {
    fontSize: FontSize.xl,
    marginRight: Spacing.xs,
  },
  sourceText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  sourceTextActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  accountList: {
    marginBottom: Spacing.md,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    marginBottom: Spacing.xs,
  },
  accountItemActive: {
    backgroundColor: Colors.primaryDark,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  cardColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.sm,
  },
  accountIcon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.sm,
  },
  accountName: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  accountNumber: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  submitContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  filterChip: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipIcon: {
    fontSize: FontSize.xl,
  },
  filterOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterOption: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  filterOptionActive: {
    backgroundColor: Colors.primary,
  },
  // Search Styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
    paddingVertical: Spacing.sm,
  },
  clearSearch: {
    padding: Spacing.xs,
  },
  clearSearchText: {
    fontSize: FontSize.md,
    color: Colors.textTertiary,
  },
  searchInfo: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  searchInfoText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  // Date Selector Styles
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  dateIcon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.sm,
  },
  dateText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
    textTransform: 'capitalize',
  },
  dateChevron: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
});
