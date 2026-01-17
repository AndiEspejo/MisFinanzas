/**
 * Parser principal de CSV
 */

import { ImportedTransaction, CSVFormat, DataSource } from '../../types/csv';
import { Currency } from '../../types/finance';
import { parseDate, getYearMonth, formatDateISO } from './dateParser';
import { parseAmount, toCents, detectCurrency } from './amountParser';
import { detectCategory, isTransfer } from './categoryDetector';
import { detectSource } from './sourceDetector';
import { detectCSVFormat, validateFormat } from './formatDetector';
import { parseAirtmPdfText, parseGenericPdfText, cleanPdfText, detectPdfSource } from './pdfTextParser';

/**
 * Generar ID único para transacción
 */
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

/**
 * Estructura interna de formato CSV detectado
 */
interface InternalCSVFormat {
  dateColumn: number;
  descriptionColumn: number;
  amountColumn: number;
  creditColumn?: number;
  debitColumn?: number;
  balanceColumn?: number;
  feeColumn?: number;
  delimiter: string;
  hasHeader: boolean;
  headers: string[];
}

/**
 * Detectar si el contenido es de Airtm PDF (texto copiado)
 */
const isAirtmPdfText = (content: string): boolean => {
  const lowerContent = content.toLowerCase();
  return (
    (lowerContent.includes('airtm') || lowerContent.includes('statement')) &&
    (lowerContent.includes('usd') || lowerContent.includes('transaction')) &&
    !content.includes(',') // CSV tendría comas
  );
};

/**
 * Detectar formato interno del CSV
 */
