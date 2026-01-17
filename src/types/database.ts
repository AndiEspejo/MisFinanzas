/**
 * Tipos para las filas de base de datos SQLite
 * Elimina la necesidad de usar 'any' en database.ts
 */

// Fila de gastos como viene de SQLite
export interface ExpenseRow {
  id: string;
  amount: number;
  currency: string;
  categoryId: string;
  description: string | null;
  paymentSourceType: string;
  paymentSourceId: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

// Fila de tarjetas de crédito
export interface CreditCardRow {
  id: string;
  name: string;
  lastFourDigits: string;
  color: string;
  creditLimit: number;
  currentBalance: number;
  currency: string;
  cutOffDay: number;
  paymentDueDay: number;
  createdAt: string;
  updatedAt: string;
}

// Fila de cuentas de ahorro
export interface SavingsAccountRow {
  id: string;
  name: string;
  balanceCOP: number;
  balanceUSD: number;
  createdAt: string;
  updatedAt: string;
}

// Fila de presupuestos mensuales
export interface MonthlyBudgetRow {
  id: string;
  categoryId: string;
  budgetAmount: number;
  spentAmount: number;
  currency: string;
  month: number;
  year: number;
  createdAt: string;
  updatedAt: string;
}

// Fila de tasas de cambio
export interface ExchangeRateRow {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  lastUpdated: string;
  expiresAt: string;
}

// Fila de ingresos
export interface IncomeRow {
  id: string;
  amount: number;
  currency: string;
  type: string;
  description: string | null;
  savingsAccountId: string;
  date: string;
  isRecurring: number; // SQLite stores boolean as 0/1
  createdAt: string;
  updatedAt: string;
}

// Fila de metas de ahorro
export interface SavingsGoalRow {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  targetDate: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

// Tipo para parámetros de query SQL (elimina any[])
export type SQLParam = string | number | null;
export type SQLParams = SQLParam[];

// Resultado de queries con ID
export interface IdRow {
  id: string;
}

// Resultado de queries con conteo
export interface CountRow {
  count: number;
}
