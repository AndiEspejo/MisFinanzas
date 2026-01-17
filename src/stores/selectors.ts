/**
 * Selectores optimizados para Zustand stores
 * Usar estos selectores con useShallow para evitar re-renders innecesarios
 */

import { useShallow } from 'zustand/react/shallow';
import { useExpenseStore } from './expenseStore';
import { useAccountStore } from './accountStore';
import { useBudgetStore } from './budgetStore';
import { useAppStore } from './appStore';

// ============ Expense Store Selectors ============

/** Solo obtener la lista de gastos (sin acciones) */
export const useExpenses = () => useExpenseStore((state) => state.expenses);

/** Solo obtener loading state */
export const useExpenseLoading = () => useExpenseStore((state) => state.isLoading);

/** Solo obtener filtros */
export const useExpenseFilters = () => useExpenseStore((state) => state.filters);

/** Obtener datos + acciones más usadas */
export const useExpenseData = () => useExpenseStore(
  useShallow((state) => ({
    expenses: state.expenses,
    isLoading: state.isLoading,
    filters: state.filters,
  }))
);

/** Solo acciones de expenses */
export const useExpenseActions = () => useExpenseStore(
  useShallow((state) => ({
    loadExpenses: state.loadExpenses,
    addExpense: state.addExpense,
    updateExpense: state.updateExpense,
    deleteExpense: state.deleteExpense,
    setFilters: state.setFilters,
    clearFilters: state.clearFilters,
  }))
);

// ============ Account Store Selectors ============

/** Solo obtener tarjetas de crédito */
export const useCreditCards = () => useAccountStore((state) => state.creditCards);

/** Solo obtener cuentas de ahorro */
export const useSavingsAccounts = () => useAccountStore((state) => state.savingsAccounts);

/** Obtener todas las cuentas */
export const useAccounts = () => useAccountStore(
  useShallow((state) => ({
    creditCards: state.creditCards,
    savingsAccounts: state.savingsAccounts,
    isLoading: state.isLoading,
  }))
);

/** Solo acciones de accounts */
export const useAccountActions = () => useAccountStore(
  useShallow((state) => ({
    loadAll: state.loadAll,
    loadCreditCards: state.loadCreditCards,
    loadSavingsAccounts: state.loadSavingsAccounts,
  }))
);

// ============ Budget Store Selectors ============

/** Solo obtener estados de presupuesto */
export const useBudgetStatuses = () => useBudgetStore((state) => state.budgetStatuses);

/** Obtener periodo actual */
export const useCurrentPeriod = () => useBudgetStore(
  useShallow((state) => ({
    currentMonth: state.currentMonth,
    currentYear: state.currentYear,
  }))
);

/** Obtener resumen */
export const useBudgetSummary = () => useBudgetStore((state) => state.summary);

// ============ App Store Selectors ============

/** Estado de autenticación */
export const useAuthState = () => useAppStore(
  useShallow((state) => ({
    isAuthenticated: state.isAuthenticated,
    isInitialized: state.isInitialized,
    isLoading: state.isLoading,
  }))
);

/** Configuración de la app */
export const useAppConfig = () => useAppStore(
  useShallow((state) => ({
    preferredCurrency: state.preferredCurrency,
    notificationDaysBefore: state.notificationDaysBefore,
    biometricEnabled: state.biometricEnabled,
  }))
);
