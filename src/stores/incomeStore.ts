import { create } from 'zustand';
import { Income, CreateIncome } from '../types/finance';
import * as db from '../services/database';

interface IncomeState {
  incomes: Income[];
  isLoading: boolean;
  error: string | null;
  monthlyTotals: { COP: number; USD: number };

  // Actions
  loadIncomes: (month?: number, year?: number) => Promise<void>;
  addIncome: (income: CreateIncome) => Promise<Income>;
  updateIncome: (id: string, updates: Partial<CreateIncome>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  loadMonthlyTotals: (month: number, year: number) => Promise<void>;
}

export const useIncomeStore = create<IncomeState>((set, get) => ({
  incomes: [],
  isLoading: false,
  error: null,
  monthlyTotals: { COP: 0, USD: 0 },

  loadIncomes: async (month?: number, year?: number) => {
    set({ isLoading: true, error: null });
    try {
      let incomes: Income[];
      if (month && year) {
        incomes = await db.getIncomesForMonth(month, year);
      } else {
        incomes = await db.getIncomes();
      }
      set({ incomes, isLoading: false });
    } catch (error) {
      set({ error: 'Error al cargar ingresos', isLoading: false });
      console.error('Error loading incomes:', error);
    }
  },

  addIncome: async (income: CreateIncome) => {
    set({ isLoading: true, error: null });
    try {
      const newIncome = await db.createIncome(income);

      // Actualizar saldo de la cuenta de ahorro
      const account = await db.getSavingsAccountById(income.savingsAccountId);
      if (account) {
        if (income.currency === 'COP') {
          await db.updateSavingsBalance(income.savingsAccountId, account.balanceCOP + income.amount, undefined);
        } else {
          await db.updateSavingsBalance(income.savingsAccountId, undefined, account.balanceUSD + income.amount);
        }
      }

      await get().loadIncomes();
      set({ isLoading: false });
      return newIncome;
    } catch (error) {
      set({ error: 'Error al crear ingreso', isLoading: false });
      console.error('Error creating income:', error);
      throw error;
    }
  },

  updateIncome: async (id: string, updates: Partial<CreateIncome>) => {
    set({ isLoading: true, error: null });
    try {
      // Obtener ingreso original para ajustar saldos
      const originalIncome = await db.getIncomeById(id);
      
      await db.updateIncome(id, updates);
      
      // Si cambió la cuenta, el monto o la moneda, recalcular saldos
      if (originalIncome) {
        const newIncome = await db.getIncomeById(id);
        if (newIncome) {
          // Restar del saldo anterior
          const oldAccount = await db.getSavingsAccountById(originalIncome.savingsAccountId);
          if (oldAccount) {
            if (originalIncome.currency === 'COP') {
              await db.updateSavingsBalance(originalIncome.savingsAccountId, Math.max(0, oldAccount.balanceCOP - originalIncome.amount), undefined);
            } else {
              await db.updateSavingsBalance(originalIncome.savingsAccountId, undefined, Math.max(0, oldAccount.balanceUSD - originalIncome.amount));
            }
          }
          
          // Sumar al nuevo saldo (puede ser la misma cuenta con diferente monto)
          const newAccount = await db.getSavingsAccountById(newIncome.savingsAccountId);
          if (newAccount) {
            if (newIncome.currency === 'COP') {
              await db.updateSavingsBalance(newIncome.savingsAccountId, newAccount.balanceCOP + newIncome.amount, undefined);
            } else {
              await db.updateSavingsBalance(newIncome.savingsAccountId, undefined, newAccount.balanceUSD + newIncome.amount);
            }
          }
        }
      }
      
      await get().loadIncomes();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al actualizar ingreso', isLoading: false });
      console.error('Error updating income:', error);
      throw error;
    }
  },

  deleteIncome: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      // Obtener ingreso antes de eliminar para ajustar saldo
      const income = await db.getIncomeById(id);
      if (income) {
        const account = await db.getSavingsAccountById(income.savingsAccountId);
        if (account) {
          if (income.currency === 'COP') {
            await db.updateSavingsBalance(income.savingsAccountId, Math.max(0, account.balanceCOP - income.amount), undefined);
          } else {
            await db.updateSavingsBalance(income.savingsAccountId, undefined, Math.max(0, account.balanceUSD - income.amount));
          }
        }
      }

      await db.deleteIncome(id);
      await get().loadIncomes();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al eliminar ingreso', isLoading: false });
      console.error('Error deleting income:', error);
      throw error;
    }
  },

  loadMonthlyTotals: async (month: number, year: number) => {
    try {
      const totals = await db.getTotalIncomeForMonth(month, year);
      set({ monthlyTotals: totals });
    } catch (error) {
      console.error('Error loading monthly totals:', error);
    }
  },
}));