const detectInternalCSVFormat = (lines: string[]): InternalCSVFormat | null => {
  if (lines.length < 2) return null;
  
  // Detectar delimitador
  const delimiters = [',', ';', '\t', '|'];
  let bestDelimiter = ',';
  let maxColumns = 0;
  
  for (const delimiter of delimiters) {
    const columns = lines[0].split(delimiter).length;
    if (columns > maxColumns) {
      maxColumns = columns;
      bestDelimiter = delimiter;
    }
  }
  
  const firstLineParts = lines[0].split(bestDelimiter).map(p => p.trim().replace(/"/g, '').toLowerCase());
  
  // Detectar si hay header
  const headerKeywords = [
    'fecha', 'date', 'descripcion', 'description', 'concepto', 'detalle',
    'monto', 'amount', 'valor', 'value', 'debito', 'debit', 'credito', 'credit',
    'saldo', 'balance', 'fee', 'comision', 'tipo', 'type'
  ];
  
  const hasHeader = firstLineParts.some(part => 
    headerKeywords.some(keyword => part.includes(keyword))
  );
  
  const format: InternalCSVFormat = {
    dateColumn: -1,
    descriptionColumn: -1,
    amountColumn: -1,
    delimiter: bestDelimiter,
    hasHeader,
    headers: hasHeader ? firstLineParts : [],
  };
  
  // Si tiene header, buscar columnas por nombre
  if (hasHeader) {
    firstLineParts.forEach((header, index) => {
      if (header.includes('fecha') || header.includes('date')) {
        format.dateColumn = index;
      }
      if (header.includes('descripcion') || header.includes('description') || 
          header.includes('concepto') || header.includes('detalle') || header.includes('merchant')) {
        format.descriptionColumn = index;
      }
      if (header.includes('monto') || header.includes('amount') || 
          header.includes('valor') || header.includes('value')) {
        format.amountColumn = index;
      }
      if (header.includes('debito') || header.includes('debit') || header.includes('cargo')) {
        format.debitColumn = index;
      }
      if (header.includes('credito') || header.includes('credit') || header.includes('abono')) {
        format.creditColumn = index;
      }
      if (header.includes('saldo') || header.includes('balance')) {
        format.balanceColumn = index;
      }
      if (header.includes('fee') || header.includes('comision')) {
        format.feeColumn = index;
      }
    });
  }
  
  // Si no se detectaron todas las columnas, inferir por contenido
  const dataLines = hasHeader ? lines.slice(1, Math.min(11, lines.length)) : lines.slice(0, Math.min(10, lines.length));
  
  if (format.dateColumn === -1 || format.descriptionColumn === -1) {
    for (const line of dataLines) {
      const parts = line.split(bestDelimiter).map(p => p.trim().replace(/"/g, ''));
      
      parts.forEach((part, index) => {
        // Detectar fecha
        if (format.dateColumn === -1 && parseDate(part)) {
          format.dateColumn = index;
        }
        
        // Detectar monto
        if (format.amountColumn === -1 && format.debitColumn === undefined) {
          const amount = parseAmount(part);
          if (amount !== null && part.match(/^[\-\$]?[\d.,]+$/)) {
            format.amountColumn = index;
          }
        }
      });
    }
    
    // Descripción = columna más larga que no es fecha ni monto
    if (format.descriptionColumn === -1) {
      let maxAvgLength = 0;
      for (let i = 0; i < maxColumns; i++) {
        if (i === format.dateColumn || i === format.amountColumn || 
            i === format.debitColumn || i === format.creditColumn) continue;
        
        const avgLength = dataLines.reduce((sum, line) => {
          const parts = line.split(bestDelimiter);
          return sum + (parts[i]?.replace(/"/g, '').length || 0);
        }, 0) / dataLines.length;
        
        if (avgLength > maxAvgLength) {
          maxAvgLength = avgLength;
          format.descriptionColumn = i;
        }
      }
    }
  }
  
  // Validar
  if (format.dateColumn === -1 || format.descriptionColumn === -1 || 
      (format.amountColumn === -1 && format.debitColumn === undefined)) {
    return null;
  }
  
  return format;
};

/**
 * Parsear CSV y retornar transacciones
 */
export const parseCSV = (content: string): ImportedTransaction[] => {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  
  if (lines.length < 2) {
    throw new Error('El contenido está vacío o no tiene suficientes datos');
  }
  
  // Intentar detectar si es texto de PDF de Airtm
  if (isAirtmPdfText(content)) {
    const result = parseAirtmPdfText(content);
    if (result.transactions.length > 0) {
      return result.transactions;
    }
  }
  
  // Intentar parsear como CSV estructurado
  const format = detectInternalCSVFormat(lines);
  
  if (!format) {
    // Si no es CSV, intentar parsear como texto genérico de PDF
    const result = parseGenericPdfText(content);
    if (result.transactions.length > 0) {
      return result.transactions;
    }
    throw new Error('No se pudo detectar el formato. Verifica que tenga fechas, descripciones y montos.');
  }
  
  const source = detectSource(format.headers, content);
  const dataLines = format.hasHeader ? lines.slice(1) : lines;
  const transactions: ImportedTransaction[] = [];
  const amounts: number[] = [];
  
  // Primera pasada: recopilar montos para detectar moneda
  for (const line of dataLines) {
    const parts = line.split(format.delimiter).map(p => p.trim().replace(/^"|"$/g, ''));
    
    let amount: number | null = null;
    if (format.debitColumn !== undefined && format.creditColumn !== undefined) {
      const debit = parseAmount(parts[format.debitColumn] || '0') || 0;
      const credit = parseAmount(parts[format.creditColumn] || '0') || 0;
      amount = credit > 0 ? credit : -debit;
    } else {
      amount = parseAmount(parts[format.amountColumn] || '');
    }
    
    if (amount !== null) {
      amounts.push(amount);
    }
  }
  
  const currency = detectCurrency(amounts);
  
  // Segunda pasada: crear transacciones
  for (const line of dataLines) {
    const parts = line.split(format.delimiter).map(p => p.trim().replace(/^"|"$/g, ''));
    
    const dateStr = parts[format.dateColumn];
    const description = parts[format.descriptionColumn] || '';
    
    let amount: number | null = null;
    if (format.debitColumn !== undefined && format.creditColumn !== undefined) {
      const debit = parseAmount(parts[format.debitColumn] || '0') || 0;
      const credit = parseAmount(parts[format.creditColumn] || '0') || 0;
      amount = credit > 0 ? credit : -debit;
    } else {
      amount = parseAmount(parts[format.amountColumn] || '');
    }
    
    const date = parseDate(dateStr);
    
    if (!date || amount === null || amount === 0 || !description.trim()) continue;
    
    // Determinar tipo basado en el signo del monto
    // Negativo o cero = gasto, Positivo = ingreso
    const isExpense = amount < 0;
    const absAmount = Math.abs(amount);
    const category = detectCategory(description);
    
    // Convertir a centavos
    const amountInCents = toCents(absAmount);
    
    transactions.push({
      id: generateId(),
      date: formatDateISO(date),
      description: description.slice(0, 100),
      amount: amountInCents,
      originalAmount: absAmount,
      currency,
      type: isExpense ? 'expense' : 'income',
      category: category.categoryId,
      isTransfer: isTransfer(description),
      source,
      selected: true,
      yearMonth: getYearMonth(formatDateISO(date)),
    });
  }
  
  // Ordenar por fecha
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  return transactions;
};

/**
 * Analizar transacciones importadas y generar resumen
 */
export interface ImportAnalysis {
  period: {
    startDate: string;
    endDate: string;
    months: string[];
  };
  source: DataSource;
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

export const analyzeTransactions = (transactions: ImportedTransaction[]): ImportAnalysis => {
  if (transactions.length === 0) {
    return {
      period: { startDate: '', endDate: '', months: [] },
      source: 'Desconocido',
      currency: 'COP',
      totalExpenses: 0,
      totalIncome: 0,
      netBalance: 0,
      transactionCount: 0,
      expensesByCategory: {},
      expensesByMonth: {},
      topMerchants: [],
      largestExpenses: [],
      dailyAverage: 0,
      transactions: [],
    };
  }
  
  const source = transactions[0].source;
  const currency = transactions[0].currency;
  
  const expenses = transactions.filter(t => t.type === 'expense');
  const incomes = transactions.filter(t => t.type === 'income');
  
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
  
  // Periodo
  const dates = transactions.map(t => new Date(t.date));
  const startDate = new Date(Math.min(...dates.map(d => d.getTime())));
  const endDate = new Date(Math.max(...dates.map(d => d.getTime())));
  
  // Meses únicos
  const monthsSet = new Set<string>();
  transactions.forEach(t => {
    monthsSet.add(t.yearMonth);
  });
  const months = Array.from(monthsSet).sort();
  
  // Gastos por categoría
  const expensesByCategory: { [key: string]: number } = {};
  expenses.forEach(t => {
    expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
  });
  
  // Gastos por mes
  const expensesByMonth: { [key: string]: number } = {};
  expenses.forEach(t => {
    expensesByMonth[t.yearMonth] = (expensesByMonth[t.yearMonth] || 0) + t.amount;
  });
  
  // Top comercios
  const merchantCounts: { [key: string]: { total: number; count: number } } = {};
  expenses.forEach(t => {
    // Normalizar nombre del comercio
    let merchant = t.description
      .replace(/[*#\d]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 3)
      .join(' ')
      .toUpperCase();
    
    if (merchant.length < 3) merchant = t.description.slice(0, 25).toUpperCase();
    
    if (!merchantCounts[merchant]) {
      merchantCounts[merchant] = { total: 0, count: 0 };
    }
    merchantCounts[merchant].total += t.amount;
    merchantCounts[merchant].count += 1;
  });
  
  const topMerchants = Object.entries(merchantCounts)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  
  // Mayores gastos
  const largestExpenses = [...expenses]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10);
  
  // Promedio diario
  const daysDiff = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  const dailyAverage = totalExpenses / daysDiff;
  
  return {
    period: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      months,
    },
    source: source as DataSource,
    currency,
    totalExpenses,
    totalIncome,
    netBalance: totalIncome - totalExpenses,
    transactionCount: transactions.length,
    expensesByCategory,
    expensesByMonth,
    topMerchants,
    largestExpenses,
    dailyAverage,
    transactions,
  };
};
