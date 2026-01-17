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
import { Colors, FontSize, Spacing, BorderRadius } from '../constants/theme';
import { Button, IconButton } from '../components/ui/Button';
import { AmountInput } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { BudgetProgress } from '../components/ui/Progress';
import { useBudgetStore } from '../stores/budgetStore';
import { CATEGORIES, getCategoryById, Category } from '../constants/categories';
import { CreateMonthlyBudget, Currency } from '../types/finance';
import { formatCurrency } from '../services/currency';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function BudgetsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [suggestedAmount, setSuggestedAmount] = useState(0);

  const {
    budgetStatuses,
    summary,
    currentMonth,
    currentYear,
    isLoading,
    loadBudgets,
    createOrUpdateBudget,
    getSuggestion,
    setMonth,
  } = useBudgetStore();

  useEffect(() => {
    loadBudgets();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBudgets();
    setRefreshing(false);
  }, []);

  const resetForm = () => {
    setSelectedCategoryId('');
    setBudgetAmount('');
    setSuggestedAmount(0);
  };

  const handleCategorySelect = async (catId: string) => {
    setSelectedCategoryId(catId);
    // Obtener sugerencia basada en historial
    const suggestion = await getSuggestion(catId);
    setSuggestedAmount(suggestion);
  };

  const handleSubmit = async () => {
    if (!selectedCategoryId || !budgetAmount) {
      Alert.alert('Error', 'Por favor selecciona una categoría y define un monto');
      return;
    }

    setIsSubmitting(true);
    try {
      const budget: CreateMonthlyBudget = {
        categoryId: selectedCategoryId,
        month: currentMonth,
        year: currentYear,
        budgetAmount: parseInt(budgetAmount, 10) * 100,
        currency,
      };

      await createOrUpdateBudget(budget);
      resetForm();
      setModalVisible(false);
      Alert.alert('¡Listo!', 'Presupuesto guardado');
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar el presupuesto');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    let newMonth = currentMonth;
    let newYear = currentYear;

    if (direction === 'prev') {
      newMonth = currentMonth === 1 ? 12 : currentMonth - 1;
      newYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    } else {
      newMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      newYear = currentMonth === 12 ? currentYear + 1 : currentYear;
    }

    setMonth(newMonth, newYear);
  };

  // Categorías sin presupuesto
  const categoriesWithBudget = budgetStatuses.map(b => b.categoryId);
  const categoriesWithoutBudget = CATEGORIES.filter(c => !categoriesWithBudget.includes(c.id));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Presupuestos</Text>
        <IconButton
          icon="+"
          onPress={() => setModalVisible(true)}
          backgroundColor={Colors.primary}
          color={Colors.text}
        />
      </View>

      {/* Selector de mes */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={() => handleMonthChange('prev')}>
          <Text style={styles.monthArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthText}>{MONTHS[currentMonth - 1]} {currentYear}</Text>
        <TouchableOpacity onPress={() => handleMonthChange('next')}>
          <Text style={styles.monthArrow}>›</Text>
        </TouchableOpacity>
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
        {summary && budgetStatuses.length > 0 && (
          <Card style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryTitle}>Resumen del mes</Text>
              <Text style={[
                styles.summaryPercent,
                { color: summary.percentUsed >= 1 ? Colors.error : summary.percentUsed >= 0.8 ? Colors.warning : Colors.success }
              ]}>
                {(summary.percentUsed * 100).toFixed(0)}% usado
              </Text>
            </View>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(summary.percentUsed * 100, 100)}%`,
                    backgroundColor: summary.percentUsed >= 1 ? Colors.error : summary.percentUsed >= 0.8 ? Colors.warning : Colors.success,
                  },
                ]}
              />
            </View>

            <View style={styles.summaryStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Presupuestado</Text>
                <Text style={styles.statValue}>{formatCurrency(summary.totalBudget, 'COP')}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Gastado</Text>
                <Text style={[styles.statValue, { color: Colors.expense }]}>
                  {formatCurrency(summary.totalSpent, 'COP')}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Restante</Text>
                <Text style={[styles.statValue, { color: summary.totalRemaining >= 0 ? Colors.success : Colors.error }]}>
                  {formatCurrency(Math.abs(summary.totalRemaining), 'COP')}
                </Text>
              </View>
            </View>

            <View style={styles.statusBadges}>
              <View style={[styles.badge, { backgroundColor: `${Colors.success}20` }]}>
                <Text style={[styles.badgeText, { color: Colors.success }]}>
                  ✓ {summary.categoriesOnTrack} en orden
                </Text>
              </View>
              {summary.categoriesWarning > 0 && (
                <View style={[styles.badge, { backgroundColor: `${Colors.warning}20` }]}>
                  <Text style={[styles.badgeText, { color: Colors.warning }]}>
                    ⚠ {summary.categoriesWarning} atención
                  </Text>
                </View>
              )}
              {summary.categoriesExceeded > 0 && (
                <View style={[styles.badge, { backgroundColor: `${Colors.error}20` }]}>
                  <Text style={[styles.badgeText, { color: Colors.error }]}>
                    ✕ {summary.categoriesExceeded} excedidos
                  </Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Lista de presupuestos */}
        {budgetStatuses.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Por categoría</Text>
            {budgetStatuses.map(budget => (
              <BudgetProgress
                key={budget.categoryId}
                categoryName={budget.categoryName}
                categoryIcon={getCategoryById(budget.categoryId)?.icon || '📌'}
                spent={formatCurrency(budget.spentAmount, budget.currency)}
                budget={formatCurrency(budget.budgetAmount, budget.currency)}
                progress={budget.percentUsed}
                status={budget.status}
              />
            ))}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyTitle}>Sin presupuestos</Text>
            <Text style={styles.emptyText}>
              Define presupuestos mensuales por categoría para controlar mejor tus gastos
            </Text>
            <Button
              title="Crear presupuesto"
              onPress={() => setModalVisible(true)}
              style={styles.emptyButton}
            />
          </View>
        )}

        {/* Categorías sugeridas */}
        {categoriesWithoutBudget.length > 0 && budgetStatuses.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Agregar presupuesto</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categoriesWithoutBudget.slice(0, 8).map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.suggestionChip}
                  onPress={() => {
                    handleCategorySelect(cat.id);
                    setModalVisible(true);
                  }}
                >
                  <Text style={styles.suggestionIcon}>{cat.icon}</Text>
                  <Text style={styles.suggestionName}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>

      {/* Modal para nuevo presupuesto */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setModalVisible(false); resetForm(); }}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setModalVisible(false); resetForm(); }}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nuevo presupuesto</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.modalMonth}>
              {MONTHS[currentMonth - 1]} {currentYear}
            </Text>

            {/* Selector de categoría */}
            <Text style={styles.label}>Categoría *</Text>
            <View style={styles.categoryGrid}>
              {categoriesWithoutBudget.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryOption,
                    selectedCategoryId === cat.id && { backgroundColor: cat.color },
                  ]}
                  onPress={() => handleCategorySelect(cat.id)}
                >
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                  <Text style={[
                    styles.categoryName,
                    selectedCategoryId === cat.id && styles.categoryNameActive,
                  ]} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Monto */}
            <AmountInput
              label="Presupuesto mensual *"
              value={budgetAmount}
              onChangeText={setBudgetAmount}
              currency={currency}
            />

            {/* Sugerencia */}
            {suggestedAmount > 0 && (
              <TouchableOpacity
                style={styles.suggestion}
                onPress={() => setBudgetAmount(String(suggestedAmount / 100))}
              >
                <Text style={styles.suggestionText}>
                  💡 Sugerido basado en tu historial: {formatCurrency(suggestedAmount, 'COP')}
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.submitContainer}>
              <Button
                title="Guardar presupuesto"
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
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  monthArrow: {
    fontSize: 32,
    color: Colors.primary,
    paddingHorizontal: Spacing.lg,
  },
  monthText: {
    fontSize: FontSize.lg,
    color: Colors.text,
    fontWeight: '500',
    minWidth: 120,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  summaryTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  summaryPercent: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.backgroundTertiary,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  statValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  statusBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontSize: FontSize.xs,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
    marginTop: Spacing.md,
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
  suggestionChip: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.card,
    marginRight: Spacing.sm,
    minWidth: 80,
  },
  suggestionIcon: {
    fontSize: FontSize.xxl,
    marginBottom: Spacing.xs,
  },
  suggestionName: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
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
  modalMonth: {
    fontSize: FontSize.xl,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    marginTop: Spacing.md,
    fontWeight: '500',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  categoryOption: {
    width: '30%',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
  },
  categoryIcon: {
    fontSize: FontSize.xxl,
    marginBottom: Spacing.xs,
  },
  categoryName: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  categoryNameActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  suggestion: {
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
  },
  suggestionText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
  submitContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
});
