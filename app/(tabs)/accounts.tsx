import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';
import { CreditCardWidget } from '../../src/components/CreditCardWidget';
import { Card } from '../../src/components/ui/Card';
import { useAccountStore } from '../../src/stores/accountStore';
import { formatCurrency } from '../../src/services/currency';
import { CreditCard, SavingsAccount } from '../../src/types/finance';

type TabType = 'cards' | 'savings';

export default function AccountsScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('cards');
  const [refreshing, setRefreshing] = useState(false);

  const { creditCards, savingsAccounts, loadAll } = useAccountStore();

  useEffect(() => {
    loadAll();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, []);

  const totalDebt = creditCards.reduce((sum, c) => sum + c.currentBalance, 0);
  const totalSavingsCOP = savingsAccounts.reduce((sum, a) => sum + a.balanceCOP, 0);
  const totalSavingsUSD = savingsAccounts.reduce((sum, a) => sum + a.balanceUSD, 0);

  const renderTabs = () => (
    <View style={styles.tabContainer}>
      <TouchableOpacity
        style={[styles.tab, activeTab === 'cards' && styles.tabActive]}
        onPress={() => setActiveTab('cards')}
        activeOpacity={0.7}
      >
        <Text style={[styles.tabText, activeTab === 'cards' && styles.tabTextActive]}>
          💳 Tarjetas
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, activeTab === 'savings' && styles.tabActive]}
        onPress={() => setActiveTab('savings')}
        activeOpacity={0.7}
      >
        <Text style={[styles.tabText, activeTab === 'savings' && styles.tabTextActive]}>
          🏦 Ahorros
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderCardsContent = () => (
    <View style={styles.tabContent}>
      {/* Resumen de tarjetas */}
      <Card style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Deuda total</Text>
        <Text style={styles.summaryValue}>{formatCurrency(totalDebt, 'COP')}</Text>
        <Text style={styles.summarySubtext}>
          {creditCards.length} tarjeta{creditCards.length !== 1 ? 's' : ''} registrada{creditCards.length !== 1 ? 's' : ''}
        </Text>
      </Card>

      {/* Lista de tarjetas */}
      {creditCards.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>💳</Text>
          <Text style={styles.emptyTitle}>Sin tarjetas</Text>
          <Text style={styles.emptyText}>Agrega tu primera tarjeta de crédito</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/card/add')}
          >
            <Text style={styles.addButtonText}>+ Agregar tarjeta</Text>
          </TouchableOpacity>
        </Card>
      ) : (
        <>
          {creditCards.map((card: CreditCard) => (
            <CreditCardWidget
              key={card.id}
              card={card}
              onPress={() => router.push(`/card/${card.id}` as any)}
            />
          ))}
          <TouchableOpacity
            style={styles.addCardButton}
            onPress={() => router.push('/card/add')}
          >
            <Text style={styles.addCardText}>+ Agregar nueva tarjeta</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );

  const renderSavingsContent = () => (
    <View style={styles.tabContent}>
      {/* Resumen de ahorros */}
      <Card style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total ahorros</Text>
        <Text style={styles.summaryValue}>{formatCurrency(totalSavingsCOP, 'COP')}</Text>
        {totalSavingsUSD > 0 && (
          <Text style={styles.summaryUSD}>+ {formatCurrency(totalSavingsUSD, 'USD')}</Text>
        )}
        <Text style={styles.summarySubtext}>
          {savingsAccounts.length} cuenta{savingsAccounts.length !== 1 ? 's' : ''} de ahorro
        </Text>
      </Card>

      {/* Lista de cuentas de ahorro */}
      {savingsAccounts.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🏦</Text>
          <Text style={styles.emptyTitle}>Sin cuentas de ahorro</Text>
          <Text style={styles.emptyText}>Agrega tu primera cuenta de ahorro</Text>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: Colors.success }]}
            onPress={() => router.push('/savings/add')}
          >
            <Text style={styles.addButtonText}>+ Agregar cuenta</Text>
          </TouchableOpacity>
        </Card>
      ) : (
        <>
          {savingsAccounts.map((account: SavingsAccount) => (
            <TouchableOpacity 
              key={account.id} 
              onPress={() => router.push(`/savings/${account.id}`)}
              activeOpacity={0.7}
            >
              <Card style={styles.savingsCard}>
                <View style={styles.savingsHeader}>
                  <View style={styles.savingsIconContainer}>
                    <Text style={styles.savingsIcon}>🏦</Text>
                  </View>
                  <View style={styles.savingsInfo}>
                    <Text style={styles.savingsName}>{account.name}</Text>
                    <Text style={styles.savingsBank}>Cuenta de ahorro</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </View>
                <View style={styles.savingsBalances}>
                  {account.balanceCOP > 0 && (
                    <View style={styles.balanceRow}>
                      <Text style={styles.balanceLabel}>COP</Text>
                      <Text style={styles.balanceValue}>
                        {formatCurrency(account.balanceCOP, 'COP')}
                      </Text>
                    </View>
                  )}
                  {account.balanceUSD > 0 && (
                    <View style={styles.balanceRow}>
                      <Text style={styles.balanceLabel}>USD</Text>
                      <Text style={[styles.balanceValue, { color: Colors.info }]}>
                        {formatCurrency(account.balanceUSD, 'USD')}
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.addCardButton, { borderColor: Colors.success }]}
            onPress={() => router.push('/savings/add')}
          >
            <Text style={[styles.addCardText, { color: Colors.success }]}>
              + Agregar nueva cuenta
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Cuentas</Text>
      </View>

      {renderTabs()}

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
        {activeTab === 'cards' ? renderCardsContent() : renderSavingsContent()}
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md - 2,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  tabContent: {
    gap: Spacing.md,
  },
  summaryCard: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  summaryLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  summaryValue: {
    fontSize: FontSize.xxxl,
    fontWeight: '700',
    color: Colors.text,
  },
  summaryUSD: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.info,
    marginTop: Spacing.xs,
  },
  summarySubtext: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.sm,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  addButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  addCardButton: {
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  addCardText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  savingsCard: {
    padding: Spacing.md,
  },
  savingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  savingsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.success + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingsIcon: {
    fontSize: 24,
  },
  savingsInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  chevron: {
    fontSize: FontSize.xxl,
    color: Colors.textTertiary,
    marginLeft: Spacing.sm,
  },
  savingsName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  savingsBank: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  savingsBalances: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  balanceValue: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.success,
  },
});
