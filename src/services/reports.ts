import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';
import { Expense, CreditCard, BudgetStatusInfo } from '../types/finance';
import { formatCurrency, fromCents } from './currency';
import { getCategoryById, getCategoryName, getCategoryIcon } from '../constants/categories';
import { getExpensesForMonth, getCreditCards } from './database';
import { calculateAllBudgetStatuses } from './budget';

interface MonthlyReportData {
  month: number;
  year: number;
  expenses: Expense[];
  creditCards: CreditCard[];
  budgetStatuses: BudgetStatusInfo[];
}

// Nombres de meses en español
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// Generar HTML del reporte
const generateReportHtml = (data: MonthlyReportData): string => {
  const { month, year, expenses, creditCards, budgetStatuses } = data;
  const monthName = MONTH_NAMES[month - 1];

  // Calcular totales
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  // Agrupar gastos por categoría
  const expensesByCategory: { [key: string]: number } = {};
  expenses.forEach((e) => {
    expensesByCategory[e.categoryId] = (expensesByCategory[e.categoryId] || 0) + e.amount;
  });

  // Ordenar categorías por monto
  const sortedCategories = Object.entries(expensesByCategory)
    .sort(([, a], [, b]) => b - a);

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Reporte ${monthName} ${year}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            padding: 40px;
            color: #333;
            background: #fff;
          }
          .header {
            text-align: center;
            margin-bottom: 40px;
            padding-bottom: 20px;
            border-bottom: 2px solid #6C63FF;
          }
          .header h1 {
            color: #6C63FF;
            font-size: 28px;
            margin-bottom: 8px;
          }
          .header p {
            color: #666;
            font-size: 14px;
          }
          .summary-cards {
            display: flex;
            justify-content: space-between;
            margin-bottom: 40px;
            gap: 20px;
          }
          .summary-card {
            flex: 1;
            padding: 20px;
            border-radius: 12px;
            text-align: center;
          }
          .summary-card.expenses {
            background: linear-gradient(135deg, #FF4757, #FF6B81);
            color: white;
          }
          .summary-card.cards {
            background: linear-gradient(135deg, #6C63FF, #8B85FF);
            color: white;
          }
          .summary-card.budget {
            background: linear-gradient(135deg, #00D9A5, #00F5B8);
            color: white;
          }
          .summary-card h3 {
            font-size: 14px;
            opacity: 0.9;
            margin-bottom: 8px;
          }
          .summary-card .amount {
            font-size: 24px;
            font-weight: bold;
          }
          .section {
            margin-bottom: 40px;
          }
          .section h2 {
            color: #333;
            font-size: 18px;
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid #eee;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }
          th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #eee;
          }
          th {
            background: #f8f9fa;
            font-weight: 600;
            color: #555;
            font-size: 12px;
            text-transform: uppercase;
          }
          td {
            font-size: 14px;
          }
          .amount-cell {
            text-align: right;
            font-weight: 500;
          }
          .category-row {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .category-icon {
            font-size: 18px;
          }
          .progress-bar {
            height: 8px;
            background: #eee;
            border-radius: 4px;
            overflow: hidden;
          }
          .progress-fill {
            height: 100%;
            border-radius: 4px;
          }
          .progress-safe { background: #00D9A5; }
          .progress-warning { background: #FFB800; }
          .progress-exceeded { background: #FF4757; }
          .status-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
          }
          .status-safe { background: #E8FDF5; color: #00A67D; }
          .status-warning { background: #FFF8E6; color: #B38600; }
          .status-exceeded { background: #FFE8EA; color: #CC3949; }
          .footer {
            margin-top: 40px;
            text-align: center;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #999;
            font-size: 12px;
          }
          .credit-card {
            background: linear-gradient(135deg, #333, #555);
            color: white;
            padding: 16px;
            border-radius: 12px;
            margin-bottom: 12px;
          }
          .credit-card-name {
            font-size: 14px;
            margin-bottom: 8px;
          }
          .credit-card-number {
            font-size: 12px;
            opacity: 0.7;
          }
          .credit-card-balance {
            font-size: 20px;
            font-weight: bold;
            margin-top: 12px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📊 Reporte Financiero</h1>
          <p>${monthName} ${year}</p>
        </div>

        <div class="summary-cards">
          <div class="summary-card expenses">
            <h3>Total Gastos</h3>
            <div class="amount">${formatCurrency(totalExpenses, 'COP')}</div>
          </div>
          <div class="summary-card cards">
            <h3>Deuda en Tarjetas</h3>
            <div class="amount">${formatCurrency(creditCards.reduce((sum, c) => sum + c.currentBalance, 0), 'COP')}</div>
          </div>
          <div class="summary-card budget">
            <h3>Transacciones</h3>
            <div class="amount">${expenses.length}</div>
          </div>
        </div>

        <div class="section">
          <h2>📈 Gastos por Categoría</h2>
          <table>
            <thead>
              <tr>
                <th>Categoría</th>
                <th style="text-align: right;">Monto</th>
                <th style="text-align: right;">%</th>
              </tr>
            </thead>
            <tbody>
              ${sortedCategories.map(([catId, amount]) => {
                const category = getCategoryById(catId);
                const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
                return `
                  <tr>
                    <td>
                      <div class="category-row">
                        <span class="category-icon">${category?.icon || '📌'}</span>
                        <span>${category?.name || 'Sin categoría'}</span>
                      </div>
                    </td>
                    <td class="amount-cell">${formatCurrency(amount, 'COP')}</td>
                    <td class="amount-cell">${percentage.toFixed(1)}%</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        ${budgetStatuses.length > 0 ? `
          <div class="section">
            <h2>🎯 Estado de Presupuestos</h2>
            <table>
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th style="text-align: right;">Presupuesto</th>
                  <th style="text-align: right;">Gastado</th>
                  <th>Progreso</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                ${budgetStatuses.map((status) => {
                  const progressClass = status.status === 'exceeded' ? 'exceeded' : 
                    status.status === 'warning' ? 'warning' : 'safe';
                  const progressWidth = Math.min(status.percentUsed * 100, 100);
                  return `
                    <tr>
                      <td>${getCategoryIcon(status.categoryId)} ${status.categoryName}</td>
                      <td class="amount-cell">${formatCurrency(status.budgetAmount, status.currency)}</td>
                      <td class="amount-cell">${formatCurrency(status.spentAmount, status.currency)}</td>
                      <td>
                        <div class="progress-bar">
                          <div class="progress-fill progress-${progressClass}" style="width: ${progressWidth}%"></div>
                        </div>
                      </td>
                      <td>
                        <span class="status-badge status-${status.status}">
                          ${status.status === 'exceeded' ? 'Excedido' : 
                            status.status === 'warning' ? 'Atención' : 'OK'}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        ${creditCards.length > 0 ? `
          <div class="section">
            <h2>💳 Tarjetas de Crédito</h2>
            ${creditCards.map((card) => `
              <div class="credit-card" style="background: linear-gradient(135deg, ${card.color}, ${card.color}99);">
                <div class="credit-card-name">${card.name}</div>
                <div class="credit-card-number">**** **** **** ${card.lastFourDigits}</div>
                <div class="credit-card-balance">${formatCurrency(card.currentBalance, card.currency)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="section">
          <h2>📝 Detalle de Transacciones</h2>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Categoría</th>
                <th>Descripción</th>
                <th style="text-align: right;">Monto</th>
              </tr>
            </thead>
            <tbody>
              ${expenses.slice(0, 50).map((expense) => `
                <tr>
                  <td>${new Date(expense.date).toLocaleDateString('es-CO')}</td>
                  <td>${getCategoryIcon(expense.categoryId)} ${getCategoryName(expense.categoryId)}</td>
                  <td>${expense.description || '-'}</td>
                  <td class="amount-cell">${formatCurrency(expense.amount, expense.currency)}</td>
                </tr>
              `).join('')}
              ${expenses.length > 50 ? `
                <tr>
                  <td colspan="4" style="text-align: center; color: #999;">
                    ... y ${expenses.length - 50} transacciones más
                  </td>
                </tr>
              ` : ''}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Generado por Mis Finanzas • ${new Date().toLocaleDateString('es-CO', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</p>
        </div>
      </body>
    </html>
  `;
};

// Generar y compartir reporte PDF
export const generateMonthlyReport = async (
  month: number,
  year: number
): Promise<void> => {
  try {
    // Obtener datos
    const expenses = await getExpensesForMonth(month, year);
    const creditCards = await getCreditCards();
    const budgetStatuses = await calculateAllBudgetStatuses(month, year);

    const data: MonthlyReportData = {
      month,
      year,
      expenses,
      creditCards,
      budgetStatuses,
    };

    // Generar HTML
    const html = generateReportHtml(data);

    // Crear PDF
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // Compartir
    await shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `Reporte ${MONTH_NAMES[month - 1]} ${year}`,
    });
  } catch (error) {
    console.error('Error generando reporte:', error);
    throw error;
  }
};

// Previsualizar reporte (devuelve HTML)
export const previewMonthlyReport = async (
  month: number,
  year: number
): Promise<string> => {
  const expenses = await getExpensesForMonth(month, year);
  const creditCards = await getCreditCards();
  const budgetStatuses = await calculateAllBudgetStatuses(month, year);

  return generateReportHtml({
    month,
    year,
    expenses,
    creditCards,
    budgetStatuses,
  });
};
