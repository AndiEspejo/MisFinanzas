/**
 * Modal para seleccionar cuenta de destino
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../constants/theme';
import { SavingsAccount } from '../../types/finance';
import { formatCurrency } from '../../services/currency';

interface AccountSelectorModalProps {
  visible: boolean;
  accounts: SavingsAccount[];
  selectedAccountId: string | null;
  onSelectAccount: (accountId: string) => void;
  onClose: () => void;
}

export const AccountSelectorModal: React.FC<AccountSelectorModalProps> = ({
  visible,
  accounts,
  selectedAccountId,
  onSelectAccount,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Seleccionar cuenta</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.accountList}>
            {accounts.map(account => (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.accountOption,
                  selectedAccountId === account.id && styles.accountOptionSelected
                ]}
                onPress={() => {
                  onSelectAccount(account.id);
                  onClose();
                }}
              >
                <Text style={styles.accountOptionIcon}>🏦</Text>
                <View style={styles.accountOptionInfo}>
                  <Text style={styles.accountOptionName}>{account.name}</Text>
                  <Text style={styles.accountOptionBalance}>
                    {account.balanceCOP > 0 && formatCurrency(account.balanceCOP, 'COP')}
                    {account.balanceCOP > 0 && account.balanceUSD > 0 && ' • '}
                    {account.balanceUSD > 0 && formatCurrency(account.balanceUSD, 'USD')}
                    {!account.balanceCOP && !account.balanceUSD && 'Sin saldo'}
                  </Text>
                </View>
                {selectedAccountId === account.id && (
                  <Text style={styles.checkMark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
            
            {accounts.length === 0 && (
              <View style={styles.emptyAccountList}>
                <Text style={styles.emptyAccountText}>No tienes cuentas creadas</Text>
                <TouchableOpacity 
                  style={styles.createAccountBtn}
                  onPress={() => {
                    onClose();
                    router.push('/(tabs)/accounts');
                  }}
                >
                  <Text style={styles.createAccountBtnText}>+ Crear cuenta</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  modalClose: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
    padding: Spacing.xs,
  },
  accountList: {
    maxHeight: 400,
  },
  accountOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  accountOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  accountOptionIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  accountOptionInfo: {
    flex: 1,
  },
  accountOptionName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  accountOptionBalance: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkMark: {
    fontSize: FontSize.lg,
    color: Colors.primary,
    fontWeight: '700',
  },
  emptyAccountList: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyAccountText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  createAccountBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  createAccountBtnText: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
});

export default AccountSelectorModal;
