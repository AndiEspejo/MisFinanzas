import { Currency } from '../types/finance';
import { getExchangeRate, saveExchangeRate } from './database';

// Tasa de cambio por defecto (COP por 1 USD) - actualizar periódicamente
const DEFAULT_USD_TO_COP_RATE = 4150;

// Formatear cantidad según moneda
export const formatCurrency = (amount: number, currency: Currency): string => {
  // amount viene en centavos
  const value = amount / 100;

  if (currency === 'COP') {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

// Formatear cantidad sin símbolo de moneda
export const formatAmount = (amount: number, currency: Currency): string => {
  const value = amount / 100;

  if (currency === 'COP') {
    return new Intl.NumberFormat('es-CO', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

// Obtener símbolo de moneda
export const getCurrencySymbol = (currency: Currency): string => {
  return currency === 'COP' ? '$' : 'US$';
};

// Convertir a centavos
export const toCents = (amount: number): number => {
  return Math.round(amount * 100);
};

// Convertir de centavos
export const fromCents = (cents: number): number => {
  return cents / 100;
};

// Obtener tasa de cambio (con caché)
export const getUsdToCopRate = async (): Promise<number> => {
  try {
    // Primero intentar obtener de caché
    const cached = await getExchangeRate('USD', 'COP');
    if (cached) {
      return cached.rate;
    }

    // Si no hay caché, intentar obtener de API
    const rate = await fetchExchangeRateFromApi();
    
    // Guardar en caché
    await saveExchangeRate('USD', 'COP', rate, 24); // Válido por 24 horas
    
    return rate;
  } catch (error) {
    console.error('Error obteniendo tasa de cambio:', error);
    return DEFAULT_USD_TO_COP_RATE;
  }
};

// Obtener tasa de API (Exchange Rate API - gratis)
const fetchExchangeRateFromApi = async (): Promise<number> => {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    const data = await response.json();
    return data.rates.COP || DEFAULT_USD_TO_COP_RATE;
  } catch (error) {
    console.error('Error fetching exchange rate:', error);
    return DEFAULT_USD_TO_COP_RATE;
  }
};

// Convertir USD a COP
export const convertUsdToCop = async (amountUsdCents: number): Promise<number> => {
  const rate = await getUsdToCopRate();
  return Math.round(amountUsdCents * rate);
};

// Convertir COP a USD
export const convertCopToUsd = async (amountCopCents: number): Promise<number> => {
  const rate = await getUsdToCopRate();
  return Math.round(amountCopCents / rate);
};

// Convertir entre monedas
export const convertCurrency = async (
  amount: number,
  from: Currency,
  to: Currency
): Promise<number> => {
  if (from === to) return amount;

  if (from === 'USD' && to === 'COP') {
    return convertUsdToCop(amount);
  }

  if (from === 'COP' && to === 'USD') {
    return convertCopToUsd(amount);
  }

  return amount;
};

// Parsear string de entrada a centavos
export const parseInputToCents = (input: string, currency: Currency): number => {
  // Remover caracteres no numéricos excepto punto y coma
  let cleanInput = input.replace(/[^\d.,]/g, '');

  // Normalizar separadores
  if (currency === 'COP') {
    // En COP, el punto es separador de miles
    cleanInput = cleanInput.replace(/\./g, '');
    cleanInput = cleanInput.replace(',', '.');
  } else {
    // En USD, la coma es separador de miles
    cleanInput = cleanInput.replace(/,/g, '');
  }

  const value = parseFloat(cleanInput) || 0;
  return toCents(value);
};

// Formatear input mientras el usuario escribe
export const formatInputValue = (value: string, currency: Currency): string => {
  const numbers = value.replace(/[^\d]/g, '');
  
  if (!numbers) return '';

  if (currency === 'COP') {
    // Sin decimales para COP
    const num = parseInt(numbers, 10);
    return new Intl.NumberFormat('es-CO').format(num);
  }

  // Con 2 decimales para USD
  const cents = parseInt(numbers, 10);
  const dollars = cents / 100;
  return dollars.toFixed(2);
};
