/**
 * Tipos para el servicio de AI
 */

import { Currency } from '../../types/finance';

/**
 * Transacción extraída por el modelo AI
 */
export interface ExtractedTransaction {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: 'expense' | 'income';
  currency: string;
}

/**
 * Respuesta del modelo AI
 */
export interface AIExtractionResponse {
  transactions: ExtractedTransaction[];
  source: string;
  detectedCurrency: Currency;
}

/**
 * Configuración del cliente AI
 */
export interface AIClientConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Opciones de procesamiento
 */
export interface ProcessingOptions {
  onProgress?: (stage: string) => void;
  timeout?: number;
}
