import { create } from 'zustand';
import {
  CreditCard,
  CreateCreditCard,
  SavingsAccount,
  CreateSavingsAccount,
} from '../types/finance';
import * as db from '../services/database';
import { scheduleAllCardReminders, cancelCardNotifications } from '../services/notifications';

interface AccountState {
  creditCards: CreditCard[];
  savingsAccounts: SavingsAccount[];
  isLoading: boolean;
  error: string | null;

  // Credit Cards
  loadCreditCards: () => Promise<void>;
  addCreditCard: (card: CreateCreditCard) => Promise<CreditCard>;
  updateCreditCard: (id: string, updates: Partial<CreateCreditCard>) => Promise<void>;
  updateCardBalance: (id: string, balance: number) => Promise<void>;
  deleteCreditCard: (id: string) => Promise<void>;

  // Savings Accounts
  loadSavingsAccounts: () => Promise<void>;
  addSavingsAccount: (account: CreateSavingsAccount) => Promise<SavingsAccount>;
  updateSavingsBalance: (id: string, balanceCOP?: number, balanceUSD?: number) => Promise<void>;
  deleteSavingsAccount: (id: string) => Promise<void>;

  // Combined
  loadAll: () => Promise<void>;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  creditCards: [],
  savingsAccounts: [],
  isLoading: false,
  error: null,

  // ========== CREDIT CARDS ==========

  loadCreditCards: async () => {
    try {
      const creditCards = await db.getCreditCards();
      set({ creditCards });
    } catch (error) {
      set({ error: 'Error al cargar tarjetas' });
      console.error('Error loading credit cards:', error);
    }
  },

  addCreditCard: async (card: CreateCreditCard) => {
    set({ isLoading: true, error: null });
    try {
      const newCard = await db.createCreditCard(card);

      // Programar notificaciones
      await scheduleAllCardReminders(newCard);

      await get().loadCreditCards();
      set({ isLoading: false });
      return newCard;
    } catch (error) {
      set({ error: 'Error al crear tarjeta', isLoading: false });
      console.error('Error creating credit card:', error);
      throw error;
    }
  },

  updateCreditCard: async (id: string, updates: Partial<CreateCreditCard>) => {
    set({ isLoading: true, error: null });
    try {
      await db.updateCreditCard(id, updates);

      // Si cambian las fechas, reprogramar notificaciones
      if (updates.cutOffDay !== undefined || updates.paymentDueDay !== undefined) {
        const updatedCard = await db.getCreditCardById(id);
        if (updatedCard) {
          await scheduleAllCardReminders(updatedCard);
        }
      }

      await get().loadCreditCards();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al actualizar tarjeta', isLoading: false });
      console.error('Error updating credit card:', error);
      throw error;
    }
  },

  updateCardBalance: async (id: string, balance: number) => {
    set({ isLoading: true, error: null });
    try {
      await db.updateCreditCardBalance(id, balance);
      await get().loadCreditCards();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al actualizar saldo', isLoading: false });
      console.error('Error updating card balance:', error);
      throw error;
    }
  },

  deleteCreditCard: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      // Cancelar notificaciones asociadas
      await cancelCardNotifications(id, 'all');
      await db.deleteCreditCard(id);
      await get().loadCreditCards();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al eliminar tarjeta', isLoading: false });
      console.error('Error deleting credit card:', error);
      throw error;
    }
  },

  // ========== SAVINGS ACCOUNTS ==========

  loadSavingsAccounts: async () => {
    try {
      const savingsAccounts = await db.getSavingsAccounts();
      set({ savingsAccounts });
    } catch (error) {
      set({ error: 'Error al cargar cuentas de ahorro' });
      console.error('Error loading savings accounts:', error);
    }
  },

  addSavingsAccount: async (account: CreateSavingsAccount) => {
    set({ isLoading: true, error: null });
    try {
      const newAccount = await db.createSavingsAccount(account);
      await get().loadSavingsAccounts();
      set({ isLoading: false });
      return newAccount;
    } catch (error) {
      set({ error: 'Error al crear cuenta de ahorro', isLoading: false });
      console.error('Error creating savings account:', error);
      throw error;
    }
  },

  updateSavingsBalance: async (id: string, balanceCOP?: number, balanceUSD?: number) => {
    set({ isLoading: true, error: null });
    try {
      await db.updateSavingsBalance(id, balanceCOP, balanceUSD);
      await get().loadSavingsAccounts();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al actualizar saldo', isLoading: false });
      console.error('Error updating savings balance:', error);
      throw error;
    }
  },

  deleteSavingsAccount: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await db.deleteSavingsAccount(id);
      await get().loadSavingsAccounts();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al eliminar cuenta', isLoading: false });
      console.error('Error deleting savings account:', error);
      throw error;
    }
  },

  // ========== COMBINED ==========

  loadAll: async () => {
    set({ isLoading: true, error: null });
    try {
      await Promise.all([
        get().loadCreditCards(),
        get().loadSavingsAccounts(),
      ]);
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al cargar datos', isLoading: false });
      console.error('Error loading all accounts:', error);
    }
  },
}));
