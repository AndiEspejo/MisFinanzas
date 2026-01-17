/**
 * Tipos para el módulo de importación CSV
 */

import { Currency } from './finance';

/**
 * Transacción importada (nuevo formato)
 */
export interface ImportedTransaction {
  id: string;
  date: string;
  description: string;
  amount: number; // En centavos, siempre positivo
  originalAmount?: number; // Monto original antes de conversión
  currency: Currency;
  type: 'expense' | 'income';
  category: string;
  isTransfer: boolean;
  source: DataSource | string;
  selected: boolean;
  yearMonth: string; // YYYY-MM
  
  // Campos legacy para compatibilidad
  rawDescription?: string;
  suggestedCategoryId?: string;
  categoryConfidence?: number;
  isExpense?: boolean;
}

// Análisis de importación
export interface ImportAnalysis {
  period: {
    startDate: string;
    endDate: string;
    months: string[];
  };
  source: string;
  currency: Currency;
  totalExpenses: number;
  totalIncome: number;
  netBalance: number;
  transactionCount: number;
  expensesByCategory: { [categoryId: string]: number };
  expensesByMonth: { [month: string]: number };
  topMerchants: { name: string; total: number; count: number }[];
  largestExpenses: ImportedTransaction[];
  dailyAverage: number;
  transactions: ImportedTransaction[];
}

// Resultado de guardar transacciones
export interface SaveImportResult {
  savedExpenses: number;
  savedIncomes: number;
  duplicatesSkipped: number;
  errors: string[];
}

// Formato detectado de CSV
export interface CSVFormat {
  dateColumn: number;
  descriptionColumn: number;
  amountColumn: number;
  creditColumn?: number;
  debitColumn?: number;
  balanceColumn?: number;
  feeColumn?: number;
  typeColumn?: number;
  separator: string;
  dateFormat: string;
  currency: Currency | 'auto';
}

// Fuente de datos detectada
export type DataSource = 
  | 'Bancolombia'
  | 'Davivienda'
  | 'Nequi'
  | 'Daviplata'
  | 'BBVA'
  | 'Scotiabank Colpatria'
  | 'Airtm'
  | 'Dollar App'
  | 'PayPal'
  | 'Wise'
  | 'Payoneer'
  | 'Banco Colombiano'
  | 'Desconocido';

// Resultado de detección de categoría
export interface CategoryMatch {
  categoryId: string;
  confidence: number;
}
