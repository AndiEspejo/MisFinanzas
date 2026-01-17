import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
import { TextInput, AmountInput } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { useAccountStore } from '../stores/accountStore';
import { useExpenseStore } from '../stores/expenseStore';
import { useIncomeStore } from '../stores/incomeStore';
import { CreateSavingsAccount, Currency, SavingsAccount } from '../types/finance';
import { formatCurrency } from '../services/currency';

export default function SavingsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [balanceCOP, setBalanceCOP] = useState('');
  const [balanceUSD, setBalanceUSD] = useState('');

  const { savingsAccounts, isLoading, loadSavingsAccounts, addSavingsAccount, updateSavingsBalance, deleteSavingsAccount } = useAccountStore();
  const { expenses, loadExpenses } = useExpenseStore();
  const { incomes, loadIncomes } = useIncomeStore();

  useEffect(() => {
    loadSavingsAccounts();
    loadExpenses();
    loadIncomes();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadSavingsAccounts(), loadExpenses(), loadIncomes()]);
    setRefreshing(false);
  }, []);

  const resetForm = () => {
    setName('');
    setBalanceCOP('');
    setBalanceUSD('');
    setSelectedAccountId(null);
  };

  const handleSubmit = async () => {
    if (!name) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la cuenta');
      return;
    }

    setIsSubmitting(true);
    try {
      const account: CreateSavingsAccount = {
        name,
        balanceCOP: parseInt(balanceCOP || '0', 10) * 100,
        balanceUSD: parseInt(balanceUSD || '0', 10) * 100, // Convertir a centavos
      };

      await addSavingsAccount(account);
      resetForm();
      setModalVisible(false);
      Alert.alert('¡Listo!', 'Cuenta de ahorros agregada');
    } catch (error) {
      Alert.alert('Error', 'No se pudo agregar la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditBalance = async () => {
    if (!selectedAccountId) return;

    setIsSubmitting(true);
    try {
      await updateSavingsBalance(
        selectedAccountId,
        parseInt(balanceCOP || '0', 10) * 100,
        parseInt(balanceUSD || '0', 10) * 100 // Convertir a centavos
      );
      resetForm();
      setEditModalVisible(false);
      Alert.alert('¡Listo!', 'Saldo actualizado');
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el saldo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string, accountName: string) => {
    Alert.alert(
      'Eliminar cuenta',
      `¿Estás seguro de eliminar "${accountName}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteSavingsAccount(id);
          },
        },
      ]
    );
  };

  const openEditModal = (account: typeof savingsAccounts[0]) => {
    setSelectedAccountId(account.id);
    setName(account.name);
    setBalanceCOP(String(account.balanceCOP / 100));
    setBalanceUSD(String(account.balanceUSD / 100)); // Convertir de centavos a display
    setEditModalVisible(true);
  };

  // Calcular saldos reales desde movimientos (ingresos - gastos) por cuenta
  const calculatedBalances = useMemo(() => {
    const balances: { [accountId: string]: { COP: number; USD: number } } = {};
    
    // Inicializar balances para cada cuenta
    savingsAccounts.forEach(account => {
      balances[account.id] = { COP: 0, USD: 0 };
    });
    
    // Sumar ingresos
    incomes.forEach(income => {
      if (balances[income.savingsAccountId]) {
        balances[income.savingsAccountId][income.currency] += income.amount;
      }
    });
    
    // Restar gastos de cuentas de ahorro
    expenses.forEach(expense => {
      if (expense.paymentSource.type === 'savings' && balances[expense.paymentSource.id]) {
        balances[expense.paymentSource.id][expense.currency] -= expense.amount;
      }
    });
    
    return balances;
  }, [savingsAccounts, incomes, expenses]);

  // Totales calculados desde movimientos
  const totalCOP = useMemo(() => 
    Object.values(calculatedBalances).reduce((sum, b) => sum + b.COP, 0),
    [calculatedBalances]
  );
  
  const totalUSD = useMemo(() => 
    Object.values(calculatedBalances).reduce((sum, b) => sum + b.USD, 0),
    [calculatedBalances]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Ahorros</Text>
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
        {/* Resumen total */}
        {savingsAccounts.length > 0 && (
          <Card style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total en ahorros</Text>
            <View style={styles.totalRow}>
              <View style={styles.totalItem}>
                <Text style={styles.currencyLabel}>🇨🇴 COP</Text>
                <Text style={styles.totalAmount}>{formatCurrency(totalCOP, 'COP')}</Text>
              </View>
              {totalUSD > 0 && (
                <>
                  <View style={styles.totalDivider} />
                  <View style={styles.totalItem}>
                    <Text style={styles.currencyLabel}>🇺🇸 USD</Text>
                    <Text style={styles.totalAmount}>{formatCurrency(totalUSD, 'USD')}</Text>
                  </View>
                </>
              )}
            </View>
          </Card>
        )}

        {/* Lista de cuentas */}
        {savingsAccounts.length > 0 ? (
          savingsAccounts.map(account => {
            const balance = calculatedBalances[account.id] || { COP: 0, USD: 0 };
            return (
              <TouchableOpacity
                key={account.id}
                style={styles.accountCard}
                onPress={() => openEditModal(account)}
                onLongPress={() => handleDelete(account.id, account.name)}
              >
                <View style={styles.accountHeader}>
                  <Text style={styles.accountIcon}>🏦</Text>
                  <Text style={styles.accountName}>{account.name}</Text>
                </View>

                <View style={styles.accountBalances}>
                  <View style={styles.balanceItem}>
                    <Text style={styles.balanceLabel}>Pesos</Text>
                    <Text style={[
                      styles.balanceValue,
                      balance.COP < 0 && { color: Colors.expense }
                    ]}>
                      {formatCurrency(balance.COP, 'COP')}
                    </Text>
                  </View>
                  <View style={styles.balanceItem}>
                    <Text style={styles.balanceLabel}>Dólares</Text>
                    <Text style={[
                      styles.balanceValue,
                      balance.USD < 0 && { color: Colors.expense }
                    ]}>
                      {formatCurrency(balance.USD, 'USD')}
                    </Text>
                  </View>
                </View>

                <Text style={styles.editHint}>Toca para editar • Mantén presionado para eliminar</Text>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🏦</Text>
            <Text style={styles.emptyTitle}>Sin cuentas de ahorro</Text>
            <Text style={styles.emptyText}>
              Agrega una cuenta para comenzar a rastrear tus ahorros en COP y USD
            </Text>
            <Button
              title="Agregar cuenta"
              onPress={() => setModalVisible(true)}
              style={styles.emptyButton}
            />
          </View>
        )}
      </ScrollView>

      {/* Modal para nueva cuenta */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setModalVisible(false); resetForm(); }}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nueva cuenta</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <TextInput
              label="Nombre de la cuenta *"
              value={name}
              onChangeText={setName}
              placeholder="Ej: Cuenta de ahorros Bancolombia"
            />

            <AmountInput
              label="Saldo en COP"
              value={balanceCOP}
              onChangeText={setBalanceCOP}
              currency="COP"
            />

            <AmountInput
              label="Saldo en USD"
              value={balanceUSD}
              onChangeText={setBalanceUSD}
              currency="USD"
            />

            <View style={styles.submitContainer}>
              <Button
                title="Guardar cuenta"
                onPress={handleSubmit}
                loading={isSubmitting}
                fullWidth
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Modal para editar saldo */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setEditModalVisible(false); resetForm(); }}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setEditModalVisible(false); resetForm(); }}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Actualizar saldo</Text>
            <View style={{ width: 60 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.editAccountName}>{name}</Text>

            <AmountInput
              label="Saldo en COP"
              value={balanceCOP}
              onChangeText={setBalanceCOP}
              currency="COP"
            />

            <AmountInput
              label="Saldo en USD"
              value={balanceUSD}
              onChangeText={setBalanceUSD}
              currency="USD"
            />

            <View style={styles.submitContainer}>
              <Button
                title="Actualizar saldo"
                onPress={handleEditBalance}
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
  totalCard: {
    marginBottom: Spacing.lg,
  },
  totalLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalItem: {
    flex: 1,
  },
  totalDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  currencyLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  totalAmount: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.success,
  },
  accountCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  accountIcon: {
    fontSize: FontSize.xxl,
    marginRight: Spacing.sm,
  },
  accountName: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  accountBalances: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceItem: {},
  balanceLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  balanceValue: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  editHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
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
  editAccountName: {
    fontSize: FontSize.xl,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  submitContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
});
