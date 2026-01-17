import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { useIncomeStore } from '../../src/stores/incomeStore';
import { useAccountStore } from '../../src/stores/accountStore';
import { formatCurrency } from '../../src/services/currency';
import { getIncomeById, updateIncome } from '../../src/services/database';
import { Income, Currency, IncomeType, INCOME_TYPES, CreateIncome } from '../../src/types/finance';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function EditIncomeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [income, setIncome] = useState<Income | null>(null);
  
  // Form state
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [incomeType, setIncomeType] = useState<IncomeType>('salary');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  
  // Pickers
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  
  const { deleteIncome, loadIncomes } = useIncomeStore();
  const { savingsAccounts, loadSavingsAccounts } = useAccountStore();

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    
    setLoading(true);
    try {
      await loadSavingsAccounts();
      const incomeData = await getIncomeById(id);
      
      if (incomeData) {
        setIncome(incomeData);
        setAmount((incomeData.amount / 100).toString());
        setCurrency(incomeData.currency);
        setIncomeType(incomeData.type);
        setDescription(incomeData.description || '');
        setSelectedAccountId(incomeData.savingsAccountId);
        setIsRecurring(incomeData.isRecurring);
      }
    } catch (error) {
      console.error('Error loading income:', error);
      Alert.alert('Error', 'No se pudo cargar el ingreso');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const amountNumber = parseFloat(amount.replace(',', '.'));
    
    if (isNaN(amountNumber) || amountNumber <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }

    if (!selectedAccountId) {
      Alert.alert('Error', 'Selecciona una cuenta de destino');
      return;
    }

    setSaving(true);
    try {
      await updateIncome(id!, {
        amount: Math.round(amountNumber * 100),
        currency,
        type: incomeType,
        description,
        savingsAccountId: selectedAccountId,
        isRecurring,
      });
      
      await loadIncomes();
      Alert.alert('Éxito', 'Ingreso actualizado correctamente', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el ingreso');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar ingreso',
      '¿Estás seguro de que quieres eliminar este ingreso?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteIncome(id!);
              router.back();
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar el ingreso');
            }
          },
        },
      ]
    );
  };

  const getIncomeTypeInfo = (type: IncomeType) => {
    return INCOME_TYPES.find(t => t.type === type) || INCOME_TYPES[5];
  };

  const selectedAccount = savingsAccounts.find(a => a.id === selectedAccountId);
  const selectedTypeInfo = getIncomeTypeInfo(incomeType);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!income) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Ingreso no encontrado</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Editar Ingreso</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
          <Text style={styles.deleteText}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Info Card */}
        <Card style={styles.infoCard}>
          <Text style={styles.infoLabel}>Fecha de registro</Text>
          <Text style={styles.infoValue}>
            {format(new Date(income.date), "EEEE, d 'de' MMMM yyyy", { locale: es })}
          </Text>
        </Card>

        {/* Amount */}
        <Card style={styles.card}>
          <Text style={styles.label}>Monto</Text>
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

        {/* Type */}
        <Card style={styles.card}>
          <Text style={styles.label}>Tipo de ingreso</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowTypePicker(!showTypePicker)}
          >
            <View style={styles.selectorContent}>
              <Text style={styles.selectorIcon}>{selectedTypeInfo.icon}</Text>
              <Text style={styles.selectorText}>{selectedTypeInfo.name}</Text>
            </View>
            <Text style={styles.chevron}>{showTypePicker ? '▼' : '›'}</Text>
          </TouchableOpacity>
          
          {showTypePicker && (
            <View style={styles.pickerDropdown}>
              {INCOME_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.type}
                  style={[styles.pickerItem, incomeType === type.type && styles.pickerItemActive]}
                  onPress={() => {
                    setIncomeType(type.type);
                    setShowTypePicker(false);
                  }}
                >
                  <Text style={styles.pickerItemIcon}>{type.icon}</Text>
                  <Text style={[styles.pickerItemText, incomeType === type.type && styles.pickerItemTextActive]}>
                    {type.name}
                  </Text>
                  {incomeType === type.type && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>

        {/* Account */}
        <Card style={styles.card}>
          <Text style={styles.label}>Cuenta destino</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowAccountPicker(!showAccountPicker)}
          >
            <View style={styles.selectorContent}>
              <Text style={styles.selectorIcon}>🏦</Text>
              <Text style={styles.selectorText}>{selectedAccount?.name || 'Seleccionar cuenta'}</Text>
            </View>
            <Text style={styles.chevron}>{showAccountPicker ? '▼' : '›'}</Text>
          </TouchableOpacity>
          
          {showAccountPicker && (
            <View style={styles.pickerDropdown}>
              {savingsAccounts.map((account) => (
                <TouchableOpacity
                  key={account.id}
                  style={[styles.pickerItem, selectedAccountId === account.id && styles.pickerItemActive]}
                  onPress={() => {
                    setSelectedAccountId(account.id);
                    setShowAccountPicker(false);
                  }}
                >
                  <Text style={styles.pickerItemIcon}>🏦</Text>
                  <View style={styles.pickerAccountInfo}>
                    <Text style={[styles.pickerItemText, selectedAccountId === account.id && styles.pickerItemTextActive]}>
                      {account.name}
                    </Text>
                    <Text style={styles.pickerAccountBalance}>
                      {formatCurrency(account.balanceCOP, 'COP')}
                    </Text>
                  </View>
                  {selectedAccountId === account.id && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Card>

        {/* Description */}
        <Card style={styles.card}>
          <Text style={styles.label}>Descripción (opcional)</Text>
          <TextInput
            style={styles.descriptionInput}
            value={description}
            onChangeText={setDescription}
            placeholder="Ej: Pago de enero"
            placeholderTextColor={Colors.textTertiary}
            multiline
          />
        </Card>

        {/* Recurring */}
        <Card style={styles.card}>
          <TouchableOpacity
            style={styles.recurringRow}
            onPress={() => setIsRecurring(!isRecurring)}
          >
            <View style={styles.recurringInfo}>
              <Text style={styles.recurringLabel}>Ingreso recurrente</Text>
              <Text style={styles.recurringDescription}>Marcar si es un ingreso mensual fijo</Text>
            </View>
            <View style={[styles.checkbox, isRecurring && styles.checkboxActive]}>
              {isRecurring && <Text style={styles.checkboxMark}>✓</Text>}
            </View>
          </TouchableOpacity>
        </Card>

        {/* Save Button */}
        <Button
          title={saving ? 'Guardando...' : 'Guardar Cambios'}
          onPress={handleSave}
          disabled={saving || !amount}
          style={styles.saveButton}
        />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  backLink: {
    fontSize: FontSize.md,
    color: Colors.primary,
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
  deleteButton: {
    width: 80,
    alignItems: 'flex-end',
  },
  deleteText: {
    fontSize: FontSize.xl,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  infoCard: {
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.income + '15',
  },
  infoLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  infoValue: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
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
  amountInput: {
    flex: 1,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.income,
    textAlign: 'center',
    padding: Spacing.sm,
  },
  currencyToggle: {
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
    backgroundColor: Colors.income,
  },
  currencyText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  currencyTextActive: {
    color: Colors.text,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  selectorIcon: {
    fontSize: FontSize.xl,
  },
  selectorText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  chevron: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
  },
  pickerDropdown: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
    gap: Spacing.md,
  },
  pickerItemActive: {
    backgroundColor: Colors.income + '20',
  },
  pickerItemIcon: {
    fontSize: FontSize.xl,
  },
  pickerItemText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  pickerItemTextActive: {
    color: Colors.income,
    fontWeight: '600',
  },
  pickerAccountInfo: {
    flex: 1,
  },
  pickerAccountBalance: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkmark: {
    fontSize: FontSize.lg,
    color: Colors.income,
    fontWeight: '700',
  },
  descriptionInput: {
    fontSize: FontSize.md,
    color: Colors.text,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  recurringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    width: 28,
    height: 28,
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
  checkboxMark: {
    color: Colors.text,
    fontWeight: '700',
  },
  saveButton: {
    marginTop: Spacing.md,
    backgroundColor: Colors.income,
  },
});
