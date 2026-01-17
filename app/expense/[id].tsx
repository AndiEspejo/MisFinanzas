import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { useExpenseStore } from '../../src/stores/expenseStore';
import { CATEGORIES, getCategoryById } from '../../src/constants/categories';
import { formatCurrency } from '../../src/services/currency';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Expense, Currency } from '../../src/types/finance';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  
  // Campos editables
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editCurrency, setEditCurrency] = useState<Currency>('COP');
  
  const { expenses, deleteExpense, updateExpense } = useExpenseStore();

  useEffect(() => {
    const found = expenses.find(e => e.id === id);
    if (found) {
      setExpense(found);
      setEditAmount((found.amount / 100).toString());
      setEditDescription(found.description);
      setEditCategoryId(found.categoryId);
      setEditCurrency(found.currency);
    }
  }, [id, expenses]);

  if (!expense) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Gasto no encontrado</Text>
          <Button title="Volver" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const category = getCategoryById(editCategoryId || expense.categoryId);

  const handleDelete = () => {
    Alert.alert(
      'Eliminar gasto',
      '¿Estás seguro de que quieres eliminar este gasto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(expense.id);
            router.back();
          },
        },
      ]
    );
  };

  const handleSaveEdit = async () => {
    const amountNumber = parseFloat(editAmount.replace(',', '.'));
    
    if (isNaN(amountNumber) || amountNumber <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }

    try {
      await updateExpense(expense.id, {
        amount: Math.round(amountNumber * 100),
        description: editDescription,
        categoryId: editCategoryId,
        currency: editCurrency,
      });
      setIsEditing(false);
      Alert.alert('Éxito', 'Gasto actualizado correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el gasto');
    }
  };

  const handleCancelEdit = () => {
    setEditAmount((expense.amount / 100).toString());
    setEditDescription(expense.description);
    setEditCategoryId(expense.categoryId);
    setEditCurrency(expense.currency);
    setIsEditing(false);
  };

  const renderEditMode = () => (
    <View style={styles.editContainer}>
      {/* Monto */}
      <View style={styles.editSection}>
        <Text style={styles.editLabel}>Monto</Text>
        <View style={styles.amountRow}>
          <TextInput
            style={styles.amountInput}
            value={editAmount}
            onChangeText={setEditAmount}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={Colors.textTertiary}
          />
          <View style={styles.currencyToggle}>
            <TouchableOpacity
              style={[
                styles.currencyButton,
                editCurrency === 'COP' && styles.currencyButtonActive,
              ]}
              onPress={() => setEditCurrency('COP')}
            >
              <Text style={[
                styles.currencyButtonText,
                editCurrency === 'COP' && styles.currencyButtonTextActive,
              ]}>COP</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.currencyButton,
                editCurrency === 'USD' && styles.currencyButtonActive,
              ]}
              onPress={() => setEditCurrency('USD')}
            >
              <Text style={[
                styles.currencyButtonText,
                editCurrency === 'USD' && styles.currencyButtonTextActive,
              ]}>USD</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Categoría */}
      <View style={styles.editSection}>
        <Text style={styles.editLabel}>Categoría</Text>
        <TouchableOpacity
          style={styles.categorySelector}
          onPress={() => setShowCategoryPicker(true)}
        >
          <Text style={styles.categoryIcon}>{category?.icon || '📌'}</Text>
          <Text style={styles.categorySelectorText}>{category?.name || 'Seleccionar'}</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Descripción */}
      <View style={styles.editSection}>
        <Text style={styles.editLabel}>Descripción</Text>
        <TextInput
          style={styles.descriptionInput}
          value={editDescription}
          onChangeText={setEditDescription}
          placeholder="Descripción del gasto"
          placeholderTextColor={Colors.textTertiary}
          multiline
        />
      </View>

      {/* Botones de acción */}
      <View style={styles.editActions}>
        <Button
          title="Cancelar"
          onPress={handleCancelEdit}
          variant="outline"
          style={{ flex: 1, marginRight: Spacing.sm }}
        />
        <Button
          title="Guardar"
          onPress={handleSaveEdit}
          style={{ flex: 1, marginLeft: Spacing.sm }}
        />
      </View>
    </View>
  );

  const renderViewMode = () => (
    <>
      {/* Categoría y monto principal */}
      <View style={styles.mainSection}>
        <View style={[styles.categoryBadge, { backgroundColor: category?.color || Colors.primary }]}>
          <Text style={styles.categoryIconLarge}>{category?.icon || '📌'}</Text>
        </View>
        <Text style={styles.amount}>{formatCurrency(expense.amount, expense.currency)}</Text>
        <Text style={styles.categoryName}>{category?.name || 'Sin categoría'}</Text>
      </View>

      {/* Detalles */}
      <Card style={styles.detailsCard}>
        {expense.description && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Descripción</Text>
            <Text style={styles.detailValue}>{expense.description}</Text>
          </View>
        )}

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Fecha</Text>
          <Text style={styles.detailValue}>
            {format(new Date(expense.date), "EEEE d 'de' MMMM, yyyy", { locale: es })}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Hora</Text>
          <Text style={styles.detailValue}>
            {format(new Date(expense.date), 'HH:mm', { locale: es })}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Fuente de pago</Text>
          <Text style={styles.detailValue}>
            {expense.paymentSource.type === 'credit_card' ? '💳 Tarjeta de crédito' : '🏦 Cuenta de ahorro'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Moneda</Text>
          <Text style={styles.detailValue}>
            {expense.currency === 'COP' ? '🇨🇴 Pesos colombianos' : '🇺🇸 Dólares'}
          </Text>
        </View>

        <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.detailLabel}>Registrado</Text>
          <Text style={styles.detailValueSmall}>
            {format(new Date(expense.createdAt), "d MMM yyyy, HH:mm", { locale: es })}
          </Text>
        </View>
      </Card>

      {/* Acciones */}
      <View style={styles.actions}>
        <Button
          title="Editar gasto"
          onPress={() => setIsEditing(true)}
          fullWidth
          style={{ marginBottom: Spacing.sm }}
        />
        <Button
          title="Eliminar gasto"
          onPress={handleDelete}
          variant="outline"
          fullWidth
          style={{ borderColor: Colors.error }}
        />
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => isEditing ? handleCancelEdit() : router.back()}>
          <Text style={styles.backButton}>{isEditing ? 'Cancelar' : '← Volver'}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{isEditing ? 'Editar' : 'Detalle'}</Text>
        {!isEditing ? (
          <TouchableOpacity onPress={handleDelete}>
            <Text style={styles.deleteButton}>Eliminar</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleSaveEdit}>
            <Text style={styles.saveButton}>Guardar</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {isEditing ? renderEditMode() : renderViewMode()}
      </ScrollView>

      {/* Modal de selección de categoría */}
      <Modal
        visible={showCategoryPicker}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Seleccionar categoría</Text>
            <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
              <Text style={styles.modalClose}>Cerrar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.categoryList}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryItem,
                  editCategoryId === cat.id && styles.categoryItemActive,
                ]}
                onPress={() => {
                  setEditCategoryId(cat.id);
                  setShowCategoryPicker(false);
                }}
              >
                <Text style={styles.categoryItemIcon}>{cat.icon}</Text>
                <Text style={[
                  styles.categoryItemText,
                  editCategoryId === cat.id && styles.categoryItemTextActive,
                ]}>{cat.name}</Text>
                {editCategoryId === cat.id && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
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
  saveButton: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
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
  mainSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  categoryBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  categoryIconLarge: {
    fontSize: 40,
  },
  amount: {
    fontSize: FontSize.xxl + 8,
    fontWeight: 'bold',
    color: Colors.expense,
    marginBottom: Spacing.xs,
  },
  categoryName: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
  },
  detailsCard: {
    marginBottom: Spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  detailLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  detailValueSmall: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    flex: 2,
    textAlign: 'right',
  },
  actions: {
    marginTop: Spacing.md,
  },
  // Edit Mode Styles
  editContainer: {
    paddingTop: Spacing.lg,
  },
  editSection: {
    marginBottom: Spacing.lg,
  },
  editLabel: {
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
    backgroundColor: Colors.primary,
  },
  currencyButtonText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  currencyButtonTextActive: {
    color: Colors.text,
  },
  categorySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  categorySelectorText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  chevron: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
  descriptionInput: {
    fontSize: FontSize.md,
    color: Colors.text,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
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
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  modalClose: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  categoryList: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  categoryItemActive: {
    backgroundColor: Colors.card,
  },
  categoryItemIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  categoryItemText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  categoryItemTextActive: {
    fontWeight: '600',
    color: Colors.primary,
  },
  checkmark: {
    fontSize: FontSize.lg,
    color: Colors.primary,
    fontWeight: 'bold',
  },
});
