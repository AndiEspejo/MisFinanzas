import { Expense, CreditCard, SavingsAccount } from '../types/finance';
import { CATEGORIES } from '../constants/categories';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Exporta los datos a formato CSV
 */
export const exportToCSV = async (
  expenses: Expense[],
  creditCards: CreditCard[],
  savingsAccounts: SavingsAccount[]
): Promise<string> => {
  const lines: string[] = [];

  // Header del archivo
  lines.push('=== MIS FINANZAS - EXPORTACIÓN DE DATOS ===');
  lines.push(`Fecha de exportación: ${format(new Date(), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })}`);
  lines.push('');

  // Sección de gastos
  lines.push('=== GASTOS ===');
  lines.push('Fecha,Categoría,Descripción,Monto,Moneda,Fuente de Pago');

  expenses
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .forEach((expense) => {
      const category = CATEGORIES.find((c) => c.id === expense.categoryId);
      const categoryName = category?.name || expense.categoryId;
      const formattedDate = format(new Date(expense.date), 'dd/MM/yyyy');
      const amount = (expense.amount / 100).toFixed(2);
      const source =
        expense.paymentSource.type === 'credit_card'
          ? `Tarjeta (${expense.paymentSource.id})`
          : `Ahorros (${expense.paymentSource.id})`;

      lines.push(
        `${formattedDate},"${categoryName}","${expense.description}",${amount},${expense.currency},"${source}"`
      );
    });

  lines.push('');

  // Sección de tarjetas de crédito
  lines.push('=== TARJETAS DE CRÉDITO ===');
  lines.push('Nombre,Últimos 4 dígitos,Límite,Saldo Actual,Moneda,Día de Corte,Día de Pago');

  creditCards.forEach((card) => {
    const limit = (card.creditLimit / 100).toFixed(2);
    const balance = (card.currentBalance / 100).toFixed(2);

    lines.push(
      `"${card.name}",${card.lastFourDigits},${limit},${balance},${card.currency},${card.cutOffDay},${card.paymentDueDay}`
    );
  });

  lines.push('');

  // Sección de cuentas de ahorro
  lines.push('=== CUENTAS DE AHORRO ===');
  lines.push('Nombre,Saldo COP,Saldo USD');

  savingsAccounts.forEach((account) => {
    const balanceCOP = (account.balanceCOP / 100).toFixed(2);
    const balanceUSD = (account.balanceUSD / 100).toFixed(2);

    lines.push(`"${account.name}",${balanceCOP},${balanceUSD}`);
  });

  lines.push('');

  // Resumen
  const totalExpensesCOP = expenses
    .filter((e) => e.currency === 'COP')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalExpensesUSD = expenses
    .filter((e) => e.currency === 'USD')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalCreditDebt = creditCards.reduce((sum, c) => sum + c.currentBalance, 0);
  const totalSavingsCOP = savingsAccounts.reduce((sum, a) => sum + a.balanceCOP, 0);
  const totalSavingsUSD = savingsAccounts.reduce((sum, a) => sum + a.balanceUSD, 0);

  lines.push('=== RESUMEN ===');
  lines.push(`Total gastos COP: $${(totalExpensesCOP / 100).toLocaleString()}`);
  lines.push(`Total gastos USD: $${(totalExpensesUSD / 100).toLocaleString()}`);
  lines.push(`Total deuda tarjetas: $${(totalCreditDebt / 100).toLocaleString()}`);
  lines.push(`Total ahorros COP: $${(totalSavingsCOP / 100).toLocaleString()}`);
  lines.push(`Total ahorros USD: $${(totalSavingsUSD / 100).toLocaleString()}`);

  return lines.join('\n');
};

/**
 * Genera un nombre de archivo para la exportación
 */
export const getExportFileName = (): string => {
  const date = format(new Date(), 'yyyy-MM-dd');
  return `mis-finanzas-${date}.csv`;
};
