/**
 * Parser de texto extraído de PDFs
 */

import { ImportedTransaction } from '../../types/csv';
import { parseDate, getYearMonth, formatDateISO } from './dateParser';
import { parseAmount, toCents } from './amountParser';
import { detectCategory, isTransfer } from './categoryDetector';

interface PdfParseResult {
  transactions: ImportedTransaction[];
  errors: string[];
}

/**
 * Parsear texto de PDF de Airtm
 */
export const parseAirtmPdfText = (text: string): PdfParseResult => {
  const transactions: ImportedTransaction[] = [];
  const errors: string[] = [];
  
  // Patrones comunes de Airtm
  const lines = text.split('\n').filter(line => line.trim());
  
  // Buscar líneas que parecen transacciones
  // Formato típico: "2024-01-15 | Cashout | -50.00 USD | Balance: 150.00"
  const transactionPattern = /(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\s*[|\-]\s*(.+?)\s*[|\-]\s*([+-]?\$?[\d,]+\.?\d*)/gi;
  
  let match;
  let id = 1;
  
  for (const line of lines) {
    // Intentar varios patrones
    const dateMatch = line.match(/\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/);
    const amountMatch = line.match(/[+-]?\$?[\d,]+\.\d{2}/g);
    
    if (dateMatch && amountMatch) {
      try {
        const date = parseDate(dateMatch[0]);
        if (!date) continue;
        
        // Tomar el primer monto como principal
        const amountStr = amountMatch[0];
        const amount = parseAmount(amountStr);
        
        // Skip si no hay amount válido
        if (amount === null) continue;
        
        // Extraer descripción (texto entre fecha y monto)
        const description = line
          .replace(dateMatch[0], '')
          .replace(amountStr, '')
          .replace(/[|\-]/g, ' ')
          .trim() || 'Transacción Airtm';
        
        // Determinar tipo basado en el signo del monto
        const isExpense = amount < 0;
        
        const categoryResult = detectCategory(description);
        
        transactions.push({
          id: `airtm-pdf-${id++}`,
          date: formatDateISO(date),
          description,
          amount: Math.abs(toCents(amount)),
          originalAmount: Math.abs(amount),
          currency: 'USD',
          type: isExpense ? 'expense' : 'income',
          category: categoryResult.categoryId,
          isTransfer: isTransfer(description),
          source: 'Airtm',
          selected: true,
          yearMonth: getYearMonth(date),
        });
      } catch (e) {
        errors.push(`Error parsing line: ${line.substring(0, 50)}...`);
      }
    }
  }
  
  return { transactions, errors };
};

/**
 * Parsear texto de PDF genérico (extracto bancario)
 */
export const parseGenericPdfText = (text: string): PdfParseResult => {
  const transactions: ImportedTransaction[] = [];
  const errors: string[] = [];
  
  const lines = text.split('\n').filter(line => line.trim());
  let id = 1;
  
  // Patrones para diferentes formatos de extractos
  const patterns = [
    // DD/MM/YYYY Descripción Monto
    /(\d{2}\/\d{2}\/\d{4})\s+(.+?)\s+([\d.,]+(?:\.\d{2})?)\s*$/,
    // DD-MM-YYYY | Descripción | Monto
    /(\d{2}-\d{2}-\d{4})\s*\|\s*(.+?)\s*\|\s*([\d.,]+)/,
    // Monto Descripción Fecha
    /([\d.,]+)\s+(.+?)\s+(\d{2}\/\d{2}\/\d{4})/,
  ];
  
  for (const line of lines) {
    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        try {
          let dateStr: string, description: string, amountStr: string;
          
          // El primer patrón tiene fecha primero, el tercero tiene monto primero
          if (match[3]?.includes('/') || match[3]?.includes('-')) {
            // Patrón 3: monto primero
            amountStr = match[1];
            description = match[2];
            dateStr = match[3];
          } else {
            // Patrones 1 y 2: fecha primero
            dateStr = match[1];
            description = match[2];
            amountStr = match[3];
          }
          
          const date = parseDate(dateStr);
          if (!date) continue;
          
          const amount = parseAmount(amountStr);
          if (amount === null) continue;
          
          // Detectar si es gasto o ingreso por palabras clave
          const descLower = description.toLowerCase();
          const isExpense = 
            descLower.includes('retiro') ||
            descLower.includes('compra') ||
            descLower.includes('pago') ||
            descLower.includes('débito') ||
            descLower.includes('cargo') ||
            !descLower.includes('depósito') &&
            !descLower.includes('abono') &&
            !descLower.includes('transferencia recibida');
          
          const categoryResult = detectCategory(description);
          
          transactions.push({
            id: `pdf-${id++}`,
            date: formatDateISO(date),
            description: description.trim(),
            amount: Math.abs(toCents(amount)),
            originalAmount: Math.abs(amount),
            currency: 'COP',
            type: isExpense ? 'expense' : 'income',
            category: categoryResult.categoryId,
            isTransfer: isTransfer(description),
            source: 'PDF Import',
            selected: true,
            yearMonth: getYearMonth(date),
          });
          
          break; // Si un patrón coincide, no probar los demás
        } catch (e) {
          errors.push(`Error parsing line: ${line.substring(0, 50)}...`);
        }
      }
    }
  }
  
  return { transactions, errors };
};

/**
 * Limpiar texto de PDF (remover caracteres no deseados)
 */
export const cleanPdfText = (text: string): string => {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '') // Mantener ASCII imprimible y Latin-1
    .trim();
};

/**
 * Detectar tipo de extracto bancario por contenido del PDF
 */
export const detectPdfSource = (text: string): string => {
  const textLower = text.toLowerCase();
  
  if (textLower.includes('bancolombia')) return 'Bancolombia';
  if (textLower.includes('davivienda')) return 'Davivienda';
  if (textLower.includes('nequi')) return 'Nequi';
  if (textLower.includes('daviplata')) return 'Daviplata';
  if (textLower.includes('airtm')) return 'Airtm';
  if (textLower.includes('paypal')) return 'PayPal';
  if (textLower.includes('wise') || textLower.includes('transferwise')) return 'Wise';
  
  return 'Desconocido';
};
