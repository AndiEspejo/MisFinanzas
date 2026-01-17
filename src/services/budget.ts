import {
  BudgetStatusInfo,
  MonthlyBudget,
  Expense,
  Currency,
} from '../types/finance';
import { getCategoryById, getCategoryName } from '../constants/categories';
import {
  getBudgetsForMonth,
  getTotalExpensesForCategory,
  getExpensesForMonth,
} from './database';
import { sendBudgetWarningNotification } from './notifications';

const DEFAULT_ALERT_THRESHOLD = 0.8; // 80%

// Calcular estado del presupuesto para una categoría
export const calculateBudgetStatus = async (
  categoryId: string,
  month: number,
  year: number,
  alertThreshold: number = DEFAULT_ALERT_THRESHOLD
): Promise<BudgetStatusInfo | null> => {
  const budgets = await getBudgetsForMonth(month, year);
  const budget = budgets.find((b) => b.categoryId === categoryId);

  if (!budget) return null;

  const spentAmount = await getTotalExpensesForCategory(categoryId, month, year);
  const remainingAmount = budget.budgetAmount - spentAmount;
  const percentUsed = budget.budgetAmount > 0 ? spentAmount / budget.budgetAmount : 0;

  let status: BudgetStatusInfo['status'] = 'safe';
  if (percentUsed >= 1) {
    status = 'exceeded';
  } else if (percentUsed >= alertThreshold) {
    status = 'warning';
  }

  return {
    categoryId,
    categoryName: getCategoryName(categoryId),
    budgetAmount: budget.budgetAmount,
    spentAmount,
    remainingAmount,
    percentUsed,
    status,
    currency: budget.currency,
  };
};

// Calcular estado de todos los presupuestos del mes
export const calculateAllBudgetStatuses = async (
  month: number,
  year: number,
  alertThreshold: number = DEFAULT_ALERT_THRESHOLD
): Promise<BudgetStatusInfo[]> => {
  const budgets = await getBudgetsForMonth(month, year);
  const statuses: BudgetStatusInfo[] = [];

  for (const budget of budgets) {
    const status = await calculateBudgetStatus(
      budget.categoryId,
      month,
      year,
      alertThreshold
    );
    if (status) {
      statuses.push(status);
    }
  }

  return statuses;
};

// Verificar y enviar alertas de presupuesto
export const checkBudgetAlerts = async (
  categoryId: string,
  month: number,
  year: number,
  alertThreshold: number = DEFAULT_ALERT_THRESHOLD,
  sendNotification: boolean = true
): Promise<BudgetStatusInfo | null> => {
  const status = await calculateBudgetStatus(categoryId, month, year, alertThreshold);

  if (!status) return null;

  // Enviar notificación si es necesario
  if (sendNotification && status.status !== 'safe') {
    await sendBudgetWarningNotification(
      status.categoryName,
      status.percentUsed,
      status.status === 'exceeded'
    );
  }

  return status;
};

// Verificar todas las alertas de presupuesto
export const checkAllBudgetAlerts = async (
  month: number,
  year: number,
  alertThreshold: number = DEFAULT_ALERT_THRESHOLD
): Promise<BudgetStatusInfo[]> => {
  const statuses = await calculateAllBudgetStatuses(month, year, alertThreshold);

  const warnings = statuses.filter((s) => s.status !== 'safe');

  // Enviar resumen si hay alertas
  if (warnings.length > 0) {
    const exceeded = warnings.filter((s) => s.status === 'exceeded');
    if (exceeded.length > 0) {
      await sendBudgetWarningNotification(
        `${exceeded.length} categoría(s)`,
        1,
        true
      );
    } else {
      await sendBudgetWarningNotification(
        `${warnings.length} categoría(s)`,
        0.8,
        false
      );
    }
  }

  return warnings;
};

// Obtener resumen de presupuesto mensual
export const getBudgetSummary = async (
  month: number,
  year: number
): Promise<{
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  percentUsed: number;
  categoriesOnTrack: number;
  categoriesWarning: number;
  categoriesExceeded: number;
  currency: Currency;
}> => {
  const statuses = await calculateAllBudgetStatuses(month, year);

  const totalBudget = statuses.reduce((sum, s) => sum + s.budgetAmount, 0);
  const totalSpent = statuses.reduce((sum, s) => sum + s.spentAmount, 0);
  const totalRemaining = totalBudget - totalSpent;
  const percentUsed = totalBudget > 0 ? totalSpent / totalBudget : 0;

  return {
    totalBudget,
    totalSpent,
    totalRemaining,
    percentUsed,
    categoriesOnTrack: statuses.filter((s) => s.status === 'safe').length,
    categoriesWarning: statuses.filter((s) => s.status === 'warning').length,
    categoriesExceeded: statuses.filter((s) => s.status === 'exceeded').length,
    currency: statuses[0]?.currency || 'COP',
  };
};

// Obtener sugerencia de presupuesto basada en gastos anteriores
export const getSuggestedBudget = async (
  categoryId: string,
  monthsBack: number = 3
): Promise<number> => {
  const now = new Date();
  let totalSpent = 0;
  let monthsWithData = 0;

  for (let i = 1; i <= monthsBack; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const spent = await getTotalExpensesForCategory(categoryId, month, year);
    if (spent > 0) {
      totalSpent += spent;
      monthsWithData++;
    }
  }

  if (monthsWithData === 0) return 0;

  // Promedio + 10% de margen
  const average = totalSpent / monthsWithData;
  return Math.round(average * 1.1);
};

// Verificar si agregar un gasto excederá el presupuesto
export const willExceedBudget = async (
  categoryId: string,
  expenseAmount: number,
  month: number,
  year: number
): Promise<{
  willExceed: boolean;
  currentPercent: number;
  newPercent: number;
  budgetAmount: number;
}> => {
  const status = await calculateBudgetStatus(categoryId, month, year);

  if (!status) {
    return {
      willExceed: false,
      currentPercent: 0,
      newPercent: 0,
      budgetAmount: 0,
    };
  }

  const newSpent = status.spentAmount + expenseAmount;
  const newPercent = status.budgetAmount > 0 ? newSpent / status.budgetAmount : 0;

  return {
    willExceed: newPercent >= 1,
    currentPercent: status.percentUsed,
    newPercent,
    budgetAmount: status.budgetAmount,
  };
};
