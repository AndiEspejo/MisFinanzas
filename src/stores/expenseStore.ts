import { create } from 'zustand';
import {
  Expense,
  CreateExpense,
  ExpenseFilters,
} from '../types/finance';
import * as db from '../services/database';
import { checkBudgetAlerts } from '../services/budget';

interface ExpenseState {
  expenses: Expense[];
  isLoading: boolean;
  error: string | null;
  filters: ExpenseFilters;

  // Actions
  loadExpenses: (filters?: ExpenseFilters) => Promise<void>;
  addExpense: (expense: CreateExpense) => Promise<Expense>;
  updateExpense: (id: string, updates: Partial<CreateExpense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  setFilters: (filters: ExpenseFilters) => void;
  clearFilters: () => void;
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  isLoading: false,
  error: null,
  filters: {},

  loadExpenses: async (filters?: ExpenseFilters) => {
    set({ isLoading: true, error: null });
    try {
      const activeFilters = filters || get().filters;
      const expenses = await db.getExpenses(activeFilters);
      set({ expenses, filters: activeFilters, isLoading: false });
    } catch (error) {
      set({ error: 'Error al cargar gastos', isLoading: false });
      console.error('Error loading expenses:', error);
    }
  },

  addExpense: async (expense: CreateExpense) => {
    set({ isLoading: true, error: null });
    try {
      const newExpense = await db.createExpense(expense);

      // Actualizar saldo si es tarjeta de crédito
      if (expense.paymentSource.type === 'credit_card') {
        const card = await db.getCreditCardById(expense.paymentSource.id);
        if (card) {
          await db.updateCreditCardBalance(
            card.id,
            card.currentBalance + expense.amount
          );
        }
      }

      // Actualizar saldo si es cuenta de ahorros
      if (expense.paymentSource.type === 'savings') {
        const account = await db.getSavingsAccountById(expense.paymentSource.id);
        if (account) {
          // Determinar moneda del gasto (por defecto COP)
          const currency = expense.currency || 'COP';
          if (currency === 'COP') {
            await db.updateSavingsBalance(
              expense.paymentSource.id,
              Math.max(0, account.balanceCOP - expense.amount),
              undefined
            );
          } else {
            await db.updateSavingsBalance(
              expense.paymentSource.id,
              undefined,
              Math.max(0, account.balanceUSD - expense.amount)
            );
          }
        }
      }

      // Verificar alertas de presupuesto
      const expenseDate = new Date(expense.date);
      await checkBudgetAlerts(
        expense.categoryId,
        expenseDate.getMonth() + 1,
        expenseDate.getFullYear()
      );

      // Recargar lista
      await get().loadExpenses();

      set({ isLoading: false });
      return newExpense;
    } catch (error) {
      set({ error: 'Error al crear gasto', isLoading: false });
      console.error('Error creating expense:', error);
      throw error;
    }
  },

  updateExpense: async (id: string, updates: Partial<CreateExpense>) => {
    set({ isLoading: true, error: null });
    try {
      // Obtener gasto original para ajustar saldos
      const originalExpense = await db.getExpenseById(id);
      
      await db.updateExpense(id, updates);
      
      // Si el gasto original era de una cuenta de ahorro, ajustar saldos
      if (originalExpense) {
        const newExpense = await db.getExpenseById(id);
        
        // Restaurar saldo de la cuenta original si era savings
        if (originalExpense.paymentSource.type === 'savings') {
          const oldAccount = await db.getSavingsAccountById(originalExpense.paymentSource.id);
          if (oldAccount) {
            const currency = originalExpense.currency || 'COP';
            if (currency === 'COP') {
              await db.updateSavingsBalance(originalExpense.paymentSource.id, oldAccount.balanceCOP + originalExpense.amount, undefined);
            } else {
              await db.updateSavingsBalance(originalExpense.paymentSource.id, undefined, oldAccount.balanceUSD + originalExpense.amount);
            }
          }
        }
        
        // Restar del nuevo saldo si la nueva cuenta es savings
        if (newExpense && newExpense.paymentSource.type === 'savings') {
          const newAccount = await db.getSavingsAccountById(newExpense.paymentSource.id);
          if (newAccount) {
            const currency = newExpense.currency || 'COP';
            if (currency === 'COP') {
              await db.updateSavingsBalance(newExpense.paymentSource.id, Math.max(0, newAccount.balanceCOP - newExpense.amount), undefined);
            } else {
              await db.updateSavingsBalance(newExpense.paymentSource.id, undefined, Math.max(0, newAccount.balanceUSD - newExpense.amount));
            }
          }
        }
      }
      
      await get().loadExpenses();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al actualizar gasto', isLoading: false });
      console.error('Error updating expense:', error);
      throw error;
    }
  },

  deleteExpense: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      // Obtener gasto antes de eliminar para ajustar saldo
      const expense = await db.getExpenseById(id);
      if (expense && expense.paymentSource.type === 'credit_card') {
        const card = await db.getCreditCardById(expense.paymentSource.id);
        if (card) {
          await db.updateCreditCardBalance(
            card.id,
            card.currentBalance - expense.amount
          );
        }
      }

      // Restaurar saldo si era cuenta de ahorros
      if (expense && expense.paymentSource.type === 'savings') {
        const account = await db.getSavingsAccountById(expense.paymentSource.id);
        if (account) {
          const currency = expense.currency || 'COP';
          if (currency === 'COP') {
            await db.updateSavingsBalance(
              expense.paymentSource.id,
              account.balanceCOP + expense.amount,
              undefined
            );
          } else {
            await db.updateSavingsBalance(
              expense.paymentSource.id,
              undefined,
              account.balanceUSD + expense.amount
            );
          }
        }
      }

      await db.deleteExpense(id);
      await get().loadExpenses();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Error al eliminar gasto', isLoading: false });
      console.error('Error deleting expense:', error);
      throw error;
    }
  },

  setFilters: (filters: ExpenseFilters) => {
    set({ filters });
    get().loadExpenses(filters);
  },

  clearFilters: () => {
    set({ filters: {} });
    get().loadExpenses({});
  },
}));
