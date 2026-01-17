/**
 * Guardado de transacciones importadas
 */

import { ImportedTransaction, SaveImportResult } from '../../types/csv';
import { Expense, Income, PaymentSource, IncomeType } from '../../types/finance';
import { useExpenseStore } from '../../stores/expenseStore';
import { useIncomeStore } from '../../stores/incomeStore';

/**
 * Generar hash simple para detección de duplicados
 */
const generateTransactionHash = (
  date: string,
  amount: number,
  description: string
): string => {
  // Normalizar: fecha (solo YYYY-MM-DD), monto, descripción simplificada
  const dateStr = date.split('T')[0];
  const descNorm = description.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
  return `${dateStr}-${amount}-${descNorm}`;
};

/**
 * Verificar si transacciones ya existen (duplicadas)
 */
export const checkDuplicates = async (
  transactions: ImportedTransaction[],
  accountId: string,
  existingExpenses: Expense[],
  existingIncomes: Income[]
): Promise<{ duplicates: Set<string>; newTransactions: ImportedTransaction[] }> => {
  // Crear hashes de transacciones existentes para esta cuenta
  const existingHashes = new Set<string>();
  
  // Hashes de gastos existentes
  existingExpenses
    .filter(e => e.paymentSource.id === accountId)
    .forEach(e => {
      existingHashes.add(generateTransactionHash(e.date, e.amount, e.description));
    });
  
  // Hashes de ingresos existentes
  existingIncomes
    .filter(i => i.savingsAccountId === accountId)
    .forEach(i => {
      existingHashes.add(generateTransactionHash(i.date, i.amount, i.description));
    });
  
  // Verificar cuáles son duplicados
  const duplicates = new Set<string>();
  const newTransactions: ImportedTransaction[] = [];
  
  transactions.forEach(t => {
    const hash = generateTransactionHash(t.date, t.amount, t.description);
    if (existingHashes.has(hash)) {
      duplicates.add(t.id);
    } else {
      newTransactions.push(t);
      existingHashes.add(hash); // Evitar duplicados dentro del mismo lote
    }
  });
  
  return { duplicates, newTransactions };
};

/**
 * Inferir tipo de ingreso basado en descripción
 */
const inferIncomeType = (description: string): IncomeType => {
  const desc = description.toLowerCase();
  
  if (desc.includes('salario') || desc.includes('nomina') || desc.includes('payroll') || desc.includes('salary')) {
    return 'salary';
  }
  if (desc.includes('freelance') || desc.includes('proyecto') || desc.includes('cliente') || desc.includes('invoice')) {
    return 'freelance';
  }
  if (desc.includes('dividendo') || desc.includes('interes') || desc.includes('rendimiento') || desc.includes('investment')) {
    return 'investment';
  }
  if (desc.includes('regalo') || desc.includes('gift') || desc.includes('cumpleaños')) {
    return 'gift';
  }
  if (desc.includes('reembolso') || desc.includes('devolucion') || desc.includes('refund') || desc.includes('return')) {
    return 'refund';
  }
  
  return 'other';
};

/**
 * Callback de progreso
 */
type ProgressCallback = (current: number, total: number) => void;

/**
 * Guardar transacciones importadas como Expenses e Incomes
 */
export const saveImportedTransactions = async (
  transactions: ImportedTransaction[],
  accountId: string,
  onProgress?: ProgressCallback
): Promise<SaveImportResult> => {
  const result: SaveImportResult = {
    savedExpenses: 0,
    savedIncomes: 0,
    duplicatesSkipped: 0,
    errors: [],
  };

  // Obtener stores
  const expenseStore = useExpenseStore.getState();
  const incomeStore = useIncomeStore.getState();
  
  // Cargar transacciones existentes para detectar duplicados
  await expenseStore.loadExpenses();
  await incomeStore.loadIncomes();
  
  const { duplicates, newTransactions } = await checkDuplicates(
    transactions,
    accountId,
    expenseStore.expenses,
    incomeStore.incomes
  );
  
  result.duplicatesSkipped = duplicates.size;
  
  // Preparar paymentSource para gastos
  const paymentSource: PaymentSource = {
    type: 'savings',
    id: accountId,
  };

  // Procesar cada transacción nueva
  const total = newTransactions.length;
  
  for (let i = 0; i < newTransactions.length; i++) {
    const t = newTransactions[i];
    
    if (onProgress) {
      onProgress(i + 1, total);
    }
    
    try {
      if (t.type === 'expense') {
        // Guardar como gasto
        await expenseStore.addExpense({
          amount: t.amount,
          currency: t.currency,
          categoryId: t.category,
          description: t.description,
          paymentSource,
          date: t.date,
        });
        result.savedExpenses++;
      } else {
        // Guardar como ingreso
        await incomeStore.addIncome({
          amount: t.amount,
          currency: t.currency,
          type: inferIncomeType(t.description),
          description: t.description,
          savingsAccountId: accountId,
          date: t.date,
          isRecurring: false,
        });
        result.savedIncomes++;
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      result.errors.push(`Error en "${t.description}": ${message}`);
    }
  }
  
  return result;
};

/**
 * Sugerir cuenta basado en el source detectado
 */
export const suggestAccountForSource = (
  source: string,
  accounts: { id: string; name: string }[]
): string | null => {
  const sourceLower = source.toLowerCase();
  
  // Mapeo de sources a posibles nombres de cuenta
  const sourceMapping: { [key: string]: string[] } = {
    'airtm': ['airtm', 'air tm'],
    'dollar app': ['dollar', 'dollarapp', 'dollar app'],
    'bancolombia': ['bancolombia', 'banco colombia'],
    'davivienda': ['davivienda', 'davi'],
    'nequi': ['nequi'],
    'daviplata': ['daviplata', 'davi plata'],
    'paypal': ['paypal', 'pay pal'],
    'wise': ['wise', 'transferwise'],
  };
  
  // Buscar match en el mapeo
  for (const [sourceKey, accountNames] of Object.entries(sourceMapping)) {
    if (sourceLower.includes(sourceKey)) {
      // Buscar cuenta que coincida
      for (const account of accounts) {
        const accountLower = account.name.toLowerCase();
        for (const name of accountNames) {
          if (accountLower.includes(name)) {
            return account.id;
          }
        }
      }
    }
  }
  
  // Si no hay match, buscar coincidencia directa con el nombre del source
  for (const account of accounts) {
    if (account.name.toLowerCase().includes(sourceLower) || 
        sourceLower.includes(account.name.toLowerCase())) {
      return account.id;
    }
  }
  
  return null;
};

/**
 * Guardar transacciones seleccionadas (filtradas)
 */
export const saveSelectedTransactions = async (
  transactions: ImportedTransaction[],
  accountId: string,
  onProgress?: ProgressCallback
): Promise<SaveImportResult> => {
  const selectedTransactions = transactions.filter(t => t.selected);
  return saveImportedTransactions(selectedTransactions, accountId, onProgress);
};
