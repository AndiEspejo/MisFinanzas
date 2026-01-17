/**
 * Parser de montos financieros
 * Soporta formatos colombianos, americanos y europeos
 */

import { Currency } from '../../types/finance';

/**
 * Parsear monto string a número
 * Maneja formatos: 1.234.567,89 (COL), 1,234,567.89 (US), 1234.56
 */
export const parseAmount = (amountStr: string): number | null => {
  if (!amountStr) return null;
  
  let cleaned = amountStr.trim().replace(/"/g, '');
  
  // Detectar signo negativo
  const isNegative = cleaned.includes('-') || cleaned.includes('(');
  cleaned = cleaned.replace(/[\-\(\)]/g, '');
  
  // Remover símbolos de moneda
  cleaned = cleaned.replace(/[$€COP\sUS]/gi, '');
  
  // Detectar formato por patrones
  if (/\.\d{2}$/.test(cleaned) && !cleaned.includes(',')) {
    // Formato americano: 1234.56
    // No hacer nada
  } else if (/,\d{2}$/.test(cleaned) && !cleaned.includes('.')) {
    // Formato europeo/colombiano: 1234,56
    cleaned = cleaned.replace(',', '.');
  } else if (/\.\d{3}/.test(cleaned) && /,\d{2}$/.test(cleaned)) {
    // Formato colombiano: 1.234.567,89
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/,\d{3}/.test(cleaned) && /\.\d{2}$/.test(cleaned)) {
    // Formato americano con comas: 1,234,567.89
    cleaned = cleaned.replace(/,/g, '');
  } else if (/\.\d{3}/.test(cleaned)) {
    // Solo puntos como separador de miles: 1.234.567
    cleaned = cleaned.replace(/\./g, '');
  } else if (/,\d{3}/.test(cleaned)) {
    // Solo comas como separador de miles: 1,234,567
    cleaned = cleaned.replace(/,/g, '');
  }
  
  const amount = parseFloat(cleaned);
  if (isNaN(amount)) return null;
  
  return isNegative ? -amount : amount;
};

/**
 * Convertir monto a centavos (entero)
 */
export const toCents = (amount: number): number => {
  return Math.round(amount * 100);
};

/**
 * Convertir centavos a monto decimal
 */
export const fromCents = (cents: number): number => {
  return cents / 100;
};

/**
 * Detectar moneda basada en los montos
 * USD típicamente tiene transacciones < 500 en promedio
 * COP típicamente tiene transacciones > 1000
 */
export const detectCurrency = (amounts: number[]): Currency => {
  if (amounts.length === 0) return 'COP';
  
  const avgAmount = amounts.reduce((sum, a) => sum + Math.abs(a), 0) / amounts.length;
  
  // Si el promedio es mayor a 500, probablemente es COP
  return avgAmount > 500 ? 'COP' : 'USD';
};

/**
 * Formatear monto para mostrar
 */
export const formatAmountDisplay = (amount: number, currency: Currency): string => {
  if (currency === 'COP') {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Validar si un string parece ser un monto
 */
export const isAmountString = (str: string): boolean => {
  const cleaned = str.trim();
  return /^[\-\(\$]?[\d.,]+\)?$/.test(cleaned);
};
