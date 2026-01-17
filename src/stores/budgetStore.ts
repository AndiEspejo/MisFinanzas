import { create } from 'zustand';
import {
  MonthlyBudget,
  CreateMonthlyBudget,
  BudgetStatusInfo,
} from '../types/finance';
import * as db from '../services/database';
import {
  calculateAllBudgetStatuses,
  getBudgetSummary,
  getSuggestedBudget,
} from '../services/budget';

interface BudgetState {
  budgets: MonthlyBudget[];
  budgetStatuses: BudgetStatusInfo[];
  summary: {
    totalBudget: number;
    totalSpent: number;
    totalRemaining: number;
    percentUsed: number;
    categoriesOnTrack: number;
    categoriesWarning: number;
    categoriesExceeded: number;
  } | null;
  currentMonth: number;
  currentYear: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  setMonth: (month: number, year: number) => void;
  loadBudgets: () => Promise<void>;
  createOrUpdateBudget: (budget: CreateMonthlyBudget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  getSuggestion: (categoryId: string) => Promise<number>;
}

export const useBudgetStore = create<BudgetState>((set, get) => {
  const now = new Date();
  return {
    budgets: [],
    budgetStatuses: [],
    summary: null,
    currentMonth: now.getMonth() + 1,
    currentYear: now.getFullYear(),
    isLoading: false,
    error: null,

    setMonth: (month: number, year: number) => {
      set({ currentMonth: month, currentYear: year });
      get().loadBudgets();
    },

    loadBudgets: async () => {
      const { currentMonth, currentYear } = get();
      set({ isLoading: true, error: null });
      try {
        const [budgets, budgetStatuses, summary] = await Promise.all([
          db.getBudgetsForMonth(currentMonth, currentYear),
          calculateAllBudgetStatuses(currentMonth, currentYear),
          getBudgetSummary(currentMonth, currentYear),
        ]);
        set({ budgets, budgetStatuses, summary, isLoading: false });
      } catch (error) {
        set({ error: 'Error al cargar presupuestos', isLoading: false });
        console.error('Error loading budgets:', error);
      }
    },

    createOrUpdateBudget: async (budget: CreateMonthlyBudget) => {
      set({ isLoading: true, error: null });
      try {
        await db.createOrUpdateBudget(budget);
        await get().loadBudgets();
        set({ isLoading: false });
      } catch (error) {
        set({ error: 'Error al guardar presupuesto', isLoading: false });
        console.error('Error saving budget:', error);
        throw error;
      }
    },

    deleteBudget: async (id: string) => {
      set({ isLoading: true, error: null });
      try {
        await db.deleteBudget(id);
        await get().loadBudgets();
        set({ isLoading: false });
      } catch (error) {
        set({ error: 'Error al eliminar presupuesto', isLoading: false });
        console.error('Error deleting budget:', error);
        throw error;
      }
    },

    getSuggestion: async (categoryId: string) => {
      try {
        return await getSuggestedBudget(categoryId);
      } catch (error) {
        console.error('Error getting suggestion:', error);
        return 0;
      }
    },
  };
});
