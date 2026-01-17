import { create } from 'zustand';
import { SavingsGoal, CreateSavingsGoal, GoalStatus } from '../types/finance';
import * as db from '../services/database';

interface SavingsGoalState {
  goals: SavingsGoal[];
  isLoading: boolean;
  error: string | null;
  
  loadGoals: (status?: GoalStatus) => Promise<void>;
  addGoal: (goal: CreateSavingsGoal) => Promise<SavingsGoal>;
  updateGoal: (id: string, updates: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addToGoal: (id: string, amount: number) => Promise<void>;
}

export const useSavingsGoalStore = create<SavingsGoalState>((set, get) => ({
  goals: [],
  isLoading: false,
  error: null,

  loadGoals: async (status?: GoalStatus) => {
    set({ isLoading: true, error: null });
    try {
      const goals = await db.getSavingsGoals(status);
      set({ goals, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  addGoal: async (goalData: CreateSavingsGoal) => {
    set({ isLoading: true, error: null });
    try {
      const newGoal = await db.createSavingsGoal(goalData);
      set((state) => ({
        goals: [newGoal, ...state.goals],
        isLoading: false,
      }));
      return newGoal;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateGoal: async (id: string, updates: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) => {
    set({ isLoading: true, error: null });
    try {
      await db.updateSavingsGoal(id, updates);
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
        ),
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  deleteGoal: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await db.deleteSavingsGoal(id);
      set((state) => ({
        goals: state.goals.filter((g) => g.id !== id),
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  addToGoal: async (id: string, amount: number) => {
    set({ isLoading: true, error: null });
    try {
      const updatedGoal = await db.addToSavingsGoal(id, amount);
      if (updatedGoal) {
        set((state) => ({
          goals: state.goals.map((g) => (g.id === id ? updatedGoal : g)),
          isLoading: false,
        }));
      }
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },
}));
