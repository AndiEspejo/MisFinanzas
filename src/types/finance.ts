// Tipos principales para la app de finanzas

export type Currency = 'COP' | 'USD';

export type PaymentSource = {
  type: 'credit_card' | 'savings';
  id: string;
};

export type BudgetStatus = 'safe' | 'warning' | 'exceeded';

export type IncomeType = 'salary' | 'freelance' | 'investment' | 'gift' | 'refund' | 'other';

export type GoalStatus = 'active' | 'completed' | 'paused';

// Categoría de gasto
export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

// Ingreso
export interface Income {
  id: string;
  amount: number;
  currency: Currency;
  type: IncomeType;
  description: string;
  savingsAccountId: string; // Cuenta donde se recibe
  date: string;
  isRecurring: boolean;
  createdAt: string;
  updatedAt: string;
}

// Meta de ahorro
export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: Currency;
  deadline: string | null; // Fecha límite opcional
  icon: string;
  color: string;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

// Gasto
export interface Expense {
  id: string;
  amount: number; // En centavos/centavos
  currency: Currency;
  categoryId: string;
  description: string;
  paymentSource: PaymentSource;
  date: string; // ISO string
  createdAt: string;
  updatedAt: string;
}

// Tarjeta de crédito
export interface CreditCard {
  id: string;
  name: string;
  lastFourDigits: string;
  color: string;
  creditLimit: number; // En centavos
  currentBalance: number; // Saldo actual (lo que debes)
  currency: Currency;
  cutOffDay: number; // Día del mes (1-31)
  paymentDueDay: number; // Día del mes (1-31)
  createdAt: string;
  updatedAt: string;
}

// Cuenta de ahorros
export interface SavingsAccount {
  id: string;
  name: string;
  balanceCOP: number; // En centavos
  balanceUSD: number; // En centavos
  createdAt: string;
  updatedAt: string;
}

// Presupuesto mensual por categoría
export interface MonthlyBudget {
  id: string;
  categoryId: string;
  month: number; // 1-12
  year: number;
  budgetAmount: number; // En centavos
  currency: Currency;
  createdAt: string;
  updatedAt: string;
}

// Tasa de cambio cacheada
export interface ExchangeRate {
  id: string;
  fromCurrency: Currency;
  toCurrency: Currency;
  rate: number;
  fetchedAt: string;
  validUntil: string;
}

// Configuración de notificaciones
export interface NotificationSettings {
  cutOffReminder: boolean;
  cutOffReminderDays: number; // Días antes
  paymentReminder: boolean;
  paymentReminderDays: number;
  budgetAlerts: boolean;
  budgetAlertThreshold: number; // 0.8 = 80%
}

// Estado del presupuesto calculado
export interface BudgetStatusInfo {
  categoryId: string;
  categoryName: string;
  budgetAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentUsed: number;
  status: BudgetStatus;
  currency: Currency;
}

// Para crear nuevos registros (sin id ni timestamps)
export type CreateExpense = Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>;
export type CreateCreditCard = Omit<CreditCard, 'id' | 'createdAt' | 'updatedAt'>;
export type CreateSavingsAccount = Omit<SavingsAccount, 'id' | 'createdAt' | 'updatedAt'>;
export type CreateMonthlyBudget = Omit<MonthlyBudget, 'id' | 'createdAt' | 'updatedAt'>;
export type CreateIncome = Omit<Income, 'id' | 'createdAt' | 'updatedAt'>;
export type CreateSavingsGoal = Omit<SavingsGoal, 'id' | 'createdAt' | 'updatedAt' | 'currentAmount' | 'status'>;

// Tipos de ingreso con metadata
export const INCOME_TYPES: { type: IncomeType; name: string; icon: string; color: string }[] = [
  { type: 'salary', name: 'Salario', icon: '💼', color: '#4CAF50' },
  { type: 'freelance', name: 'Freelance', icon: '💻', color: '#2196F3' },
  { type: 'investment', name: 'Inversión', icon: '📈', color: '#9C27B0' },
  { type: 'gift', name: 'Regalo', icon: '🎁', color: '#E91E63' },
  { type: 'refund', name: 'Reembolso', icon: '💸', color: '#FF9800' },
  { type: 'other', name: 'Otro', icon: '💰', color: '#607D8B' },
];

// Filtros para gastos
export interface ExpenseFilters {
  categoryId?: string;
  paymentSourceType?: 'credit_card' | 'savings';
  paymentSourceId?: string;
  currency?: Currency;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

// Resumen del dashboard
export interface DashboardSummary {
  totalExpensesMonth: number;
  totalExpensesCurrency: Currency;
  expensesByCategory: { categoryId: string; amount: number }[];
  totalCreditCardDebt: number;
  savingsBalanceCOP: number;
  savingsBalanceUSD: number;
  budgetWarnings: BudgetStatusInfo[];
}
