/**
 * Módulo de importación CSV
 * 
 * Este módulo proporciona funcionalidad para importar transacciones
 * desde archivos CSV de bancos colombianos y plataformas USD.
 * 
 * Bancos soportados:
 * - Bancolombia
 * - Davivienda
 * - Nequi
 * - Daviplata
 * - BBVA
 * - Scotiabank Colpatria
 * 
 * Plataformas USD soportadas:
 * - Airtm
 * - Dollar App
 * - PayPal
 * - Wise
 * - Payoneer
 */

// Types
export type { 
  ImportedTransaction, 
  CSVFormat, 
  DataSource, 
  SaveImportResult 
} from '../../types/csv';

// Parser principal
export { parseCSV, analyzeTransactions } from './parser';
export type { ImportAnalysis } from './parser';

// Detección de categorías
export { detectCategory, isTransfer, getCategoryKeywords } from './categoryDetector';

// Parseo de fechas
export { parseDate, formatDateISO, getYearMonth } from './dateParser';

// Parseo de montos
export { parseAmount, toCents, fromCents, detectCurrency } from './amountParser';

// Detección de fuente
export { detectSource, isUSDSource, isCOPSource, getSourceIcon } from './sourceDetector';

// Detección de formato
export { detectCSVFormat, validateFormat } from './formatDetector';

// Parser de PDF
export { 
  parseAirtmPdfText, 
  parseGenericPdfText, 
  cleanPdfText, 
  detectPdfSource 
} from './pdfTextParser';

// Guardado de transacciones
export { 
  saveImportedTransactions, 
  saveSelectedTransactions,
  checkDuplicates, 
  suggestAccountForSource 
} from './transactionSaver';

// Selección de archivos
export { pickCSVFile, pickFileWithInfo, isValidCSVContent } from './filePicker';
export type { FileInfo } from './filePicker';

// Utilidad para formatear nombre de mes
export const formatMonthName = (monthKey: string): string => {
  const [year, month] = monthKey.split('-');
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${monthNames[parseInt(month) - 1]} ${year}`;
};
